"use client";

import { useState, type FormEvent } from "react";
import { useBehaviorTracker } from "@/lib/useBehaviorTracker";
import { collectDeviceInfo } from "@/lib/deviceInfo";

type SubmitState = "idle" | "submitting" | "success" | "error";

export default function RegistrationForm() {
  const { getSnapshot } = useBehaviorTracker();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  // Separate opt-in for the public Founding Heroes wall (first name only).
  const [showOnWall, setShowOnWall] = useState(false);
  const [hero, setHero] = useState<{ rank: number; founding: boolean } | null>(null);

  const [state, setState] = useState<SubmitState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!consentGiven) {
      setErrorMessage("You must provide research consent before submitting.");
      return;
    }

    setState("submitting");

    const behavioral = getSnapshot();
    const device = collectDeviceInfo();

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          consentGiven,
          showOnWall,
          behavioral,
          device,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data?.fieldErrors) setFieldErrors(data.fieldErrors);
        setErrorMessage(data?.message ?? "Registration failed. Please try again.");
        setState("error");
        return;
      }

      setHero(data?.hero ?? null);
      setState("success");
      // Refresh the Heroes Wall below without a page reload.
      window.dispatchEvent(new Event("regtrust:registered"));
    } catch {
      setErrorMessage("Network error. Please try again.");
      setState("error");
    }
  }

  async function handleShare() {
    const url = window.location.origin;
    const text = hero
      ? `I am RegTrust Hero #${hero.rank} 🏆 I helped train AI to stop fake registrations. Join me — first 30 become Founding Heroes: ${url}`
      : `I just helped RegTrust research to stop fake registrations 🏆 Join me — first 30 become Founding Heroes: ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "RegTrust Founding Heroes", text, url });
        return;
      } catch {
        // User cancelled the share sheet — fall through to WhatsApp.
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  if (state === "success") {
    return (
      <div className="card-strong rounded-2xl p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
          ✓
        </div>
        <h2 className="font-serif-display mt-5 text-2xl font-semibold text-slate-900">
          Thank you for participating
        </h2>
        {hero ? (
          <>
            <p className="font-serif-display mt-4 text-4xl font-semibold text-slate-900">
              You are Hero #{hero.rank} {hero.rank === 1 ? "👑" : "🏆"}
            </p>
            {hero.founding && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
                Founding Hero — first 30
              </p>
            )}
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
              Your first name is now on the Founding Heroes wall below, in the
              order you joined{hero.rank === 1 ? " — on top, forever" : ""}.
            </p>
          </>
        ) : (
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
            Your registration and the associated behavioral, device and contextual
            data have been recorded for this research study.
          </p>
        )}
        <p className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Contribution recorded
        </p>
        <div className="mt-6">
          <button type="button" onClick={handleShare} className="btn-primary-blue">
            Share with friends →
          </button>
          <p className="mt-2 text-[11px] text-slate-400">
            Invite a friend to become a Founding Hero too.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card-strong rounded-2xl p-6 sm:p-8"
      autoComplete="off"
    >
      <div>
        <h2 className="font-serif-display text-xl font-semibold text-slate-900">
          Create your account
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Signals are captured automatically in the background while you fill this form.
        </p>
      </div>

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Full Name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="field mt-1.5"
            placeholder="Jane Doe"
          />
          {fieldErrors.fullName && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field mt-1.5"
            placeholder="jane@example.com"
          />
          {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <input
            id="consent"
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-600 accent-brand-600"
          />
          <span className="text-[13px] leading-relaxed text-slate-600">
            I consent to having my registration behavior, device and network context
            data collected and used for MSc Computer Science research on registration
            security and user behavior. I understand no fraud decisions are made from
            this data.
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-brand-100 bg-brand-50 p-4">
          <input
            id="showOnWall"
            type="checkbox"
            checked={showOnWall}
            onChange={(e) => setShowOnWall(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-600 accent-brand-600"
          />
          <span className="text-[13px] leading-relaxed text-slate-600">
            <span className="font-bold text-slate-900">
              🏆 Show my first name on the Heroes Wall
            </span>
            <br />
            First 30 supporters become Founding Heroes, in the order they join —
            whoever registers first stays on top. First name only; your email
            is never shown. Optional.
          </span>
        </label>

        {errorMessage && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={state === "submitting" || !consentGiven}
          className="btn-primary"
        >
          {state === "submitting" ? "Submitting…" : "Register →"}
        </button>

        <p className="text-center text-[11px] leading-relaxed text-slate-400">
          Typing rhythm, mouse movement and session timing are captured automatically
          in the background while you fill this form.
        </p>
      </div>
    </form>
  );
}
