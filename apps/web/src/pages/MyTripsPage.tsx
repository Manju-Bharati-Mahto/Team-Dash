import {
  CalendarDays,
  ChevronDown,
  Eye,
  Layers3,
  MapPin,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Users,
  X
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../api/client";

type TripStatus = "DRAFT" | "PLANNED" | "ACTIVE" | "COMPLETED" | "ARCHIVED";

type TripCard = {
  id: string;
  name: string;
  destinationName: string | null;
  summary: string | null;
  status: TripStatus;
  startDate: string;
  endDate: string;
  budgetAmount: string | number;
  coverImage: string | null;
  _count?: {
    stops: number;
    expenses: number;
  };
};

type MyTripsPageProps = {
  onNavigate: (path: string) => void;
};

type EditForm = {
  name: string;
  destinationName: string;
  startDate: string;
  endDate: string;
  summary: string;
  budgetAmount: string;
  coverImage: string;
  status: TripStatus;
};

type EditErrors = Partial<Record<keyof EditForm | "form", string>>;

const fallbackImages = [
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1537953773345-d172ccf13cf1?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1527004013197-933c4bb611b3?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=1000&q=80"
];

function dateInput(value: string) {
  return value.slice(0, 10);
}

function dateRange(startDate: string, endDate: string) {
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${formatter.format(new Date(startDate))} - ${formatter.format(new Date(endDate))}`;
}

function statusLabel(status: TripStatus) {
  if (status === "ACTIVE") return "Ongoing";
  if (status === "PLANNED") return "Upcoming";
  if (status === "DRAFT") return "Saved";
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function money(value: string | number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function optionalText(value: string) {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function validUrl(value: string) {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function myTripsErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "We could not load your trips. Please try again.";
}

function toEditForm(trip: TripCard): EditForm {
  return {
    name: trip.name,
    destinationName: trip.destinationName ?? "",
    startDate: dateInput(trip.startDate),
    endDate: dateInput(trip.endDate),
    summary: trip.summary ?? "",
    budgetAmount: trip.budgetAmount ? String(trip.budgetAmount) : "",
    coverImage: trip.coverImage ?? "",
    status: trip.status
  };
}

export function MyTripsPage({ onNavigate }: MyTripsPageProps) {
  const [trips, setTrips] = useState<TripCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TripStatus>("ALL");
  const [sortBy, setSortBy] = useState<"updatedAt" | "startDate" | "name">("updatedAt");
  const [viewTrip, setViewTrip] = useState<TripCard | null>(null);
  const [editingTrip, setEditingTrip] = useState<TripCard | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [editErrors, setEditErrors] = useState<EditErrors>({});
  const [saving, setSaving] = useState(false);
  const [deleteTrip, setDeleteTrip] = useState<TripCard | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadTrips() {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      params.set("sort", sortBy);
      const data = await apiRequest<{ trips: TripCard[] }>(`/trips?${params.toString()}`, { method: "GET" });
      setTrips(data.trips);
    } catch (loadError) {
      setError(myTripsErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTrips();
  }, [query, sortBy, statusFilter]);

  const groupedTrips = useMemo(() => {
    const now = new Date();
    return trips.reduce(
      (groups, trip) => {
        const startsFuture = new Date(trip.startDate).getTime() > now.getTime();

        if (trip.status === "ACTIVE") {
          groups.ongoing.push(trip);
        } else if (trip.status === "COMPLETED") {
          groups.completed.push(trip);
        } else if (trip.status === "DRAFT" || trip.status === "PLANNED" || startsFuture) {
          groups.upcoming.push(trip);
        } else {
          groups.completed.push(trip);
        }

        return groups;
      },
      { ongoing: [] as TripCard[], upcoming: [] as TripCard[], completed: [] as TripCard[] }
    );
  }, [trips]);

  function openEdit(trip: TripCard) {
    setEditingTrip(trip);
    setEditForm(toEditForm(trip));
    setEditErrors({});
  }

  function validateEdit(form: EditForm) {
    const nextErrors: EditErrors = {};

    if (!form.name.trim()) nextErrors.name = "Give this trip a name.";
    if (!form.destinationName.trim()) nextErrors.destinationName = "Add the main destination.";
    if (!form.startDate) nextErrors.startDate = "Choose a start date.";
    if (!form.endDate) nextErrors.endDate = "Choose an end date.";
    if (form.startDate && form.endDate && new Date(form.endDate).getTime() < new Date(form.startDate).getTime()) {
      nextErrors.endDate = "End date must be on or after start date.";
    }
    if (form.budgetAmount.trim() && Number(form.budgetAmount) < 0) {
      nextErrors.budgetAmount = "Budget must be zero or more.";
    }
    if (form.coverImage.trim() && !validUrl(form.coverImage.trim())) {
      nextErrors.coverImage = "Use a full image URL, including https://.";
    }

    setEditErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingTrip || !editForm || !validateEdit(editForm)) return;

    setSaving(true);
    setEditErrors({});

    try {
      await apiRequest<{ trip: TripCard }>(`/trips/${editingTrip.id}`, {
        method: "PATCH",
        body: {
          name: editForm.name.trim(),
          destinationName: editForm.destinationName.trim(),
          startDate: editForm.startDate,
          endDate: editForm.endDate,
          summary: optionalText(editForm.summary),
          budgetAmount: editForm.budgetAmount.trim() ? Number(editForm.budgetAmount) : undefined,
          coverImage: optionalText(editForm.coverImage),
          status: editForm.status
        }
      });
      setEditingTrip(null);
      setEditForm(null);
      await loadTrips();
    } catch (saveError) {
      setEditErrors({ form: myTripsErrorMessage(saveError) });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTrip) return;

    setDeleting(true);
    try {
      await apiRequest<{ ok: boolean }>(`/trips/${deleteTrip.id}`, { method: "DELETE" });
      setDeleteTrip(null);
      await loadTrips();
    } catch (deleteError) {
      setError(myTripsErrorMessage(deleteError));
    } finally {
      setDeleting(false);
    }
  }

  function renderTripCard(trip: TripCard, index: number, size: "feature" | "medium" | "compact") {
    return (
      <article className={`owned-trip-card ${size}`} key={trip.id}>
        <div className="owned-trip-image">
          <img alt={trip.destinationName ?? trip.name} src={trip.coverImage ?? fallbackImages[index % fallbackImages.length]} />
          <span className={`status-badge status-${trip.status.toLowerCase()}`}>{statusLabel(trip.status)}</span>
        </div>
        <div className="owned-trip-body">
          <div className="owned-trip-title-row">
            <div>
              <h3>{trip.name}</h3>
              <p>
                <MapPin aria-hidden="true" size={16} />
                {trip.destinationName ?? "Destination to be chosen"}
              </p>
            </div>
            <button className="menu-button" type="button" aria-label={`More actions for ${trip.name}`}>
              <MoreVertical aria-hidden="true" size={18} />
            </button>
          </div>
          <p className="owned-trip-summary">
            {trip.summary ?? "A saved Traveloop plan ready for more details."}
          </p>
          <div className="owned-trip-meta">
            <span>
              <CalendarDays aria-hidden="true" size={16} />
              {dateRange(trip.startDate, trip.endDate)}
            </span>
            <span>
              <Users aria-hidden="true" size={16} />
              {trip._count?.stops ?? 0} stops
            </span>
            <span>{money(trip.budgetAmount)}</span>
          </div>
          <div className="trip-action-row">
            <button type="button" onClick={() => setViewTrip(trip)}>
              <Eye aria-hidden="true" size={16} />
              View
            </button>
            <button type="button" onClick={() => openEdit(trip)}>
              <Pencil aria-hidden="true" size={16} />
              Edit
            </button>
            <button type="button" onClick={() => onNavigate(`/trips/${trip.id}/build`)}>
              <Layers3 aria-hidden="true" size={16} />
              Edit itinerary
            </button>
            <button className="danger-action" type="button" onClick={() => setDeleteTrip(trip)}>
              <Trash2 aria-hidden="true" size={16} />
              Delete
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <main className="traveler-page my-trips-page">
      <section className="my-trips-header">
        <div>
          <h1>My trips</h1>
          <p>Every journey you've created, in one place. Pick up where you left off or plan something new.</p>
        </div>
        <button type="button" onClick={() => onNavigate("/trips/new")}>
          <Plus aria-hidden="true" size={20} />
          Plan a new trip
        </button>
      </section>

      <section className="traveler-toolbar" aria-label="Trip list tools">
        <label className="search-control">
          <Search aria-hidden="true" size={22} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your trips by destination or name..."
          />
        </label>
        <label className="toolbar-select">
          <Layers3 aria-hidden="true" size={20} />
          <select value="status" aria-label="Group by" disabled>
            <option>Group by</option>
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label className="toolbar-select">
          <SlidersHorizontal aria-hidden="true" size={20} />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as "ALL" | TripStatus)}
            aria-label="Filter"
          >
            <option value="ALL">Filter</option>
            <option value="ACTIVE">Ongoing</option>
            <option value="PLANNED">Upcoming</option>
            <option value="DRAFT">Saved</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </label>
        <label className="toolbar-select">
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)} aria-label="Sort by">
            <option value="updatedAt">Sort by</option>
            <option value="startDate">Start date</option>
            <option value="name">Name</option>
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
      </section>

      {loading ? (
        <section className="page-state-grid" aria-label="Loading trips">
          <div className="skeleton-card skeleton-wide" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </section>
      ) : error ? (
        <section className="page-state-panel" role="alert">
          <h2>Trips paused for a moment</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void loadTrips()}>
            Retry
          </button>
        </section>
      ) : trips.length === 0 ? (
        <section className="page-state-panel compact-state">
          <h2>No trips yet</h2>
          <p>Create your first trip and Traveloop will keep it ready here.</p>
          <button type="button" onClick={() => onNavigate("/trips/new")}>
            Plan a new trip
          </button>
        </section>
      ) : (
        <>
          <section className="trip-section" aria-labelledby="ongoing-title">
            <h2 id="ongoing-title">Ongoing</h2>
            <div className="ongoing-grid">
              {groupedTrips.ongoing.length > 0 ? (
                groupedTrips.ongoing.slice(0, 1).map((trip, index) => renderTripCard(trip, index, "feature"))
              ) : (
                <p className="section-empty">No active trip right now.</p>
              )}
            </div>
          </section>

          <section className="trip-section" aria-labelledby="upcoming-title">
            <h2 id="upcoming-title">Upcoming</h2>
            <div className="upcoming-grid">
              {groupedTrips.upcoming.length > 0 ? (
                groupedTrips.upcoming.map((trip, index) => renderTripCard(trip, index, "medium"))
              ) : (
                <p className="section-empty">No upcoming trips match this view.</p>
              )}
            </div>
          </section>

          <section className="trip-section" aria-labelledby="completed-title">
            <h2 id="completed-title">Completed</h2>
            <div className="completed-grid">
              {groupedTrips.completed.length > 0 ? (
                groupedTrips.completed.map((trip, index) => renderTripCard(trip, index, "compact"))
              ) : (
                <p className="section-empty">Completed memories will collect here.</p>
              )}
            </div>
          </section>
        </>
      )}

      {viewTrip ? (
        <div className="modal-backdrop" role="presentation">
          <section className="trip-detail-panel" role="dialog" aria-modal="true" aria-labelledby="view-trip-title">
            <button className="modal-close" type="button" onClick={() => setViewTrip(null)} aria-label="Close trip details">
              <X aria-hidden="true" size={20} />
            </button>
            <h2 id="view-trip-title">{viewTrip.name}</h2>
            <p>{viewTrip.summary ?? "This trip is ready for more planning details."}</p>
            <dl>
              <div>
                <dt>Destination</dt>
                <dd>{viewTrip.destinationName ?? "Not set yet"}</dd>
              </div>
              <div>
                <dt>Dates</dt>
                <dd>{dateRange(viewTrip.startDate, viewTrip.endDate)}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{statusLabel(viewTrip.status)}</dd>
              </div>
              <div>
                <dt>Budget</dt>
                <dd>{money(viewTrip.budgetAmount)}</dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}

      {editingTrip && editForm ? (
        <div className="modal-backdrop" role="presentation">
          <section className="edit-trip-modal" role="dialog" aria-modal="true" aria-labelledby="edit-trip-title">
            <button className="modal-close" type="button" onClick={() => setEditingTrip(null)} aria-label="Close edit trip">
              <X aria-hidden="true" size={20} />
            </button>
            <h2 id="edit-trip-title">Edit trip</h2>
            <form className="edit-trip-form" onSubmit={handleEditSubmit} noValidate>
              <div className="auth-form-grid">
                <div className="form-field">
                  <label htmlFor="edit-name">Trip name</label>
                  <input
                    id="edit-name"
                    value={editForm.name}
                    onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                  />
                  {editErrors.name ? <p className="field-error">{editErrors.name}</p> : null}
                </div>
                <div className="form-field">
                  <label htmlFor="edit-destination">Destination</label>
                  <input
                    id="edit-destination"
                    value={editForm.destinationName}
                    onChange={(event) => setEditForm({ ...editForm, destinationName: event.target.value })}
                  />
                  {editErrors.destinationName ? <p className="field-error">{editErrors.destinationName}</p> : null}
                </div>
                <div className="form-field">
                  <label htmlFor="edit-start">Start date</label>
                  <input
                    id="edit-start"
                    type="date"
                    value={editForm.startDate}
                    onChange={(event) => setEditForm({ ...editForm, startDate: event.target.value })}
                  />
                  {editErrors.startDate ? <p className="field-error">{editErrors.startDate}</p> : null}
                </div>
                <div className="form-field">
                  <label htmlFor="edit-end">End date</label>
                  <input
                    id="edit-end"
                    type="date"
                    value={editForm.endDate}
                    onChange={(event) => setEditForm({ ...editForm, endDate: event.target.value })}
                  />
                  {editErrors.endDate ? <p className="field-error">{editErrors.endDate}</p> : null}
                </div>
                <div className="form-field">
                  <label htmlFor="edit-budget">Budget amount</label>
                  <input
                    id="edit-budget"
                    type="number"
                    min="0"
                    value={editForm.budgetAmount}
                    onChange={(event) => setEditForm({ ...editForm, budgetAmount: event.target.value })}
                  />
                  {editErrors.budgetAmount ? <p className="field-error">{editErrors.budgetAmount}</p> : null}
                </div>
                <div className="form-field">
                  <label htmlFor="edit-status">Status</label>
                  <select
                    id="edit-status"
                    value={editForm.status}
                    onChange={(event) => setEditForm({ ...editForm, status: event.target.value as TripStatus })}
                  >
                    <option value="DRAFT">Saved</option>
                    <option value="PLANNED">Upcoming</option>
                    <option value="ACTIVE">Ongoing</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
                <div className="form-field full-width">
                  <label htmlFor="edit-cover">Cover image URL</label>
                  <input
                    id="edit-cover"
                    value={editForm.coverImage}
                    onChange={(event) => setEditForm({ ...editForm, coverImage: event.target.value })}
                  />
                  {editErrors.coverImage ? <p className="field-error">{editErrors.coverImage}</p> : null}
                </div>
                <div className="form-field full-width">
                  <label htmlFor="edit-summary">Summary</label>
                  <textarea
                    id="edit-summary"
                    value={editForm.summary}
                    onChange={(event) => setEditForm({ ...editForm, summary: event.target.value })}
                  />
                </div>
              </div>
              {editErrors.form ? <p className="form-error" role="alert">{editErrors.form}</p> : null}
              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save trip"}
              </button>
            </form>
          </section>
        </div>
      ) : null}

      {deleteTrip ? (
        <div className="modal-backdrop" role="presentation">
          <section className="delete-modal" role="dialog" aria-modal="true" aria-labelledby="delete-trip-title">
            <h2 id="delete-trip-title">Delete this trip?</h2>
            <p>Delete this trip? This removes the trip from your Traveloop account.</p>
            <strong>{deleteTrip.name}</strong>
            <div className="modal-actions">
              <button className="toolbar-button" type="button" onClick={() => setDeleteTrip(null)}>
                Keep trip
              </button>
              <button className="danger-button" type="button" onClick={() => void confirmDelete()} disabled={deleting}>
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
