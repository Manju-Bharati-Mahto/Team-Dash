import { ChevronDown, ChevronUp, Edit, MapPin, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { SurfaceCard } from "../SurfaceCard";
import type { ActivityBlockAssignment } from "./ActivityBlock";

type City = {
  name: string;
  country: string;
};

export type StopCardStop = {
  id: string;
  cityId: string;
  position: number;
  arrivalDate: string;
  departureDate: string;
  description: string | null;
  city: City;
  stopActivities?: ActivityBlockAssignment[];
};

type StopCardProps = {
  children?: ReactNode;
  index: number;
  isDeleting?: boolean;
  isFirst: boolean;
  isLast: boolean;
  isReordering?: boolean;
  onDelete: (stop: StopCardStop) => void;
  onEdit: (stop: StopCardStop) => void;
  onMove: (stop: StopCardStop, direction: "up" | "down") => void;
  stop: StopCardStop;
};

const dayBadgeClasses = ["day-olive", "day-blue", "day-clay", "day-amber", "day-purple"];

function dateRange(startDate: string, endDate: string) {
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${formatter.format(new Date(startDate))} - ${formatter.format(new Date(endDate))}`;
}

export function StopCard({
  children,
  index,
  isDeleting = false,
  isFirst,
  isLast,
  isReordering = false,
  onDelete,
  onEdit,
  onMove,
  stop
}: StopCardProps) {
  return (
    <SurfaceCard className="stop-card">
      <div className="stop-card-header">
        <span className={`day-badge ${dayBadgeClasses[index % dayBadgeClasses.length]}`}>{stop.position}</span>
        <div>
          <p className="section-label">Section {stop.position}</p>
          <h2>{stop.city.name}</h2>
          <p><MapPin aria-hidden="true" size={16} /> {stop.city.country} · {dateRange(stop.arrivalDate, stop.departureDate)}</p>
        </div>
        <div className="stop-card-actions" aria-label={`Actions for ${stop.city.name}`}>
          <button type="button" aria-label={`Move ${stop.city.name} up`} disabled={isFirst || isReordering} onClick={() => onMove(stop, "up")}>
            <ChevronUp aria-hidden="true" size={18} />
          </button>
          <button type="button" aria-label={`Move ${stop.city.name} down`} disabled={isLast || isReordering} onClick={() => onMove(stop, "down")}>
            <ChevronDown aria-hidden="true" size={18} />
          </button>
          <button type="button" aria-label={`Edit ${stop.city.name} stop`} onClick={() => onEdit(stop)}>
            <Edit aria-hidden="true" size={16} /> Edit
          </button>
          <button className="danger-action" type="button" aria-label={`Delete ${stop.city.name} stop and assigned activities`} disabled={isDeleting} onClick={() => onDelete(stop)}>
            <Trash2 aria-hidden="true" size={16} /> Delete
          </button>
        </div>
      </div>
      {children ?? <p className="stop-description">{stop.description ?? "Add a description to capture plans, arrival notes, or context for this city stop."}</p>}
    </SurfaceCard>
  );
}
