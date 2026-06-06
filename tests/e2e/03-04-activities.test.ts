import assert from "node:assert/strict";
import { once } from "node:events";

const port = Number(process.env.ACTIVITIES_SMOKE_PORT ?? 4014);
const baseUrl = `http://127.0.0.1:${port}`;
process.env.SESSION_SECRET ??= "03-04-activities-smoke-session-secret-000000";

type ApiPayload<T> = { data?: T; error?: { code: string; message: string; details?: unknown } };
type Activity = {
  id: string;
  cityId: string;
  name: string;
  category: string;
  estimatedCost: string | number;
  durationMinutes: number;
  description: string;
  imageUrl: string | null;
  city?: { id: string; name: string; country: string };
};
type StopActivity = {
  id: string;
  plannedDate: string;
  startTime: string | null;
  position: number;
  notes: string | null;
  activity: Activity;
};
type City = { id: string; name: string; country: string; region: string; imageUrl: string | null; imageAlt: string | null };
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

async function expectRejected(path: string, options: RequestInit, cookie: string, expectedMessage: RegExp) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      cookie,
      ...options.headers
    }
  });
  const payload = (await response.json()) as ApiPayload<unknown>;
  assert.ok(!response.ok, `${path} should reject invalid assignment`);
  assert.match(payload.error?.message ?? "", expectedMessage);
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

function dateOnly(value: string) {
  return value.slice(0, 10);
}

function assertActivityShape(activity: Activity, expectedCityId: string) {
  assert.equal(activity.cityId, expectedCityId, "GET /api/activities should scope results to cityId");
  assert.ok(activity.id, "activity should include id");
  assert.ok(activity.name, "activity should include name");
  assert.ok(activity.description, "activity should include description");
  assert.ok(activity.category, "activity should include category");
  assert.ok("estimatedCost" in activity, "activity should include estimatedCost");
  assert.equal(typeof activity.durationMinutes, "number", "activity should include durationMinutes");
  assert.ok("imageUrl" in activity, "activity should include image field");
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

    const { payload: aggregate } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    const stop = aggregate.trip.stops.find((candidate) => candidate.cityId === "city-lisbon") ?? aggregate.trip.stops[0];
    assert.ok(stop?.id && stop.cityId, "owned trip should include a stop with a known cityId");

    const { payload: activityPayload } = await request<{ activities: Activity[] }>(`/api/activities?cityId=${stop.cityId}&q=`, { method: "GET" }, cookie);
    assert.ok(activityPayload.activities.length > 0, "GET /api/activities should return DB-backed city activities");
    const activity = activityPayload.activities[0];
    assertActivityShape(activity, stop.cityId);

    const { payload: created } = await request<{ assignment: StopActivity }>(`/api/itinerary/trips/${trip.id}/stops/${stop.id}/activities`, {
      method: "POST",
      body: JSON.stringify({ activityId: activity.id, startTime: "10:30" })
    }, cookie);
    assert.equal(created.assignment.activity.id, activity.id, "POST should return nested assigned activity metadata");
    assert.equal(created.assignment.startTime, "10:30", "POST should persist optional startTime");
    assert.equal(dateOnly(created.assignment.plannedDate), dateOnly(stop.arrivalDate), "plannedDate should default to stop arrivalDate");

    const { payload: afterAssign } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    const refreshedStop = afterAssign.trip.stops.find((candidate) => candidate.id === stop.id);
    assert.ok(refreshedStop?.stopActivities.some((assignment) => assignment.id === created.assignment.id), "itinerary aggregate should include assigned StopActivity");

    const otherCityActivity = ["city-kyoto", "city-barcelona", "city-reykjavik", "city-singapore", "city-lisbon"]
      .find((cityId) => cityId !== stop.cityId);
    assert.ok(otherCityActivity, "smoke needs another city for cross-city rejection");
    const { payload: otherActivities } = await request<{ activities: Activity[] }>(`/api/activities?cityId=${otherCityActivity}`, { method: "GET" }, cookie);
    assert.ok(otherActivities.activities[0]?.id, "other city should have at least one activity");
    await expectRejected(`/api/itinerary/trips/${trip.id}/stops/${stop.id}/activities`, {
      method: "POST",
      body: JSON.stringify({ activityId: otherActivities.activities[0].id, startTime: "11:00" })
    }, cookie, /activity.*city|city.*activity/i);

    await expectRejected(`/api/itinerary/trips/${trip.id}/stops/${stop.id}/activities`, {
      method: "POST",
      body: JSON.stringify({ activityId: activity.id, plannedDate: "2026-04-01", startTime: "09:00" })
    }, cookie, /date range|planned date/i);

    const replacementCityId = stop.cityId === "city-singapore" ? "city-lisbon" : "city-singapore";
    await expectRejected(`/api/itinerary/trips/${trip.id}/stops/${stop.id}`, {
      method: "PATCH",
      body: JSON.stringify({ cityId: replacementCityId })
    }, cookie, /assigned activities|changing this stop city/i);

    await request<{ ok: true }>(`/api/itinerary/trips/${trip.id}/stops/${stop.id}/activities/${created.assignment.id}`, { method: "DELETE" }, cookie);
    const { payload: afterDelete } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    const afterDeleteStop = afterDelete.trip.stops.find((candidate) => candidate.id === stop.id);
    assert.ok(!afterDeleteStop?.stopActivities.some((assignment) => assignment.id === created.assignment.id), "DELETE should remove StopActivity assignment");

    const { payload: activitiesAfterDelete } = await request<{ activities: Activity[] }>(`/api/activities?cityId=${stop.cityId}`, { method: "GET" }, cookie);
    assert.ok(activitiesAfterDelete.activities.some((candidate) => candidate.id === activity.id), "DELETE assignment should preserve global Activity record");

    console.log("03-04 activities smoke passed");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
