import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Layers3,
  MapPin,
  MoreVertical,
  Plus,
  Search,
  SlidersHorizontal
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ApiError, apiRequest } from "../api/client";
import type { CurrentUser } from "../auth/AuthContext";

type Destination = {
  id: string;
  name: string;
  country: string;
  region: string | null;
  costIndex: number;
  popularityScore: number;
  imageUrl: string | null;
  imageAlt: string | null;
};

type TripCard = {
  id: string;
  name: string;
  destinationName: string | null;
  summary: string | null;
  status: "DRAFT" | "PLANNED" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
  startDate: string;
  endDate: string;
  budgetAmount: string | number;
  coverImage: string | null;
  _count?: {
    stops: number;
    expenses: number;
  };
};

type DashboardResponse = {
  recentTrips: TripCard[];
  recommendedDestinations: Destination[];
  budgetHighlights: {
    totalBudget: string | number;
    totalSpent: string | number;
    remainingBudget: string | number;
    tripCount: number;
  };
};

type DashboardPageProps = {
  user: CurrentUser;
  onNavigate: (path: "/trips/new" | "/trips") => void;
};

const fallbackHero =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1800&q=80";

const fallbackImages = [
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1537953773345-d172ccf13cf1?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1527004013197-933c4bb611b3?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=900&q=80"
];

function money(value: string | number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function dateRange(startDate: string, endDate: string) {
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${formatter.format(new Date(startDate))} - ${formatter.format(new Date(endDate))}`;
}

function statusLabel(status: TripCard["status"]) {
  if (status === "ACTIVE") return "Ongoing";
  if (status === "PLANNED") return "Upcoming";
  if (status === "DRAFT") return "Saved";
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function dashboardErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "We could not load your Traveloop dashboard. Please try again.";
}

export function DashboardPage({ onNavigate, user }: DashboardPageProps) {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setError(null);

    try {
      const data = await apiRequest<DashboardResponse>("/trips/dashboard", { method: "GET" });
      setDashboard(data);
    } catch (loadError) {
      setError(dashboardErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  const displayName = useMemo(() => user.displayName.split(" ")[0] || user.displayName, [user.displayName]);
  const recommendations = dashboard?.recommendedDestinations ?? [];
  const recentTrips = dashboard?.recentTrips ?? [];
  const budgetHighlights = dashboard?.budgetHighlights;

  return (
    <main className="traveler-page dashboard-page">
      <section className="dashboard-hero" style={{ backgroundImage: `url(${fallbackHero})` }}>
        <div>
          <p className="page-greeting">Welcome back, {displayName}</p>
          <h1>
            Every journey inspires a new <em>adventure</em>.
          </h1>
          <p>Explore breathtaking places and shape your next escape from your own Traveloop workspace.</p>
        </div>
      </section>

      <section className="traveler-toolbar" aria-label="Dashboard tools">
        <label className="search-control">
          <Search aria-hidden="true" size={22} />
          <input placeholder="Search destinations, activities or places..." />
        </label>
        <button className="toolbar-button" type="button">
          <Layers3 aria-hidden="true" size={20} />
          Group by
          <ChevronDown aria-hidden="true" size={16} />
        </button>
        <button className="toolbar-button" type="button">
          <SlidersHorizontal aria-hidden="true" size={20} />
          Filter
        </button>
        <button className="toolbar-button" type="button">
          Sort by
          <ChevronDown aria-hidden="true" size={16} />
        </button>
      </section>

      {loading ? (
        <section className="page-state-grid" aria-label="Loading dashboard">
          <div className="skeleton-card skeleton-wide" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </section>
      ) : error ? (
        <section className="page-state-panel" role="alert">
          <h2>Dashboard paused for a moment</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void loadDashboard()}>
            Retry
          </button>
        </section>
      ) : (
        <>
          <section className="section-block" aria-labelledby="regional-title">
            <div className="section-heading-row">
              <h2 id="regional-title">Top Regional Selections</h2>
              <button className="text-action" type="button">
                View all <ArrowRight aria-hidden="true" size={16} />
              </button>
            </div>
            <div className="destination-card-grid">
              {recommendations.map((destination, index) => (
                <article className="destination-card" key={destination.id}>
                  <img
                    alt={destination.imageAlt ?? `${destination.name}, ${destination.country}`}
                    src={destination.imageUrl ?? fallbackImages[index % fallbackImages.length]}
                  />
                  <span className="destination-badge">
                    <MapPin aria-hidden="true" size={22} />
                  </span>
                  <div>
                    <h3>{destination.name}</h3>
                    <p>{destination.country}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="budget-strip" aria-label="Budget highlights">
            <div>
              <span>Total planned budget</span>
              <strong>{money(budgetHighlights?.totalBudget ?? 0)}</strong>
            </div>
            <div>
              <span>Recorded spend</span>
              <strong>{money(budgetHighlights?.totalSpent ?? 0)}</strong>
            </div>
            <div>
              <span>Remaining</span>
              <strong>{money(budgetHighlights?.remainingBudget ?? 0)}</strong>
            </div>
            <div>
              <span>Owned trips</span>
              <strong>{budgetHighlights?.tripCount ?? 0}</strong>
            </div>
          </section>

          <section className="section-block" aria-labelledby="previous-title">
            <div className="section-heading-row">
              <h2 id="previous-title">Previous Trips</h2>
              <button className="text-action" type="button" onClick={() => onNavigate("/trips")}>
                See all trips <ArrowRight aria-hidden="true" size={16} />
              </button>
            </div>

            {recentTrips.length === 0 ? (
              <div className="page-state-panel compact-state">
                <h2>Your first Traveloop trip starts here</h2>
                <p>Create a trip to see recent plans, budgets, and destination ideas in this space.</p>
                <button type="button" onClick={() => onNavigate("/trips/new")}>
                  Plan a trip
                </button>
              </div>
            ) : (
              <div className="trip-card-grid">
                {recentTrips.map((trip, index) => (
                  <article className="trip-card dashboard-trip-card" key={trip.id}>
                    <div className="trip-image-wrap">
                      <img
                        alt={trip.destinationName ?? trip.name}
                        src={trip.coverImage ?? fallbackImages[index % fallbackImages.length]}
                      />
                      <span className={`status-badge status-${trip.status.toLowerCase()}`}>
                        {statusLabel(trip.status)}
                      </span>
                    </div>
                    <div className="trip-card-body">
                      <div>
                        <h3>{trip.name}</h3>
                        <p>{dateRange(trip.startDate, trip.endDate)}</p>
                      </div>
                      <p className="trip-meta">
                        <MapPin aria-hidden="true" size={16} />
                        {trip.destinationName ?? "Destination to be chosen"}
                      </p>
                      <div className="trip-card-footer">
                        <span>
                          <CalendarDays aria-hidden="true" size={16} />
                          {trip._count?.stops ?? 0} stops
                        </span>
                        <button className="menu-button" type="button" aria-label={`Actions for ${trip.name}`}>
                          <MoreVertical aria-hidden="true" size={18} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <button className="floating-plan-button" type="button" onClick={() => onNavigate("/trips/new")}>
        <Plus aria-hidden="true" size={22} />
        Plan a trip
      </button>
    </main>
  );
}
