import { Clock, DollarSign, Plus, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "../../api/client";

type ActivityResult = {
  id: string;
  cityId: string;
  name: string;
  category: string;
  estimatedCost: string | number;
  durationMinutes: number;
  description: string;
  imageUrl: string | null;
};

type InlineActivityPickerProps = {
  cityId: string;
  cityName: string;
  onAssigned: () => Promise<void> | void;
  stopId: string;
  tripId: string;
};

function pickerErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "We could not load activities. Adjust your search or try again.";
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

export function InlineActivityPicker({ cityId, cityName, onAssigned, stopId, tripId }: InlineActivityPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [startTime, setStartTime] = useState("");
  const [activities, setActivities] = useState<ActivityResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingActivityId, setSavingActivityId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let ignore = false;
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams({ cityId, limit: "8" });
      if (query.trim()) params.set("q", query.trim());

      setLoading(true);
      setError(null);
      const scopedActivitiesRequest = { cityId, run: () => apiRequest<{ activities: ActivityResult[] }>(`/activities?${params.toString()}`, { method: "GET" }) };
      scopedActivitiesRequest.run()
        .then((data) => {
          if (!ignore) setActivities(data.activities.filter((activity) => activity.cityId === cityId));
        })
        .catch((searchError) => {
          if (!ignore) setError(pickerErrorMessage(searchError));
        })
        .finally(() => {
          if (!ignore) setLoading(false);
        });
    }, 300);

    return () => {
      ignore = true;
      window.clearTimeout(timeout);
    };
  }, [cityId, open, query]);

  async function assignActivity(activityId: string) {
    setSavingActivityId(activityId);
    setError(null);
    try {
      const assignmentRequest = { plannedDate: undefined, activityId, method: "POST" as const, startTime: startTime || undefined };
      const { method, ...body } = assignmentRequest;
      await apiRequest(`/itinerary/trips/${tripId}/stops/${stopId}/activities`, {
        method,
        body
      });
      setQuery("");
      setStartTime("");
      await onAssigned();
    } catch (assignError) {
      setError(pickerErrorMessage(assignError));
    } finally {
      setSavingActivityId(null);
    }
  }

  if (!open) {
    return <button className="inline-picker-toggle" type="button" onClick={() => setOpen(true)}><Plus aria-hidden="true" size={16} /> Add activity</button>;
  }

  return (
    <section className="inline-activity-picker" aria-label={`Search activities in ${cityName}`}>
      <div className="inline-picker-heading">
        <div>
          <p className="section-label">Add activity</p>
          <h3>Search activities in {cityName}</h3>
        </div>
        <button type="button" aria-label="Close activity picker" onClick={() => setOpen(false)}><X aria-hidden="true" size={16} /></button>
      </div>
      <div className="inline-picker-controls">
        <label className="inline-search-field">
          <span>Activity search</span>
          <div><Search aria-hidden="true" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search activities in ${cityName}...`} /></div>
        </label>
        <label>
          <span>Start time</span>
          <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
        </label>
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {loading ? <p className="city-picker-status">Loading activity matches...</p> : null}
      {!loading && activities.length === 0 ? <p className="city-picker-status">No matching activities. Try a different activity, food, culture, or place.</p> : null}
      <div className="inline-activity-results">
        {activities.map((activity) => (
          <article className="inline-activity-result" key={activity.id}>
            <div className="activity-thumb" aria-hidden="true">{activity.imageUrl ? <img src={activity.imageUrl} alt="" /> : <Clock size={22} />}</div>
            <div>
              <p className="activity-category">{activity.category.toLowerCase()}</p>
              <h4>{activity.name}</h4>
              <p>{activity.description}</p>
              <div className="activity-meta-row">
                <span><Clock aria-hidden="true" size={16} /> {durationLabel(activity.durationMinutes)}</span>
                <span><DollarSign aria-hidden="true" size={16} /> {money(activity.estimatedCost)}</span>
              </div>
            </div>
            <button type="button" disabled={savingActivityId === activity.id} onClick={() => void assignActivity(activity.id)}>
              <Plus aria-hidden="true" size={16} /> {savingActivityId === activity.id ? "Adding..." : "Add"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
