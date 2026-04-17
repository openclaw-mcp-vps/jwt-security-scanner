import Link from "next/link";
import { redirect } from "next/navigation";
import { clearSession, getSession, refreshPaidCookie } from "@/lib/auth";
import { getScansByUser } from "@/lib/database";
import { getCheckoutUrl } from "@/lib/lemonsqueezy";
import { PricingTable } from "@/components/pricing-table";

async function logout() {
  "use server";
  await clearSession();
  redirect("/");
}

async function verifyAccess() {
  "use server";
  const session = await getSession();
  if (!session.email) {
    redirect("/");
  }
  await refreshPaidCookie(session.email);
  redirect("/dashboard");
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session.email) {
    redirect("/");
  }

  const paid = session.paidCookie || (await refreshPaidCookie(session.email));
  const scans = await getScansByUser(session.email);
  const latest = scans.slice(0, 3);

  return (
    <main className="container" style={{ padding: "1.2rem 0 2rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <p className="muted" style={{ margin: 0 }}>Signed in as {session.email}</p>
          <h1 style={{ margin: "0.3rem 0 0" }}>Security Dashboard</h1>
        </div>
        <div style={{ display: "flex", gap: "0.6rem" }}>
          <Link href="/dashboard/scans" className="btn btn-primary">Open Scans</Link>
          <form action={logout}>
            <button className="btn btn-secondary" type="submit">Log out</button>
          </form>
        </div>
      </header>

      <section style={{ marginTop: "1rem" }} className="grid-auto">
        <article className="card" style={{ padding: "1rem" }}>
          <p className="muted" style={{ margin: 0 }}>Total scans</p>
          <p style={{ fontSize: "1.8rem", margin: "0.2rem 0 0" }}>{scans.length}</p>
        </article>
        <article className="card" style={{ padding: "1rem" }}>
          <p className="muted" style={{ margin: 0 }}>Access</p>
          <p style={{ fontSize: "1.8rem", margin: "0.2rem 0 0" }}>{paid ? "Paid" : "Locked"}</p>
        </article>
        <article className="card" style={{ padding: "1rem" }}>
          <p className="muted" style={{ margin: 0 }}>Critical findings (latest 3 scans)</p>
          <p style={{ fontSize: "1.8rem", margin: "0.2rem 0 0" }}>
            {latest.reduce((sum, scan) => sum + scan.vulnerabilities.filter((v) => v.severity === "critical").length, 0)}
          </p>
        </article>
      </section>

      {!paid ? (
        <section style={{ marginTop: "1.2rem", display: "grid", gap: "0.8rem" }}>
          <div className="card" style={{ padding: "1rem" }}>
            <h2 style={{ marginTop: 0 }}>Unlock scanner execution</h2>
            <p className="muted" style={{ margin: "0.6rem 0 0" }}>
              Run checkout, then verify purchase to activate paid cookie access for this browser.
            </p>
            <form action={verifyAccess} style={{ marginTop: "0.8rem" }}>
              <button className="btn btn-secondary" type="submit">Verify purchase access</button>
            </form>
          </div>
          <div style={{ maxWidth: 500 }}>
            <PricingTable checkoutUrl={getCheckoutUrl(session.email)} />
          </div>
        </section>
      ) : (
        <section style={{ marginTop: "1.2rem" }}>
          <h2 style={{ margin: "0 0 0.6rem" }}>Recent scans</h2>
          {latest.length === 0 ? (
            <p className="muted">No scans yet. Start one from the scans page.</p>
          ) : (
            <div style={{ display: "grid", gap: "0.7rem" }}>
              {latest.map((scan) => (
                <Link href={`/dashboard/scans/${scan.id}`} className="card" style={{ padding: "0.9rem" }} key={scan.id}>
                  <p style={{ margin: 0, fontWeight: 600 }}>{scan.targetUrl}</p>
                  <p className="muted" style={{ margin: "0.45rem 0 0" }}>
                    {scan.status} · {scan.vulnerabilities.length} findings · score {scan.summary?.score ?? "-"}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
