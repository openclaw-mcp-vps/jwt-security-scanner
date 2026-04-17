"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ScanForm } from "@/components/scan-form";

type ScanItem = {
  id: string;
  targetUrl: string;
  status: "queued" | "running" | "completed" | "failed";
  startedAt: string;
  summary?: { score: number };
  vulnerabilities: Array<{ severity: "critical" | "high" | "medium" | "low" }>;
};

export default function ScansPage() {
  const [scans, setScans] = useState<ScanItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function loadScans() {
    try {
      const response = await fetch("/api/scans", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Failed to load scans");
      }
      const body = (await response.json()) as { scans: ScanItem[] };
      setScans(body.scans);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load scans");
    }
  }

  useEffect(() => {
    loadScans();
  }, []);

  return (
    <main className="container" style={{ padding: "1.2rem 0 2rem", display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <p className="muted" style={{ margin: 0 }}>Scanner execution</p>
          <h1 style={{ margin: "0.2rem 0 0" }}>JWT Scans</h1>
        </div>
        <Link href="/dashboard" className="btn btn-secondary">Back to Dashboard</Link>
      </div>

      <ScanForm onCreated={(scan) => setScans((current) => [scan as ScanItem, ...current])} />

      <section className="card" style={{ padding: "1rem" }}>
        <h2 style={{ margin: "0 0 0.7rem" }}>Scan history</h2>
        {error ? <p style={{ color: "#ff8f87" }}>{error}</p> : null}

        {scans.length === 0 ? (
          <p className="muted" style={{ marginBottom: 0 }}>No scans have been created yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Target</th>
                  <th>Status</th>
                  <th>Findings</th>
                  <th>Score</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {scans.map((scan) => (
                  <tr key={scan.id}>
                    <td>{scan.targetUrl}</td>
                    <td>{scan.status}</td>
                    <td>{scan.vulnerabilities.length}</td>
                    <td>{scan.summary?.score ?? "-"}</td>
                    <td>
                      <Link href={`/dashboard/scans/${scan.id}`} className="btn btn-secondary" style={{ display: "inline-block" }}>
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
