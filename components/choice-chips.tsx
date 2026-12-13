"use client";

/**
 * A group of checkboxes drawn as pill-shaped chips. Pick as many as you like.
 *
 * `exclusive` names a choice that can't be combined with the others (like
 * "No preference"): picking it clears the rest, picking another clears it,
 * and clearing everything falls back to it.
 */
export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  exclusive,
  invalid,
}: {
  options: readonly T[];
  value: T[];
  onChange: (next: T[]) => void;
  exclusive?: T;
  invalid?: boolean;
}) {
  function toggle(option: T, checked: boolean) {
    let next: T[];
    if (!checked) {
      next = value.filter((v) => v !== option);
    } else if (option === exclusive) {
      next = [option];
    } else {
      next = [...value.filter((v) => v !== exclusive), option];
    }
    if (next.length === 0 && exclusive) next = [exclusive];
    // Keep the order the options are listed in.
    onChange(options.filter((o) => next.includes(o)));
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const checked = value.includes(option);
        return (
          <label
            key={option}
            className={`flex cursor-pointer select-none items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber-200 ${
              checked
                ? "border-amber-200 bg-amber-300/20 text-white"
                : invalid
                  ? "border-rose-300/60 bg-slate-950/50 text-white/75 hover:border-white/40"
                  : "border-white/20 bg-slate-950/50 text-white/75 hover:border-white/40"
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => toggle(option, e.target.checked)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] font-bold ${
                checked
                  ? "border-amber-200 bg-amber-300 text-slate-950"
                  : "border-white/40"
              }`}
            >
              {checked ? "✓" : ""}
            </span>
            {option}
          </label>
        );
      })}
    </div>
  );
}
