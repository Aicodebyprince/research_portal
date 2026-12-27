"use client";

import { useRef, useState, type FormEvent } from "react";
import { useBehaviorTracker } from "@/lib/useBehaviorTracker";
import { collectDeviceInfo } from "@/lib/deviceInfo";

type SubmitState = "idle" | "submitting" | "success" | "error";

export default function RegistrationForm() {
  const { getSnapshot } = useBehaviorTracker();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [registeredName, setRegisteredName] = useState("");

  const [state, setState] = useState<SubmitState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Where registration happened (centre of the form).
  const launchRef = useRef<{ x: number; y: number } | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!consentGiven) {
      setErrorMessage("You must provide research consent before submitting.");
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    launchRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + Math.min(rect.height / 2, 260),
    };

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

      const name = fullName.trim().replace(/\s+/g, " ");
      setRegisteredName(name);
      setState("success");
      // Let the pen write the name into the Founders Wall.
      window.dispatchEvent(
        new CustomEvent("regtrust:registered", {
          detail: {
            name,
            startX: launchRef.current?.x,
            startY: launchRef.current?.y,
          },
        })
      );
    } catch {
      setErrorMessage("Network error. Please try again.");
      setState("error");
    }
  }

  async function handleShare() {
    const url = window.location.origin;
    const text = `I'm on the RegTrust Founders Wall. I helped train AI to stop fake registrations. Join me and watch the pen write your name onto the wall too: ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "RegTrust Founders Wall", text, url });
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
      <div className="card-strong rounded-[1.75rem] p-6 text-center sm:p-10" role="status">
        <div className="founder-pop mx-auto flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-emerald-50 ring-1 ring-emerald-200" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-emerald-700" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <h2 className="font-serif-display mt-4 break-words text-[clamp(1.35rem,6vw,1.875rem)] sm:mt-5 font-semibold tracking-tight text-slate-900 [overflow-wrap:anywhere] sm:text-3xl">
          You&apos;re in, {registeredName}!
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
          Thank you for participating. Watch the pen write your name into the{" "}
          <span className="font-semibold text-slate-700">Founders Wall</span>{" "}
          below — it stays there, in the order you joined.
        </p>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Contribution recorded
        </p>
        <div className="mt-6">
          <button type="button" onClick={handleShare} className="btn-primary-blue">
            Share with friends →
          </button>
          <p className="mt-2 text-[11px] text-slate-400">
            Invite a friend to get their name written on the Founders Wall too.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card-strong rounded-[1.75rem] p-5 sm:p-8"
      aria-label="Research registration form"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-xl font-semibold tracking-tight text-slate-900 sm:text-[22px]">
            Create your account
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
            Name and email only. No password.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-100">
          1 minute
        </span>
      </div>

      <div className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
        <div>
          <label htmlFor="fullName" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Full Name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="field mt-1.5 sm:mt-2"
            placeholder="Your full name"
            autoCapitalize="words"
            spellCheck={false}
            aria-invalid={fieldErrors.fullName ? true : undefined}
            aria-describedby={fieldErrors.fullName ? "fullName-error" : undefined}
          />
          {fieldErrors.fullName && (
            <p id="fullName-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">{fieldErrors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field mt-1.5 sm:mt-2"
            placeholder="you@example.com"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
          />
          {fieldErrors.email && (
            <p id="email-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">{fieldErrors.email}</p>
          )}
        </div>

        {/* The ONE checkbox: research consent + Founders Wall name display. */}
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 transition duration-200 hover:border-slate-300 has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50/70 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-500/15 sm:gap-3.5 sm:p-5">
          <input
            id="consent"
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-md border-slate-300 accent-brand-600"
          />
          <span className="text-[12.5px] leading-relaxed text-slate-600 sm:text-[13px]">
            I consent to having my registration behavior, device and network
            context data collected and used for MSc Computer Science research
            on registration security and user behavior.{" "}
            <span className="font-bold text-slate-900">
              I also agree that my full name will be shown publicly on the
              RegTrust Founders Wall below.
            </span>{" "}
            I understand no fraud decisions are made from this data and my
            email will never be shown publicly.
          </span>
        </label>

        {errorMessage && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700">
            <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.8" /><path d="M10 6v4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="10" cy="13.6" r="1" fill="currentColor" /></svg>
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={state === "submitting" || !consentGiven}
          aria-busy={state === "submitting"}
          className="btn-primary"
        >
          {state === "submitting" ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Submitting…
            </>
          ) : (
            <>
              Register
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M3.5 10h12M11 5l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </>
          )}
        </button>
        {!consentGiven && state !== "submitting" && (
          <p className="-mt-1 text-center text-[11px] text-slate-400">
            Tick the consent box above to continue.
          </p>
        )}

        <p className="text-center text-[11px] leading-relaxed text-slate-400">
          Typing rhythm, mouse movement and session timing are captured automatically
          in the background while you fill this form.
        </p>
      </div>
    </form>
  );
}
