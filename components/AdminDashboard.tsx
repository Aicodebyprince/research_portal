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
const LABEL_OPTIONS = ["", "GENUINE_USER", "BOT_USER", "DUPLICATE_USER", "SUSPICIOUS_USER"];

const LABEL_STYLES: Record<string, string> = {
  Unlabelled: "bg-slate-100 text-slate-600 border-slate-200",
  GENUINE_USER: "bg-emerald-100 text-emerald-800 border-emerald-200",
  BOT_USER: "bg-red-100 text-red-700 border-red-200",
  DUPLICATE_USER: "bg-amber-100 text-amber-800 border-amber-200",
  SUSPICIOUS_USER: "bg-purple-100 text-purple-800 border-purple-200",
};

export default function AdminDashboard() {
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [recent, setRecent] = useState<RecentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadedRows, setDownloadedRows] = useState<number | null>(null);

  const load = useCallback(async (t: string) => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, recentRes] = await Promise.all([
        fetch("/api/admin/stats", { headers: { "x-admin-token": t } }),
        fetch("/api/admin/registrations?limit=50", { headers: { "x-admin-token": t } }),
      ]);
      if (!statsRes.ok) {
        throw new Error("Invalid access token, or Supabase is not configured yet (see DEPLOY.md).");
      }
      const statsData = (await statsRes.json()) as StatsResponse;
      setStats(statsData);
      if (recentRes.ok) {
        const recentData = await recentRes.json();
        setRecent(recentData.registrations ?? []);
      } else {
        // Never keep a stale list silently — surface it.
        setError(`Recent list failed to load (HTTP ${recentRes.status}). Stats may still be fresh.`);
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

  // Auto-refresh every 15s so new registrations appear without manual reload.
  useEffect(() => {
    if (!token) return;
    const t = setInterval(() => load(token), 15000);
    return () => clearInterval(t);
  }, [token, load]);

  /**
   * Download the Excel export as freshly-fetched bytes.
   * Fetching as a blob (rather than navigating to the URL) guarantees the
   * browser never serves a cached copy, and the filename is taken from the
   * server (it contains the exact row count).
   */
  async function downloadExcel() {
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/export?_=${Date.now()}`, {
        headers: { "x-admin-token": token },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Export failed (HTTP ${res.status})`);

      const rowsHeader = res.headers.get("x-export-rows");
      const rows = rowsHeader !== null ? Number(rowsHeader) : null;

      const disposition = res.headers.get("content-disposition") ?? "";
      const match = /filename="([^"]+)"/.exec(disposition);
      const filename = match?.[1] ?? "regtrust_registrations.xlsx";

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setDownloadedRows(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download the Excel export.");
    } finally {
      setDownloading(false);
    }
  }

  async function deleteRegistrationRow(row: RecentRow) {
    const ok = window.confirm(
      `Delete this registration?\n\n${row.fullName} (${row.emailDomain ?? ""})\nID: ${row.id}\n\nThis cannot be undone.`
    );
    if (!ok) return;
    setDeletingId(row.id);
    try {
      const res = await fetch("/api/admin/registrations", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ id: row.id }),
      });
      if (!res.ok) throw new Error("Failed to delete");
      setRecent((rows) => rows.filter((r) => r.id !== row.id));
      load(token); // refresh stats (totals drop by one)
    } catch {
      setError("Could not delete that registration. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  async function changeLabel(id: string, label: string) {
    setSavingId(id);
    try {
      const res = await fetch("/api/admin/labels", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ id, label: label === "" ? null : label }),
      });
      if (!res.ok) throw new Error("Failed to save label");
      setRecent((rows) => rows.map((r) => (r.id === id ? { ...r, label: label || null } : r)));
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
        <div className="card-strong rounded-2xl p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-600">
            Restricted area
          </p>
          <h1 className="font-serif-display mt-2 text-2xl font-semibold text-slate-900">
            Superadmin access
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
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
              Continue
            </button>
          </form>
          <a href="/" className="link-sweep mt-4 inline-block text-xs font-medium text-slate-500">
            ← Back to participant form
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-600">
            Superadmin Panel
          </p>
          <h1 className="font-serif-display mt-1.5 text-3xl font-semibold tracking-tight text-slate-900">
            RegTrust Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Counts, labelling &amp; Excel export · Storage: Supabase Postgres
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={downloadExcel}
            disabled={downloading}
            className="btn-primary-blue text-sm disabled:opacity-60"
          >
            {downloading ? "Preparing…" : "↓ Download Excel (.xlsx)"}
          </button>
          {stats && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
              Live in Supabase: {stats.totalRegistrations} rows
            </span>
          )}
          {downloadedRows !== null && (
            <span className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">
              ✓ Just downloaded {downloadedRows} rows
            </span>
          )}
          <button onClick={() => load(token)} className="btn-quiet text-sm">
            Refresh
          </button>
          <button
            onClick={() => {
              window.localStorage.removeItem(TOKEN_STORAGE_KEY);
              setToken("");
              setStats(null);
              setRecent([]);
            }}
            className="btn-quiet text-sm"
          >
            Log out
          </button>
          <a href="/" className="btn-quiet hidden text-sm sm:inline-flex">
            ← Form
          </a>
        </div>
      </div>

      {loading && <p className="mt-4 text-sm text-slate-500">Loading statistics…</p>}
      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      {stats && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard label="Total Registrations" value={stats.totalRegistrations} hero />
            <StatCard label="Today" value={stats.todayCount} />
            <StatCard label="Labelled" value={stats.labelledCount} />
            <StatCard label="Unlabelled" value={stats.unlabelledCount} />
            <StatCard
              label="Avg Typing Speed"
              value={stats.averageTypingSpeedWpm != null ? `${stats.averageTypingSpeedWpm.toFixed(1)} WPM` : "—"}
            />
            <StatCard
              label="Avg Completion Time"
              value={stats.averageCompletionTimeMs != null ? `${(stats.averageCompletionTimeMs / 1000).toFixed(1)}s` : "—"}
            />
            <StatCard label="Disposable Emails" value={stats.disposableEmailCount} />
            <StatCard label="Headless / WebDriver" value={`${stats.headlessCount} / ${stats.webdriverCount}`} />
          </div>

          <div className="card rounded-2xl p-5">
            <p className="mb-3 text-sm font-bold text-slate-900">Registrations by label</p>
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

          <div className="grid gap-4 sm:grid-cols-2">
            <ChartCard title="Browser Distribution" data={stats.browserDistribution} />
            <ChartCard title="OS Distribution" data={stats.osDistribution} />
            <ChartCard title="Country Distribution" data={stats.countryDistribution} />
            <ChartCard title="Email Domain Distribution" data={stats.emailDomainDistribution} />
          </div>

          <div className="card rounded-2xl p-5">
            <p className="mb-1 text-sm font-bold text-slate-900">
              Recent registrations — set the research label
              {stats && (
                <span className="ml-2 text-xs font-medium text-slate-400">
                  (showing {recent.length} of {stats.totalRegistrations})
                </span>
              )}
            </p>
            {stats && recent.length < stats.totalRegistrations && (
              <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                Only {recent.length} of {stats.totalRegistrations} rows loaded — the list refreshes automatically every 15 seconds. If this persists, press Refresh.
              </p>
            )}
            <p className="mb-4 text-xs text-slate-500">
              Public registrations arrive labelled GENUINE_USER automatically. Change any row to BOT / DUPLICATE / SUSPICIOUS when the captured signals show abuse — the labels are what model validation uses, and changes save immediately.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email domain</th>
                    <th className="py-2 pr-3">Task</th>
                    <th className="py-2 pr-3">Typing</th>
                    <th className="py-2 pr-3">Browser</th>
                    <th className="py-2 pr-3">Country</th>
                    <th className="py-2 pr-3">Label</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 align-top transition hover:bg-slate-50">
                      <td className="py-2.5 pr-3 text-xs text-slate-400">{new Date(r.registeredAt).toLocaleString()}</td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {r.fullName}
                        {r.isDisposableEmail && (
                          <span className="ml-1 rounded bg-red-100 px-1 text-[10px] font-bold text-red-700">TEMP</span>
                        )}
                        {(r.headlessBrowser || r.webdriverDetected) && (
                          <span className="ml-1 rounded bg-slate-900 px-1 text-[10px] font-bold text-white">BOT?</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">{r.emailDomain ?? "—"}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{r.studyTask ?? "—"}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{r.typingSpeed != null ? `${r.typingSpeed.toFixed(0)} WPM` : "—"}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{r.browser ?? "—"}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{r.country ?? "—"}</td>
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
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => deleteRegistrationRow(r)}
                          disabled={deletingId === r.id || savingId === r.id}
                          className="btn-quiet !border-red-200 !bg-red-50 !px-2.5 !py-1.5 !text-xs !text-red-700 hover:!bg-red-100 disabled:opacity-50"
                        >
                          {deletingId === r.id ? "Deleting…" : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {recent.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-sm text-slate-400">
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

function StatCard({ label, value, hero = false }: { label: string; value: string | number; hero?: boolean }) {
  return (
    <div className={`card rounded-2xl p-4 sm:p-5 ${hero ? "border-brand-200 bg-brand-50/50" : ""}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`font-serif-display mt-1 font-semibold text-slate-900 ${hero ? "text-4xl" : "text-3xl"}`}>{value}</p>
    </div>
  );
}

function ChartCard({ title, data }: { title: string; data: DistributionRow[] }) {
  return (
    <div className="card rounded-2xl p-5">
      <p className="mb-3 text-sm font-bold text-slate-900">{title}</p>
      {data.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-400">No data yet</p>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.slice(0, 10)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
              <Tooltip
                contentStyle={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" fill="#2145f5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
