import { ArrowLeft, Clock, DollarSign, MapPin, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "../api/client";
import { SurfaceCard } from "../components/SurfaceCard";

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

type SearchPageProps = {
  onNavigate: (path: string) => void;
};

const activityCategories = ["", "CULTURE", "FOOD", "NATURE", "ADVENTURE", "SHOPPING", "WELLNESS", "NIGHTLIFE", "TRANSIT"];

function searchErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "We could not load results. Adjust your filters or try again.";
}

function money(value: string | number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function durationLabel(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
}

export function SearchPage({ onNavigate }: SearchPageProps) {
  const [activeTab, setActiveTab] = useState<"cities" | "activities">("cities");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [category, setCategory] = useState("");
  const [cityId, setCityId] = useState("");
  const [minCost, setMinCost] = useState("");
  const [maxCost, setMaxCost] = useState("");
  const [minDuration, setMinDuration] = useState("");
  const [maxDuration, setMaxDuration] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    const timeout = window.setTimeout(() => {
      setLoading(true);
      setError(null);

      if (activeTab === "cities") {
        const params = new URLSearchParams({ limit: "12" });
        if (query.trim()) params.set("q", query.trim());
        if (country.trim()) params.set("country", country.trim());
        if (region.trim()) params.set("region", region.trim());
        const cityRequest = { endpoint: `/destinations?${params.toString()}`, country, region };
        apiRequest<{ cities: City[] }>(cityRequest.endpoint, { method: "GET" })
          .then((data) => {
            if (!ignore) setCities(data.cities);
          })
          .catch((loadError) => {
            if (!ignore) setError(searchErrorMessage(loadError));
          })
          .finally(() => {
            if (!ignore) setLoading(false);
          });
        return;
      }

      const params = new URLSearchParams({ limit: "12" });
      if (query.trim()) params.set("q", query.trim());
      if (category) params.set("category", category);
      if (cityId.trim()) params.set("cityId", cityId.trim());
      if (minCost.trim()) params.set("minCost", minCost.trim());
      if (maxCost.trim()) params.set("maxCost", maxCost.trim());
      if (minDuration.trim()) params.set("minDuration", minDuration.trim());
      if (maxDuration.trim()) params.set("maxDuration", maxDuration.trim());
      const activityRequest = { endpoint: `/activities?${params.toString()}`, category, minCost, maxCost };
      apiRequest<{ activities: Activity[] }>(activityRequest.endpoint, { method: "GET" })
        .then((data) => {
          if (!ignore) setActivities(data.activities);
        })
        .catch((loadError) => {
          if (!ignore) setError(searchErrorMessage(loadError));
        })
        .finally(() => {
          if (!ignore) setLoading(false);
        });
    }, 300);

    return () => {
      ignore = true;
      window.clearTimeout(timeout);
    };
  }, [activeTab, query, country, region, category, cityId, minCost, maxCost, minDuration, maxDuration]);

  return (
    <main className="traveler-page search-page">
      <section className="search-hero">
        <button className="search-back" type="button" onClick={() => onNavigate("/dashboard")}><ArrowLeft aria-hidden="true" size={18} /> Dashboard</button>
        <div>
          <p className="breadcrumb">Explore Traveloop</p>
          <h1>Find cities and activities</h1>
          <p>Search seeded travel data, compare practical metadata, and bring discoveries back into a trip builder when you are ready.</p>
        </div>
      </section>

      <SurfaceCard className="search-control-panel">
        <div className="search-tabs" role="tablist" aria-label="Search categories">
          <button className={activeTab === "cities" ? "active" : ""} type="button" role="tab" aria-selected={activeTab === "cities"} onClick={() => setActiveTab("cities")}>Cities</button>
          <button className={activeTab === "activities" ? "active" : ""} type="button" role="tab" aria-selected={activeTab === "activities"} onClick={() => setActiveTab("activities")}>Activities</button>
        </div>
        <label className="global-search-field">
          <span>{activeTab === "cities" ? "Search cities" : "Search activities"}</span>
          <div>
            <Search aria-hidden="true" size={18} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={activeTab === "cities" ? "Search cities or countries..." : "Search activities, food, culture, or places..."} />
            {query ? <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X aria-hidden="true" size={16} /></button> : null}
          </div>
        </label>
        {activeTab === "cities" ? (
          <div className="search-filter-grid">
            <label>Country<input value={country} onChange={(event) => setCountry(event.target.value)} placeholder="Portugal" /></label>
            <label>Region<input value={region} onChange={(event) => setRegion(event.target.value)} placeholder="Lisbon" /></label>
          </div>
        ) : (
          <div className="search-filter-grid activity-filters">
            <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}>{activityCategories.map((value) => <option key={value || "all"} value={value}>{value || "All categories"}</option>)}</select></label>
            <label>City ID<input value={cityId} onChange={(event) => setCityId(event.target.value)} placeholder="city-lisbon" /></label>
            <label>Min cost<input type="number" min="0" value={minCost} onChange={(event) => setMinCost(event.target.value)} placeholder="10" /></label>
            <label>Max cost<input type="number" min="0" value={maxCost} onChange={(event) => setMaxCost(event.target.value)} placeholder="80" /></label>
            <label>Min duration<input type="number" min="0" value={minDuration} onChange={(event) => setMinDuration(event.target.value)} placeholder="60" /></label>
            <label>Max duration<input type="number" min="0" value={maxDuration} onChange={(event) => setMaxDuration(event.target.value)} placeholder="180" /></label>
          </div>
        )}
      </SurfaceCard>

      {error ? <section className="page-state-panel" role="alert"><h2>Search paused for a moment</h2><p>{error}</p></section> : null}
      {loading ? <section className="page-state-grid"><div className="skeleton-card" /><div className="skeleton-card" /><div className="skeleton-card" /></section> : null}

      {!loading && activeTab === "cities" ? (
        <section className="search-result-grid" aria-label="City search results">
          {cities.length > 0 ? cities.map((city) => (
            <article className="search-city-card" key={city.id}>
              <div className="search-card-image">{city.imageUrl ? <img src={city.imageUrl} alt={city.imageAlt ?? ""} /> : <MapPin size={28} />}</div>
              <div>
                <h2>{city.name}</h2>
                <p>{city.country} · {city.region}</p>
                <div className="search-metadata-row"><span>Cost index {city.costIndex}</span><span>Popularity {city.popularityScore}</span></div>
                <p className="search-context-note">Open a trip builder to add this city as a stop.</p>
              </div>
            </article>
          )) : <p className="section-empty">No matching cities or activities. Try adjusting your filters or search terms.</p>}
        </section>
      ) : null}

      {!loading && activeTab === "activities" ? (
        <section className="search-activity-list" aria-label="Activity search results">
          {activities.length > 0 ? activities.map((activity) => (
            <article className="search-activity-card" key={activity.id}>
              <div className="activity-thumb" aria-hidden="true">{activity.imageUrl ? <img src={activity.imageUrl} alt="" /> : <Clock size={24} />}</div>
              <div>
                <p className="activity-category">{activity.category.toLowerCase()}</p>
                <h2>{activity.name}</h2>
                <p>{activity.description}</p>
                <div className="activity-meta-row">
                  <span><MapPin aria-hidden="true" size={16} /> {activity.city.name}, {activity.city.country}</span>
                  <span><Clock aria-hidden="true" size={16} /> {durationLabel(activity.durationMinutes)}</span>
                  <span><DollarSign aria-hidden="true" size={16} /> {money(activity.estimatedCost)}</span>
                </div>
                <p className="search-context-note">Choose a stop in the itinerary builder to add this activity.</p>
              </div>
            </article>
          )) : <p className="section-empty">No matching cities or activities. Try adjusting your filters or search terms.</p>}
        </section>
      ) : null}
    </main>
  );
}
