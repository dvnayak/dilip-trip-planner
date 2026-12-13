import { DestinationButton } from "@/components/destination-button";
import { DestinationSlideshow } from "@/components/destination-slideshow";
import { TripForm } from "@/components/trip-form";
import { Rangoli } from "@/components/rangoli";

type ChangelogEntry = {
  milestone: string;
  title: string;
  changes: string[];
};

// Newest first. Add an entry here each time you finish a milestone.
const changelog: ChangelogEntry[] = [
  {
    milestone: "M2",
    title: "Follow-up chat about your trip",
    changes: [
      "Ask questions under your itinerary; answers stream in word by word",
      "POST /api/chat uses streamText with the planner prompt and your plan",
      "Example questions, a Stop button, and Try again when something fails",
      "Limits: 2,000 characters per question, last 20 messages, 2,000-token answers",
      "Trip form: counters for adults, kids and seniors, plus mobility and interest choices",
    ],
  },
  {
    milestone: "M1",
    title: "Day-by-day trip planner",
    changes: [
      "Trip form: region, starting city, month, days, travellers, budget and interests",
      "POST /api/itinerary asks Gemini for a plan, checked against the Itinerary Zod schema",
      "Each day is a card: theme, morning, afternoon, evening, travel and estimated cost",
      "Costs are shown as estimates, never as quoted prices",
    ],
  },
  {
    milestone: "M0",
    title: "Placeholder app live",
    changes: [
      "Next.js, TypeScript and Tailwind starter, deployed on Vercel",
      "Gemini API key kept on the server, checked by /api/health",
      "Model ID set in one place: lib/model.ts",
      "Shared project rules for AI coding assistants",
      "Landing page with a slideshow of top destinations and rangoli-inspired art",
      "\"Show me a top destination\" button to check the Gemini connection",
    ],
  },
];

export default function Home() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-clip bg-[#0b1026] px-6 py-24 text-white">
      {/* Photos of top destinations, pinned to the window so long plans scroll over them */}
      <DestinationSlideshow />

      {/* Decorative rangoli art, over the photo and behind the content */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Rangoli className="absolute bottom-0 left-1/2 w-[150vmin] max-w-none -translate-x-1/2 translate-y-1/2 opacity-20 sm:w-[100vmin]" />
        <Rangoli className="absolute -left-20 -top-20 w-52 opacity-15 sm:-left-28 sm:-top-28 sm:w-80" />
        <Rangoli className="absolute -right-20 -top-20 w-52 opacity-15 sm:-right-28 sm:-top-28 sm:w-80" />
      </div>

      {/* Wide enough for form | plan | chat; other blocks stay narrow */}
      <div className="relative w-full max-w-screen-2xl text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-amber-300 text-shadow-lg">
          AI Developers Workshop
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-shadow-lg sm:text-5xl">
          India Trip Planner
        </h1>
        <p className="mt-4 text-lg text-white/85 text-shadow-lg">
          A multi-agent assistant that plans realistic trips across India.
        </p>
        <p className="mt-10 inline-block rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm backdrop-blur-sm">
          Tell us about your trip and get a day-by-day plan
        </p>

        <TripForm />

        {/* Inspiration below the planner */}
        <div className="mx-auto mt-6 max-w-2xl">
          <DestinationButton />
        </div>

        <section
          aria-labelledby="changelog"
          className="mx-auto mt-16 max-w-2xl text-left"
        >
          <h2
            id="changelog"
            className="text-sm font-medium uppercase tracking-widest text-white/60"
          >
            Changelog
          </h2>
          <ol className="mt-4 space-y-4">
            {changelog.map((entry) => (
              <li
                key={entry.milestone}
                className="rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm"
              >
                <p className="flex items-baseline gap-3">
                  <span className="rounded-md bg-amber-300/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-200">
                    {entry.milestone}
                  </span>
                  <span className="font-medium">{entry.title}</span>
                </p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/80">
                  {entry.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
