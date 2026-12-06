"use client";

import { useState, type FormEvent } from "react";
import { useBehaviorTracker } from "@/lib/useBehaviorTracker";
import { collectDeviceInfo } from "@/lib/deviceInfo";

type SubmitState = "idle" | "submitting" | "success" | "error";

export default function RegistrationForm() {
  const { getSnapshot } = useBehaviorTracker();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [studyTask, setStudyTask] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);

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
          studyTask: studyTask || undefined,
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

      setState("success");
    } catch {
      setErrorMessage("Network error. Please try again.");
      setState("error");
    }
  }

  if (state === "success") {
    return (
      <div className="glass-strong rounded-3xl p-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-3xl">
          🎉
        </div>
        <h2 className="mt-5 text-2xl font-extrabold text-white">
          Thank you for participating
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-300">
          Your registration and the associated behavioral, device, and contextual
          data have been recorded for this research study.
        </p>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-glow" />
          Contribution recorded
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-strong rounded-3xl p-6 sm:p-8"
      autoComplete="off"
    >
      <div>
        <h2 className="text-xl font-extrabold text-white">Create your account</h2>
        <p className="mt-1 text-xs text-slate-400">
          Takes under a minute. Signals are captured automatically in the background.
        </p>
      </div>

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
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
            <p className="mt-1 text-xs text-red-400">{fieldErrors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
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
          {fieldErrors.email && <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="studyTask" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Study task{" "}
            <span className="font-normal normal-case tracking-normal text-slate-500">
              (optional — only if the researcher gave you one)
            </span>
          </label>
          <select
            id="studyTask"
            value={studyTask}
            onChange={(e) => setStudyTask(e.target.value)}
            className="field mt-1.5"
          >
            <option value="">No task — register normally</option>
            <option value="genuine">Genuine — register normally</option>
            <option value="duplicate">Duplicate — register a second account on this device</option>
            <option value="suspicious">Suspicious — use a temporary email / unusual details</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <input
            id="consent"
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20 bg-transparent text-brand-500 accent-brand-500"
          />
          <span className="text-[13px] leading-relaxed text-slate-300">
            I consent to having my registration behavior, device, and network context
            data collected and used for MSc Computer Science research on registration
            security and user behavior. I understand no fraud decisions are made from
            this data.
          </span>
        </label>

        {errorMessage && (
          <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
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

        <p className="text-center text-[11px] leading-relaxed text-slate-500">
          🔒 Typing rhythm, mouse movement &amp; session timing are captured
          automatically in the background while you fill this form.
        </p>
      </div>
    </form>
  );
}
