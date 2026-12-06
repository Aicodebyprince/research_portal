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
      <div className="mx-auto mt-24 max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">Superadmin Access</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter the researcher access token to view counts, label registrations and
          download the Excel dataset.
        </p>
        <form
          className="mt-4 space-y-3"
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
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Continue
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Superadmin Panel</h1>
          <p className="text-sm text-slate-500">
            RegTrust data collection — counts, labelling and Excel export.
            Storage: Supabase Postgres.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/api/admin/export?token=${encodeURIComponent(token)}`}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            ⬇ Download Excel (.xlsx)
          </a>
          <button
            onClick={() => load(token)}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Refresh
          </button>
          <button
            onClick={() => {
              window.localStorage.removeItem(TOKEN_STORAGE_KEY);
              setToken("");
              setStats(null);
              setRecent([]);
            }}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Log out
          </button>
        </div>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading statistics...</p>}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {stats && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard label="Total Registrations" value={stats.totalRegistrations} highlight />
            <StatCard label="Today" value={stats.todayCount} />
            <StatCard label="Labelled" value={stats.labelledCount} />
            <StatCard label="Unlabelled" value={stats.unlabelledCount} />
            <StatCard
              label="Avg Typing Speed"
              value={
                stats.averageTypingSpeedWpm != null
                  ? `${stats.averageTypingSpeedWpm.toFixed(1)} WPM`
                  : "—"
              }
            />
            <StatCard
              label="Avg Completion Time"
              value={
                stats.averageCompletionTimeMs != null
                  ? `${(stats.averageCompletionTimeMs / 1000).toFixed(1)}s`
                  : "—"
              }
            />
            <StatCard label="Disposable Emails" value={stats.disposableEmailCount} />
            <StatCard
              label="Headless / WebDriver"
              value={`${stats.headlessCount} / ${stats.webdriverCount}`}
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="mb-3 text-sm font-semibold text-slate-700">
              Registrations by label
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(stats.byLabel).map(([label, count]) => (
                <span
                  key={label}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    label === "Unlabelled"
                      ? "bg-slate-100 text-slate-600"
                      : label === "GENUINE_USER"
                        ? "bg-green-100 text-green-800"
                        : label === "BOT_USER"
                          ? "bg-red-100 text-red-700"
                          : label === "DUPLICATE_USER"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-purple-100 text-purple-800"
                  }`}
                >
                  {label}: {count}
                </span>
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <ChartCard title="Browser Distribution" data={stats.browserDistribution} />
            <ChartCard title="OS Distribution" data={stats.osDistribution} />
            <ChartCard title="Country Distribution" data={stats.countryDistribution} />
            <ChartCard title="Email Domain Distribution" data={stats.emailDomainDistribution} />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="mb-1 text-sm font-semibold text-slate-700">
              Recent registrations — set the research label
            </p>
            <p className="mb-3 text-xs text-slate-500">
              Label each row as GENUINE / BOT / DUPLICATE / SUSPICIOUS. Labelled data
              is what the model validation uses. Changes save immediately.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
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
                    <tr key={r.id} className="border-b border-slate-100 align-top">
                      <td className="py-2 pr-3 text-xs text-slate-500">
                        {new Date(r.registeredAt).toLocaleString()}
                      </td>
                      <td className="py-2 pr-3">
                        {r.fullName}
                        {r.isDisposableEmail && (
                          <span className="ml-1 rounded bg-red-100 px-1 text-[10px] font-bold text-red-700">
                            TEMP
                          </span>
                        )}
                        {(r.headlessBrowser || r.webdriverDetected) && (
                          <span className="ml-1 rounded bg-slate-800 px-1 text-[10px] font-bold text-white">
                            BOT?
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-slate-600">{r.emailDomain ?? "—"}</td>
                      <td className="py-2 pr-3 text-slate-600">{r.studyTask ?? "—"}</td>
                      <td className="py-2 pr-3 text-slate-600">
                        {r.typingSpeed != null ? `${r.typingSpeed.toFixed(0)} WPM` : "—"}
                      </td>
                      <td className="py-2 pr-3 text-slate-600">{r.browser ?? "—"}</td>
                      <td className="py-2 pr-3 text-slate-600">{r.country ?? "—"}</td>
                      <td className="py-2">
                        <select
                          value={r.label ?? ""}
                          disabled={savingId === r.id}
                          onChange={(e) => changeLabel(r.id, e.target.value)}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-brand-500"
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
                      <td colSpan={8} className="py-6 text-center text-sm text-slate-400">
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

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 shadow-sm ${
        highlight
          ? "border-brand-300 bg-brand-50"
          : "border-slate-200 bg-white"
      }`}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function ChartCard({ title, data }: { title: string; data: DistributionRow[] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-sm font-semibold text-slate-700">{title}</p>
      {data.length === 0 ? (
        <p className="text-sm text-slate-400">No data yet</p>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.slice(0, 10)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#3766ff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
