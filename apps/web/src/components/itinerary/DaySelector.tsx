type DaySelectorItem = {
  id: string;
  label: string;
  cityName: string;
};

type DaySelectorProps = {
  activeDayId: string;
  days: DaySelectorItem[];
  mode: "grouped" | "flat";
  onDaySelect: (dayId: string) => void;
  onModeChange: (mode: "grouped" | "flat") => void;
};

export function DaySelector({ activeDayId, days, mode, onDaySelect, onModeChange }: DaySelectorProps) {
  return (
    <div className="day-selector-shell">
      <nav className="day-selector" aria-label="Itinerary days" role="tablist">
        {days.map((day) => (
          <button
            aria-selected={activeDayId === day.id}
            className={activeDayId === day.id ? "active" : ""}
            key={day.id}
            onClick={() => onDaySelect(day.id)}
            role="tab"
            type="button"
          >
            <strong>{day.label}</strong>
            <span>{day.cityName}</span>
          </button>
        ))}
      </nav>
      <div className="itinerary-mode-toggle" aria-label="Itinerary view mode">
        <button className={mode === "grouped" ? "active" : ""} type="button" onClick={() => onModeChange("grouped")}>Grouped by day</button>
        <button className={mode === "flat" ? "active" : ""} type="button" onClick={() => onModeChange("flat")}>Flat list</button>
      </div>
    </div>
  );
}
