"use client";

import { useCallback, useEffect, useState } from "react";

interface Hero {
  rank: number;
  firstName: string;
  founding: boolean;
}

interface WallData {
  heroes: Hero[];
  count: number;
  foundingLimit: number;
  available: boolean;
}

const MEDALS = ["🥇", "🥈", "🥉"];

/**
 * RegTrust Founding Heroes wall.
 * Whoever registers (and opts in) first stays on top — #1 forever.
 * First names only. Refreshes after a registration on this page.
 */
export default function HeroesWall() {
  const [wall, setWall] = useState<WallData | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/heroes", { cache: "no-store" });
      if (res.ok) setWall((await res.json()) as WallData);
    } catch {
      // Wall is decorative — never break the page if it cannot load.
    }
  }, []);

  useEffect(() => {
    load();
    const onRegistered = () => load();
    window.addEventListener("regtrust:registered", onRegistered);
    return () => window.removeEventListener("regtrust:registered", onRegistered);
  }, [load]);

  const limit = wall?.foundingLimit ?? 30;
  const count = wall?.count ?? 0;
  const heroes = wall?.heroes ?? [];
  const pct = Math.min(100, Math.round((count / limit) * 100));
  const spotsLeft = Math.max(0, limit - count);

  return (
    <div className="card rounded-2xl p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif-display text-2xl font-semibold text-slate-900">
          🏆 Founding Heroes
        </h2>
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
          First {limit} real humans
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">
        The first {limit} supporters who register and opt in become{" "}
        <span className="font-semibold text-slate-700">Founding Heroes</span> —
        in the order they joined. Whoever comes first stays on top, forever.
      </p>

      {/* Progress toward the Founding 30 */}
      <div className="mt-5">
        <div className="flex items-baseline justify-between text-xs font-semibold">
          <span className="text-slate-700">
            {count} / {limit} Real Humans Joined
          </span>
          <span className="text-brand-600">
            {spotsLeft > 0 ? `${spotsLeft} spots left` : "Founding 30 complete 🎉"}
          </span>
        </div>
        <div
          className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={count}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-label={`${count} of ${limit} Founding Heroes joined`}
        >
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {wall === null ? (
        <p className="mt-6 text-center text-sm text-slate-400">Loading heroes…</p>
      ) : heroes.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
          <p className="text-2xl" aria-hidden="true">👑</p>
          <p className="mt-2 text-sm font-bold text-slate-900">
            The #1 spot is still open
          </p>
          <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-slate-500">
            Register above and tick “Show my first name on the Heroes Wall” to
            become Hero #1 — on top, forever.
          </p>
        </div>
      ) : (
        <ol className="mt-5 divide-y divide-slate-100">
          {heroes.map((h) => (
            <li
              key={h.rank}
              className={`flex items-center gap-3 py-2.5 ${
                h.rank === 1 ? "rounded-lg bg-amber-50 px-3" : "px-3"
              }`}
            >
              <span className="w-10 shrink-0 text-sm" aria-hidden="true">
                {h.rank <= 3 ? MEDALS[h.rank - 1] : ""}
                <span className="font-mono text-xs font-semibold text-brand-600">
                  #{h.rank}
                </span>
              </span>
              <span
                className={`text-sm ${
                  h.rank === 1
                    ? "font-bold text-slate-900"
                    : "font-semibold text-slate-700"
                }`}
              >
                {h.firstName}
                {h.rank === 1 && (
                  <span className="ml-2 text-xs font-semibold text-amber-600">
                    👑 First Hero
                  </span>
                )}
              </span>
              {h.founding && (
                <span className="ml-auto shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-700">
                  Founding Hero
                </span>
              )}
            </li>
          ))}
        </ol>
      )}

      <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-400">
        First names only, shown only with permission. Emails are never public.
      </p>
    </div>
  );
}
