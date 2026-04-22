import Link from "next/link";

import { listScans } from "@/lib/database";

export default async function DashboardPage() {
  const scans = await listScans(25);
  const latest = scans[0] ?? null;

  const aggregate = scans.reduce(
    (acc, scan) => {
      acc.critical += scan.summary.critical;
      acc.high += scan.summary.high;
      acc.medium += scan.summary.medium;
      acc.low += scan.summary.low;
      acc.info += scan.summary.info;
      return acc;
    },
    {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0
    }
  );

  return (
    <section className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <article className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">Total scans</p>
          <p className="mt-2 text-3xl font-semibold text-white">{scans.length}</p>
        </article>

        <article className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <p className="text-xs uppercase tracking-wide text-red-200">Critical findings</p>
          <p className="mt-2 text-3xl font-semibold text-red-100">{aggregate.critical}</p>
        </article>

        <article className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
          <p className="text-xs uppercase tracking-wide text-orange-200">High findings</p>
          <p className="mt-2 text-3xl font-semibold text-orange-100">{aggregate.high}</p>
        </article>

        <article className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4">
          <p className="text-xs uppercase tracking-wide text-cyan-200">Latest score</p>
          <p className="mt-2 text-3xl font-semibold text-cyan-100">{latest ? `${latest.summary.securityScore}/100` : "--"}</p>
        </article>
      </div>

      <article className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
        <h2 className="text-lg font-semibold text-white">Latest scan</h2>

        {latest ? (
          <div className="mt-4 space-y-2 text-sm text-slate-300">
            <p>
              <span className="font-medium text-slate-100">Target:</span> {latest.targetUrl}
            </p>
            <p>
              <span className="font-medium text-slate-100">Status:</span> {latest.status}
            </p>
            <p>
              <span className="font-medium text-slate-100">Pages scanned:</span> {latest.pagesScanned}
            </p>
            <p>
              <span className="font-medium text-slate-100">Critical/High:</span> {latest.summary.critical}/{latest.summary.high}
            </p>
            <Link
              href={`/dashboard/scans/${latest.id}`}
              className="mt-3 inline-flex rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-sm font-medium text-cyan-200 transition hover:border-cyan-400 hover:text-cyan-100"
            >
              Review findings
            </Link>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-300">No scans yet. Start your first scan from the Scans tab.</p>
        )}
      </article>
    </section>
  );
}
