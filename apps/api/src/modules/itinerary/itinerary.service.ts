import type { Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { apiError } from "../../shared/apiResponse.js";
import type { AssignStopActivityInput, CreateStopInput, ReorderStopInput, UpdateStopInput } from "./itinerary.schemas.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const itineraryTripSelect = {
  id: true,
  name: true,
  destinationName: true,
  summary: true,
  status: true,
  startDate: true,
  endDate: true,
  budgetAmount: true,
  coverImage: true,
  stops: {
    orderBy: { position: "asc" },
    select: {
      id: true,
      tripId: true,
      cityId: true,
      position: true,
      arrivalDate: true,
      departureDate: true,
      lodgingName: true,
      description: true,
      city: {
        select: {
          id: true,
          name: true,
          country: true,
          region: true,
          costIndex: true,
          popularityScore: true,
          imageUrl: true,
          imageAlt: true
        }
      },
      stopActivities: {
        orderBy: [{ plannedDate: "asc" }, { position: "asc" }],
        select: {
          id: true,
          plannedDate: true,
          startTime: true,
          position: true,
          notes: true,
          activity: {
            select: {
              id: true,
              name: true,
              category: true,
              estimatedCost: true,
              durationMinutes: true,
              description: true,
              imageUrl: true
            }
          }
        }
      }
    }
  }
} satisfies Prisma.TripSelect;

const stopSelect = {
  id: true,
  tripId: true,
  cityId: true,
  position: true,
  arrivalDate: true,
  departureDate: true,
  lodgingName: true,
  description: true,
  city: {
    select: {
      id: true,
      name: true,
      country: true,
      region: true,
      costIndex: true,
      popularityScore: true,
      imageUrl: true,
      imageAlt: true
    }
  }
} satisfies Prisma.TripStopSelect;

const stopActivitySelect = {
  id: true,
  plannedDate: true,
  startTime: true,
  position: true,
  notes: true,
  activity: {
    select: {
      id: true,
      cityId: true,
      name: true,
      category: true,
      estimatedCost: true,
      durationMinutes: true,
      description: true,
      imageUrl: true
    }
  }
} satisfies Prisma.StopActivitySelect;

const stopWithActivitiesSelect = {
  ...stopSelect,
  stopActivities: {
    orderBy: [{ plannedDate: "asc" }, { position: "asc" }],
    select: stopActivitySelect
  }
} satisfies Prisma.TripStopSelect;

function parseDateOnly(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw apiError("VALIDATION_ERROR", "Date must be a valid calendar date.", [
      { path: "date", message: "Date must be a valid calendar date." }
    ]);
  }
  return date;
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

function normalizeDescription(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function normalizeTime(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function assertPlannedDateRange(plannedDate: Date, stop: { arrivalDate: Date; departureDate: Date }) {
  if (plannedDate.getTime() < stop.arrivalDate.getTime() || plannedDate.getTime() > stop.departureDate.getTime()) {
    throw apiError("VALIDATION_ERROR", "Planned date must stay within the stop date range.", [
      { path: "plannedDate", message: "Planned date must stay within the stop date range." }
    ]);
  }
}

function assertDateRange(arrivalDate: Date, departureDate: Date, trip: { startDate: Date; endDate: Date }) {
  if (departureDate.getTime() < arrivalDate.getTime()) {
    throw apiError("VALIDATION_ERROR", "Departure date must be on or after arrival date.", [
      { path: "departureDate", message: "Departure date must be on or after arrival date." }
    ]);
  }

  if (arrivalDate.getTime() < trip.startDate.getTime() || departureDate.getTime() > trip.endDate.getTime()) {
    throw apiError("VALIDATION_ERROR", "Stop dates must stay within the trip date range.", [
      { path: "arrivalDate", message: "Arrival date must be on or after trip start date." },
      { path: "departureDate", message: "Departure date must be on or before trip end date." }
    ]);
  }
}

async function getOwnedTripBase(ownerId: string, tripId: string) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, ownerId },
    select: { id: true, startDate: true, endDate: true }
  });

  if (!trip) throw apiError("NOT_FOUND", "Trip not found.");
  return trip;
}

