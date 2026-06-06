import assert from "node:assert/strict";
import { once } from "node:events";

const port = Number(process.env.ITINERARY_SMOKE_PORT ?? 4011);
const baseUrl = `http://127.0.0.1:${port}`;
process.env.SESSION_SECRET ??= "03-01-builder-smoke-session-secret-000000";

type ApiPayload<T> = { data?: T; error?: { code: string; message: string; details?: unknown } };
type Trip = { id: string; startDate: string; endDate: string };
type City = { id: string; name: string };
type Stop = {
  id: string;
  cityId: string;
  position: number;
  arrivalDate: string;
  departureDate: string;
  description: string | null;
  city: City;
};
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

async function expectApiError(path: string, options: RequestInit = {}, cookie?: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...options.headers
    }
  });
  const payload = (await response.json()) as ApiPayload<unknown>;
  assert.ok(!response.ok, `${path} should reject invalid or unauthorized request`);
  assert.ok(payload.error?.code, "error response should include a code");
  return { payload, response };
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

async function main() {
  const { app } = await import("../../apps/api/src/app.js");
  const server = app.listen(port);
  await once(server, "listening");

  try {
    const cookie = await login();
    const { payload: tripsPayload } = await request<{ trips: Array<Trip & { name: string }> }>("/api/trips", { method: "GET" }, cookie);
    const trip = tripsPayload.trips[0];
    assert.ok(trip?.id, "seed user should have an owned trip");

    const { payload: initialAggregate } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    const unauthorized = await expectApiError(`/api/itinerary/trips/${trip.id}`, { method: "GET" });
    assert.equal(unauthorized.response.status, 401);

    const existingCityIds = new Set(initialAggregate.trip.stops.map((stop) => stop.cityId));
    const candidateCities = ["city-reykjavik", "city-singapore", "city-kyoto"];
    const createCityId = candidateCities.find((cityId) => !existingCityIds.has(cityId)) ?? "city-reykjavik";
    const updateCityId = createCityId === "city-singapore" ? "city-reykjavik" : "city-singapore";

    const createdDates = { arrivalDate: "2026-04-15", departureDate: "2026-04-16" };
    const { payload: createPayload } = await request<{ stop: Stop }>(`/api/itinerary/trips/${trip.id}/stops`, {
      method: "POST",
      body: JSON.stringify({
        cityId: createCityId,
        ...createdDates,
        description: "User override: thermal pool and easy arrival day."
      })
    }, cookie);

    assert.equal(createPayload.stop.cityId, createCityId);
    assert.equal(dateOnly(createPayload.stop.arrivalDate), createdDates.arrivalDate);
    assert.equal(dateOnly(createPayload.stop.departureDate), createdDates.departureDate);
    assert.equal(createPayload.stop.description, "User override: thermal pool and easy arrival day.");
    assert.ok(createPayload.stop.position > initialAggregate.trip.stops.length, "new stop should append after existing stops");

    const invalidDates = await expectApiError(`/api/itinerary/trips/${trip.id}/stops`, {
      method: "POST",
      body: JSON.stringify({
        cityId: updateCityId,
        arrivalDate: "2026-04-01",
        departureDate: "2026-04-02",
        description: "This should be outside the owned trip range."
      })
    }, cookie);
    assert.equal(invalidDates.response.status, 400);
    assert.equal(invalidDates.payload.error?.code, "VALIDATION_ERROR");

    const impossibleDates = await expectApiError(`/api/itinerary/trips/${trip.id}/stops`, {
      method: "POST",
      body: JSON.stringify({
        cityId: updateCityId,
        arrivalDate: "2026-04-31",
        departureDate: "2026-05-01",
        description: "This should reject impossible calendar dates."
      })
    }, cookie);
    assert.equal(impossibleDates.response.status, 400);
    assert.equal(impossibleDates.payload.error?.code, "VALIDATION_ERROR");

    const updatedDates = { arrivalDate: "2026-04-16", departureDate: "2026-04-18" };
    const { payload: updatePayload } = await request<{ stop: Stop }>(
      `/api/itinerary/trips/${trip.id}/stops/${createPayload.stop.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          cityId: updateCityId,
          ...updatedDates,
          description: "Edited override: final city notes persisted after refresh."
        })
      },
      cookie
    );

    assert.equal(updatePayload.stop.cityId, updateCityId);
    assert.equal(dateOnly(updatePayload.stop.arrivalDate), updatedDates.arrivalDate);
    assert.equal(dateOnly(updatePayload.stop.departureDate), updatedDates.departureDate);
    assert.equal(updatePayload.stop.description, "Edited override: final city notes persisted after refresh.");

    const { payload: finalAggregate } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    const persisted = finalAggregate.trip.stops.find((stop) => stop.id === createPayload.stop.id);
    assert.ok(persisted, "edited stop should appear in refreshed itinerary aggregate");
    assert.equal(persisted.cityId, updateCityId);
    assert.equal(dateOnly(persisted.arrivalDate), updatedDates.arrivalDate);
    assert.equal(dateOnly(persisted.departureDate), updatedDates.departureDate);
    assert.equal(persisted.description, "Edited override: final city notes persisted after refresh.");
    assert.deepEqual(finalAggregate.trip.stops.map((stop) => stop.position), finalAggregate.trip.stops.map((_, index) => index + 1));

    console.log("03-01 builder smoke passed");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
