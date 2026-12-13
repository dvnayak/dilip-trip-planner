import type { ItineraryDay } from "@/lib/schemas";

/** An icon for the way the group travels; the model writes the mode freely. */
function travelIcon(mode: string) {
  const m = mode.toLowerCase();
  if (/flight|fly|plane|air/.test(m)) return "✈️";
  if (/boat|ferry|houseboat|cruise|ship/.test(m)) return "⛴️";
  if (/train|rail/.test(m)) return "🚆";
  return "🚗";
}

/** ₹1,50,000: Indian digit grouping, no paise. */
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function TimeOfDay({ label, text }: { label: string; text: string }) {
  return (
    <div className="flex gap-3">
      <span className="w-20 shrink-0 text-xs uppercase tracking-wider text-white/45">
        {label}
      </span>
      <span className="text-sm text-white/85">{text}</span>
    </div>
  );
}

/** One day of the plan: where, what, how far, and roughly what it costs. */
export function DayCard({ day }: { day: ItineraryDay }) {
  const travels = day.travel.hours > 0;

  return (
    <li className="rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded-md bg-amber-300/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-200">
          Day {day.day}
        </span>
        <span className="font-medium text-white">{day.city}</span>
        <span className="text-sm text-white/60">{day.theme}</span>
      </div>

      <p className="mt-3 text-xs text-white/55">
        {travels
          ? `${travelIcon(day.travel.mode)} ${day.travel.mode}: ${day.travel.from} → ${day.travel.to} · about ${day.travel.hours} ${day.travel.hours === 1 ? "hour" : "hours"}`
          : `📍 Staying in ${day.city}: no intercity travel`}
      </p>

      <div className="mt-4 space-y-2">
        <TimeOfDay label="Morning" text={day.morning} />
        <TimeOfDay label="Afternoon" text={day.afternoon} />
        <TimeOfDay label="Evening" text={day.evening} />
      </div>

      <p className="mt-4 border-t border-white/10 pt-3 text-xs text-white/55">
        ≈ {rupees.format(day.estCostINR)} for the group
        <span className="text-white/40"> (estimate, not a quoted price)</span>
      </p>
    </li>
  );
}
