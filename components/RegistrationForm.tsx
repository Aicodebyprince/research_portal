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
  // Where the roller-coaster ride launches from (centre of the form).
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
      // Send the name on its roller-coaster ride into the Founders Wall.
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
    const text = `I'm on the RegTrust Founders Wall. I helped train AI to stop fake registrations. Join me and watch your name ride the roller coaster onto the wall too: ${url}`;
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
      <div className="card-strong rounded-3xl p-8 text-center sm:p-10">
        <div className="founder-pop mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl text-emerald-700 ring-1 ring-emerald-200">
          ✓
        </div>
        <h2 className="font-serif-display mt-5 break-words text-2xl font-semibold tracking-tight text-slate-900 [overflow-wrap:anywhere] sm:text-3xl">
          You&apos;re in, {registeredName}!
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
          Thank you for participating. Watch your name ride the roller coaster into the{" "}
          <span className="font-semibold text-slate-700">Founders Wall</span>{" "}
          below — it stays there, in the order you joined.
        </p>
        <p className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Contribution recorded
        </p>
        <div className="mt-6">
          <button type="button" onClick={handleShare} className="btn-primary-blue">
            Share with friends →
          </button>
          <p className="mt-2 text-[11px] text-slate-400">
            Invite a friend to land on the Founders Wall too.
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

        {/* The ONE checkbox: research consent + Founders Wall name display. */}
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <input
            id="consent"
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-600 accent-brand-600"
          />
          <span className="text-[13px] leading-relaxed text-slate-600">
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
