"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DistributionRow {
  name: string;
  count: number;
}

interface StatsResponse {
  totalParticipants: number;
  totalRegistrations: number;
  todayCount: number;
  labelledCount: number;
  unlabelledCount: number;
  byLabel: Record<string, number>;
  browserDistribution: DistributionRow[];
  osDistribution: DistributionRow[];
  countryDistribution: DistributionRow[];
  emailDomainDistribution: DistributionRow[];
  averageTypingSpeedWpm: number | null;
  averageCompletionTimeMs: number | null;
  disposableEmailCount: number;
  headlessCount: number;
  webdriverCount: number;
}

interface RecentRow {
  id: string;
  fullName: string;
  email: string;
  emailDomain: string | null;
  isDisposableEmail: boolean;
  studyTask: string | null;
  label: string | null;
  registeredAt: string;
  typingSpeed: number | null;
  browser: string | null;
  operatingSystem: string | null;
  country: string | null;
  headlessBrowser: boolean;
  webdriverDetected: boolean;
}

const TOKEN_STORAGE_KEY = "rbdcp_admin_token";
const LABEL_OPTIONS = [
  "",
  "GENUINE_USER",
  "BOT_USER",
  "DUPLICATE_USER",
  "SUSPICIOUS_USER",
];

const LABEL_STYLES: Record<string, string> = {
  Unlabelled: "bg-slate-500/15 text-slate-300 border-white/10",
  GENUINE_USER: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  BOT_USER: "bg-red-500/15 text-red-300 border-red-400/30",
  DUPLICATE_USER: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  SUSPICIOUS_USER: "bg-purple-500/15 text-purple-300 border-purple-400/30",
};

