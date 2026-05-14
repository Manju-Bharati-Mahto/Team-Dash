import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Image,
  Leaf,
  MapPin,
  Search,
  WalletCards
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../api/client";

type Destination = {
  id: string;
  name: string;
  country: string;
  region: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
};

type TripPayload = {
  name: string;
  destinationName: string;
  startDate: string;
  endDate: string;
  summary?: string;
  budgetAmount?: number;
  coverImage?: string;
};

type CreateTripPageProps = {
  onNavigate: (path: "/dashboard" | "/trips") => void;
};

type CreateErrors = Partial<Record<keyof TripPayload | "form", string>>;

const createHeroImage =
  "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1800&q=80";

const suggestionFallbacks = [
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1537953773345-d172ccf13cf1?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=900&q=80"
];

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

function createTripErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "We could not create this trip. Please check the details and try again.";
}

export function CreateTripPage({ onNavigate }: CreateTripPageProps) {
  const [name, setName] = useState("");
  const [destinationName, setDestinationName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [summary, setSummary] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [errors, setErrors] = useState<CreateErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<Destination[]>([]);
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null);

  useEffect(() => {
    async function loadSuggestions() {
      try {
        const data = await apiRequest<{ destinations: Destination[] }>("/destinations/recommended", { method: "GET" });
        setSuggestions(data.destinations);
      } catch (error) {
        setSuggestionsError(error instanceof ApiError ? error.message : "Destination ideas are taking a detour.");
      }
    }

    void loadSuggestions();
  }, []);

  function validate() {
    const nextErrors: CreateErrors = {};
    const trimmedBudget = budgetAmount.trim();
    const trimmedCover = coverImage.trim();

    if (!name.trim()) nextErrors.name = "Give this trip a name.";
    if (!destinationName.trim()) nextErrors.destinationName = "Add the main destination.";
    if (!startDate) nextErrors.startDate = "Choose a start date.";
    if (!endDate) nextErrors.endDate = "Choose an end date.";

    if (startDate && endDate && new Date(endDate).getTime() < new Date(startDate).getTime()) {
      nextErrors.endDate = "End date must be on or after start date.";
    }

    if (trimmedBudget && Number(trimmedBudget) < 0) {
      nextErrors.budgetAmount = "Budget must be zero or more.";
    }

    if (trimmedCover && !validUrl(trimmedCover)) {
      nextErrors.coverImage = "Use a full image URL, including https://.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!validate()) return;

    const payload: TripPayload = {
      name: name.trim(),
      destinationName: destinationName.trim(),
      startDate,
      endDate,
      summary: optionalText(summary),
      budgetAmount: budgetAmount.trim() ? Number(budgetAmount) : undefined,
      coverImage: optionalText(coverImage)
    };

    setSubmitting(true);
    setErrors({});

    try {
      await apiRequest<{ trip: unknown }>("/trips", {
        method: "POST",
        body: payload
      });
      onNavigate("/trips");
    } catch (error) {
      setErrors({ form: createTripErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="traveler-page create-trip-page">
      <section className="create-hero" style={{ backgroundImage: `url(${createHeroImage})` }}>
        <div className="breadcrumb">
          <button type="button" onClick={() => onNavigate("/dashboard")}>
            Home
          </button>
          <ChevronRight aria-hidden="true" size={16} />
          <span>Plan a new trip</span>
        </div>
        <div className="create-hero-copy">
          <h1>Plan a new trip</h1>
          <p>Set the basics and discover tailored ideas for your next journey.</p>
        </div>

        <form className="create-trip-form" onSubmit={handleSubmit} noValidate>
          <div className="create-form-grid">
            <div className="form-field">
              <label htmlFor="trip-name">Trip name</label>
              <div className="input-shell">
                <Leaf aria-hidden="true" size={22} />
                <input
                  id="trip-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Swiss Alps Escape"
                  aria-describedby={errors.name ? "trip-name-error" : undefined}
                />
              </div>
              {errors.name ? <p className="field-error" id="trip-name-error">{errors.name}</p> : null}
            </div>

            <div className="form-field">
              <label htmlFor="trip-destination">Where to?</label>
              <div className="input-shell">
                <MapPin aria-hidden="true" size={22} />
                <input
                  id="trip-destination"
                  value={destinationName}
                  onChange={(event) => setDestinationName(event.target.value)}
                  placeholder="Search destinations or places"
                  aria-describedby={errors.destinationName ? "trip-destination-error" : undefined}
                />
              </div>
              {errors.destinationName ? (
                <p className="field-error" id="trip-destination-error">{errors.destinationName}</p>
              ) : null}
            </div>

            <div className="form-field">
              <label htmlFor="trip-start">Start date</label>
              <div className="input-shell">
                <CalendarDays aria-hidden="true" size={22} />
                <input
                  id="trip-start"
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  aria-describedby={errors.startDate ? "trip-start-error" : undefined}
                />
              </div>
              {errors.startDate ? <p className="field-error" id="trip-start-error">{errors.startDate}</p> : null}
            </div>

            <div className="form-field">
              <label htmlFor="trip-end">End date</label>
              <div className="input-shell">
                <CalendarDays aria-hidden="true" size={22} />
                <input
                  id="trip-end"
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  aria-describedby={errors.endDate ? "trip-end-error" : undefined}
                />
              </div>
              {errors.endDate ? <p className="field-error" id="trip-end-error">{errors.endDate}</p> : null}
            </div>

            <div className="form-field">
              <label htmlFor="trip-budget">Budget amount</label>
              <div className="input-shell">
                <WalletCards aria-hidden="true" size={22} />
                <input
                  id="trip-budget"
                  type="number"
                  min="0"
                  step="50"
                  value={budgetAmount}
                  onChange={(event) => setBudgetAmount(event.target.value)}
                  placeholder="2400"
                  aria-describedby={errors.budgetAmount ? "trip-budget-error" : undefined}
                />
              </div>
              {errors.budgetAmount ? (
                <p className="field-error" id="trip-budget-error">{errors.budgetAmount}</p>
              ) : null}
            </div>

            <div className="form-field">
              <label htmlFor="trip-cover">Cover image URL</label>
              <div className="input-shell">
                <Image aria-hidden="true" size={22} />
                <input
                  id="trip-cover"
                  type="url"
                  value={coverImage}
                  onChange={(event) => setCoverImage(event.target.value)}
                  placeholder="https://..."
                  aria-describedby={errors.coverImage ? "trip-cover-error" : undefined}
                />
              </div>
              {errors.coverImage ? <p className="field-error" id="trip-cover-error">{errors.coverImage}</p> : null}
            </div>

            <div className="form-field full-width">
              <label htmlFor="trip-summary">Summary</label>
              <div className="input-shell textarea-shell">
                <Search aria-hidden="true" size={22} />
                <textarea
                  id="trip-summary"
                  maxLength={500}
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  placeholder="A short plan for the places, moods, and priorities of this trip."
                />
              </div>
            </div>
          </div>

          <div className="create-form-footer">
            <span>
              <CheckCircle2 aria-hidden="true" size={18} />
              Flexible dates? Add the closest confirmed window and adjust later.
            </span>
            {errors.form ? <p className="form-error" role="alert">{errors.form}</p> : null}
            <button type="submit" disabled={submitting}>
              {submitting ? "Creating trip..." : "Create trip"}
              <ArrowRight aria-hidden="true" size={20} />
            </button>
          </div>
        </form>
      </section>

      <section className="section-block" aria-labelledby="suggestions-title">
        <div className="section-heading-row">
          <div>
            <h2 id="suggestions-title">Suggestions for places to visit & activities</h2>
            <p className="section-subcopy">Curated ideas inspired by Traveloop destination data.</p>
          </div>
          <button className="toolbar-button" type="button">View more ideas</button>
        </div>

        {suggestionsError ? (
          <div className="page-state-panel compact-state">
            <h2>Ideas are still loading</h2>
            <p>{suggestionsError}</p>
          </div>
        ) : (
          <div className="suggestion-grid">
            {suggestions.map((destination, index) => (
              <article className="suggestion-card" key={destination.id}>
                <img
                  alt={destination.imageAlt ?? `${destination.name}, ${destination.country}`}
                  src={destination.imageUrl ?? suggestionFallbacks[index % suggestionFallbacks.length]}
                />
                <span>{destination.region ?? "Scenic"}</span>
                <button type="button" aria-label={`Bookmark ${destination.name}`}>
                  <Bookmark aria-hidden="true" size={20} />
                </button>
                <div>
                  <h3>{destination.name}</h3>
                  <p>{destination.country}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
