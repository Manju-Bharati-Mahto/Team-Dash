import assert from "node:assert/strict";
import { once } from "node:events";

const port = Number(process.env.TIMELINE_SMOKE_PORT ?? 4013);
const baseUrl = `http://127.0.0.1:${port}`;
process.env.SESSION_SECRET ??= "03-03-timeline-smoke-session-secret-000000";

type ApiPayload<T> = { data?: T; error?: { code: string; message: string; details?: unknown } };
type City = {
  id: string;
  name: string;
  country: string;
  region: string;
  costIndex?: number;
  popularityScore?: number;
  imageUrl: string | null;
  imageAlt: string | null;
};
type Activity = {
  id: string;
  name: string;
  category: string;
  estimatedCost: string | number;
  durationMinutes: number;
  description: string;
  imageUrl: string | null;
};
type StopActivity = {
  id: string;
  plannedDate: string;
  startTime: string | null;
  position: number;
  notes: string | null;
  activity: Activity;
};
type Stop = {
  id: string;
  cityId: string;
  position: number;
  arrivalDate: string;
  departureDate: string;
  description: string | null;
  city: City;
  stopActivities: StopActivity[];
};
type Trip = { id: string; startDate: string; endDate: string; name: string };
type Itinerary = { trip: Trip & { stops: Stop[] } };

async function request<T>(path: string, options: RequestInit = {}, cookie?: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...options.headers
    }
  });
  const payload = (await response.json()) as ApiPayload<T>;
  if (!response.ok) {
    throw new Error(`${response.status} ${payload.error?.code ?? "ERROR"}: ${payload.error?.message ?? "Request failed"}`);
  }
  return { payload: payload.data as T, response };
}

async function login() {
  const { response } = await request<{ user: { id: string } }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "demo@traveloop.local", password: "traveloop-demo-2026", rememberMe: true })
  });
  const setCookie = response.headers.get("set-cookie");
  assert.ok(setCookie, "login should set auth cookie");
  return setCookie.split(";")[0];
}

function assertContiguousPositions(stops: Stop[]) {
  assert.deepEqual(stops.map((stop) => stop.position), stops.map((_, index) => index + 1), "positions should be contiguous");
}

function assertStopActivitiesShape(stops: Stop[]) {
  for (const stop of stops) {
    assert.ok(Array.isArray(stop.stopActivities), "each stop should include stopActivities array");
    for (const assignment of stop.stopActivities) {
      assert.ok(assignment.id, "stopActivity should include id");
      assert.ok("plannedDate" in assignment, "stopActivity should include plannedDate");
      assert.ok("startTime" in assignment, "stopActivity should include startTime");
      assert.equal(typeof assignment.position, "number", "stopActivity should include numeric position");
      assert.ok(assignment.activity?.id, "nested activity should include id");
      assert.ok(assignment.activity.name, "nested activity should include name");
      assert.ok(assignment.activity.category, "nested activity should include category");
      assert.ok("estimatedCost" in assignment.activity, "nested activity should include estimatedCost");
      assert.equal(typeof assignment.activity.durationMinutes, "number", "nested activity should include durationMinutes");
      assert.ok(assignment.activity.description, "nested activity should include description");
      assert.ok("imageUrl" in assignment.activity, "nested activity should include imageUrl");
    }
  }
}

async function ensureAtLeastThreeStops(cookie: string, trip: Trip) {
  const desiredStops = [
    { cityId: "city-reykjavik", arrivalDate: "2026-04-15", departureDate: "2026-04-16" },
    { cityId: "city-singapore", arrivalDate: "2026-04-16", departureDate: "2026-04-17" },
    { cityId: "city-lisbon", arrivalDate: "2026-04-17", departureDate: "2026-04-18" }
  ];

  let aggregate = (await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie)).payload;
  for (const stopInput of desiredStops) {
    if (aggregate.trip.stops.length >= 3) break;
    await request<{ stop: Stop }>(`/api/itinerary/trips/${trip.id}/stops`, {
      method: "POST",
      body: JSON.stringify({ ...stopInput, description: `03-03 smoke stop ${stopInput.cityId}` })
    }, cookie);
    aggregate = (await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie)).payload;
  }
  assert.ok(aggregate.trip.stops.length >= 3, "owned trip should have at least three stops for reorder/delete smoke");
  return aggregate;
}

async function main() {
  const { app } = await import("../../apps/api/src/app.js");
  const server = app.listen(port);
  await once(server, "listening");

  try {
    const cookie = await login();
    const { payload: tripsPayload } = await request<{ trips: Trip[] }>("/api/trips", { method: "GET" }, cookie);
    const trip = tripsPayload.trips[0];
    assert.ok(trip?.id, "seed user should have an owned trip");

    const initialAggregate = await ensureAtLeastThreeStops(cookie, trip);
    assertContiguousPositions(initialAggregate.trip.stops);
    assertStopActivitiesShape(initialAggregate.trip.stops);

    const stopToMove = initialAggregate.trip.stops[1];
    const { payload: moveUpPayload } = await request<{ stop: Stop; stops: Stop[] }>(`/api/itinerary/trips/${trip.id}/stops/${stopToMove.id}/reorder`, {
      method: "PATCH",
      body: JSON.stringify({ direction: "up" })
    }, cookie);
    assertStopActivitiesShape(moveUpPayload.stops);

    const { payload: afterMoveUp } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    assertContiguousPositions(afterMoveUp.trip.stops);
    assert.equal(afterMoveUp.trip.stops[0].id, stopToMove.id, "PATCH reorder up should persist the moved stop before its neighbor");

    const { payload: moveDownPayload } = await request<{ stop: Stop; stops: Stop[] }>(`/api/itinerary/trips/${trip.id}/stops/${stopToMove.id}/reorder`, {
      method: "PATCH",
      body: JSON.stringify({ direction: "down" })
    }, cookie);
    assertStopActivitiesShape(moveDownPayload.stops);

    const { payload: afterMoveDown } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    assertContiguousPositions(afterMoveDown.trip.stops);
    assert.equal(afterMoveDown.trip.stops[1].id, stopToMove.id, "PATCH reorder down should persist the moved stop after its neighbor");

    const { payload: deleteCreated } = await request<{ stop: Stop }>(`/api/itinerary/trips/${trip.id}/stops`, {
      method: "POST",
      body: JSON.stringify({
        cityId: "city-reykjavik",
        arrivalDate: "2026-04-15",
        departureDate: "2026-04-16",
        description: "03-03 smoke delete target"
      })
    }, cookie);

    const { payload: deletePayload } = await request<{ ok: true; stops: Stop[] }>(`/api/itinerary/trips/${trip.id}/stops/${deleteCreated.stop.id}`, { method: "DELETE" }, cookie);
    assertStopActivitiesShape(deletePayload.stops);

    const { payload: afterDelete } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    assert.ok(!afterDelete.trip.stops.some((stop) => stop.id === deleteCreated.stop.id), "DELETE should remove the selected stop");
    assertContiguousPositions(afterDelete.trip.stops);
    assertStopActivitiesShape(afterDelete.trip.stops);

    const assignments = afterDelete.trip.stops.flatMap((stop) => stop.stopActivities);
    if (assignments.length > 0) {
      const assignment = assignments[0];
      assert.ok(assignment.activity.name && assignment.activity.description, "aggregate should expose nested activity fields when assignments exist");
    }

    console.log("03-03 timeline smoke passed");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