export default function AdminDashboard() {
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [recent, setRecent] = useState<RecentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async (t: string) => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, recentRes] = await Promise.all([
        fetch("/api/admin/stats", { headers: { "x-admin-token": t } }),
        fetch("/api/admin/registrations?limit=50", {
          headers: { "x-admin-token": t },
        }),
      ]);
      if (!statsRes.ok) {
        throw new Error(
          "Invalid access token, or Supabase is not configured yet (see DEPLOY.md)."
        );
      }
      const statsData = (await statsRes.json()) as StatsResponse;
      setStats(statsData);
      if (recentRes.ok) {
        const recentData = await recentRes.json();
        setRecent(recentData.registrations ?? []);
      }
      window.localStorage.setItem(TOKEN_STORAGE_KEY, t);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load stats.");
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (saved) {
      setToken(saved);
      load(saved);
    }
  }, [load]);

  async function changeLabel(id: string, label: string) {
    setSavingId(id);
    try {
      const res = await fetch("/api/admin/labels", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": token,
        },
        body: JSON.stringify({ id, label: label === "" ? null : label }),
      });
      if (!res.ok) throw new Error("Failed to save label");
      setRecent((rows) =>
        rows.map((r) => (r.id === id ? { ...r, label: label || null } : r))
      );
      load(token);
    } catch {
      setError("Could not save label. Please try again.");
    } finally {
      setSavingId(null);
    }
  }

  if (!token) {
    return (
      <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
        <div className="glass-strong animate-fade-up rounded-3xl p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-purple-600 text-lg">
              🛡️
            </span>
            <div>
              <h1 className="text-lg font-extrabold text-white">Superadmin Access</h1>
              <p className="text-xs text-slate-400">RegTrust · Researcher only</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Enter the researcher access token to view counts, label registrations and
            download the Excel dataset.
          </p>
          <form
            className="mt-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const t = tokenInput.trim();
              if (!t) return;
              setToken(t);
              load(t);
            }}
          >
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Access token"
              className="field"
            />
            <button type="submit" className="btn-primary">
              Continue →
            </button>
          </form>
          <a href="/" className="mt-4 block text-center text-xs text-slate-500 hover:text-slate-300">
            ← Back to participant form
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="animate-fade-up">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-300">
            Superadmin Panel
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Reg<span className="text-gradient">Trust</span> Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Counts, labelling &amp; Excel export · Storage: Supabase Postgres
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/admin/export?token=${encodeURIComponent(token)}`}
            className="btn-primary !w-auto px-4 py-2.5 text-sm"
          >
            ⬇ Download Excel (.xlsx)
          </a>
          <button onClick={() => load(token)} className="btn-ghost">
            Refresh
          </button>
          <button
            onClick={() => {
              window.localStorage.removeItem(TOKEN_STORAGE_KEY);
              setToken("");
              setStats(null);
              setRecent([]);
            }}
            className="btn-ghost"
          >
            Log out
          </button>
          <a href="/" className="btn-ghost hidden sm:inline-flex">
            ← Form
          </a>
        </div>
      </div>

      {loading && <p className="text-sm text-slate-400">Loading statistics…</p>}
      {error && (
        <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      {stats && (
        <div className="animate-fade-up-1 space-y-6">
          {/* Stat cards */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard label="Total Registrations" value={stats.totalRegistrations} accent="blue" hero />
            <StatCard label="Today" value={stats.todayCount} accent="cyan" />
            <StatCard label="Labelled" value={stats.labelledCount} accent="violet" />
            <StatCard label="Unlabelled" value={stats.unlabelledCount} accent="slate" />
            <StatCard
              label="Avg Typing Speed"
              value={
                stats.averageTypingSpeedWpm != null
                  ? `${stats.averageTypingSpeedWpm.toFixed(1)} WPM`
                  : "—"
              }
              accent="blue"
            />
            <StatCard
              label="Avg Completion Time"
              value={
                stats.averageCompletionTimeMs != null
                  ? `${(stats.averageCompletionTimeMs / 1000).toFixed(1)}s`
                  : "—"
              }
              accent="cyan"
            />
            <StatCard label="Disposable Emails" value={stats.disposableEmailCount} accent="violet" />
            <StatCard
              label="Headless / WebDriver"
              value={`${stats.headlessCount} / ${stats.webdriverCount}`}
              accent="slate"
            />
          </div>

          {/* Labels */}
          <div className="glass rounded-3xl p-5">
            <p className="mb-3 text-sm font-bold text-white">Registrations by label</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(stats.byLabel).map(([label, count]) => (
                <span
                  key={label}
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${LABEL_STYLES[label] ?? LABEL_STYLES.Unlabelled}`}
                >
                  {label}: {count}
                </span>
              ))}
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-4 sm:grid-cols-2">
            <ChartCard title="Browser Distribution" data={stats.browserDistribution} />
            <ChartCard title="OS Distribution" data={stats.osDistribution} />
            <ChartCard title="Country Distribution" data={stats.countryDistribution} />
            <ChartCard title="Email Domain Distribution" data={stats.emailDomainDistribution} />
          </div>

          {/* Recent table */}
          <div className="glass rounded-3xl p-5">
            <p className="mb-1 text-sm font-bold text-white">
              Recent registrations — set the research label
            </p>
            <p className="mb-4 text-xs text-slate-400">
              Label each row as GENUINE / BOT / DUPLICATE / SUSPICIOUS. Labelled data
              is what the model validation uses. Changes save immediately.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email domain</th>
                    <th className="py-2 pr-3">Task</th>
                    <th className="py-2 pr-3">Typing</th>
                    <th className="py-2 pr-3">Browser</th>
                    <th className="py-2 pr-3">Country</th>
                    <th className="py-2">Label</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id} className="border-b border-white/[0.06] align-top transition hover:bg-white/[0.03]">
                      <td className="py-2.5 pr-3 text-xs text-slate-500">
                        {new Date(r.registeredAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-100">
                        {r.fullName}
                        {r.isDisposableEmail && (
                          <span className="ml-1 rounded bg-red-500/20 px-1 text-[10px] font-bold text-red-300">
                            TEMP
                          </span>
                        )}
                        {(r.headlessBrowser || r.webdriverDetected) && (
                          <span className="ml-1 rounded bg-white/10 px-1 text-[10px] font-bold text-slate-200">
                            BOT?
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">{r.emailDomain ?? "—"}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{r.studyTask ?? "—"}</td>
                      <td className="py-2.5 pr-3 text-slate-300">
                        {r.typingSpeed != null ? `${r.typingSpeed.toFixed(0)} WPM` : "—"}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">{r.browser ?? "—"}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{r.country ?? "—"}</td>
                      <td className="py-2.5">
                        <select
                          value={r.label ?? ""}
                          disabled={savingId === r.id}
                          onChange={(e) => changeLabel(r.id, e.target.value)}
                          className="field !w-auto !px-2 !py-1.5 !text-xs"
                        >
                          {LABEL_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt === "" ? "— Unlabelled" : opt}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {recent.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                        No registrations yet. Share the public link to start collecting.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const ACCENTS: Record<string, string> = {
  blue: "from-brand-500/25 to-brand-500/5 border-brand-400/20",
  cyan: "from-cyan-500/20 to-cyan-500/5 border-cyan-400/20",
  violet: "from-purple-500/20 to-purple-500/5 border-purple-400/20",
  slate: "from-slate-500/15 to-slate-500/5 border-white/10",
};

function StatCard({
  label,
  value,
  accent,
  hero = false,
}: {
  label: string;
  value: string | number;
  accent: string;
  hero?: boolean;
}) {
  return (
    <div
      className={`glass rounded-3xl border bg-gradient-to-br p-4 sm:p-5 ${ACCENTS[accent] ?? ACCENTS.slate}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p
        className={`mt-1 font-extrabold text-white ${hero ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"}`}
      >
        {value}
      </p>
    </div>
  );
}

function ChartCard({ title, data }: { title: string; data: DistributionRow[] }) {
  return (
    <div className="glass rounded-3xl p-5">
      <p className="mb-3 text-sm font-bold text-white">{title}</p>
      {data.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">No data yet</p>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.slice(0, 10)}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip
                contentStyle={{
                  background: "#0b1023",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" fill="#7c8cff" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
