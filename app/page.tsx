"use client";

import { useEffect, useState } from "react";
import RegistrationForm from "@/components/RegistrationForm";
import ResearchBanner from "@/components/ResearchBanner";

function ShieldMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="shield-grad" x1="0" y1="0" x2="48" y2="48">
          <stop stopColor="#3766ff" />
          <stop offset="1" stopColor="#9333ea" />
        </linearGradient>
      </defs>
      <path
        d="M24 3 42 10.5V23c0 11.1-7.5 18.6-18 22C13.5 41.6 6 34.1 6 23V10.5L24 3Z"
        fill="url(#shield-grad)"
        fillOpacity="0.16"
        stroke="url(#shield-grad)"
        strokeWidth="2.5"
      />
      <path
        d="M16.5 24.2l5.2 5.2 9.8-10.4"
        stroke="#93c5fd"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const TICKER_ITEMS = [
  "Real participants only",
  "Consent-first, always",
  "No fraud decisions",
  "Academic use only",
  "Privacy by design",
  "MSc Computer Science",
  "Open research",
  "Human-first security",
];

/** Rotating word under the headline. */
function RotatingWord() {
  const words = ["story.", "signal.", "pattern.", "truth."];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % words.length), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <span key={words[i]} className="animate-fade-up inline-block min-w-[6.5ch]">
      <span className="text-gradient animate-shimmer-text">{words[i]}</span>
      <span className="animate-caret text-brand-300">|</span>
    </span>
  );
}

const SIGNALS = [
  { icon: "⌨️", label: "Typing rhythm", desc: "Speed, dwell time & hesitation between keystrokes." },
  { icon: "🖱️", label: "Mouse dynamics", desc: "Movement paths, clicks & scroll behaviour." },
  { icon: "🖥️", label: "Device fingerprint", desc: "Browser, GPU, screen & hardware characteristics." },
  { icon: "🌐", label: "Network context", desc: "Region, IP type & network provider category." },
];

const PROMISES = [
  {
    title: "This is not a product signup.",
    desc: "There is no account, no service and no spam. This page exists only to collect consented research data.",
  },
  {
    title: "Your IP is never stored.",
    desc: "Only a one-way hash is saved. Raw IP addresses are discarded immediately.",
  },
  {
    title: "You can withdraw anytime.",
    desc: "Nothing here affects you outside this study. No fraud decisions are made from your data — ever.",
  },
];

export default function HomePage() {
  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-10 pt-6 sm:px-6 lg:px-8">
      {/* Floating ambient blobs */}
      <div
        className="animate-blob pointer-events-none fixed -top-32 left-[-10%] h-[420px] w-[420px] rounded-full bg-brand-600/25 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="animate-blob pointer-events-none fixed right-[-12%] top-[30%] h-[380px] w-[380px] rounded-full bg-purple-600/20 blur-[120px]"
        aria-hidden="true"
        style={{ animationDelay: "-6s" }}
      />

      {/* ——— Top bar ——— */}
      <header className="relative flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldMark className="h-10 w-10 animate-floaty" />
          <div>
            <p className="text-lg font-extrabold tracking-tight text-white">
              Reg<span className="text-gradient">Trust</span>
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
              Registration Research
            </p>
          </div>
        </div>
        <a href="/admin" className="btn-ghost inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-glow" />
          Researcher access
        </a>
      </header>

      {/* ——— FORM FIRST ——— */}
      <section className="relative mx-auto mt-8 w-full max-w-lg sm:mt-12">
        <div className="animate-fade-up mb-5 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-brand-200">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-300 animate-pulse-glow" />
            MSc Computer Science Research
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Participate in the study
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Takes under a minute. No account. No spam. Just research.
          </p>
        </div>

        <div className="animate-fade-up-1 animate-ring rounded-3xl">
          <RegistrationForm />
        </div>

        <p className="animate-fade-up-2 mt-5 text-center text-xs text-slate-500">
          Researcher?{" "}
          <a href="/admin" className="font-semibold text-brand-300 underline-offset-4 hover:underline">
            Open the Admin Panel
          </a>{" "}
          for counts &amp; Excel export.
        </p>
      </section>

      {/* ——— Ticker ——— */}
      <section className="relative mt-14 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] py-3 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
        <div className="animate-marquee flex w-max gap-8 pr-8">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} className="flex items-center gap-8 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
              {item}
              <span className="text-brand-400">✦</span>
            </span>
          ))}
        </div>
      </section>

      {/* ——— Story (details below) ——— */}
      <section className="relative mt-14 text-center">
        <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          Every keystroke tells a <RotatingWord />
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">
          We study how <span className="font-semibold text-white">real humans</span> register online —
          so future systems can stop fake and bot accounts without ever harming genuine people.
        </p>
      </section>

      <section className="relative mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SIGNALS.map((s, i) => (
          <div
            key={s.label}
            className={`glass group rounded-3xl p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-400/40 animate-fade-up-${i + 1}`}
          >
            <p className="text-2xl transition duration-300 group-hover:scale-110 group-hover:-rotate-6">
              {s.icon}
            </p>
            <p className="mt-3 text-sm font-bold text-white">{s.label}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.desc}</p>
          </div>
        ))}
      </section>

      <div className="relative mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-4">
          <ResearchBanner />
          <div className="glass flex items-center gap-4 rounded-3xl p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-purple-600 text-lg font-extrabold text-white">
              PS
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white">Prince Sherathiya</p>
              <p className="truncate text-xs text-slate-400">
                MSc Computer Science · RegTrust Research · @Aicodebyprince
              </p>
            </div>
            <span className="ml-auto hidden shrink-0 items-center gap-1.5 text-xs font-semibold text-emerald-300 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-glow" />
              Live study
            </span>
          </div>
        </div>

        <div className="glass rounded-3xl p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-300">
            Our promises to you
          </p>
          <div className="mt-4 space-y-4">
            {PROMISES.map((p) => (
              <div key={p.title} className="flex gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-[11px] text-emerald-300">
                  ✓
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{p.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <footer className="relative mt-14 flex flex-col items-center gap-1 text-center">
        <ShieldMark className="mb-2 h-8 w-8 opacity-70" />
        <p className="text-xs text-slate-500">
          RegTrust — studying registration behavior to protect real users.
        </p>
        <p className="text-[11px] text-slate-600">
          No fraud decisions are made from this data. Academic use only.
        </p>
      </footer>
    </main>
  );
}
