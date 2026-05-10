import type { Prisma, TripStatus } from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { apiError } from "../../shared/apiResponse.js";
import type { CreateTripInput, ListTripsQuery, UpdateTripInput } from "./trip.schemas.js";

const tripCardSelect = {
  id: true,
  ownerId: true,
  name: true,
  destinationName: true,
  summary: true,
  status: true,
  startDate: true,
  endDate: true,
  budgetAmount: true,
  coverImage: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      stops: true,
      expenses: true
    }
  }
} satisfies Prisma.TripSelect;

function parseDateOnly(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function assertDateRange(startDate: Date, endDate: Date) {
  if (endDate.getTime() < startDate.getTime()) {
    throw apiError("VALIDATION_ERROR", "End date must be on or after start date.", [
      { path: "endDate", message: "End date must be on or after start date." }
    ]);
  }
}

function toTripData(input: CreateTripInput | UpdateTripInput) {
  return {
    ...("name" in input ? { name: input.name } : {}),
    ...("destinationName" in input ? { destinationName: input.destinationName } : {}),
    ...("summary" in input ? { summary: input.summary || null } : {}),
    ...("startDate" in input && input.startDate ? { startDate: parseDateOnly(input.startDate) } : {}),
    ...("endDate" in input && input.endDate ? { endDate: parseDateOnly(input.endDate) } : {}),
    ...("status" in input && input.status ? { status: input.status } : {}),
    ...("budgetAmount" in input && input.budgetAmount !== undefined ? { budgetAmount: input.budgetAmount } : {}),
    ...("coverImage" in input ? { coverImage: input.coverImage || null } : {})
  };
}

function listWhere(ownerId: string, filters: ListTripsQuery): Prisma.TripWhereInput {
  return {
    ownerId,
    ...(filters.status ? { status: filters.status as TripStatus } : {}),
    ...(filters.q
      ? {
          OR: [
            { name: { contains: filters.q, mode: "insensitive" } },
            { destinationName: { contains: filters.q, mode: "insensitive" } },
            { summary: { contains: filters.q, mode: "insensitive" } }
          ]
        }
      : {})
  };
}

function listOrderBy(sort: ListTripsQuery["sort"]): Prisma.TripOrderByWithRelationInput {
  if (sort === "startDate") return { startDate: "asc" };
  if (sort === "name") return { name: "asc" };
  return { updatedAt: "desc" };
}

export async function listTrips(ownerId: string, filters: ListTripsQuery) {
  return prisma.trip.findMany({
    where: listWhere(ownerId, filters),
    orderBy: listOrderBy(filters.sort),
    select: tripCardSelect
  });
}

export async function createTrip(ownerId: string, input: CreateTripInput) {
  const startDate = parseDateOnly(input.startDate);
  const endDate = parseDateOnly(input.endDate);
  assertDateRange(startDate, endDate);

  return prisma.trip.create({
    data: {
      ownerId,
      name: input.name,
      destinationName: input.destinationName,
      summary: input.summary || null,
      startDate,
      endDate,
      budgetAmount: input.budgetAmount ?? 0,
      coverImage: input.coverImage || null
    },
    select: tripCardSelect
  });
}

export async function getOwnedTrip(ownerId: string, tripId: string) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, ownerId },
    select: tripCardSelect
  });

  if (!trip) {
    throw apiError("NOT_FOUND", "Trip not found.");
  }

  return trip;
}

export async function updateOwnedTrip(ownerId: string, tripId: string, input: UpdateTripInput) {
  const existingTrip = await prisma.trip.findFirst({
    where: { id: tripId, ownerId },
    select: { id: true, startDate: true, endDate: true }
  });

  if (!existingTrip) {
    throw apiError("NOT_FOUND", "Trip not found.");
  }

  const data = toTripData(input);
  const nextStartDate = data.startDate ?? existingTrip.startDate;
  const nextEndDate = data.endDate ?? existingTrip.endDate;
  assertDateRange(nextStartDate, nextEndDate);

  const result = await prisma.trip.updateMany({
    where: { id: tripId, ownerId },
    data
  });

  if (result.count === 0) {
    throw apiError("NOT_FOUND", "Trip not found.");
  }

  return getOwnedTrip(ownerId, tripId);
}

export async function deleteOwnedTrip(ownerId: string, tripId: string) {
  const result = await prisma.trip.deleteMany({
    where: { id: tripId, ownerId }
  });

  if (result.count === 0) {
    throw apiError("NOT_FOUND", "Trip not found.");
  }

  return { ok: true };
}

export async function getDashboard(ownerId: string) {
  const [recentTrips, recommendedDestinations, budgetTotals] = await Promise.all([
    prisma.trip.findMany({
      where: { ownerId },
      orderBy: { updatedAt: "desc" },
      take: 4,
      select: tripCardSelect
    }),
    prisma.city.findMany({
      orderBy: [{ popularityScore: "desc" }, { name: "asc" }],
      take: 6,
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
    }),
    prisma.trip.aggregate({
      where: { ownerId },
      _sum: { budgetAmount: true }
    })
  ]);

  const expenseTotals = await prisma.expense.aggregate({
    where: { trip: { ownerId } },
    _sum: { amount: true }
  });

  const totalBudget = budgetTotals._sum.budgetAmount ?? 0;
  const totalSpent = expenseTotals._sum.amount ?? 0;

  return {
    recentTrips,
    recommendedDestinations,
    budgetHighlights: {
      totalBudget,
      totalSpent,
      remainingBudget: Number(totalBudget) - Number(totalSpent),
      tripCount: recentTrips.length
    }
  };
}
