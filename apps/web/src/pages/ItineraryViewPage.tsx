import { ArrowLeft, CalendarDays, Edit, MapPin, Route } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ApiError, apiRequest } from "../api/client";
import { SurfaceCard } from "../components/SurfaceCard";
import { ActivityBlock, type ActivityBlockAssignment } from "../components/itinerary/ActivityBlock";
import { DaySelector } from "../components/itinerary/DaySelector";

type City = {
  id: string;
  name: string;
  country: string;
  region: string;
  imageUrl: string | null;
  imageAlt: string | null;
};

type Stop = {
  id: string;
  position: number;
  arrivalDate: string;
  departureDate: string;
  description: string | null;
  city: City;
  stopActivities: ActivityBlockAssignment[];
};

type ItineraryTrip = {
  id: string;
  name: string;
  destinationName: string | null;
  summary: string | null;
  startDate: string;
  endDate: string;
  budgetAmount: string | number;
  coverImage: string | null;
  stops: Stop[];
};

type ItineraryViewPageProps = {
  tripId: string;
  onNavigate: (path: string) => void;
};

const dayBadgeClasses = ["day-olive", "day-blue", "day-clay", "day-amber", "day-purple"];

function itineraryErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "We could not load this itinerary. Check your connection and try again.";
}

function dateRange(startDate: string, endDate: string) {
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${formatter.format(new Date(startDate))} - ${formatter.format(new Date(endDate))}`;
}

function money(value: string | number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function sortedActivities(stop: Stop) {
  return [...stop.stopActivities].sort((a, b) => {
    if (a.startTime && b.startTime) return a.startTime.localeCompare(b.startTime);
    if (a.startTime) return -1;
    if (b.startTime) return 1;
    return a.activity.name.localeCompare(b.activity.name);
  });
}

export function ItineraryViewPage({ onNavigate, tripId }: ItineraryViewPageProps) {
  const [trip, setTrip] = useState<ItineraryTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"grouped" | "flat">("grouped");
  const [activeDayId, setActiveDayId] = useState("");

  async function loadItinerary() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ trip: ItineraryTrip }>(`/itinerary/trips/${tripId}`, { method: "GET" });
      const stops = [...data.trip.stops].sort((a, b) => a.position - b.position);
      setTrip({ ...data.trip, stops });
      setActiveDayId((current) => current || stops[0]?.id || "");
    } catch (loadError) {
      setError(itineraryErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadItinerary();
  }, [tripId]);

  const days = useMemo(() => (trip?.stops ?? []).map((stop) => ({ id: stop.id, label: `Day ${stop.position}`, cityName: stop.city.name })), [trip]);
  const totalActivityCost = useMemo(() => (trip?.stops ?? []).flatMap((stop) => stop.stopActivities).reduce((sum, assignment) => sum + Number(assignment.activity.estimatedCost || 0), 0), [trip]);

  function handleDaySelect(dayId: string) {
    setActiveDayId(dayId);
    document.getElementById(`day-${dayId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (loading) {
    return <main className="traveler-page itinerary-view-page"><section className="page-state-grid"><div className="skeleton-card skeleton-wide" /><div className="skeleton-card" /><div className="skeleton-card" /></section></main>;
  }

  if (error || !trip) {
    return <main className="traveler-page itinerary-view-page"><section className="page-state-panel" role="alert"><h2>Itinerary paused for a moment</h2><p>{error}</p><button type="button" onClick={() => void loadItinerary()}>Retry</button></section></main>;
  }

  return (
    <main className="traveler-page itinerary-view-page">
      <section className="itinerary-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(245, 241, 234, 0.94), rgba(245, 241, 234, 0.62)), url(${trip.coverImage ?? "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80"})` }}>
        <button className="itinerary-back" type="button" onClick={() => onNavigate("/trips")}><ArrowLeft aria-hidden="true" size={18} /> My trips</button>
        <div>
          <p className="breadcrumb">Itinerary preview</p>
          <h1>{trip.name}</h1>
          <p>{trip.summary ?? `Review the day-wise plan for ${trip.destinationName ?? "this trip"}.`}</p>
          <div className="itinerary-hero-meta">
            <span><CalendarDays aria-hidden="true" size={16} /> {dateRange(trip.startDate, trip.endDate)}</span>
            <span><MapPin aria-hidden="true" size={16} /> {trip.stops.length} destinations</span>
            <span>{money(totalActivityCost)} activity plan</span>
          </div>
        </div>
        <button className="itinerary-edit-button" type="button" onClick={() => onNavigate(`/trips/${trip.id}/build`)}><Edit aria-hidden="true" size={16} /> Edit itinerary</button>
      </section>

      {trip.stops.length === 0 ? (
        <SurfaceCard className="itinerary-empty-state">
          <h2>This itinerary is empty</h2>
          <p>Go back to the builder to add stops and activities.</p>
          <button type="button" onClick={() => onNavigate(`/trips/${trip.id}/build`)}>Back to builder</button>
        </SurfaceCard>
      ) : (
        <>
          <DaySelector activeDayId={activeDayId || trip.stops[0].id} days={days} mode={mode} onDaySelect={handleDaySelect} onModeChange={setMode} />
          <section className={mode === "flat" ? "itinerary-flat-list" : "itinerary-timeline"} aria-label="Read-only itinerary timeline">
            {trip.stops.map((stop, index) => {
              const activities = sortedActivities(stop);
              return (
                <SurfaceCard className="itinerary-day-card" id={`day-${stop.id}`} key={stop.id}>
                  <header className="itinerary-city-header">
                    <span className={`day-badge ${dayBadgeClasses[index % dayBadgeClasses.length]}`}>{stop.position}</span>
                    <div>
                      <p>{`Day ${stop.position}`}</p>
                      <h2>Visit to {stop.city.name}</h2>
                      <span>{stop.city.country} · {stop.city.region} · {dateRange(stop.arrivalDate, stop.departureDate)}</span>
                    </div>
                    {index > 0 ? <Route aria-hidden="true" size={22} /> : null}
                  </header>
                  {stop.description ? <p className="itinerary-stop-copy">{stop.description}</p> : null}
                  <div className="activity-block-list">
                    {activities.length > 0 ? activities.map((assignment) => <ActivityBlock assignment={assignment} key={assignment.id} />) : <p className="itinerary-no-activities">No activities assigned yet. Add activities in the builder to fill this day.</p>}
                  </div>
                </SurfaceCard>
              );
            })}
          </section>
        </>
      )}
    </main>
  );
}
