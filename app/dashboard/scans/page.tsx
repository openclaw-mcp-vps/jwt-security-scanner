import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createScan, listScans } from "@/lib/database";
import { requirePaidPageAccess } from "@/lib/auth";
import { scheduleScan } from "@/lib/scanner/scan-runner";

const scanInputSchema = z.object({
  targetUrl: z.string().url("Enter a full URL including https://")
});

async function runScanAction(formData: FormData): Promise<void> {
  "use server";

  const session = await requirePaidPageAccess();

  const parsed = scanInputSchema.safeParse({
    targetUrl: formData.get("targetUrl")
  });

  if (!parsed.success) {
    redirect("/dashboard/scans?error=invalid-url");
  }

  const scan = await createScan(parsed.data.targetUrl, session.email);
  scheduleScan(scan.id, parsed.data.targetUrl);

  redirect(`/dashboard/scans/${scan.id}`);
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case "completed":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-200";
    case "running":
      return "border-cyan-500/40 bg-cyan-500/10 text-cyan-200";
    case "failed":
      return "border-red-500/40 bg-red-500/10 text-red-200";
    default:
      return "border-slate-600 bg-slate-700/30 text-slate-200";
  }
}

export default async function ScansPage() {
  const scans = await listScans(100);

  return (
    <section className="space-y-6">
      <article className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
        <h2 className="text-lg font-semibold text-white">Start a new JWT scan</h2>
        <p className="mt-2 text-sm text-slate-300">
          Enter your deployed app URL. The scanner crawls your app and checks JWT handling, cookie flags, token claims, and header validation patterns.
        </p>

        <form action={runScanAction} className="mt-4 flex flex-col gap-3 md:flex-row">
          <input
            name="targetUrl"
            required
            type="url"
            placeholder="https://app.example.com"
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-cyan-400"
          />
          <button type="submit" className="rounded-md bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300">
            Launch Scan
          </button>
        </form>
      </article>

      <article className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">Recent scans</h2>
          <span className="text-xs text-slate-400">{scans.length} total</span>
        </div>

        {scans.length === 0 ? (
          <p className="mt-4 text-sm text-slate-300">No scans yet. Launch your first scan above.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="px-3 py-2 font-medium">Target</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Score</th>
                  <th className="px-3 py-2 font-medium">Critical/High</th>
                  <th className="px-3 py-2 font-medium">Created</th>
                  <th className="px-3 py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {scans.map((scan) => (
                  <tr key={scan.id} className="border-b border-slate-900/80 text-slate-200">
                    <td className="px-3 py-3">{scan.targetUrl}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full border px-2 py-1 text-xs font-semibold uppercase ${statusBadgeClass(scan.status)}`}>
                        {scan.status}
                      </span>
                    </td>
                    <td className="px-3 py-3">{scan.summary.securityScore}</td>
                    <td className="px-3 py-3">
                      {scan.summary.critical}/{scan.summary.high}
                    </td>
                    <td className="px-3 py-3">{new Date(scan.createdAt).toLocaleString()}</td>
                    <td className="px-3 py-3">
                      <Link
                        href={`/dashboard/scans/${scan.id}`}
                        className="rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-200 transition hover:border-cyan-400 hover:text-cyan-100"
                      >
                        View report
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}
