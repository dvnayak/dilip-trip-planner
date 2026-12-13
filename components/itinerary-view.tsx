import { DayCard } from "@/components/day-card";
import type { Itinerary } from "@/lib/schemas";

/** The finished plan: title, summary, a card per day, and tips. */
export function ItineraryView({
  itinerary,
  model,
}: {
  itinerary: Itinerary;
  model: string;
}) {
  return (
    <section aria-labelledby="itinerary-title" className="mt-8 text-left">
      <h2
        id="itinerary-title"
        className="text-2xl font-semibold tracking-tight text-white"
      >
        {itinerary.tripTitle}
      </h2>
      <p className="mt-2 text-white/75">{itinerary.summary}</p>

      <ol className="mt-6 space-y-4">
        {itinerary.days.map((day) => (
          <DayCard key={day.day} day={day} />
        ))}
      </ol>

      <div className="mt-6 rounded-xl border border-amber-200/25 bg-amber-300/5 p-5 backdrop-blur-sm">
        <h3 className="text-sm font-medium uppercase tracking-widest text-amber-200">
          Tips
        </h3>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/80">
          {itinerary.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>

      <p className="mt-4 text-xs text-white/45">
        Planned by {model}. Costs, travel times and opening hours are estimates
        from the model: check them before you book.
      </p>
    </section>
  );
}
