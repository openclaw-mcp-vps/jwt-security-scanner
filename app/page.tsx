import Link from "next/link";
import { redirect } from "next/navigation";
import { setSession } from "@/lib/auth";
import { getCheckoutUrl } from "@/lib/lemonsqueezy";
import { PricingTable } from "@/components/pricing-table";

async function startSession(formData: FormData) {
  "use server";

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    redirect("/?error=Enter a valid work email");
  }

  await setSession(email);
  redirect("/dashboard");
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const checkoutUrl = getCheckoutUrl();
  const query = await searchParams;

  return (
    <main>
      <header className="container" style={{ padding: "1rem 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>jwt-security-scanner</strong>
        <Link href="/dashboard" className="btn btn-secondary">Dashboard</Link>
      </header>

      <section className="container" style={{ padding: "2.2rem 0 1.4rem", display: "grid", gap: "1rem" }}>
        <span className="badge" style={{ width: "fit-content" }}>Automated JWT Security Testing</span>
        <h1 style={{ fontSize: "clamp(2rem, 4.8vw, 3.4rem)", lineHeight: 1.08, margin: 0, maxWidth: 920 }}>
          Catch JWT implementation flaws before they become account takeovers.
        </h1>
        <p className="muted" style={{ fontSize: "1.08rem", margin: 0, maxWidth: 840 }}>
          JWT Security Scanner crawls your production-like flows, detects weak secrets, algorithm confusion paths, and broken validation checks, then ships remediation guidance your team can implement in one sprint.
        </p>

        <form action={startSession} className="card" style={{ padding: "1rem", display: "grid", gap: "0.7rem", maxWidth: 540 }}>
          <label htmlFor="email" className="muted">Sign in with work email</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="security@yourcompany.com"
            style={{ width: "100%", padding: "0.74rem", borderRadius: "10px", border: "1px solid #2f425d", background: "#0f1723", color: "#e6edf3" }}
          />
          <button type="submit" className="btn btn-primary">Open Dashboard</button>
          {query?.error ? <p style={{ margin: 0, color: "#ff8f87" }}>{query.error}</p> : null}
        </form>
      </section>

      <section className="container" style={{ padding: "1.2rem 0" }}>
        <h2 className="section-title">Why teams miss JWT flaws</h2>
        <div className="grid-auto">
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>Manual audits are episodic</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              One-time pentests miss regressions introduced by routine auth refactors and framework upgrades.
            </p>
          </article>
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>Generic scanners miss auth context</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              Most tools flag generic headers but fail to analyze token handling and trust boundaries.
            </p>
          </article>
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>Security teams are overloaded</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              Growth-stage teams need reliable, repeatable checks that engineers can run without specialist support.
            </p>
          </article>
        </div>
      </section>

      <section className="container" style={{ padding: "1.2rem 0" }}>
        <h2 className="section-title">How the scanner works</h2>
        <div className="grid-auto">
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>1. Crawl real app routes</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              Headless browser + HTTP crawling discovers auth paths, token usage patterns, and runtime signals.
            </p>
          </article>
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>2. Analyze JWT behavior</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              Engine checks for weak secrets, unsafe algorithms, missing claims, and improper token storage.
            </p>
          </article>
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>3. Ship developer fixes</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              Findings include severity, evidence, and remediation instructions fit for backlog tickets or CI gates.
            </p>
          </article>
        </div>
      </section>

      <section className="container" style={{ padding: "1.2rem 0" }}>
        <h2 className="section-title">Pricing</h2>
        <div style={{ maxWidth: 480 }}>
          <PricingTable checkoutUrl={checkoutUrl} />
        </div>
      </section>

      <section className="container" style={{ padding: "1.2rem 0 2.4rem" }}>
        <h2 className="section-title">FAQ</h2>
        <div className="grid-auto">
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>Can we run this in CI/CD?</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              Yes. Trigger scans via API and block merges when critical JWT vulnerabilities are discovered.
            </p>
          </article>
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>Does it support SPA and SSR apps?</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              The crawler uses both browser runtime inspection and HTTP parsing, so it covers common React, Next.js, and server-rendered flows.
            </p>
          </article>
          <article className="card" style={{ padding: "1rem" }}>
            <h3 style={{ marginTop: 0 }}>How does access control work?</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              Dashboard access starts with a work email session and unlocks scanner execution after subscription verification.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
