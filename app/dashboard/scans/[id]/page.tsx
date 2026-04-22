import Link from "next/link";
import { notFound } from "next/navigation";

import { ScanResults } from "@/components/scan-results";
import { VulnerabilityCard } from "@/components/vulnerability-card";
import { getScanById, listScans } from "@/lib/database";

interface ScanDetailsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function ScanDetailsPage({ params }: ScanDetailsPageProps) {
  const { id } = await params;
  const scan = await getScanById(id);

  if (!scan) {
    notFound();
  }

  const history = await listScans(20);

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Scan report</p>
            <h2 className="mt-1 text-xl font-semibold text-white">{scan.targetUrl}</h2>
            <p className="mt-2 text-sm text-slate-300">
              Status: {scan.status} | Pages scanned: {scan.pagesScanned} | Security score: {scan.summary.securityScore}/100
            </p>
          </div>

          <Link
            href="/dashboard/scans"
            className="rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-cyan-200"
          >
            Back to scans
          </Link>
        </div>
      </div>

      <ScanResults scan={scan} history={history} />

      <article className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
        <h3 className="text-lg font-semibold text-white">Crawler timeline and observations</h3>

        {scan.findings.length === 0 ? (
          <p className="mt-3 text-sm text-slate-300">No crawl observations were stored for this scan.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            {scan.findings.map((finding) => (
              <li key={finding} className="rounded-md border border-slate-800 bg-slate-900/70 px-3 py-2">
                {finding}
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="space-y-4">
        <h3 className="text-lg font-semibold text-white">Vulnerabilities ({scan.vulnerabilities.length})</h3>

        {scan.vulnerabilities.length === 0 ? (
          <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100">
            No critical JWT implementation issues were detected in this scan window.
          </p>
        ) : (
          scan.vulnerabilities.map((vulnerability) => <VulnerabilityCard key={vulnerability.id} vulnerability={vulnerability} />)
        )}
      </article>
    </section>
  );
}
