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

interface RegisteredDetail {
  name?: string;
  startX?: number;
  startY?: number;
}

// A few subtle gold particles on landing — premium and understated.
const PARTICLE_COLORS = ["#f59e0b", "#ffd76a", "#d97706"];
const PARTICLES = Array.from({ length: 10 }, (_, i) => {
  const rand = (seed: number) => {
    const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    angle: (360 / 10) * i + rand(1) * 22,
    dist: 34 + rand(2) * 40,
    size: 3 + rand(3) * 2.5,
    delay: rand(5) * 120,
    color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
  };
});
const SPARKS = Array.from({ length: 6 }, (_, i) => i);

// Varied widths so the loading skeleton already flows like name rows.
const SKELETON_WIDTHS = ["7.5rem", "10rem", "8.5rem", "11rem", "7rem", "9.5rem", "8rem", "10.5rem"];

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Premium fountain pen, tip at the local origin, body rising up-right. */
function PenMark() {
  return (
    <svg
      viewBox="-6 -118 92 124"
      className="-ml-[5px] -mt-[99px] h-[104px] w-[78px] overflow-visible drop-shadow-[0_14px_18px_rgba(15,23,42,0.35)]"
      fill="none"
      aria-hidden="true"
    >
      {/* Barrel */}
      <path
        d="M14 -34 L58 -104 Q62 -112 70 -108 L78 -104 Q84 -100 80 -92 L34 -24 Z"
        fill="#0f172a"
      />
      <path
        d="M22 -38 L62 -102"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Gold band */}
      <path d="M12 -30 L36 -18 L31 -9 L8 -21 Z" fill="#f59e0b" />
      {/* Nib */}
      <path
        d="M8 -21 L31 -9 L2 2 Q-2 3 -1 -2 Z"
        fill="url(#pen-nib)"
        stroke="#b45309"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M3 -1 L16 -12" stroke="#92400e" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="17" cy="-13" r="1.8" fill="#92400e" />
      <defs>
        <linearGradient id="pen-nib" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * RegTrust Founders Wall.
 * Simple names only — no initials, no labels, no numbers, no cap.
 * Names flow in rows like a handwritten list, in registration order.
 * On a fresh registration a pen comes in and writes the person's name
 * into its place in the rows.
 */
export default function HeroesWall() {
  const [wall, setWall] = useState<WallData | null>(null);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [writing, setWriting] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  const wallRef = useRef<HTMLDivElement>(null);
  const entryRefs = useRef<Array<HTMLLIElement | null>>([]);
  const foundersRef = useRef<Founder[]>([]);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const rafRef = useRef<number | null>(null);
  const writeTextRef = useRef<HTMLSpanElement>(null);
  const writeInkRef = useRef<HTMLSpanElement>(null);
  const penRef = useRef<HTMLDivElement>(null);

  const founders = wall?.founders ?? [];
  foundersRef.current = founders;

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(setTimeout(fn, ms));
  }, []);

  const stopWriting = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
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

  /**
   * The pen writes the name into its slot: the handwriting reveal and
   * the ink underline are synced to the pen tip, with a gentle bob
   * like real handwriting strokes. Then the pen lifts away.
   */
  const runPenWrite = useCallback(
    (index: number, name: string, onDone: () => void) => {
      const entry = entryRefs.current[index];
      const text = writeTextRef.current;
      const ink = writeInkRef.current;
      const pen = penRef.current;
      if (!entry || !text || !pen) {
        onDone();
        return;
      }
      const entryRect = entry.getBoundingClientRect();
      const textRect = text.getBoundingClientRect();
      // Pen tip travel, relative to the slot.
      const startX = textRect.left - entryRect.left - 2;
      const endX = textRect.right - entryRect.left + 2;
      const baseY = textRect.bottom - entryRect.top - 1;
      const writeMs = clamp(1150 + name.length * 52, 1500, 2300);
      const ENTER_MS = 420;
      const LIFT_MS = 420;
      const total = ENTER_MS + writeMs + LIFT_MS;

      // Start hidden; reveal is driven frame by frame below.
      text.style.clipPath = "inset(-30% 100% -30% 0)";
      if (ink) ink.style.transform = "scaleX(0)";

      let startedAt: number | null = null;
      const frame = (now: number) => {
        if (startedAt === null) startedAt = now;
        const elapsed = now - startedAt;

        if (elapsed < ENTER_MS) {
          // Pen glides in from up-right and settles at the first letter.
          const t = clamp(elapsed / ENTER_MS, 0, 1);
          const e = 1 - Math.pow(1 - t, 3);
          const x = startX + 56 * (1 - e);
          const y = baseY - 34 * (1 - e);
          pen.style.transform = `translate(${x}px, ${y}px) rotate(${(-7 * (1 - e)).toFixed(2)}deg)`;
          pen.style.opacity = String(e);
        } else if (elapsed < ENTER_MS + writeMs) {
          const t = clamp((elapsed - ENTER_MS) / writeMs, 0, 1);
          // Smooth handwriting pace: gentle ease at both ends.
          const e = t * t * (3 - 2 * t) * 0.25 + t * 0.75;
          const x = startX + (endX - startX) * e;
          // Bob like handwriting strokes, fading out at the end.
          const bob =
            Math.sin(e * Math.PI * Math.max(4, name.length * 0.9)) *
            2.6 *
            Math.sin(Math.PI * Math.min(1, t * 1.15));
          pen.style.transform = `translate(${x}px, ${baseY + bob}px) rotate(${(bob * 0.9).toFixed(2)}deg)`;
          pen.style.opacity = "1";
          text.style.clipPath = `inset(-30% ${((1 - e) * 100).toFixed(2)}% -30% 0)`;
          if (ink) ink.style.transform = `scaleX(${e.toFixed(4)})`;
        } else if (elapsed < total) {
          // Finished: pen lifts away up-right and fades.
          const t = clamp((elapsed - ENTER_MS - writeMs) / LIFT_MS, 0, 1);
          const e = t * t;
          pen.style.transform = `translate(${endX + 64 * e}px, ${baseY - 52 * e}px) rotate(${(-9 * e).toFixed(2)}deg)`;
          pen.style.opacity = String(1 - t);
          text.style.clipPath = "inset(-30% 0% -30% 0)";
          if (ink) ink.style.transform = "scaleX(1)";
        } else {
          rafRef.current = null;
          onDone();
          return;
        }
        rafRef.current = requestAnimationFrame(frame);
      };
      rafRef.current = requestAnimationFrame(frame);
    },
    []
  );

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
      stopWriting();
      setCelebrate(false);
      setWriting(null);

      // Optimistic place at the end of the rows — the newest name always
      // lands after everyone who came before. The slot waits empty while
      // the pen writes; reconciled with the server list afterwards.
      // If the fetch fails, this entry stays.
      const newIndex = foundersRef.current.length;
      setWall((prev) => ({
        founders: [...(prev?.founders ?? []), { name }],
        available: prev?.available ?? true,
      }));
      setHighlight(newIndex);
      setPending(newIndex);

      const reconcile = () => {
        load().then((data) => {
          if (!data) return;
          for (let i = data.founders.length - 1; i >= 0; i--) {
            if (sameName(data.founders[i].name, name)) {
              setHighlight(i);
              break;
            }
          }
        });
      };

      const finish = () => {
        setPending(null);
        setWriting(null);
        setCelebrate(true);
        later(reconcile, 900);
        later(() => setCelebrate(false), 2000);
        later(() => setHighlight(null), 5200);
      };

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reducedMotion) {
        later(() => {
          entryRefs.current[newIndex]?.scrollIntoView({
            block: "center",
            behavior: "auto",
          });
          finish();
        }, 80);
        return;
      }

      // Scroll to the wall first, then the pen writes the name in.
      later(() => {
        try {
          entryRefs.current[newIndex]?.scrollIntoView({
            block: "center",
            behavior: "smooth",
          });
          later(() => {
            setWriting(newIndex);
            // Let the writing layer mount, then write.
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                try {
                  runPenWrite(newIndex, name, finish);
                } catch {
                  finish();
                }
              });
            });
          }, 700);
        } catch {
          // Never let the show break the registration.
          finish();
        }
      }, 350);
    };

    window.addEventListener("regtrust:registered", onRegistered);
    return () => {
      window.removeEventListener("regtrust:registered", onRegistered);
      timersRef.current.forEach(clearTimeout);
      stopWriting();
    };
  }, [load, later, runPenWrite, stopWriting]);

  return (
    <div
      ref={wallRef}
      id="founders-wall"
      className="card scroll-mt-6 rounded-[1.75rem] p-5 sm:p-10 lg:p-12"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="flex items-center justify-center gap-3">
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-transparent to-amber-300" />
          <p className="eyebrow !text-amber-600">Real humans · Real research</p>
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-l from-transparent to-amber-300" />
        </div>
        <h2 className="font-serif-display mt-3 text-[clamp(1.65rem,6.5vw,2.25rem)] font-semibold tracking-tight text-slate-900">
          Founders Wall
        </h2>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-slate-500 sm:mt-3 sm:text-[15px]">
          The real humans who helped build RegTrust, in the order they
          joined. Register above and watch the pen write your name
          into the wall.
        </p>
      </div>

      {wall === null ? (
        <div className="mt-8" aria-busy="true">
          <span className="sr-only">Loading the Founders Wall</span>
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3" aria-hidden="true">
            {SKELETON_WIDTHS.map((w, i) => (
              <div key={i} className="skeleton min-h-[2.75rem] rounded-full" style={{ width: w }} />
            ))}
          </div>
        </div>
      ) : founders.length === 0 ? (
        <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-dashed border-slate-300/90 bg-gradient-to-b from-slate-50 to-white px-5 py-10 text-center sm:px-6 sm:py-14">
          <p className="font-serif-display text-xl font-semibold tracking-tight text-slate-900">
            Your name belongs here
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
            Register above and the pen will write your name into the
            Founders Wall.
          </p>
          <a href="#register" className="btn-primary-blue mt-6">
            Register above
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M10 16.5v-12M5 9l5-5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
        </div>
      ) : (
        <ol
          className="mt-8 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
          aria-label="Founders Wall names in registration order"
        >
          {founders.map((f, i) => {
            const isNew = highlight === i;
            const isPending = pending === i;
            const isWriting = writing === i;
            const celebrating = isNew && celebrate;
            return (
              <li
                key={`${i}-${f.name}`}
                ref={(el) => {
                  entryRefs.current[i] = el;
                }}
                className={`relative flex min-h-[2.75rem] max-w-full items-center justify-center rounded-full border px-4 py-2.5 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04),inset_0_1px_0_rgba(255,255,255,0.9)] transition duration-300 sm:px-5 ${
                  isWriting ? "z-30 overflow-visible" : "motion-safe:hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_28px_-14px_rgba(15,23,42,0.22)]"
                } ${
                  isPending
                    ? "border-brand-200 bg-brand-50/60"
                    : celebrating
                      ? "founder-celebrate border-brand-300 bg-brand-50"
                      : isNew
                        ? "border-brand-300 bg-brand-50"
                        : "border-slate-200/80 bg-white"
                }`}
              >
                {/* The settled name (reserves the slot size while writing) */}
                <span
                  className={`block break-words font-semibold leading-snug text-slate-900 transition-opacity duration-300 [overflow-wrap:anywhere] ${
                    isPending
                      ? "handwriting text-[19px] opacity-0"
                      : "text-[15px] opacity-100"
                  }`}
                >
                  {f.name}
                </span>

                {/* Pen-writing layer: handwriting reveal + ink underline + pen */}
                {isWriting && (
                  <>
                    <span
                      className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 sm:px-5"
                      aria-hidden="true"
                    >
                      <span className="relative inline-block max-w-full">
                        <span
                          ref={writeTextRef}
                          className="handwriting block break-words text-[19px] font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere]"
                          style={{ clipPath: "inset(-30% 100% -30% 0)" }}
                        >
                          {f.name}
                        </span>
                        <span
                          ref={writeInkRef}
                          className="absolute -bottom-0.5 left-0 h-[2px] w-full origin-left rounded-full bg-gradient-to-r from-brand-600 via-brand-500 to-amber-500"
                          style={{ transform: "scaleX(0)" }}
                        />
                      </span>
                    </span>
                    <div
                      ref={penRef}
                      className="pointer-events-none absolute left-0 top-0 z-40 will-change-transform"
                      style={{ opacity: 0 }}
                      aria-hidden="true"
                    >
                      <PenMark />
                    </div>
                  </>
                )}

                {celebrating && (
                  <>
                    {/* One soft expanding glow ring */}
                    <span className="founder-ring" aria-hidden="true" />
                    {/* Shine sweep */}
                    <span className="founder-shine-wrap" aria-hidden="true">
                      <span className="founder-shine" />
                    </span>
                    {/* Subtle gold particles + sparkles */}
                    <span
                      className="pointer-events-none absolute left-1/2 top-1/2 z-20"
                      aria-hidden="true"
                    >
                      {PARTICLES.map((c, ci) => (
                        <span
                          key={`particle-${ci}`}
                          className="founder-particle"
                          style={
                            {
                              width: c.size,
                              height: c.size,
                              borderRadius: "9999px",
                              backgroundColor: c.color,
                              "--particle-angle": `${c.angle}deg`,
                              "--particle-dist": `${c.dist}px`,
                              animationDelay: `${c.delay}ms`,
                            } as CSSProperties
                          }
                        />
                      ))}
                      {SPARKS.map((s) => (
                        <span
                          key={`spark-${s}`}
                          className="founder-spark"
                          style={
                            {
                              "--spark-angle": `${(360 / SPARKS.length) * s}deg`,
                              "--spark-delay": `${(s % 3) * 60}ms`,
                            } as CSSProperties
                          }
                        />
                      ))}
                    </span>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-7 flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-slate-400 sm:mt-8">
        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.7" /><path d="M6.5 9V7a3.5 3.5 0 0 1 7 0v2" stroke="currentColor" strokeWidth="1.7" /></svg>
        Full names shown with consent. Emails are never public.
      </p>
    </div>
  );
}
