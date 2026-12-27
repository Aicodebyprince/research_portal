"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";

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

interface Ride {
  name: string;
  pathD: string;
  docW: number;
  docH: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  index: number;
}

interface Pt {
  x: number;
  y: number;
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

const INTRO_MS = 320;
const GLIDE_MS = 2000;

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Catmull-Rom spline through points, as SVG cubic segments (no leading M). */
function splineSegments(pts: Pt[]): string {
  if (pts.length < 2) return "";
  let d = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Elegant glide line from the form to the founder's slot (document
 * coordinates): one thin, smooth S-curve — no loop, no flipping.
 * The name stays upright and readable for the whole journey.
 */
function buildGlidePath(start: Pt, target: Pt, vw: number): string {
  const D = Math.max(0, target.y - start.y);
  const margin = clamp(vw * 0.16, 56, 150);
  const cx = (x: number) => clamp(x, margin, Math.max(margin, vw - margin));
  const midX = (start.x + target.x) / 2;
  // Gentle sideways sway, scaled to the room available.
  const amp = clamp(Math.min(vw * 0.15, D * 0.22), 0, 150);
  const dir = target.x >= start.x ? 1 : -1;
  const pts: Pt[] = [
    start,
    { x: cx(midX + dir * amp), y: start.y + D * 0.3 },
    { x: cx(midX - dir * amp * 0.72), y: start.y + D * 0.6 },
    { x: cx(target.x + dir * amp * 0.18), y: start.y + D * 0.85 },
    target,
  ];
  return `M ${start.x} ${start.y}${splineSegments(pts)}`;
}

/**
 * RegTrust Founders Wall.
 * Simple names only — no initials, no labels, no numbers, no cap.
 * Every genuine registrant's full name takes its place in registration
 * order. On a fresh registration the name glides smoothly along an
 * elegant line from the form into its slot — upright, never flipping.
 */
export default function HeroesWall() {
  const [wall, setWall] = useState<WallData | null>(null);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [ride, setRide] = useState<Ride | null>(null);
  const [rideFading, setRideFading] = useState(false);

  const wallRef = useRef<HTMLDivElement>(null);
  const entryRefs = useRef<Array<HTMLLIElement | null>>([]);
  const foundersRef = useRef<Founder[]>([]);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const rafRef = useRef<number | null>(null);
  const chipRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);

