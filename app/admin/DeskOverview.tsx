"use client";
import dynamic from "next/dynamic";
import type { DayCount } from "./OverviewChart";
const OverviewChart = dynamic(() => import("./OverviewChart"), {
  ssr: false,
  loading: () => <div className="desk-chart-placeholder" />,
});

export default function DeskOverview({
  count,
  revenue,
  cancelled,
  noShows,
  days,
  selectedDate,
  onDay,
}: {
  count: number;
  revenue: number;
  cancelled: number;
  noShows: number;
  days: DayCount[];
  selectedDate: string;
  onDay: (date: string) => void;
}) {
  const stats = [
    {
      label: "Appointments",
      value: String(count),
      detail: "Selected calendar period",
    },
    {
      label: "Completed revenue",
      value: new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency: "CAD",
      }).format(revenue),
      detail: "Completed visits only",
    },
    {
      label: "Cancellations",
      value: String(cancelled),
      detail: `${noShows} no-shows`,
    },
  ];
  return (
    <div className="desk-overview" aria-label="Calendar overview">
      <div className="desk-stats">
        {stats.map((stat) => (
          <div key={stat.label} className="desk-stat">
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.detail}</small>
          </div>
        ))}
      </div>
      <div className="desk-week">
        <div className="desk-chart-heading">
          <div>
            <strong>Weekly appointment activity</strong>
            <p>
              Confirmed, accepted and completed visits. Choose a day to open its
              calendar.
            </p>
          </div>
          <span className="desk-chip">Toronto time</span>
        </div>
        <OverviewChart days={days} />
        <div className="desk-chart-days" aria-label="Appointments by day">
          {days.map((day) => (
            <button
              key={day.date}
              type="button"
              aria-pressed={day.date === selectedDate}
              onClick={() => onDay(day.date)}
              aria-label={`${day.label}, ${day.count} appointments`}
            >
              <span>{day.label}</span>
              <strong>{day.count}</strong>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
