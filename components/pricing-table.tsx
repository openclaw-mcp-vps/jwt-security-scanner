"use client";

import Script from "next/script";
import { ShieldCheck, ScanSearch, Fingerprint } from "lucide-react";

export function PricingTable({ checkoutUrl }: { checkoutUrl: string | null }) {
  return (
    <div className="card" style={{ padding: "1.2rem" }}>
      <Script src="https://app.lemonsqueezy.com/js/lemon.js" strategy="afterInteractive" />

      <div style={{ marginBottom: "1rem" }}>
        <span className="badge">Security Tools</span>
        <h3 style={{ margin: "0.75rem 0 0.4rem", fontSize: "1.5rem" }}>JWT Security Scanner Pro</h3>
        <p className="muted" style={{ margin: 0 }}>
          Continuous JWT vulnerability testing for fast-moving product teams.
        </p>
      </div>

      <p style={{ fontSize: "2rem", margin: "0.2rem 0 0.5rem" }}>
        $14<span className="muted" style={{ fontSize: "1rem" }}>/month</span>
      </p>

      <ul style={{ listStyle: "none", padding: 0, margin: "1rem 0", display: "grid", gap: "0.55rem" }}>
        <li style={{ display: "flex", gap: "0.55rem", alignItems: "center" }}><ScanSearch size={16} /> Crawl up to 250 pages per scan</li>
        <li style={{ display: "flex", gap: "0.55rem", alignItems: "center" }}><Fingerprint size={16} /> Weak secret and algorithm checks</li>
        <li style={{ display: "flex", gap: "0.55rem", alignItems: "center" }}><ShieldCheck size={16} /> CI-ready JSON reports</li>
      </ul>

      {checkoutUrl ? (
        <a href={checkoutUrl} className="btn btn-primary lemonsqueezy-button" style={{ display: "inline-block", width: "100%", textAlign: "center" }}>
          Unlock Scanner Access
        </a>
      ) : (
        <button className="btn btn-secondary" style={{ width: "100%" }} disabled>
          Configure Lemon Squeezy product ID to enable checkout
        </button>
      )}

      <p className="muted" style={{ marginTop: "0.75rem", marginBottom: 0, fontSize: "0.82rem" }}>
        After payment, return to dashboard and click "Verify purchase access".
      </p>
    </div>
  );
}
