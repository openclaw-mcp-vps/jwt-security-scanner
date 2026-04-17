import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { VulnerabilityReport } from "@/components/vulnerability-report";
import { getSession, refreshPaidCookie } from "@/lib/auth";
import { getScanById } from "@/lib/database";

export default async function ScanDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session.email) {
    redirect("/");
  }

  const paid = session.paidCookie || (await refreshPaidCookie(session.email));
  if (!paid) {
    redirect("/dashboard");
  }

  const { id } = await params;
  const scan = await getScanById(id);
  if (!scan || scan.userEmail !== session.email) {
    notFound();
  }

  return (
    <main className="container" style={{ padding: "1.2rem 0 2rem", display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <p className="muted" style={{ margin: 0 }}>Target</p>
          <h1 style={{ margin: "0.2rem 0 0", wordBreak: "break-word" }}>{scan.targetUrl}</h1>
        </div>
        <Link href="/dashboard/scans" className="btn btn-secondary">Back to scans</Link>
      </div>

      <section className="card" style={{ padding: "1rem" }}>
        <p style={{ margin: 0 }}>
          <strong>Status:</strong> {scan.status}
        </p>
        <p className="muted" style={{ margin: "0.5rem 0 0" }}>
          Started: {new Date(scan.startedAt).toLocaleString()} {scan.completedAt ? `· Completed: ${new Date(scan.completedAt).toLocaleString()}` : ""}
        </p>
      </section>

      {scan.status === "failed" ? (
        <section className="card" style={{ padding: "1rem" }}>
          <h2 style={{ marginTop: 0 }}>Scan failed</h2>
          <p className="muted" style={{ marginBottom: 0 }}>{scan.error ?? "Unknown error"}</p>
        </section>
      ) : null}

      {scan.status === "completed" ? <VulnerabilityReport scan={scan} /> : null}
    </main>
  );
}
