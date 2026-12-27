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

/**
 * Handwriting size for a name: generous for short names, stepping down
 * for long ones, and capped by viewport width so a name can NEVER wrap
 * mid-name — not on a 320px zoomed phone, not at 30 characters.
 * Caveat averages roughly 0.32em per character, so the vw cap keeps
 * the written width comfortably inside the wall at any width.
 */
function nameFontSize(name: string): string {
  const len = Math.max(1, Array.from(name.trim()).length);
  const base = len <= 12 ? 29 : len <= 18 ? 27 : len <= 24 ? 24 : len <= 32 ? 21 : 19;
  const vwCap = Math.min(8.6, 155 / len);
  return `clamp(17px, ${vwCap.toFixed(2)}vw, ${base}px)`;
}

/**
 * Premium fountain pen (inline SVG, no dependency). The nib tip sits
 * exactly at the local origin (0,0) so the writing code can place the
 * tip precisely on the letter being written; the barrel rises up-right
 * at a natural held angle. Sharp gold nib with slit + breather hole,
 * navy lacquer barrel with a light stripe, gold bands and a clip.
 */
function PenMark() {
  return (
    <svg
      viewBox="-10 -116 92 124"
      className="-ml-[9px] -mt-[106px] h-[113px] w-[84px] overflow-visible drop-shadow-[0_16px_20px_rgba(15,23,42,0.38)]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pen-barrel" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#0b1226" />
          <stop offset="38%" stopColor="#1e3a8a" />
          <stop offset="62%" stopColor="#172554" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="pen-nib" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="34%" stopColor="#f59e0b" />
          <stop offset="58%" stopColor="#fde68a" />
          <stop offset="82%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="pen-gold" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="50%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      {/* Barrel — navy lacquer, gently tapered, rounded cap end */}
      <path
        d="M16.5 -50.5 L50.8 -106.8 Q54 -112 59 -111.5 Q64.5 -111 67.2 -97.3 L35.5 -39.5 Z"
        fill="url(#pen-barrel)"
      />
      {/* Lacquer light stripe */}
      <path
        d="M24 -52 L53 -101"
        stroke="rgba(255,255,255,0.34)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M29.5 -49.5 L56.5 -95"
        stroke="rgba(147,197,253,0.20)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Pocket clip */}
      <path
        d="M61.5 -104 L44 -72"
        stroke="url(#pen-gold)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="43.4" cy="-70.6" r="2.6" fill="#f59e0b" />
      {/* Cap band */}
      <path d="M47.6 -98.2 L64.8 -88.4 L62.6 -84.6 L45.4 -94.4 Z" fill="url(#pen-gold)" />

      {/* Grip section */}
      <path d="M8.3 -34.4 L16.9 -50.3 L35.1 -39.8 L25.7 -24.4 Z" fill="#111c38" />
      <path
        d="M14.5 -37.5 L21.5 -49"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Gold ring between grip and barrel */}
      <path d="M15.4 -53.2 L37 -40.8 L35.5 -37.6 L13.9 -50 Z" fill="url(#pen-gold)" />

      {/* Nib — sharp point at the origin, curved shoulders */}
      <path
        d="M0 0 Q2.5 -20 7.5 -34.9 L26.5 -23.9 Q14 -12 0 0 Z"
        fill="url(#pen-nib)"
        stroke="#92400e"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Nib engraving arcs */}
      <path
        d="M5.5 -16 Q11 -24 20 -25.5"
        stroke="rgba(146,64,14,0.55)"
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M4 -10.5 Q9 -17.5 16.5 -19.5"
        stroke="rgba(146,64,14,0.4)"
        strokeWidth="0.9"
        fill="none"
        strokeLinecap="round"
      />
      {/* Slit + breather hole */}
      <path d="M0.6 -1.2 L11 -19" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="11.6" cy="-20.2" r="2.3" fill="#78350f" />
      <circle cx="10.9" cy="-20.9" r="0.8" fill="#fde68a" />
      {/* Ink sheen at the very tip */}
      <circle cx="0" cy="0" r="1.7" fill="#1d4ed8" />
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
  const writeCharsRef = useRef<Array<HTMLSpanElement | null>>([]);
  const writeWrapRef = useRef<HTMLSpanElement>(null);
  const writeInkRef = useRef<SVGPathElement>(null);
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
   * The pen writes the name into its slot, letter by letter.
   * Every character is measured in place; each one sharpens into view
   * exactly as the pen tip passes it (blur -> crisp, tiny rise), with a
   * natural handwriting rhythm — capitals and wide letters take a touch
   * longer, spaces are a micro-pause with the pen lifted. Once the
   * full name is written, the pen arcs back to the start underneath
   * and draws one simple underline left-to-right in a single stroke
   * (tip exactly on the line, reveal synced to the tip) — one
   * underline = one person, so name + surname read as one unit. The
   * underline stays permanently. Then the pen lifts away with a
   * small flourish and the crisp name settles.
   */
  const runPenWrite = useCallback(
    (index: number, name: string, onDone: () => void) => {
      const entry = entryRefs.current[index];
      const pen = penRef.current;
      const ink = writeInkRef.current;
      const nameChars = Array.from(name);
      const chars = writeCharsRef.current
        .slice(0, nameChars.length)
        .filter((c): c is HTMLSpanElement => c !== null);
      if (!entry || !pen || chars.length === 0) {
        onDone();
        return;
      }
      const entryRect = (writeWrapRef.current ?? entry).getBoundingClientRect();

      // Measure every character where it will finally sit.
      const glyphs = chars.map((el, i) => {
        const r = el.getBoundingClientRect();
        const ch = nameChars[i] ?? "";
        const weight =
          ch === " "
            ? 0.55
            : /[A-Z]/.test(ch)
              ? 1.35
              : /[mwMW]/.test(ch)
                ? 1.25
                : /[iljI.,'’|]/.test(ch)
                  ? 0.6
                  : 1;
        return {
          el,
          ch,
          left: r.left - entryRect.left,
          right: r.right - entryRect.left,
          baseY: r.bottom - entryRect.top - 3,
          weight,
        };
      });
      const totalWeight = glyphs.reduce((sum, g) => sum + g.weight, 0);
      const writeMs = clamp(950 + nameChars.length * 66, 1500, 2600);
      // Cumulative start/end time of each character's stroke.
      let acc = 0;
      const spans = glyphs.map((g) => {
        const from = acc;
        acc += (g.weight / totalWeight) * writeMs;
        return { ...g, from, to: acc };
      });

      const first = spans[0];
      const last = spans[spans.length - 1];
      const ENTER_MS = 460;
      // After the name: pen arcs back underneath, draws the underline
      // in one stroke, then lifts away.
      const RETURN_MS = 380;
      const UNDERLINE_MS = clamp(380 + nameChars.length * 11, 450, 600);
      const LIFT_MS = 480;
      const underlineY = last.baseY + 7;
      const total = ENTER_MS + writeMs + RETURN_MS + UNDERLINE_MS + LIFT_MS;

      // Start: every letter invisible, underline undrawn.
      spans.forEach((g) => {
        g.el.style.opacity = "0";
        g.el.style.filter = "blur(3px)";
      });
      if (ink) ink.style.strokeDashoffset = "100";

      let startedAt: number | null = null;
      let rotation = -10;
      const frame = (now: number) => {
        if (startedAt === null) startedAt = now;
        const elapsed = now - startedAt;
        let targetRotation = 0;

        if (elapsed < ENTER_MS) {
          // Pen glides in from up-right and settles at the first letter.
          const t = clamp(elapsed / ENTER_MS, 0, 1);
          const e = 1 - Math.pow(1 - t, 3);
          const x = first.left + 64 * (1 - e);
          const y = first.baseY - 42 * (1 - e) - Math.sin(e * Math.PI) * 10;
          targetRotation = -11 * (1 - e);
          pen.style.opacity = String(e);
          pen.style.transform = `translate(${x}px, ${y}px) rotate(${rotation.toFixed(2)}deg)`;
        } else if (elapsed < ENTER_MS + writeMs) {
          const wt = elapsed - ENTER_MS;
          // Which character is under the tip right now?
          let current = spans.length - 1;
          for (let i = 0; i < spans.length; i++) {
            if (wt < spans[i].to) {
              current = i;
              break;
            }
          }
          const g = spans[current];
          const local = clamp((wt - g.from) / Math.max(1, g.to - g.from), 0, 1);
          // Stroke easing: quick entry, gentle finish per letter.
          const e = 1 - Math.pow(1 - local, 2.2);
          const prev = spans[current - 1];
          const fromX = prev ? prev.right : g.left;
          const x = fromX + (g.right - fromX) * e;
          // Bob like real strokes; lift a little higher over spaces.
          // (Names never wrap, so the baseline never changes.)
          const lift = Math.sin(local * Math.PI) * (g.ch === " " ? 7 : 2.8);
          const y = g.baseY - lift;
          targetRotation = -lift * 0.55;
          pen.style.opacity = "1";
          pen.style.transform = `translate(${x}px, ${y}px) rotate(${rotation.toFixed(2)}deg)`;

          // Letters sharpen exactly as the tip passes them.
          spans.forEach((s, i) => {
            if (i < current) {
              s.el.style.opacity = "1";
              s.el.style.filter = "blur(0px)";
            } else if (i === current) {
              const p = clamp(local * 1.35, 0, 1);
              s.el.style.opacity = String(p);
              s.el.style.filter = `blur(${((1 - p) * 3).toFixed(2)}px)`;
            } else {
              s.el.style.opacity = "0";
            }
          });
          // Underline stays undrawn while the name is being written —
          // the pen draws it afterwards, as its own stroke.
          if (ink) ink.style.strokeDashoffset = "100";
        } else if (elapsed < ENTER_MS + writeMs + RETURN_MS) {
          // Name finished crisp; pen lifts and arcs back to the start,
          // underneath the name, ready to draw the underline.
          const t = clamp(
            (elapsed - ENTER_MS - writeMs) / RETURN_MS,
            0,
            1
          );
          const e = t * t * (3 - 2 * t);
          const x = last.right + (first.left - last.right) * e;
          const y =
            last.baseY +
            (underlineY - last.baseY) * e -
            Math.sin(t * Math.PI) * 30;
          targetRotation = -9 * Math.sin(t * Math.PI);
          pen.style.opacity = "1";
          pen.style.transform = `translate(${x}px, ${y}px) rotate(${rotation.toFixed(2)}deg)`;
          spans.forEach((s) => {
            s.el.style.opacity = "1";
            s.el.style.filter = "blur(0px)";
          });
          if (ink) ink.style.strokeDashoffset = "100";
        } else if (
          elapsed <
          ENTER_MS + writeMs + RETURN_MS + UNDERLINE_MS
        ) {
          // One smooth underline stroke, left to right. The line
          // reveal and the pen tip share the same eased progress, so
          // the tip is always exactly at the end of the drawn line.
          const t = clamp(
            (elapsed - ENTER_MS - writeMs - RETURN_MS) / UNDERLINE_MS,
            0,
            1
          );
          const e =
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          const x = first.left + (last.right - first.left) * e;
          // Follow the line's gentle hand-drawn sag.
          const y = underlineY + Math.sin(e * Math.PI) * 1.6 - e * 0.8;
          targetRotation = -2.5 * Math.sin(t * Math.PI);
          pen.style.opacity = "1";
          pen.style.transform = `translate(${x}px, ${y}px) rotate(${rotation.toFixed(2)}deg)`;
          spans.forEach((s) => {
            s.el.style.opacity = "1";
            s.el.style.filter = "blur(0px)";
          });
          if (ink) {
            ink.style.strokeDashoffset = String(100 - e * 100);
          }
        } else if (elapsed < total) {
          // Underline drawn; pen lifts away with a small flourish.
          const t = clamp(
            (elapsed - ENTER_MS - writeMs - RETURN_MS - UNDERLINE_MS) /
              LIFT_MS,
            0,
            1
          );
          const e = t * t * (3 - 2 * t);
          const x = last.right + 58 * e;
          const y = underlineY - 56 * e - Math.sin(e * Math.PI) * 14;
          targetRotation = -13 * e;
          pen.style.opacity = String(1 - t);
          pen.style.transform = `translate(${x}px, ${y}px) rotate(${rotation.toFixed(2)}deg)`;
          spans.forEach((s) => {
            s.el.style.opacity = "1";
            s.el.style.filter = "blur(0px)";
          });
          if (ink) ink.style.strokeDashoffset = "0";
        } else {
          rafRef.current = null;
          onDone();
          return;
        }
        // Buttery rotation: ease toward the stroke direction each frame.
        rotation += (targetRotation - rotation) * 0.16;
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
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-6 px-2 py-3" aria-hidden="true">
            {SKELETON_WIDTHS.map((w, i) => (
              <div key={i} className="skeleton h-2.5 -rotate-1 rounded-[3px]" style={{ width: w }} />
            ))}
          </div>
        </div>
      ) : founders.length === 0 ? (
        <div className="relative mx-auto mt-8 max-w-xl px-5 py-10 text-center sm:px-6 sm:py-12">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 space-y-9">
            <div className="h-px bg-slate-200/80" />
            <div className="h-px bg-slate-200/80" />
            <div className="h-px bg-slate-200/80" />
          </div>
          <p className="font-serif-display relative text-xl font-semibold tracking-tight text-slate-900">
            Your name belongs here
          </p>
          <p className="relative mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
            Register above and the pen will write your name into the
            Founders Wall.
          </p>
          <a href="#register" className="btn-primary-blue relative mt-6">
            Register above
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M10 16.5v-12M5 9l5-5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
        </div>
      ) : (
        <ol
          className="mt-9 flex flex-wrap items-baseline justify-center gap-x-5 gap-y-7 px-1 pb-1.5 sm:mt-10 sm:gap-x-7 sm:gap-y-8"
          aria-label="Founders Wall names in registration order"
        >
          {founders.map((f, i) => {
            const isNew = highlight === i;
            const isPending = pending === i;
            const isWriting = writing === i;
            const celebrating = isNew && celebrate;
            const fontSize = nameFontSize(f.name);
            return (
              <li
                key={`${i}-${f.name}`}
                ref={(el) => {
                  entryRefs.current[i] = el;
                }}
                className={`relative flex max-w-full flex-none items-baseline whitespace-nowrap ${
                  isWriting ? "z-30" : ""
                } ${celebrating ? "founder-celebrate" : ""}`}
              >
                {/* Name written directly on the wall — ink on paper,
                    no circle, no pill, no box. The wrapper is exactly
                    the name's width and never wraps mid-name. */}
                <span
                  ref={isWriting ? writeWrapRef : undefined}
                  className="relative inline-block w-fit max-w-full whitespace-nowrap"
                >
                  <span
                    className={`handwriting block whitespace-nowrap leading-[1.15] transition-[opacity,text-shadow] duration-500 ${
                      isPending ? "opacity-0" : "opacity-100"
                    } ${celebrating ? "founder-new-glow" : ""}`}
                    style={{ fontSize }}
                  >
                    {f.name}
                  </span>

                  {/* Simple permanent underline under every full name —
                      one underline = one person, so name + surname read
                      as one unit. The pen draws it right after writing
                      the name; for the newest name it settles from
                      bright gold to softer gold, but never disappears.
                      Hidden only while the slot is still pending (the
                      writing layer draws its own copy in sync). */}
                  {!isPending && (
                    <svg
                      className={`founder-underline pointer-events-none absolute -bottom-[4px] left-0 h-[9px] w-full overflow-visible ${
                        isNew ? "founder-underline-new" : ""
                      }`}
                      viewBox="0 0 100 9"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={`ink-underline-${i}`} x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#f59e0b" />
                          <stop offset="55%" stopColor="#d97706" />
                          <stop offset="100%" stopColor="#b45309" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M1 5 C 30 3.2, 70 6.8, 99 4.2"
                        fill="none"
                        stroke={`url(#ink-underline-${i})`}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        pathLength={100}
                        strokeDasharray={100}
                        strokeDashoffset={0}
                      />
                    </svg>
                  )}

                  {/* Pen-writing layer: letter-by-letter handwriting,
                      ink flourish, paper ruling line, pen */}
                  {isWriting && (
                    <>
                      <span
                        className="pointer-events-none absolute left-0 top-0 whitespace-nowrap"
                        aria-hidden="true"
                      >
                        <span className="relative inline-block whitespace-nowrap">
                          <span
                            className="handwriting block whitespace-nowrap leading-[1.15]"
                            style={{ fontSize }}
                          >
                            {Array.from(f.name).map((ch, ci) => (
                              <span
                                key={ci}
                                ref={(el) => {
                                  writeCharsRef.current[ci] = el;
                                }}
                                className="write-char"
                              >
                                {ch === " " ? "\u00A0" : ch}
                              </span>
                            ))}
                          </span>
                          {/* Same underline geometry as the settled
                              copy, so there is zero jump when the
                              writing layer hands over. Undrawn until
                              the pen's underline stroke. */}
                          <svg
                            className="absolute -bottom-[4px] left-0 h-[9px] w-full overflow-visible"
                            viewBox="0 0 100 9"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                          >
                            <defs>
                              <linearGradient id="ink-flourish" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#f59e0b" />
                                <stop offset="55%" stopColor="#d97706" />
                                <stop offset="100%" stopColor="#b45309" />
                              </linearGradient>
                            </defs>
                            <path
                              ref={writeInkRef}
                              d="M1 5 C 30 3.2, 70 6.8, 99 4.2"
                              fill="none"
                              stroke="url(#ink-flourish)"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              vectorEffect="non-scaling-stroke"
                              pathLength={100}
                              strokeDasharray={100}
                              strokeDashoffset={100}
                            />
                          </svg>
                        </span>
                      </span>
                      <div
                        ref={penRef}
                        className="pointer-events-none absolute left-0 top-0 z-40 will-change-transform"
                        style={{ opacity: 0 }}
                        aria-hidden="true"
                      >
                        <PenMark />
                        <span className="pen-ink-dot" />
                      </div>
                    </>
                  )}
                </span>

                {/* Subtle separator dot between names in the rows */}
                {i < founders.length - 1 && (
                  <span aria-hidden="true" className="ml-5 select-none text-[15px] leading-none text-amber-500/70 sm:ml-7">
                    ·
                  </span>
                )}

                {celebrating && (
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
                    {SPARKS.map((spark) => (
                      <span
                        key={`spark-${spark}`}
                        className="founder-spark"
                        style={
                          {
                            "--spark-angle": `${(360 / SPARKS.length) * spark}deg`,
                            "--spark-delay": `${(spark % 3) * 60}ms`,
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

      <p className="mt-7 flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-slate-400 sm:mt-8">
        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.7" /><path d="M6.5 9V7a3.5 3.5 0 0 1 7 0v2" stroke="currentColor" strokeWidth="1.7" /></svg>
        Full names shown with consent. Emails are never public.
      </p>
    </div>
  );
}
