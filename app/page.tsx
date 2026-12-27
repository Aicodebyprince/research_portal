"use client";

import { useEffect, useRef } from "react";
import RegistrationForm from "@/components/RegistrationForm";
import ResearchBanner from "@/components/ResearchBanner";
import HeroesWall from "@/components/HeroesWall";

/** Adds .is-visible to .reveal elements when they enter the viewport. */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    // Fallback: reveal everything shortly after mount so content is never stuck hidden.
    const fallback = setTimeout(() => {
      els.forEach((el) => el.classList.add("is-visible"));
    }, 1500);
    return () => {
      io.disconnect();
      clearTimeout(fallback);
    };
  }, []);
}

function ShieldMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="3" width="42" height="42" rx="11" fill="#0f172a" />
      <path
        d="M24 11l10 4v8c0 6.5-4.3 11-10 13.5C18.3 34 14 29.5 14 23v-8l10-4Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M19 24.2l3.5 3.5L29 21"
        stroke="#8eb4ff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Register normally",
    desc: "Fill in your name and email, exactly as you would anywhere else. Nothing is different from a normal sign-up.",
  },
  {
    n: "02",
    title: "We observe (with consent)",
    desc: "While you type, we record timing, mouse movement and device characteristics — the same signals used in behavioural biometrics.",
  },
  {
    n: "03",
    title: "Data becomes evidence",
    desc: "Your anonymised signals join a dataset used to validate models that protect real users from fake and bot registrations.",
  },
];

const SIGNALS = [
  { label: "Typing rhythm", desc: "Speed, dwell time and hesitation between keystrokes." },
  { label: "Mouse dynamics", desc: "Movement paths, clicks and scroll behaviour." },
  { label: "Device fingerprint", desc: "Browser, GPU, screen and hardware characteristics." },
  { label: "Network context", desc: "Region, IP type and network provider category." },
];

const PROMISES = [
  {
    title: "Not a product signup.",
    desc: "There is no account, no service and no marketing. This page exists only for consented academic data collection.",
  },
  {
    title: "Your IP is never stored.",
    desc: "Only a one-way cryptographic hash is saved. Raw IP addresses are discarded immediately.",
  },
  {
    title: "No decisions are made about you.",
    desc: "Nothing in this study affects you outside it. Data is used purely for research analysis.",
  },
];

export default function HomePage() {
  useReveal();
  const topRef = useRef<HTMLDivElement>(null);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-14 pt-6 sm:px-8 sm:pt-8 lg:px-10">
      {/* ——— Header ——— */}
      <header className="rise flex items-center justify-between gap-4 border-b border-slate-900/10 pb-6">
        <div className="flex items-center gap-3">
          <ShieldMark />
          <div>
            <p className="text-[17px] font-bold leading-tight tracking-tight text-slate-900">
              RegTrust
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-slate-500">
              Registration Research
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3.5 py-2 text-xs font-medium text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur sm:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Study open · MSc Computer Science
          </span>
          <a href="/admin" className="btn-quiet !min-h-[2.75rem] !px-4 text-xs font-semibold">
            Researcher access
          </a>
        </div>
      </header>

      {/* ——— FORM FIRST ——— */}
      <section ref={topRef} id="register" className="mx-auto mt-12 max-w-lg scroll-mt-8 sm:mt-16">
        <div className="rise rise-1 flex items-center justify-center gap-3">
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-transparent to-brand-300" />
          <p className="eyebrow">Research Study · Registration Behavior</p>
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-l from-transparent to-brand-300" />
        </div>
        <h1 className="font-serif-display rise rise-2 mt-4 text-center text-4xl font-semibold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
          Participate in the study
        </h1>
        <p className="rise rise-2 mx-auto mt-4 max-w-md text-center text-[15px] leading-relaxed text-slate-500">
          Under a minute to complete. No account, no spam — your data helps protect
          real users from fake registrations.
        </p>
        <ul className="rise rise-3 mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-slate-600" aria-label="Study assurances">
          {["Under a minute", "Email never public", "MSc Computer Science research"].map((t) => (
            <li key={t} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/85 px-3 py-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-emerald-600" fill="none" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {t}
            </li>
          ))}
        </ul>

        <div className="rise rise-3 mt-8">
          <RegistrationForm />
        </div>
      </section>

      {/* ——— Founders Wall ———
          Wider than the form column on laptop/desktop so many founder
          cards sit in one row; full-width and clean on phone. */}
      <section className="mx-auto mt-14 w-full sm:mt-20">
        <HeroesWall />
      </section>

      {/* ——— How it works ——— */}
      <section className="reveal mt-20">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <h2 className="font-serif-display text-2xl font-semibold text-slate-900 sm:text-3xl">
            How it works
          </h2>
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Three steps
          </span>
        </div>
        <div className="mt-6 grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="bg-white p-6 transition duration-300 hover:bg-slate-50/80 sm:p-7">
              <p className="font-serif-display text-sm font-semibold tracking-wide text-amber-600">{s.n}</p>
              <p className="mt-2.5 text-base font-bold tracking-tight text-slate-900">{s.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ——— What we capture ——— */}
      <section className="reveal mt-16">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <h2 className="font-serif-display text-2xl font-semibold text-slate-900 sm:text-3xl">
            What we capture
          </h2>
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            With consent only
          </span>
        </div>
        <div className="mt-2 divide-y divide-slate-200">
          {SIGNALS.map((s, i) => (
            <div key={s.label} className="-mx-3 grid grid-cols-[auto_1fr] items-baseline gap-4 rounded-xl px-3 py-4 transition duration-300 hover:bg-white/70 sm:grid-cols-[220px_1fr]">
              <p className="text-sm font-bold text-slate-900">
                <span className="mr-2 font-mono text-xs font-normal text-brand-600">0{i + 1}</span>
                {s.label}
              </p>
              <p className="text-sm leading-relaxed text-slate-500">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ——— Promises + researcher ——— */}
      <section className="reveal mt-16 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="card rounded-3xl p-6 sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-600">
            Our commitments
          </p>
          <div className="mt-5 space-y-5">
            {PROMISES.map((p) => (
              <div key={p.title} className="flex gap-3.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 ring-1 ring-emerald-200/80" aria-hidden="true">
                  <svg viewBox="0 0 16 16" className="h-3 w-3 text-emerald-700" fill="none"><path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">{p.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <ResearchBanner />
          <div className="card flex items-center gap-4 rounded-3xl p-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-900 to-brand-700 text-sm font-bold tracking-wide text-white shadow-[0_10px_20px_-10px_rgba(15,23,42,0.6)]" aria-hidden="true">
              PS
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">Prince Sherathiya</p>
              <p className="truncate text-xs text-slate-500">
                MSc Computer Science · RegTrust Research · @Aicodebyprince
              </p>
            </div>
            <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Live
            </span>
          </div>
        </div>
      </section>

      {/* ——— Footer ——— */}
      <footer className="mt-24 flex flex-col items-center gap-2.5 border-t border-slate-900/10 pb-2 pt-10 text-center">
        <ShieldMark className="h-7 w-7 opacity-80" />
        <p className="text-sm font-medium text-slate-600">
          RegTrust — studying registration behavior to protect real users.
        </p>
        <p className="text-xs leading-relaxed text-slate-400">
          No fraud decisions are made from this data. Academic use only.
        </p>
        <a href="/admin" className="link-sweep mt-2 inline-flex min-h-[2.75rem] items-center text-xs font-medium text-slate-400 transition hover:text-slate-600">
          Researcher access
        </a>
      </footer>
    </main>
  );
}