  const founders = wall?.founders ?? [];
  foundersRef.current = founders;

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(setTimeout(fn, ms));
  }, []);

  const stopGlide = useCallback(() => {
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
   * Glide the name along the line: buttery easeInOutCubic, upright the
   * whole way (at most a whisper of tilt), camera following smoothly.
   */
  const runGlide = useCallback((r: Ride, onLand: () => void) => {
    const rail = railRef.current;
    const chip = chipRef.current;
    if (!rail || !chip) {
      onLand();
      return;
    }
    const total = rail.getTotalLength();
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const setDraw = (frac: number) => {
      const offset = String(total * (1 - clamp(frac, 0, 1)));
      rail.style.strokeDashoffset = offset;
      if (glowRef.current) glowRef.current.style.strokeDashoffset = offset;
    };
    rail.style.strokeDasharray = String(total);
    rail.style.opacity = "1";
    if (glowRef.current) {
      glowRef.current.style.strokeDasharray = String(total);
      glowRef.current.style.opacity = "1";
    }
    setDraw(0);

    let startedAt: number | null = null;
    let lastScroll: number | null = null;
    let tilt = 0;

    const frame = (now: number) => {
      if (startedAt === null) startedAt = now;
      const elapsed = now - startedAt;

      if (elapsed < INTRO_MS) {
        // Name fades/scales in gently at the form; line starts drawing.
        const t = clamp(elapsed / INTRO_MS, 0, 1);
        const e = 1 - Math.pow(1 - t, 3);
        chip.style.transform =
          `translate(${r.startX}px, ${r.startY}px) translate(-50%, -50%) ` +
          `scale(${(0.94 + 0.06 * e).toFixed(3)})`;
        chip.style.opacity = String(e);
        setDraw(0.16 * e);
        rafRef.current = requestAnimationFrame(frame);
        return;
      }

      const glideT = clamp((elapsed - INTRO_MS) / GLIDE_MS, 0, 1);
      const eased = easeInOutCubic(glideT);
      const len = eased * total;
      const p = rail.getPointAtLength(len);
      const ahead = rail.getPointAtLength(Math.min(total, len + 6));
      const behind = rail.getPointAtLength(Math.max(0, len - 6));
      // Gentle tilt only — max ~6°, easing to 0 at both ends. Never flips.
      const segLen = Math.max(1, Math.hypot(ahead.x - behind.x, ahead.y - behind.y));
      const tiltTarget =
        clamp(((ahead.x - behind.x) / segLen) * 9, -6, 6) *
        Math.sin(Math.PI * glideT);
      tilt += (tiltTarget - tilt) * 0.08;

      chip.style.transform =
        `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) ` +
        `rotate(${tilt.toFixed(2)}deg)`;
      chip.style.opacity = "1";
      // Line draws itself just ahead of the name, completing on landing.
      setDraw(Math.min(1, eased + 0.14 * (1 - eased)));

      // Camera follows smoothly (lerped) so the glide stays in view.
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const desired = clamp(p.y - window.innerHeight * 0.46, 0, maxScroll);
      if (lastScroll === null) lastScroll = window.scrollY;
      lastScroll += (desired - lastScroll) * 0.085;
      if (Math.abs(desired - window.scrollY) > 1) {
        window.scrollTo(0, lastScroll);
      }

      if (glideT < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        rafRef.current = null;
        onLand();
      }
    };
    rafRef.current = requestAnimationFrame(frame);
  }, []);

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
      stopGlide();
      setCelebrate(false);
      setRide(null);
      setRideFading(false);

      // Optimistic slot at the end of the list — the newest name always
      // lands below everyone who came before. The slot waits empty
      // (soft placeholder) while the name glides; reconciled with the server list
      // after landing. If the fetch fails, this entry stays.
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

      // Wait two frames so the optimistic slot is laid out, then measure
      // start/target in document coordinates and build the track.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          try {
            const start: Pt = {
              x: (detail.startX ?? window.innerWidth / 2) + window.scrollX,
              y: (detail.startY ?? window.innerHeight * 0.35) + window.scrollY,
            };
            const entry = entryRefs.current[newIndex];
            const rect =
              entry?.getBoundingClientRect() ??
              wallRef.current?.getBoundingClientRect();
            const target: Pt = rect
              ? {
                  x: rect.left + rect.width / 2 + window.scrollX,
                  y: rect.top + rect.height / 2 + window.scrollY,
                }
              : { x: start.x, y: start.y + 600 };
            const docW = document.documentElement.scrollWidth;
            const docH = document.documentElement.scrollHeight;
            const rideData: Ride = {
              name,
              pathD: buildGlidePath(start, target, window.innerWidth),
              docW,
              docH,
              startX: start.x,
              startY: start.y,
              targetX: target.x,
              targetY: target.y,
              index: newIndex,
            };
            setRide(rideData);
            // Let the overlay mount, then glide.
            later(() => {
              runGlide(rideData, () => {
                // Smooth landing: name settles in its slot, line fades,
                // soft gold glow + one ring + shine from the slot.
                finish();
                setRideFading(true);
                const chip = chipRef.current;
                if (chip) {
                  chip.style.transition =
                    "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease";
                  chip.style.opacity = "0";
                }
                later(() => {
                  setRide(null);
                  setRideFading(false);
                }, 700);
              });
            }, 60);
          } catch {
            // Never let the show break the registration.
            setRide(null);
            entryRefs.current[newIndex]?.scrollIntoView({
              block: "center",
              behavior: "smooth",
            });
            finish();
          }
        });
      });
    };

    window.addEventListener("regtrust:registered", onRegistered);
    return () => {
      window.removeEventListener("regtrust:registered", onRegistered);
      timersRef.current.forEach(clearTimeout);
      stopGlide();
    };
  }, [load, later, runGlide, stopGlide]);

  return (
    <div
      ref={wallRef}
      id="founders-wall"
      className="card scroll-mt-6 rounded-[1.75rem] p-6 sm:p-10 lg:p-12"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="flex items-center justify-center gap-3">
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-transparent to-amber-300" />
          <p className="eyebrow !text-amber-600">Real humans · Real research</p>
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-l from-transparent to-amber-300" />
        </div>
        <h2 className="font-serif-display mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Founders Wall
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-[15px]">
          The real humans who helped build RegTrust, in the order they
          joined. Register above and watch your name glide into its
          place on the wall.
        </p>
      </div>

      {wall === null ? (
        <div className="mt-9" aria-busy="true">
          <span className="sr-only">Loading the Founders Wall</span>
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton min-h-[3.5rem] rounded-full" />
            ))}
          </div>
        </div>
      ) : founders.length === 0 ? (
        <div className="mx-auto mt-9 max-w-xl rounded-3xl border border-dashed border-slate-300/90 bg-gradient-to-b from-slate-50 to-white px-6 py-12 text-center sm:py-14">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 ring-1 ring-amber-200/80" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-amber-600" fill="none"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" fill="currentColor" /></svg>
          </div>
          <p className="font-serif-display mt-5 text-xl font-semibold tracking-tight text-slate-900">
            Be the first name on this wall
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
            Register above and your name will glide smoothly into its
            place on the Founders Wall.
          </p>
          <a href="#register" className="btn-primary-blue mt-6">
            Register above
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M10 16.5v-12M5 9l5-5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
        </div>
      ) : (
        <ol className="mt-9 grid auto-rows-fr grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4" aria-label="Founders Wall names in registration order">
          {founders.map((f, i) => {
            const isNew = highlight === i;
            const isPending = pending === i;
            const celebrating = isNew && celebrate;
            return (
              <li
                key={`${i}-${f.name}`}
                ref={(el) => {
                  entryRefs.current[i] = el;
                }}
                className={`relative flex h-full min-h-[3.5rem] min-w-0 items-center justify-center rounded-full border px-5 py-3.5 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04),inset_0_1px_0_rgba(255,255,255,0.9)] transition duration-300 motion-safe:hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_28px_-14px_rgba(15,23,42,0.22)] ${
                  isPending
                    ? "border-brand-200 bg-brand-50/60"
                    : celebrating
                      ? "founder-celebrate border-brand-300 bg-brand-50"
                      : isNew
                        ? "border-brand-300 bg-brand-50"
                        : "border-slate-200/80 bg-white"
                }`}
              >
                <span
                  className={`block break-words text-[15px] font-semibold leading-snug text-slate-900 transition-opacity duration-200 [overflow-wrap:anywhere] ${
                    isPending ? "opacity-0" : "opacity-100"
                  }`}
                >
                  {f.name}
                </span>

                {celebrating && (
                  <>
                    {/* One soft expanding glow ring */}
                    {[0].map((r) => (
                      <span
                        key={`ring-${r}`}
                        className="founder-ring"
                        style={{ animationDelay: `${r * 160}ms` }}
                        aria-hidden="true"
                      />
                    ))}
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

      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-slate-400">
        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.7" /><path d="M6.5 9V7a3.5 3.5 0 0 1 7 0v2" stroke="currentColor" strokeWidth="1.7" /></svg>
        Full names shown with consent. Emails are never public.
      </p>

      {/* Glide overlay (document coordinates, above everything) */}
      {ride &&
        createPortal(
          <div
            aria-hidden="true"
            className="glide-overlay"
            style={{
              width: ride.docW,
              height: ride.docH,
              opacity: rideFading ? 0 : 1,
            }}
          >
            <svg
              className="absolute left-0 top-0"
              width={ride.docW}
              height={ride.docH}
              viewBox={`0 0 ${ride.docW} ${ride.docH}`}
              fill="none"
            >
              <defs>
                <linearGradient id="glide-line" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3766ff" />
                  <stop offset="55%" stopColor="#2145f5" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              {/* Soft glow under the line */}
              <path
                ref={glowRef}
                d={ride.pathD}
                stroke="rgba(55,102,255,0.16)"
                strokeWidth="7"
                strokeLinecap="round"
                style={{ opacity: 0 }}
              />
              {/* The line itself — draws just ahead of the name */}
              <path
                ref={railRef}
                d={ride.pathD}
                stroke="url(#glide-line)"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="glide-line"
                style={{ opacity: 0 }}
              />
            </svg>

            {/* Just the simple name, gliding upright */}
            <div
              ref={chipRef}
              className="glide-chip"
              style={{
                transform: `translate(${ride.startX}px, ${ride.startY}px) translate(-50%, -50%) scale(0.94)`,
                opacity: 0,
              }}
            >
              <span className="block truncate">{ride.name}</span>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
