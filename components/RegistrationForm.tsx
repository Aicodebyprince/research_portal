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
      <div className="card-strong rounded-2xl p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
          ✓
        </div>
        <h2 className="font-serif-display mt-5 text-2xl font-semibold text-slate-900">
          Thank you for participating
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
          Your registration and the associated behavioral, device and contextual
          data have been recorded for this research study.
        </p>
        <p className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Contribution recorded
        </p>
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

        <div>
          <label htmlFor="studyTask" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Study task{" "}
            <span className="font-normal normal-case tracking-normal text-slate-400">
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