async function assertCityExists(cityId: string) {
  const city = await prisma.city.findUnique({ where: { id: cityId }, select: { id: true } });
  if (!city) {
    throw apiError("VALIDATION_ERROR", "Choose a valid city for this stop.", [
      { path: "cityId", message: "Choose a valid city for this stop." }
    ]);
  }
}

async function rewriteStopPositions(
  tx: Prisma.TransactionClient,
  stops: Array<{ id: string }>,
  temporaryOffset = 10000
) {
  for (const [index, stop] of stops.entries()) {
    await tx.tripStop.update({
      where: { id: stop.id },
      data: { position: index + 1 + temporaryOffset }
    });
  }

  for (const [index, stop] of stops.entries()) {
    await tx.tripStop.update({
      where: { id: stop.id },
      data: { position: index + 1 }
    });
  }
}

export async function getItinerary(ownerId: string, tripId: string) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, ownerId },
    select: itineraryTripSelect
  });

  if (!trip) throw apiError("NOT_FOUND", "Trip not found.");
  return { trip };
}

export async function createStop(ownerId: string, tripId: string, input: CreateStopInput) {
  const trip = await getOwnedTripBase(ownerId, tripId);
  const previousStops = await prisma.tripStop.findMany({
    where: { tripId: trip.id, trip: { ownerId } },
    orderBy: { position: "asc" },
    select: { departureDate: true, position: true }
  });

  await assertCityExists(input.cityId);

  const previousStop = previousStops.at(-1);
  const defaultArrivalDate = previousStop ? addDays(previousStop.departureDate, 1) : trip.startDate;
  const arrivalDate = input.arrivalDate ? parseDateOnly(input.arrivalDate) : defaultArrivalDate;
  const departureDate = input.departureDate ? parseDateOnly(input.departureDate) : addDays(arrivalDate, 2);
  assertDateRange(arrivalDate, departureDate, trip);

  const nextPosition = input.position ?? previousStops.length + 1;
  if (nextPosition !== previousStops.length + 1) {
    throw apiError("VALIDATION_ERROR", "New stops can only be appended in this builder step.", [
      { path: "position", message: "New stops can only be appended in this builder step." }
    ]);
  }

  const stop = await prisma.tripStop.create({
    data: {
      tripId,
      cityId: input.cityId,
      position: nextPosition,
      arrivalDate,
      departureDate,
      description: normalizeDescription(input.description)
    },
    include: { city: true }
  });

  return stop;
}

export async function updateStop(ownerId: string, tripId: string, stopId: string, input: UpdateStopInput) {
  const stop = await prisma.tripStop.findFirst({
    where: { id: stopId, tripId, trip: { ownerId } },
    select: { id: true, arrivalDate: true, departureDate: true, cityId: true, trip: { select: { startDate: true, endDate: true } } }
  });

  if (!stop) throw apiError("NOT_FOUND", "Stop not found.");
  if (input.cityId) await assertCityExists(input.cityId);
  if (input.cityId && input.cityId !== stop.cityId) {
    const assignmentCount = await prisma.stopActivity.count({ where: { stopId: stop.id } });
    if (assignmentCount > 0) {
      throw apiError("VALIDATION_ERROR", "Remove assigned activities before changing this stop city.", [
        { path: "cityId", message: "Remove assigned activities before changing this stop city." }
      ]);
    }
  }

  const arrivalDate = input.arrivalDate ? parseDateOnly(input.arrivalDate) : stop.arrivalDate;
  const departureDate = input.departureDate ? parseDateOnly(input.departureDate) : stop.departureDate;
  assertDateRange(arrivalDate, departureDate, stop.trip);

  return prisma.tripStop.update({
    where: { id: stop.id },
    data: {
      ...(input.cityId ? { cityId: input.cityId } : {}),
      ...(input.arrivalDate ? { arrivalDate } : {}),
      ...(input.departureDate ? { departureDate } : {}),
      ...("description" in input ? { description: normalizeDescription(input.description) } : {})
    },
    include: { city: true }
  });
}

