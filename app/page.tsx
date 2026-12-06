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

const SIGNALS = [
  { icon: "⌨️", label: "Typing rhythm", desc: "Speed, dwell & hesitation" },
  { icon: "🖱️", label: "Mouse dynamics", desc: "Movement, clicks & scroll" },
  { icon: "🖥️", label: "Device fingerprint", desc: "Browser, GPU & hardware" },
  { icon: "🌐", label: "Network context", desc: "Region, IP type & ASN" },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-10 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      {/* ——— Top bar ——— */}
      <header className="flex items-center justify-between gap-4">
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
        <a
          href="/admin"
          className="btn-ghost hidden items-center gap-2 sm:inline-flex"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-glow" />
          Researcher access
        </a>
      </header>

      {/* ——— Hero + form ——— */}
      <div className="mt-10 grid flex-1 items-start gap-10 lg:mt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        {/* Left: hero */}
        <section className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-brand-200">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-300 animate-pulse-glow" />
            MSc Computer Science Research
          </span>

          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
            Every keystroke tells a{" "}
            <span className="text-gradient">story.</span>
          </h1>

          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-300 sm:text-base">
            Help us understand how real humans register online — so we can build
            systems that stop fake and bot accounts{" "}
            <span className="font-semibold text-white">without harming genuine users.</span>
          </p>

          <div className="mt-7 grid grid-cols-2 gap-3">
            {SIGNALS.map((s, i) => (
              <div
                key={s.label}
                className={`glass rounded-2xl p-4 animate-fade-up-${(i % 4) + 1}`}
              >
                <p className="text-xl">{s.icon}</p>
                <p className="mt-2 text-sm font-semibold text-white">{s.label}</p>
                <p className="mt-0.5 text-xs text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>

          <ResearchBanner />

          {/* Researcher card */}
          <div className="glass mt-4 flex items-center gap-4 rounded-2xl p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-purple-600 text-lg font-extrabold text-white">
              PS
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">
                Prince Sherathiya
              </p>
              <p className="truncate text-xs text-slate-400">
                MSc Computer Science · RegTrust Research · @Aicodebyprince
              </p>
            </div>
            <span className="ml-auto hidden shrink-0 items-center gap-1.5 text-xs font-medium text-emerald-300 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-glow" />
              Live study
            </span>
          </div>
        </section>

        {/* Right: form */}
        <section className="animate-fade-up-2">
          <RegistrationForm />
          <p className="mt-5 text-center text-xs text-slate-500">
            Researcher?{" "}
            <a href="/admin" className="font-semibold text-brand-300 underline-offset-4 hover:underline">
              Open the Admin Panel
            </a>{" "}
            to view counts &amp; export the dataset.
          </p>
        </section>
      </div>

      <footer className="mt-12 flex flex-col items-center gap-1 text-center">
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
