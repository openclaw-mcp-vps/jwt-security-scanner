"use client";

import { useState } from "react";
import { Loader2, Play } from "lucide-react";

type ScanResponse = {
  id: string;
  targetUrl: string;
  status: string;
};

export function ScanForm({ onCreated }: { onCreated: (scan: ScanResponse) => void }) {
  const [targetUrl, setTargetUrl] = useState("");
  const [depth, setDepth] = useState("6");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUrl, maxPages: Number(depth) })
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Scan failed");
      }

      const created = (await response.json()) as ScanResponse;
      onCreated(created);
      setTargetUrl("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start scan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card" style={{ padding: "1rem", display: "grid", gap: "0.8rem" }}>
      <div>
        <label htmlFor="target" className="muted" style={{ display: "block", marginBottom: "0.4rem" }}>
          Target application URL
        </label>
        <input
          id="target"
          type="url"
          required
          placeholder="https://app.yourcompany.com"
          value={targetUrl}
          onChange={(event) => setTargetUrl(event.target.value)}
          style={{
            width: "100%",
            padding: "0.7rem",
            borderRadius: "10px",
            border: "1px solid #31415b",
            background: "#0f1723",
            color: "#e6edf3"
          }}
        />
      </div>

      <div>
        <label htmlFor="depth" className="muted" style={{ display: "block", marginBottom: "0.4rem" }}>
          Max pages to crawl
        </label>
        <input
          id="depth"
          type="number"
          min={1}
          max={25}
          value={depth}
          onChange={(event) => setDepth(event.target.value)}
          style={{
            width: "100%",
            padding: "0.7rem",
            borderRadius: "10px",
            border: "1px solid #31415b",
            background: "#0f1723",
            color: "#e6edf3"
          }}
        />
      </div>

      <button className="btn btn-primary" disabled={loading} type="submit">
        {loading ? (
          <span style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
            <Loader2 size={16} className="animate-spin" /> Running scan...
          </span>
        ) : (
          <span style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
            <Play size={16} /> Start JWT Scan
          </span>
        )}
      </button>

      {error ? (
        <p style={{ color: "#ff8f87", margin: 0, fontSize: "0.92rem" }}>
          {error}
        </p>
      ) : null}
    </form>
  );
}
