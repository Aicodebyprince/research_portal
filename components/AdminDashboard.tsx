"use client";

import { useEffect, useState } from "react";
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
  browserDistribution: DistributionRow[];
  osDistribution: DistributionRow[];
  averageTypingSpeed: number | null;
  averageCompletionTimeMs: number | null;
}

const TOKEN_STORAGE_KEY = "rbdcp_admin_token";

export default function AdminDashboard() {
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    fetch("/api/admin/stats", { headers: { "x-admin-token": token } })
      .then(async (res) => {
        if (!res.ok) throw new Error("Invalid access token or server error.");
        return res.json();
      })
      .then((data: StatsResponse) => {
        setStats(data);
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      })
      .catch((err) => {
        setError(err.message);
        setStats(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (!token) {
    return (
      <div className="mx-auto mt-24 max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">Admin Access</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter the researcher access token to view collected data.
        </p>
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setToken(tokenInput);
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
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Research Admin Panel</h1>
          <p className="text-sm text-slate-500">
            Registration Behavior Data Collection Portal — MSc Computer Science Research
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/api/admin/export?token=${encodeURIComponent(token)}`}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Export Dataset CSV
          </a>
          <button
            onClick={() => {
              window.localStorage.removeItem(TOKEN_STORAGE_KEY);
              setToken("");
              setStats(null);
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
            <StatCard label="Total Participants" value={stats.totalParticipants} />
            <StatCard label="Total Registrations" value={stats.totalRegistrations} />
            <StatCard
              label="Avg. Typing Speed"
              value={
                stats.averageTypingSpeed != null
                  ? `${stats.averageTypingSpeed.toFixed(1)} cpm`
                  : "—"
              }
            />
            <StatCard
              label="Avg. Completion Time"
              value={
                stats.averageCompletionTimeMs != null
                  ? `${(stats.averageCompletionTimeMs / 1000).toFixed(1)}s`
                  : "—"
              }
            />
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <ChartCard title="Browser Distribution" data={stats.browserDistribution} />
            <ChartCard title="OS Distribution" data={stats.osDistribution} />
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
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
            <BarChart data={data}>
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
