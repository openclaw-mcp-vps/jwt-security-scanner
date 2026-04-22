"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { ScanRecord } from "@/lib/database";

interface ScanResultsProps {
  scan: ScanRecord;
  history: ScanRecord[];
}

const severityColors: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#22d3ee",
  info: "#64748b"
};

export function ScanResults({ scan, history }: ScanResultsProps) {
  const severityData = [
    { name: "critical", value: scan.summary.critical },
    { name: "high", value: scan.summary.high },
    { name: "medium", value: scan.summary.medium },
    { name: "low", value: scan.summary.low },
    { name: "info", value: scan.summary.info }
  ].filter((entry) => entry.value > 0);

  const trendData = history
    .slice()
    .reverse()
    .slice(-8)
    .map((entry) => ({
      date: new Date(entry.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      score: entry.summary.securityScore
    }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
        <h3 className="text-base font-semibold text-white">Severity distribution</h3>
        <p className="mt-1 text-sm text-slate-300">Prioritize critical and high findings first.</p>

        <div className="mt-4 h-72">
          {severityData.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-md border border-slate-800 text-sm text-slate-400">
              No vulnerabilities detected in this scan.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie dataKey="value" data={severityData} outerRadius={95} innerRadius={50} paddingAngle={2}>
                  {severityData.map((entry) => (
                    <Cell key={entry.name} fill={severityColors[entry.name] ?? "#64748b"} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #1e293b",
                    borderRadius: 8,
                    color: "#e2e8f0"
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
        <h3 className="text-base font-semibold text-white">Security score trend</h3>
        <p className="mt-1 text-sm text-slate-300">Continuous scans make regressions visible after each release.</p>

        <div className="mt-4 h-72">
          {trendData.length < 2 ? (
            <div className="flex h-full items-center justify-center rounded-md border border-slate-800 text-sm text-slate-400">
              Run at least two scans to view score trend.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={{ stroke: "#334155" }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={{ stroke: "#334155" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #1e293b",
                    borderRadius: 8,
                    color: "#e2e8f0"
                  }}
                />
                <Bar dataKey="score" fill="#22d3ee" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
