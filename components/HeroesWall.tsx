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

const CONFETTI_COLORS = ["#2145f5", "#f59e0b", "#ffd76a", "#0f172a", "#38bdf8"];
const CONFETTI = Array.from({ length: 38 }, (_, i) => {
  // Deterministic pseudo-random spread — same burst every render.
  const rand = (seed: number) => {
    const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    angle: (360 / 38) * i + rand(1) * 14,
    dist: 72 + rand(2) * 118,
    size: 5 + rand(3) * 6,
    spin: 240 + rand(4) * 520,
    delay: rand(5) * 90,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    round: i % 3 === 0,
  };
});
const SPARKS = Array.from({ length: 10 }, (_, i) => i);

const POP_MS = 360;
const RIDE_MS = 2450;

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
 * Roller-coaster track from the form to the founder's slot (document
 * coordinates): lift hill, big S-curves, a full loop-the-loop in the
 * middle (when there's vertical room), then a final swing that stops
 * exactly in the slot.
 */
function buildCoasterPath(start: Pt, target: Pt, vw: number): string {
  const D = target.y - start.y;
  const margin = clamp(vw * 0.2, 72, 170);
  const cx = (x: number) => clamp(x, margin, vw - margin);
  const midX = (start.x + target.x) / 2;

  if (D < 300) {
    // Slot is close — one clean S-curve, no loop.
    const amp = clamp(vw * 0.22, 50, 180);
    const dir = target.x >= start.x ? 1 : -1;
    const pts: Pt[] = [
      start,
      { x: cx(midX + dir * amp), y: start.y + D * 0.35 },
      { x: cx(midX - dir * amp * 0.7), y: start.y + D * 0.7 },
      target,
    ];
    return `M ${start.x} ${start.y}${splineSegments(pts)}`;
  }

  const amp = clamp(vw * 0.3, 76, 300);
  const dir = start.x <= vw / 2 ? 1 : -1;
  const R = clamp(Math.min(D * 0.105, vw * 0.17), 42, 96);
  const loopCx = cx(midX - dir * amp * 0.25);
  const loopCy = start.y + D * 0.52;
  const loopBottom: Pt = { x: loopCx, y: loopCy + R };
  // Enter the loop travelling opposite `dir`; sweep keeps that direction.
  const sweep = dir > 0 ? 1 : 0;

  const pre: Pt[] = [
    start,
    { x: cx(start.x + dir * amp * 0.55), y: start.y + D * 0.09 }, // lift hill
    { x: cx(midX - dir * amp * 0.78), y: start.y + D * 0.2 }, // crest
    { x: cx(midX + dir * amp * 0.88), y: start.y + D * 0.35 }, // big drop swing
    loopBottom,
  ];
  const post: Pt[] = [
    loopBottom,
    { x: cx(midX - dir * amp * 0.88), y: start.y + D * 0.72 }, // out of the loop
    { x: cx(midX + dir * amp * 0.6), y: start.y + D * 0.86 }, // last swing
    { x: target.x, y: target.y - Math.min(96, D * 0.09) }, // brake run
    target,
  ];

  return (
    `M ${start.x} ${start.y}${splineSegments(pre)}` +
    ` A ${R} ${R} 0 1 ${sweep} ${loopCx} ${(loopCy - R).toFixed(1)}` +
    ` A ${R} ${R} 0 1 ${sweep} ${loopBottom.x} ${loopBottom.y.toFixed(1)}` +
    splineSegments(post)
  );
}

/**
 * RegTrust Founders Wall.
 * Simple names only — no initials, no labels, no numbers, no cap.
 * Every genuine registrant's full name takes its place in registration
 * order. On a fresh registration the name rides a roller-coaster track
 * from the form, loops, stops in its slot, and celebrates.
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

  const stopRide = useCallback(() => {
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

  /** Animate the name along the track with coaster physics + camera follow. */
  const runRide = useCallback(
    (r: Ride, onLand: () => void) => {
      const rail = railRef.current;
      const chip = chipRef.current;
      if (!rail || !chip) {
        onLand();
        return;
      }
      const total = rail.getTotalLength();

      // Speed profile: slow on climbs / loop top, fast on drops and at
      // the bottom, braking into the slot. Precompute time→length table.
      const SAMPLES = 260;
      const pts: Pt[] = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const p = rail.getPointAtLength((i / SAMPLES) * total);
        pts.push({ x: p.x, y: p.y });
      }
      const minY = Math.min(...pts.map((p) => p.y));
      const maxY = Math.max(...pts.map((p) => p.y));
      const cumTime: number[] = [0];
      for (let i = 1; i <= SAMPLES; i++) {
        const ds = total / SAMPLES;
        const dy = pts[i].y - pts[i - 1].y;
        const depth = (pts[i].y - minY) / Math.max(1, maxY - minY);
        let v = 0.52 + 0.85 * depth + 0.3 * (dy / Math.max(1, ds));
        const frac = i / SAMPLES;
        if (frac < 0.045) v *= 0.55 + (frac / 0.045) * 0.45; // launch ramp
        if (frac > 0.9) v *= 1 - ((frac - 0.9) / 0.1) * 0.62; // brakes
        v = clamp(v, 0.3, 1.55);
        cumTime.push(cumTime[i - 1] + ds / v);
      }
      const totalTime = cumTime[SAMPLES];
      const lengthAt = (t: number): number => {
        const target = t * totalTime;
        let lo = 0;
        let hi = SAMPLES;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (cumTime[mid] < target) lo = mid + 1;
          else hi = mid;
        }
        const i = Math.max(1, lo);
        const span = cumTime[i] - cumTime[i - 1] || 1;
        const f = (target - cumTime[i - 1]) / span;
        return ((i - 1 + f) / SAMPLES) * total;
      };

      const setDraw = (frac: number) => {
        const offset = String(total * (1 - clamp(frac, 0, 1)));
        rail.style.strokeDashoffset = offset;
        if (glowRef.current) glowRef.current.style.strokeDashoffset = offset;
      };
      rail.style.strokeDasharray = String(total);
      if (glowRef.current) glowRef.current.style.strokeDasharray = String(total);
      setDraw(0);

      let prevAngle = 0;
      let startedAt: number | null = null;
      let lastScroll: number | null = null;

      const frame = (now: number) => {
        if (startedAt === null) startedAt = now;
        const elapsed = now - startedAt;

        if (elapsed < POP_MS) {
          // Name pops out of the form; track starts drawing ahead.
          const t = elapsed / POP_MS;
          const scale = 0.6 + 0.52 * Math.sin(Math.min(1, t) * Math.PI * 0.62);
          chip.style.transform =
            `translate(${r.startX}px, ${r.startY}px) translate(-50%, -50%) ` +
            `scale(${scale.toFixed(3)})`;
          chip.style.opacity = String(Math.min(1, t * 2.2));
          setDraw(0.34 * t);
          rafRef.current = requestAnimationFrame(frame);
          return;
        }

        const rideT = clamp((elapsed - POP_MS) / RIDE_MS, 0, 1);
        const len = lengthAt(rideT);
        const p = rail.getPointAtLength(len);
        const ahead = rail.getPointAtLength(Math.min(total, len + 5));
        const behind = rail.getPointAtLength(Math.max(0, len - 5));
        let angle =
          (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) /
          Math.PI;
        // Unwrap so the loop-the-loop rotates smoothly through 360°.
        while (angle - prevAngle > 180) angle -= 360;
        while (angle - prevAngle < -180) angle += 360;
        prevAngle = angle;

        chip.style.transform =
          `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) ` +
          `rotate(${angle.toFixed(1)}deg)`;
        chip.style.opacity = "1";
        setDraw(Math.min(1, len / total + 0.16));

        // Camera follows the car down the page.
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const desired = clamp(p.y - window.innerHeight * 0.44, 0, maxScroll);
        if (lastScroll === null) lastScroll = window.scrollY;
        lastScroll += (desired - lastScroll) * 0.14;
        if (Math.abs(desired - window.scrollY) > 1) {
          window.scrollTo(0, lastScroll);
        }

        if (rideT < 1) {
          rafRef.current = requestAnimationFrame(frame);
        } else {
          rafRef.current = null;
          onLand();
        }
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
      stopRide();
      setCelebrate(false);
      setRide(null);
      setRideFading(false);

      // Optimistic slot at the end of the list — the newest name always
      // lands below everyone who came before. The slot waits empty
      // (dashed) while the name rides; reconciled with the server list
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
        later(() => setCelebrate(false), 2800);
        later(() => setHighlight(null), 6500);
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
              pathD: buildCoasterPath(start, target, window.innerWidth),
              docW,
              docH,
              startX: start.x,
              startY: start.y,
              targetX: target.x,
              targetY: target.y,
              index: newIndex,
            };
            setRide(rideData);
            // Let the overlay mount, then ride.
            later(() => {
              runRide(rideData, () => {
                // CRAZY landing: name stops in its slot, track fades,
                // confetti + rings + shine burst from the slot.
                finish();
                setRideFading(true);
                const chip = chipRef.current;
                if (chip) {
                  chip.style.transition =
                    "transform 0.34s ease, opacity 0.34s ease";
                  chip.style.opacity = "0";
                }
                later(() => {
                  setRide(null);
                  setRideFading(false);
                }, 650);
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
      stopRide();
    };
  }, [load, later, runRide, stopRide]);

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
          joined. Register above and watch your name ride the roller
          coaster into its place.
        </p>
      </div>

      {wall === null ? (
        <p className="mt-8 text-center text-sm text-slate-400">
          Loading the wall…
        </p>
      ) : founders.length === 0 ? (
        <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center sm:py-12">
          <p className="font-serif-display text-lg font-semibold text-slate-900">
            Be the first name on this wall
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
            Register above and your name will ride the roller coaster
            straight into its place on the Founders Wall.
          </p>
        </div>
      ) : (
        <ol className="mt-7 grid auto-rows-fr grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:mt-8 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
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
                className={`relative flex h-full min-w-0 items-center justify-center rounded-2xl border px-4 py-4 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-300 motion-safe:hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgba(15,23,42,0.18)] ${
                  isPending
                    ? "animate-pulse border-dashed border-brand-300 bg-brand-50/60"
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
                    {/* Expanding glow rings */}
                    {[0, 1, 2].map((r) => (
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
                    {/* Confetti + sparkle burst */}
                    <span
                      className="pointer-events-none absolute left-1/2 top-1/2 z-20"
                      aria-hidden="true"
                    >
                      {CONFETTI.map((c, ci) => (
                        <span
                          key={`confetti-${ci}`}
                          className="founder-confetti"
                          style={
                            {
                              width: c.round ? c.size : c.size * 0.62,
                              height: c.round ? c.size : c.size * 1.5,
                              borderRadius: c.round ? "9999px" : "2px",
                              backgroundColor: c.color,
                              "--confetti-angle": `${c.angle}deg`,
                              "--confetti-dist": `${c.dist}px`,
                              "--confetti-spin": `${c.spin}deg`,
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
                              "--spark-delay": `${(s % 4) * 45}ms`,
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

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-400">
        Full names shown with consent. Emails are never public.
      </p>

      {/* Roller-coaster overlay (document coordinates, above everything) */}
      {ride &&
        createPortal(
          <div
            aria-hidden="true"
            className="coaster-overlay"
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
                <linearGradient id="coaster-rail" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3766ff" />
                  <stop offset="55%" stopColor="#2145f5" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              {/* Track ties */}
              <path
                d={ride.pathD}
                stroke="rgba(15,23,42,0.10)"
                strokeWidth="11"
                strokeDasharray="2 15"
                strokeLinecap="round"
              />
              {/* Glow under the rail */}
              <path
                ref={glowRef}
                d={ride.pathD}
                stroke="rgba(55,102,255,0.28)"
                strokeWidth="10"
                strokeLinecap="round"
              />
              {/* The rail itself — draws ahead of the car */}
              <path
                ref={railRef}
                d={ride.pathD}
                stroke="url(#coaster-rail)"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="coaster-rail"
              />
            </svg>

            {/* The car: just the simple name */}
            <div
              ref={chipRef}
              className="coaster-car"
              style={{
                transform: `translate(${ride.startX}px, ${ride.startY}px) translate(-50%, -50%) scale(0.6)`,
                opacity: 0,
              }}
            >
              <span className="block truncate">{ride.name}</span>
              <span className="coaster-wheel left-[22%]" />
              <span className="coaster-wheel right-[22%]" />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
