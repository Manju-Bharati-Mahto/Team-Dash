import { ArrowRight, CalendarDays, Edit, MapPin, Plus, Save, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../api/client";
import { SurfaceCard } from "../components/SurfaceCard";

type City = { id: string; name: string; country: string; region: string; imageUrl: string | null; imageAlt: string | null };
type Stop = {
  id: string;
  cityId: string;
  position: number;
  arrivalDate: string;
  departureDate: string;
  description: string | null;
  city: City;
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

type StopForm = { cityId: string; arrivalDate: string; departureDate: string; description: string };

type ItineraryBuilderPageProps = {
  tripId: string;
  onNavigate: (path: string) => void;
};

const dayBadgeClasses = ["day-olive", "day-blue", "day-clay", "day-amber", "day-purple"];

function dateInput(value: string) {
  return value.slice(0, 10);
}

function dateRange(startDate: string, endDate: string) {
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${formatter.format(new Date(startDate))} - ${formatter.format(new Date(endDate))}`;
}

function money(value: string | number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function builderErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "We could not load this itinerary. Check your connection and try again.";
}

function emptyStopForm(trip?: ItineraryTrip | null): StopForm {
  return {
    cityId: "",
    arrivalDate: trip ? dateInput(trip.startDate) : "",
    departureDate: trip ? dateInput(trip.endDate) : "",
    description: ""
  };
}

function stopToForm(stop: Stop): StopForm {
  return {
    cityId: stop.cityId,
    arrivalDate: dateInput(stop.arrivalDate),
    departureDate: dateInput(stop.departureDate),
    description: stop.description ?? ""
  };
}

export function ItineraryBuilderPage({ onNavigate, tripId }: ItineraryBuilderPageProps) {
  const [trip, setTrip] = useState<ItineraryTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [addForm, setAddForm] = useState<StopForm>(emptyStopForm());
  const [editingStopId, setEditingStopId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<StopForm | null>(null);

  async function loadItinerary() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ trip: ItineraryTrip }>(`/itinerary/trips/${tripId}`, { method: "GET" });
      setTrip(data.trip);
      setAddForm((current) => current.cityId || current.arrivalDate ? current : emptyStopForm(data.trip));
    } catch (loadError) {
      setError(builderErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadItinerary();
  }, [tripId]);

  const sortedStops = useMemo(() => [...(trip?.stops ?? [])].sort((a, b) => a.position - b.position), [trip]);

  async function handleAddStop(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiRequest<{ stop: Stop }>(`/itinerary/trips/${tripId}/stops`, {
        method: "POST",
        body: {
          cityId: addForm.cityId.trim(),
          arrivalDate: addForm.arrivalDate || undefined,
          departureDate: addForm.departureDate || undefined,
          description: addForm.description
        }
      });
      setAddForm(emptyStopForm(trip));
      await loadItinerary();
    } catch (saveError) {
      setFormError(builderErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleEditStop(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingStopId || !editForm) return;
    setSaving(true);
    setFormError(null);
    try {
      await apiRequest<{ stop: Stop }>(`/itinerary/trips/${tripId}/stops/${editingStopId}`, {
        method: "PATCH",
        body: {
          cityId: editForm.cityId.trim(),
          arrivalDate: editForm.arrivalDate,
          departureDate: editForm.departureDate,
          description: editForm.description
        }
      });
      setEditingStopId(null);
      setEditForm(null);
      await loadItinerary();
    } catch (saveError) {
      setFormError(builderErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="traveler-page itinerary-builder-page"><section className="page-state-grid"><div className="skeleton-card skeleton-wide" /><div className="skeleton-card" /><div className="skeleton-card" /></section></main>;
  }

  if (error || !trip) {
    return <main className="traveler-page itinerary-builder-page"><section className="page-state-panel" role="alert"><h2>Builder paused for a moment</h2><p>{error}</p><button type="button" onClick={() => void loadItinerary()}>Retry</button></section></main>;
  }

  return (
    <main className="traveler-page itinerary-builder-page">
      <section className="builder-hero">
        <div>
          <p className="breadcrumb"><button type="button" onClick={() => onNavigate("/trips")}>My trips</button> / Builder</p>
          <h1>{trip.name}</h1>
          <p>{trip.summary ?? "Add ordered city stops, dates, and planning notes for this trip."}</p>
        </div>
      </section>

      <section className="builder-grid">
        <div className="builder-main-column">
          {sortedStops.length === 0 ? (
            <SurfaceCard className="builder-empty-state"><h2>No stops yet</h2><p>Add your first city stop to start building this trip.</p></SurfaceCard>
          ) : sortedStops.map((stop, index) => {
            const editing = editingStopId === stop.id && editForm;
            return (
              <SurfaceCard className="stop-card" key={stop.id}>
                <div className="stop-card-header">
                  <span className={`day-badge ${dayBadgeClasses[index % dayBadgeClasses.length]}`}>{stop.position}</span>
                  <div>
                    <p className="section-label">Section {stop.position}</p>
                    <h2>{stop.city.name}</h2>
                    <p><MapPin aria-hidden="true" size={16} /> {stop.city.country} · {dateRange(stop.arrivalDate, stop.departureDate)}</p>
                  </div>
                  <button type="button" aria-label={`Edit ${stop.city.name} stop`} onClick={() => { setEditingStopId(stop.id); setEditForm(stopToForm(stop)); }}>
                    <Edit aria-hidden="true" size={16} /> Edit
                  </button>
                </div>
                {editing ? (
                  <form className="stop-form" onSubmit={handleEditStop}>
                    <label>City ID<input value={editForm.cityId} onChange={(event) => setEditForm({ ...editForm, cityId: event.target.value })} /></label>
                    <label>Arrival date<input type="date" value={editForm.arrivalDate} onChange={(event) => setEditForm({ ...editForm, arrivalDate: event.target.value })} /></label>
                    <label>Departure date<input type="date" value={editForm.departureDate} onChange={(event) => setEditForm({ ...editForm, departureDate: event.target.value })} /></label>
                    <label className="full-width">Description<textarea value={editForm.description} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })} /></label>
                    <div className="form-actions"><button type="submit" disabled={saving}><Save aria-hidden="true" size={16} /> Save stop</button><button type="button" onClick={() => { setEditingStopId(null); setEditForm(null); }}><X aria-hidden="true" size={16} /> Cancel</button></div>
                  </form>
                ) : (
                  <p className="stop-description">{stop.description ?? "Add a description to capture plans, arrival notes, or context for this city stop."}</p>
                )}
              </SurfaceCard>
            );
          })}

          <SurfaceCard className="add-stop-panel">
            <h2>Add city stop</h2>
            <p>City search arrives in the next plan; use a visible cityId for this foundation slice.</p>
            <form className="stop-form" onSubmit={handleAddStop}>
              <label>City ID<input required placeholder="city-reykjavik" value={addForm.cityId} onChange={(event) => setAddForm({ ...addForm, cityId: event.target.value })} /></label>
              <label>Arrival date<input type="date" value={addForm.arrivalDate} onChange={(event) => setAddForm({ ...addForm, arrivalDate: event.target.value })} /></label>
              <label>Departure date<input type="date" value={addForm.departureDate} onChange={(event) => setAddForm({ ...addForm, departureDate: event.target.value })} /></label>
              <label className="full-width">Description<textarea value={addForm.description} onChange={(event) => setAddForm({ ...addForm, description: event.target.value })} /></label>
              {formError ? <p className="form-error full-width" role="alert">{formError}</p> : null}
              <button type="submit" disabled={saving}><Plus aria-hidden="true" size={18} /> {saving ? "Saving..." : "Add city stop"}</button>
            </form>
          </SurfaceCard>
        </div>

        <aside className="builder-summary-panel" aria-label="Trip summary">
          <SurfaceCard>
            <h2>Trip summary</h2>
            <p><CalendarDays aria-hidden="true" size={16} /> {dateRange(trip.startDate, trip.endDate)}</p>
            <p>{sortedStops.length} stops · Budget {money(trip.budgetAmount)}</p>
            <ol>{sortedStops.map((stop) => <li key={stop.id}>Section {stop.position}: {stop.city.name}</li>)}</ol>
            <button type="button" onClick={() => onNavigate(`/trips/${trip.id}/itinerary`)}>Preview itinerary <ArrowRight aria-hidden="true" size={16} /></button>
          </SurfaceCard>
        </aside>
      </section>
    </main>
  );
}
