"use client";

import { MAX_TRAVELERS_PER_GROUP, type Travelers } from "@/lib/schemas";

const GROUPS: { key: keyof Travelers; label: string; hint: string }[] = [
  { key: "adults", label: "Adults", hint: "12–59" },
  { key: "kids", label: "Kids", hint: "Under 12" },
  { key: "seniors", label: "Seniors", hint: "60+" },
];

const STEP =
  "flex h-8 w-8 items-center justify-center rounded-full border border-white/25 text-base text-white transition hover:border-amber-200 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-200 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-white/25 disabled:hover:text-white";

/** − / + counters for how many adults, kids and seniors are going. */
export function TravelerPicker({
  value,
  onChange,
  invalid,
}: {
  value: Travelers;
  onChange: (next: Travelers) => void;
  invalid?: boolean;
}) {
  function change(key: keyof Travelers, by: number) {
    const next = Math.min(
      MAX_TRAVELERS_PER_GROUP,
      Math.max(0, value[key] + by),
    );
    onChange({ ...value, [key]: next });
  }

  return (
    <div
      className={`grid gap-2 rounded-lg border bg-slate-950/50 p-3 @lg:grid-cols-3 @lg:gap-3 ${
        invalid ? "border-rose-300/60" : "border-white/20"
      }`}
    >
      {GROUPS.map(({ key, label, hint }) => (
        <div key={key} className="flex items-center justify-between gap-3">
          <p className="text-sm text-white">
            {label}
            <span className="block text-xs text-white/45">{hint}</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => change(key, -1)}
              disabled={value[key] === 0}
              aria-label={`One fewer ${label.toLowerCase()}`}
              className={STEP}
            >
              −
            </button>
            <output
              aria-live="polite"
              aria-label={`${label}: ${value[key]}`}
              className="w-5 text-center text-sm font-semibold tabular-nums text-white"
            >
              {value[key]}
            </output>
            <button
              type="button"
              onClick={() => change(key, 1)}
              disabled={value[key] === MAX_TRAVELERS_PER_GROUP}
              aria-label={`One more ${label.toLowerCase()}`}
              className={STEP}
            >
              +
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
