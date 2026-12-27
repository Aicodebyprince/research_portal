"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

interface Founder {
  name: string;
}

interface WallData {
  founders: Founder[];
  available: boolean;
}

interface FlyingChip {
  name: string;
  x: number;
  y: number;
  phase: "pop" | "fly" | "land";
}

interface RegisteredDetail {
  name?: string;
  startX?: number;
  startY?: number;
}

const SPARKS = Array.from({ length: 8 }, (_, i) => i);

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * RegTrust Founders Wall.
 * Every genuine registrant's full name lands here, in registration
 * order — whoever registers first stays on top, new names go below.
 * No numbers, no cap. On a fresh registration the name flies down a
 * fast lane from the form and lands in its slot with a glow + sparkles.
 */
export default function HeroesWall() {
  const [wall, setWall] = useState<WallData | null>(null);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [sparkle, setSparkle] = useState(false);
  const [chip, setChip] = useState<FlyingChip | null>(null);

  const wallRef = useRef<HTMLDivElement>(null);
  const entryRefs = useRef<Array<HTMLLIElement | null>>([]);
  const foundersRef = useRef<Founder[]>([]);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const founders = wall?.founders ?? [];
  foundersRef.current = founders;

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(setTimeout(fn, ms));
  }, []);

  const load = useCallback(async (): Promise<WallData | null> => {
    try {
      const res = await fetch("/api/heroes", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as WallData;
      setWall(data);
      return data;
    } catch {
      // Wall is decorative — never break the page if it cannot load.
      return null;
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const onRegistered = (event: Event) => {
      const detail = (event as CustomEvent<RegisteredDetail>).detail ?? {};
      const name = (detail.name ?? "").trim();
      if (!name) {
        load();
        return;
      }

      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      setSparkle(false);

      // Optimistic entry at the end of the list — the newest name always
      // lands below everyone who came before. Reconciled with the server
      // list after the animation; if the fetch fails, this stays.
      const newIndex = foundersRef.current.length;
      setWall((prev) => ({
        founders: [...(prev?.founders ?? []), { name }],
        available: prev?.available ?? true,
      }));
      setHighlight(newIndex);

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      const reconcile = () => {
        load().then((data) => {
          if (!data) return;
          // Keep the glow on the newest entry with this name.
          for (let i = data.founders.length - 1; i >= 0; i--) {
            if (sameName(data.founders[i].name, name)) {
              setHighlight(i);
              break;
            }
          }
        });
      };

      if (reducedMotion) {
        later(() => {
          entryRefs.current[newIndex]?.scrollIntoView({
            block: "center",
            behavior: "auto",
          });
          setSparkle(true);
        }, 80);
        later(reconcile, 600);
        later(() => {
          setHighlight(null);
          setSparkle(false);
        }, 4000);
        return;
      }

      // 1) Name chip pops out of the form.
      const startX = detail.startX ?? window.innerWidth / 2;
      const startY = detail.startY ?? window.innerHeight * 0.35;
      setChip({ name, x: startX, y: startY, phase: "pop" });

      // 2) Page races down to the Founders Wall slot.
      later(() => {
        const entry = entryRefs.current[newIndex];
        if (entry) {
          entry.scrollIntoView({ block: "center", behavior: "smooth" });
        } else {
          wallRef.current?.scrollIntoView({
            block: "center",
            behavior: "smooth",
          });
        }
      }, 420);

      // 3) Chip streaks down the fast lane into its slot.
      later(() => {
        const entry = entryRefs.current[newIndex];
        const rect = entry?.getBoundingClientRect();
        const wallRect = wallRef.current?.getBoundingClientRect();
        const targetX = rect
          ? rect.left + rect.width / 2
          : wallRect
            ? wallRect.left + wallRect.width / 2
            : window.innerWidth / 2;
        const targetY = rect
          ? rect.top + rect.height / 2
          : wallRect
            ? wallRect.top + wallRect.height / 2
            : window.innerHeight / 2;
        setChip({ name, x: targetX, y: targetY, phase: "fly" });
      }, 1080);

      // 4) Landing: chip melts into the entry, glow + sparkle burst.
      later(() => {
        setChip((c) => (c ? { ...c, phase: "land" } : c));
        setSparkle(true);
      }, 1900);
      later(() => setChip(null), 2250);
      later(reconcile, 2400);
      later(() => {
        setHighlight(null);
        setSparkle(false);
      }, 5200);
    };

    window.addEventListener("regtrust:registered", onRegistered);
    return () => {
      window.removeEventListener("regtrust:registered", onRegistered);
      timersRef.current.forEach(clearTimeout);
    };
  }, [load, later]);

  return (
    <div
      ref={wallRef}
      id="founders-wall"
      className="card scroll-mt-6 rounded-3xl p-5 sm:p-8 lg:p-10"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-600">
          Real humans · Real research
        </p>
        <h2 className="font-serif-display mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Founders Wall
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          The real humans who helped build RegTrust, in the order they
          joined. Whoever registers first stays at the top, and every new
          name takes its place below. Register above and watch your name
          fly in.
        </p>
      </div>

      {wall === null ? (
        <p className="mt-8 text-center text-sm text-slate-400">
          Loading the wall…
        </p>
      ) : founders.length === 0 ? (
        <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center sm:py-12">
          <span
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-xl"
            aria-hidden="true"
          >
            👑
          </span>
          <p className="font-serif-display mt-4 text-lg font-semibold text-slate-900">
            Be the first name on this wall
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
            Register above and your full name will fly straight into the
            Founders Wall — at the top, forever.
          </p>
        </div>
      ) : (
        <ol className="mt-7 grid auto-rows-fr grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:mt-8 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {founders.map((f, i) => {
            const isNew = highlight === i;
            const isFirst = i === 0;
            return (
              <li
                key={`${i}-${f.name}`}
                ref={(el) => {
                  entryRefs.current[i] = el;
                }}
                className={`relative flex h-full min-w-0 items-center gap-3.5 rounded-2xl border px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-300 motion-safe:hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgba(15,23,42,0.18)] ${
                  isNew
                    ? "founder-landed border-brand-300 bg-brand-50"
                    : isFirst
                      ? "border-amber-200 bg-gradient-to-br from-amber-50 to-white"
                      : "border-slate-200/80 bg-white"
                }`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold tracking-wide text-white ${
                    isFirst ? "bg-amber-500" : "bg-slate-900"
                  }`}
                  aria-hidden="true"
                >
                  {initialsOf(f.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere]">
                    {f.name}
                  </span>
                  <span
                    className={`mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.14em] ${
                      isFirst ? "text-amber-600" : "text-brand-600"
                    }`}
                  >
                    {isFirst ? "👑 First Founder" : "Founder"}
                  </span>
                </span>

                {isNew && sparkle && (
                  <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                    {SPARKS.map((s) => (
                      <span
                        key={s}
                        className="founder-spark"
                        style={
                          {
                            "--spark-angle": `${(360 / SPARKS.length) * s}deg`,
                            "--spark-delay": `${(s % 4) * 45}ms`,
                          } as CSSProperties
                        }
                      />
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-400">
        Full names shown with consent. Emails are never public.
      </p>

      {/* Fast-lane speed lines while the name chip is flying */}
      {chip?.phase === "fly" && (
        <div className="founder-fastlane" aria-hidden="true" />
      )}

      {/* The flying name chip */}
      {chip && (
        <div
          aria-hidden="true"
          className="founder-chip"
          style={{
            transform: `translate(${chip.x}px, ${chip.y}px) translate(-50%, -50%) scale(${
              chip.phase === "pop" ? 1.04 : chip.phase === "land" ? 0.96 : 1
            })`,
            opacity: chip.phase === "land" ? 0 : 1,
            transition:
              chip.phase === "fly"
                ? "transform 0.9s cubic-bezier(0.65, 0, 0.25, 1), opacity 0.3s ease"
                : "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease",
          }}
        >
          <span className="founder-chip-trails" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="relative block truncate">{chip.name}</span>
        </div>
      )}
    </div>
  );
}
