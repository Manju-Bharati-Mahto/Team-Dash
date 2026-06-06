import assert from "node:assert/strict";
import { once } from "node:events";

const port = Number(process.env.GLOBAL_SEARCH_SMOKE_PORT ?? 4015);
const baseUrl = `http://127.0.0.1:${port}`;
process.env.SESSION_SECRET ??= "03-05-global-search-smoke-session-secret-000000";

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
type Activity = {
  id: string;
  cityId: string;
  name: string;
  category: string;
  estimatedCost: string | number;
  durationMinutes: number;
  description: string;
  imageUrl: string | null;
  city: { id: string; name: string; country: string };
};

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

async function expectRejected(path: string, cookie: string, expectedMessage: RegExp) {
  const response = await fetch(`${baseUrl}${path}`, { method: "GET", headers: { cookie } });
  const payload = (await response.json()) as ApiPayload<unknown>;
  assert.ok(!response.ok, `${path} should reject invalid filters`);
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

function assertCityMetadata(city: City) {
  assert.ok(city.id);
  assert.ok(city.name);
  assert.ok(city.country);
  assert.ok(city.region);
  assert.equal(typeof city.costIndex, "number", "city should include costIndex");
  assert.equal(typeof city.popularityScore, "number", "city should include popularityScore");
}

function assertActivityMetadata(activity: Activity) {
  assert.ok(activity.id);
  assert.ok(activity.cityId);
  assert.ok(activity.name);
  assert.ok(activity.category);
  assert.ok("estimatedCost" in activity);
  assert.equal(typeof activity.durationMinutes, "number", "activity should include durationMinutes");
  assert.ok(activity.city?.name, "activity should include city metadata");
}

async function main() {
  const { app } = await import("../../apps/api/src/app.js");
  const server = app.listen(port);
  await once(server, "listening");

  try {
    const cookie = await login();

    const { payload: cityPayload } = await request<{ cities: City[] }>("/api/destinations?q=lis&country=Portugal&region=Lisbon", { method: "GET" }, cookie);
    assert.ok(cityPayload.cities.length > 0, "city search should return filtered matches");
    assert.ok(cityPayload.cities.length <= 12, "city search should be bounded");
    assert.ok(cityPayload.cities.every((city) => city.country === "Portugal" && city.region === "Lisbon"), "city country and region filters should apply");
    cityPayload.cities.forEach(assertCityMetadata);

    const { payload: activityPayload } = await request<{ activities: Activity[] }>("/api/activities?q=photo&category=CULTURE&minCost=10&maxCost=30&minDuration=60&maxDuration=180&cityId=city-lisbon", { method: "GET" }, cookie);
    assert.ok(activityPayload.activities.length > 0, "activity search should return filtered matches");
    assert.ok(activityPayload.activities.length <= 12, "activity search should be bounded");
    assert.ok(activityPayload.activities.every((activity) => activity.cityId === "city-lisbon"), "cityId filter should apply");
    assert.ok(activityPayload.activities.every((activity) => activity.category === "CULTURE"), "category filter should apply");
    assert.ok(activityPayload.activities.every((activity) => Number(activity.estimatedCost) >= 10 && Number(activity.estimatedCost) <= 30), "cost range should apply");
    assert.ok(activityPayload.activities.every((activity) => activity.durationMinutes >= 60 && activity.durationMinutes <= 180), "duration range should apply");
    activityPayload.activities.forEach(assertActivityMetadata);

    await expectRejected("/api/activities?minCost=80&maxCost=10", cookie, /max cost|cost range/i);
    await expectRejected("/api/activities?minDuration=240&maxDuration=30", cookie, /max duration|duration range/i);

    console.log("03-05 global search smoke passed");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
