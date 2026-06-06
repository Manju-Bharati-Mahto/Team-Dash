import { ArrowRight, CalendarDays, MapPin, Plus, Save, Search, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../api/client";
import { SurfaceCard } from "../components/SurfaceCard";
import { ActivityBlock, type ActivityBlockAssignment } from "../components/itinerary/ActivityBlock";
import { InlineActivityPicker } from "../components/itinerary/InlineActivityPicker";
import { StopCard } from "../components/itinerary/StopCard";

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

type StopForm = { cityId: string; arrivalDate: string; departureDate: string; description: string };

type ItineraryBuilderPageProps = {
  tripId: string;
  onNavigate: (path: string) => void;
};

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
  const [cityQuery, setCityQuery] = useState("");
  const [cityCountry, setCityCountry] = useState("");
  const [cityRegion, setCityRegion] = useState("");
  const [cityResults, setCityResults] = useState<City[]>([]);
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [citySearchLoading, setCitySearchLoading] = useState(false);
  const [citySearchError, setCitySearchError] = useState<string | null>(null);
  const [reorderingStopId, setReorderingStopId] = useState<string | null>(null);
  const [deletingStopId, setDeletingStopId] = useState<string | null>(null);
  const [removingAssignmentId, setRemovingAssignmentId] = useState<string | null>(null);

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

  useEffect(() => {
    let ignore = false;
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (cityQuery.trim()) params.set("q", cityQuery.trim());
      if (cityCountry.trim()) params.set("country", cityCountry.trim());
      if (cityRegion.trim()) params.set("region", cityRegion.trim());
      params.set("limit", "12");

      setCitySearchLoading(true);
      setCitySearchError(null);
      apiRequest<{ cities: City[] }>(`/destinations?${params.toString()}`, { method: "GET" })
        .then((data) => {
          if (!ignore) setCityResults(data.cities);
        })
        .catch((searchError) => {
          if (!ignore) setCitySearchError(builderErrorMessage(searchError));
        })
        .finally(() => {
          if (!ignore) setCitySearchLoading(false);
        });
    }, 300);

    return () => {
      ignore = true;
      window.clearTimeout(timeout);
    };
  }, [cityQuery, cityCountry, cityRegion]);

  const sortedStops = useMemo(() => [...(trip?.stops ?? [])].sort((a, b) => a.position - b.position), [trip]);

  async function handleAddStop(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCity) {
      setFormError("Choose a city from search before adding a stop.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const cityId = selectedCity.id;
      await apiRequest<{ stop: Stop }>(`/itinerary/trips/${tripId}/stops`, {
        body: {
          cityId,
          arrivalDate: addForm.arrivalDate || undefined,
          departureDate: addForm.departureDate || undefined,
          description: addForm.description
        },
        method: "POST"
      });
      setAddForm(emptyStopForm(trip));
      setSelectedCity(null);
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

  async function handleMoveStop(stop: Stop, direction: "up" | "down") {
    setReorderingStopId(stop.id);
    setFormError(null);
    try {
      const data = await apiRequest<{ stop: Stop; stops: Stop[] }>(`/itinerary/trips/${tripId}/stops/${stop.id}/reorder`, {
        method: "PATCH",
        body: { direction }
      });
      setTrip((current) => current ? { ...current, stops: data.stops } : current);
    } catch (moveError) {
      setFormError(builderErrorMessage(moveError));
      await loadItinerary();
    } finally {
      setReorderingStopId(null);
    }
  }

  async function handleDeleteStop(stop: Stop) {
    const confirmed = window.confirm(`Delete stop: Remove ${stop.city.name} and all its activities from this trip?`);
    if (!confirmed) return;

    setDeletingStopId(stop.id);
    setFormError(null);
    try {
      const data = await apiRequest<{ ok: true; stops: Stop[] }>(`/itinerary/trips/${tripId}/stops/${stop.id}`, { method: "DELETE" });
      setTrip((current) => current ? { ...current, stops: data.stops } : current);
      if (editingStopId === stop.id) {
        setEditingStopId(null);
        setEditForm(null);
      }
    } catch (deleteError) {
      setFormError(builderErrorMessage(deleteError));
      await loadItinerary();
    } finally {
      setDeletingStopId(null);
    }
  }

  async function handleRemoveActivity(stop: Stop, assignment: ActivityBlockAssignment) {
    const confirmed = window.confirm(`Remove activity: Remove ${assignment.activity.name} from this stop?`);
    if (!confirmed) return;

    setRemovingAssignmentId(assignment.id);
    setFormError(null);
    try {
      await apiRequest<{ ok: true }>(`/itinerary/trips/${tripId}/stops/${stop.id}/activities/${assignment.id}`, { method: "DELETE" });
      await loadItinerary();
    } catch (removeError) {
      setFormError(builderErrorMessage(removeError));
    } finally {
      setRemovingAssignmentId(null);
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
              <StopCard
                index={index}
                isDeleting={deletingStopId === stop.id}
                isFirst={index === 0}
                isLast={index === sortedStops.length - 1}
                isReordering={reorderingStopId === stop.id}
                key={stop.id}
                onDelete={(selectedStop) => void handleDeleteStop(selectedStop as Stop)}
                onEdit={(selectedStop) => { setEditingStopId(selectedStop.id); setEditForm(stopToForm(selectedStop as Stop)); }}
                onMove={(selectedStop, direction) => void handleMoveStop(selectedStop as Stop, direction)}
                stop={stop}
              >
                {editing ? (
                  <form className="stop-form" onSubmit={handleEditStop}>
                    <label>City ID<input value={editForm.cityId} onChange={(event) => setEditForm({ ...editForm, cityId: event.target.value })} /></label>
                    <label>Arrival date<input type="date" value={editForm.arrivalDate} onChange={(event) => setEditForm({ ...editForm, arrivalDate: event.target.value })} /></label>
                    <label>Departure date<input type="date" value={editForm.departureDate} onChange={(event) => setEditForm({ ...editForm, departureDate: event.target.value })} /></label>
                    <label className="full-width">Description<textarea value={editForm.description} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })} /></label>
                    <div className="form-actions"><button type="submit" disabled={saving}><Save aria-hidden="true" size={16} /> Save stop</button><button type="button" onClick={() => { setEditingStopId(null); setEditForm(null); }}><X aria-hidden="true" size={16} /> Cancel</button></div>
                  </form>
                ) : (
                  <>
                    <p className="stop-description">{stop.description ?? "Add a description to capture plans, arrival notes, or context for this city stop."}</p>
                    <div className="activity-block-list">
                      {stop.stopActivities.length > 0 ? stop.stopActivities.map((assignment) => (
                        <ActivityBlock
                          assignment={assignment}
                          isRemoving={removingAssignmentId === assignment.id}
                          key={assignment.id}
                          onRemove={(selectedAssignment) => void handleRemoveActivity(stop, selectedAssignment)}
                        />
                      )) : <p className="itinerary-no-activities">No activities assigned yet. Add one from this stop's city search.</p>}
                    </div>
                    <InlineActivityPicker cityId={stop.cityId} cityName={stop.city.name} onAssigned={loadItinerary} stopId={stop.id} tripId={tripId} />
                  </>
                )}
              </StopCard>
            );
          })}

          <SurfaceCard className="add-stop-panel">
            <h2>Add city stop</h2>
            <p>Search seeded cities, compare cost and popularity, then add the selected city to this trip.</p>
            <div className="city-picker" aria-label="City search">
              <label className="city-search-field">
                <span>Search cities or countries</span>
                <div>
                  <Search aria-hidden="true" size={18} />
                  <input value={cityQuery} onChange={(event) => setCityQuery(event.target.value)} placeholder="Search cities or countries..." />
                  {cityQuery ? <button type="button" onClick={() => setCityQuery("")} aria-label="Clear city search"><X aria-hidden="true" size={16} /></button> : null}
                </div>
              </label>
              <div className="city-filter-row">
                <label>Country<input value={cityCountry} onChange={(event) => setCityCountry(event.target.value)} placeholder="Portugal" /></label>
                <label>Region<input value={cityRegion} onChange={(event) => setCityRegion(event.target.value)} placeholder="Lisbon" /></label>
              </div>
              {citySearchError ? <p className="form-error" role="alert">{citySearchError}</p> : null}
              {citySearchLoading ? <p className="city-picker-status">Loading city matches...</p> : null}
              {!citySearchLoading && cityResults.length === 0 ? <p className="city-picker-status">No matching cities. Try adjusting your filters or search terms.</p> : null}
              <div className="city-result-grid">
                {cityResults.map((city) => (
                  <button
                    className={`city-result-card${selectedCity?.id === city.id ? " selected" : ""}`}
                    key={city.id}
                    type="button"
                    onClick={() => { setSelectedCity(city); setAddForm((current) => ({ ...current, cityId: city.id })); }}
                  >
                    <span className="city-result-image" aria-hidden="true">{city.imageUrl ? <img src={city.imageUrl} alt="" /> : <MapPin size={22} />}</span>
                    <span className="city-result-body">
                      <strong>{city.name}</strong>
                      <span>{city.country} · {city.region}</span>
                      <span>Cost index {city.costIndex} · Popularity {city.popularityScore}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <form className="stop-form" onSubmit={handleAddStop}>
              <div className="selected-city-summary">
                <span>Selected city</span>
                <strong>{selectedCity ? `${selectedCity.name}, ${selectedCity.country}` : "Choose a city from search"}</strong>
                {selectedCity ? <small>Cost index {selectedCity.costIndex} · Popularity {selectedCity.popularityScore}</small> : null}
              </div>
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