export async function reorderStop(ownerId: string, tripId: string, stopId: string, input: ReorderStopInput) {
  return prisma.$transaction(async (tx) => {
    const stop = await tx.tripStop.findFirst({
      where: { id: stopId, tripId, trip: { ownerId } },
      select: { id: true, position: true }
    });

    if (!stop) throw apiError("NOT_FOUND", "Stop not found.");

    const stops = await tx.tripStop.findMany({
      where: { tripId, trip: { ownerId } },
      orderBy: { position: "asc" },
      select: { id: true }
    });
    const currentIndex = stops.findIndex((candidate) => candidate.id === stop.id);
    const nextIndex = input.direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (currentIndex === -1 || nextIndex < 0 || nextIndex >= stops.length) {
      throw apiError("VALIDATION_ERROR", `Stop cannot be moved ${input.direction}.`, [
        { path: "direction", message: `Stop cannot be moved ${input.direction}.` }
      ]);
    }

    const reordered = [...stops];
    const [moved] = reordered.splice(currentIndex, 1);
    reordered.splice(nextIndex, 0, moved);
    await rewriteStopPositions(tx, reordered);

    const [updatedStop, updatedStops] = await Promise.all([
      tx.tripStop.findUniqueOrThrow({ where: { id: stop.id }, select: stopWithActivitiesSelect }),
      tx.tripStop.findMany({ where: { tripId, trip: { ownerId } }, orderBy: { position: "asc" }, select: stopWithActivitiesSelect })
    ]);

    return { stop: updatedStop, stops: updatedStops };
  });
}

export async function deleteStop(ownerId: string, tripId: string, stopId: string) {
  return prisma.$transaction(async (tx) => {
    const stop = await tx.tripStop.findFirst({
      where: { id: stopId, tripId, trip: { ownerId } },
      select: { id: true }
    });

    if (!stop) throw apiError("NOT_FOUND", "Stop not found.");

    await tx.tripStop.delete({ where: { id: stop.id } });
    const remainingStops = await tx.tripStop.findMany({
      where: { tripId, trip: { ownerId } },
      orderBy: { position: "asc" },
      select: { id: true }
    });

    await rewriteStopPositions(tx, remainingStops);
    const stops = await tx.tripStop.findMany({ where: { tripId, trip: { ownerId } }, orderBy: { position: "asc" }, select: stopWithActivitiesSelect });
    return { ok: true as const, stops };
  });
}

export async function assignStopActivity(ownerId: string, tripId: string, stopId: string, input: AssignStopActivityInput) {
  return prisma.$transaction(async (tx) => {
    const stop = await tx.tripStop.findFirst({
      where: { id: stopId, tripId, trip: { ownerId } },
      select: { id: true, cityId: true, arrivalDate: true, departureDate: true }
    });

    if (!stop) throw apiError("NOT_FOUND", "Stop not found.");

    const activity = await tx.activity.findUnique({
      where: { id: input.activityId },
      select: { id: true, cityId: true }
    });

    if (!activity) {
      throw apiError("VALIDATION_ERROR", "Choose a valid activity for this stop.", [
        { path: "activityId", message: "Choose a valid activity for this stop." }
      ]);
    }

    if (activity.cityId !== stop.cityId) {
      throw apiError("VALIDATION_ERROR", "Activity city must match the stop city.", [
        { path: "activityId", message: "Activity city must match the stop city." }
      ]);
    }

    const plannedDate = input.plannedDate ? parseDateOnly(input.plannedDate) : stop.arrivalDate;
    assertPlannedDateRange(plannedDate, stop);

    const lastAssignment = await tx.stopActivity.findFirst({
      where: { stopId: stop.id },
      orderBy: { position: "desc" },
      select: { position: true }
    });

    return tx.stopActivity.create({
      data: {
        stopId: stop.id,
        activityId: activity.id,
        plannedDate,
        startTime: normalizeTime(input.startTime),
        position: (lastAssignment?.position ?? 0) + 1
      },
      select: stopActivitySelect
    });
  });
}

export async function removeStopActivity(ownerId: string, tripId: string, stopId: string, assignmentId: string) {
  const assignment = await prisma.stopActivity.findFirst({
    where: { id: assignmentId, stopId, stop: { tripId, trip: { ownerId } } },
    select: { id: true }
  });

  if (!assignment) throw apiError("NOT_FOUND", "Activity assignment not found.");
  await prisma.stopActivity.delete({ where: { id: assignment.id } });
  return { ok: true as const };
}
