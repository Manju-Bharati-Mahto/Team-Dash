import assert from "node:assert/strict";
import { once } from "node:events";

const port = Number(process.env.SEARCH_CITIES_SMOKE_PORT ?? 4012);
const baseUrl = `http://127.0.0.1:${port}`;
process.env.SESSION_SECRET ??= "03-02-search-cities-smoke-session-secret-000000";

type ApiPayload<T> = { data?: T; error?: { code: string; message: string; details?: unknown } };
type City = {
  id: string;
  name: string;
  country: string;
  region: string;
  costIndex: number;
  popularityScore: number;
  imageUrl: string | null;
  imageAlt: string | null;
};
type Stop = {
  id: string;
  cityId: string;
  position: number;
  arrivalDate: string;
  departureDate: string;
  city: Pick<City, "id" | "name" | "country" | "region" | "imageUrl" | "imageAlt">;
};
type Trip = { id: string; startDate: string; endDate: string };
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

function dateOnly(value: string) {
  return value.slice(0, 10);
}

function assertCityMetadata(city: City) {
  assert.ok(city.id, "city should include id");
  assert.ok(city.name, "city should include name");
  assert.ok(city.country, "city should include country");
  assert.ok(city.region, "city should include region");
  assert.equal(typeof city.costIndex, "number", "city should include numeric costIndex");
  assert.equal(typeof city.popularityScore, "number", "city should include numeric popularityScore");
  assert.ok("imageUrl" in city, "city should include imageUrl metadata");
  assert.ok("imageAlt" in city, "city should include imageAlt metadata");
}

async function main() {
  const { app } = await import("../../apps/api/src/app.js");
  const server = app.listen(port);
  await once(server, "listening");

  try {
    const cookie = await login();

    const { payload: searchPayload } = await request<{ cities: City[] }>("/api/destinations?q=lis", { method: "GET" }, cookie);
    assert.ok(Array.isArray(searchPayload.cities), "city search should return a cities array");
    assert.ok(searchPayload.cities.length > 0, "city search should return seeded matches for lis");
    assert.ok(searchPayload.cities.length <= 12, "city search should be bounded");
    const lisbon = searchPayload.cities.find((city) => city.name === "Lisbon");
    assert.ok(lisbon, "search for lis should include Lisbon from seeded PostgreSQL data");
    assertCityMetadata(lisbon);

    const { payload: countryPayload } = await request<{ cities: City[] }>("/api/destinations?country=Portugal", { method: "GET" }, cookie);
    assert.ok(countryPayload.cities.length > 0, "country filter should return at least one city");
    assert.ok(countryPayload.cities.every((city) => city.country === "Portugal"), "country filter should only return Portugal cities");
    countryPayload.cities.forEach(assertCityMetadata);

    const { payload: regionPayload } = await request<{ cities: City[] }>("/api/destinations?region=Lisbon", { method: "GET" }, cookie);
    assert.ok(regionPayload.cities.length > 0, "region filter should return at least one city");
    assert.ok(regionPayload.cities.every((city) => city.region === "Lisbon"), "region filter should only return Lisbon-region cities");
    regionPayload.cities.forEach(assertCityMetadata);

    const { payload: tripsPayload } = await request<{ trips: Array<Trip & { name: string }> }>("/api/trips", { method: "GET" }, cookie);
    const trip = tripsPayload.trips[0];
    assert.ok(trip?.id, "seed user should have an owned trip");

    const { payload: initialAggregate } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    const selectedCity = lisbon;
    const { payload: createPayload } = await request<{ stop: Stop }>(`/api/itinerary/trips/${trip.id}/stops`, {
      method: "POST",
      body: JSON.stringify({
        cityId: selectedCity.id,
        arrivalDate: "2026-04-15",
        departureDate: "2026-04-17",
        description: `Added from city search smoke: ${selectedCity.name}`
      })
    }, cookie);

    assert.equal(createPayload.stop.cityId, selectedCity.id, "selected cityId should be persisted on new stop");
    assert.equal(createPayload.stop.city.name, selectedCity.name, "created stop should include selected city metadata");
    assert.ok(createPayload.stop.position > initialAggregate.trip.stops.length, "selected city should append as a new persisted stop");

    const { payload: finalAggregate } = await request<Itinerary>(`/api/itinerary/trips/${trip.id}`, { method: "GET" }, cookie);
    const persisted = finalAggregate.trip.stops.find((stop) => stop.id === createPayload.stop.id);
    assert.ok(persisted, "selected city stop should appear in refreshed itinerary aggregate");
    assert.equal(persisted.cityId, selectedCity.id);
    assert.equal(dateOnly(persisted.arrivalDate), "2026-04-15");
    assert.equal(dateOnly(persisted.departureDate), "2026-04-17");

    console.log("03-02 search cities smoke passed");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
