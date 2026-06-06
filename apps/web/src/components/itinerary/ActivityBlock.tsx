import { Clock, DollarSign, X } from "lucide-react";

export type ActivityBlockAssignment = {
  id: string;
  plannedDate: string;
  startTime: string | null;
  notes: string | null;
  activity: {
    id: string;
    name: string;
    category: string;
    estimatedCost: string | number;
    durationMinutes: number;
    description: string;
    imageUrl: string | null;
  };
};

type ActivityRemoveRequest = {
  assignmentId: string;
  method: "DELETE";
};

type ActivityBlockProps = {
  assignment: ActivityBlockAssignment;
  isRemoving?: boolean;
  onRemove?: (assignment: ActivityBlockAssignment, request: ActivityRemoveRequest) => void;
};

function money(value: string | number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function durationLabel(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
}

export function ActivityBlock({ assignment, isRemoving = false, onRemove }: ActivityBlockProps) {
  const removeRequest = { assignmentId: assignment.id, method: "DELETE" } satisfies ActivityRemoveRequest;

  return (
    <article className="activity-block">
      <div className="activity-time-pill">
        {assignment.startTime ? assignment.startTime : "Unscheduled"}
      </div>
      <div className="activity-thumb" aria-hidden="true">
        {assignment.activity.imageUrl ? <img src={assignment.activity.imageUrl} alt="" /> : <Clock size={24} />}
      </div>
      <div className="activity-block-body">
        <div>
          <p className="activity-category">{assignment.activity.category.toLowerCase()}</p>
          <h3>{assignment.activity.name}</h3>
        </div>
        <p>{assignment.activity.description}</p>
        {assignment.notes ? <p className="activity-notes">{assignment.notes}</p> : null}
        <div className="activity-meta-row">
          <span><Clock aria-hidden="true" size={16} /> {durationLabel(assignment.activity.durationMinutes)}</span>
          <span><DollarSign aria-hidden="true" size={16} /> {money(assignment.activity.estimatedCost)}</span>
        </div>
      </div>
      {onRemove ? (
        <button className="activity-remove-button" type="button" aria-label={`Remove ${assignment.activity.name} from this stop`} disabled={isRemoving} onClick={() => onRemove(assignment, removeRequest)}>
          <X aria-hidden="true" size={16} /> Remove
        </button>
      ) : null}
    </article>
  );
}
