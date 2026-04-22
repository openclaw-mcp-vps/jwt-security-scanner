import { ArrowRight, Bug, CheckCircle2, Lock, Shield, TimerReset } from "lucide-react";
import Link from "next/link";

import { PricingTable } from "@/components/pricing-table";

const faqItems = [
  {
    question: "How is this different from static security scanners?",
    answer:
      "Most static scanners flag generic JWT smells. This scanner actively crawls your deployed app, inspects real responses, cookies, and token flows, then maps findings to exploit paths your team can actually fix."
  },
  {
    question: "Will this block our CI pipeline?",
    answer:
      "No. GitHub/webhook-triggered scans run asynchronously. Your pipeline can fetch the latest score and vulnerability delta via API to decide whether to block deployment."
  },
  {
    question: "Can we use this without a dedicated security team?",
    answer:
      "Yes. Findings include priority, exploit context, and remediation steps tied to OWASP and CWE so product engineers can close auth risks quickly."
  },
  {
    question: "How do we unlock the dashboard after payment?",
    answer:
      "After checkout, send Stripe webhook events to `/api/webhooks/lemonsqueezy`. Then enter the same receipt email below to receive a secure access cookie."
  }
];

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <header className="mb-16 flex items-center justify-between">
          <div className="flex items-center gap-3 text-white">
            <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 p-2">
              <Shield className="h-5 w-5 text-cyan-300" />
            </div>
            <span className="text-sm font-semibold tracking-wide text-slate-100">jwt-security-scanner</span>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm font-medium text-slate-100 transition hover:border-cyan-500/40 hover:text-cyan-200"
          >
            Open Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </header>

        <section className="grid gap-10 pb-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <span className="inline-flex rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">
              Automated JWT Vulnerability Scanner
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight text-white sm:text-5xl">
              Catch JWT auth flaws before they become account takeovers.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Crawl your production web app, surface weak secrets, algorithm confusion risks, unsafe token storage, and broken validation patterns, then ship fixes with clear exploit evidence and remediation guidance.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                Start Scanning for $14/mo
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/dashboard/scans"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-200"
              >
                View Scanner Workflow
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-slate-950/50">
            <p className="text-sm font-semibold text-slate-100">Why teams buy this quickly</p>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex gap-3">
                <Bug className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                JWT bugs are often subtle and bypass normal QA checks until an incident happens.
              </li>
              <li className="flex gap-3">
                <TimerReset className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                Manual security audits are expensive snapshots that miss regressions after each release.
              </li>
              <li className="flex gap-3">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                This scanner continuously checks auth flows and gives engineering-ready fixes.
              </li>
            </ul>
          </div>
        </section>

        <section className="grid gap-5 pb-16 md:grid-cols-3">
          <article className="rounded-xl border border-slate-800 bg-slate-950/65 p-5">
            <h2 className="text-lg font-semibold text-white">Problem</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Fast product teams commonly ship JWT anti-patterns like long-lived tokens, weak HMAC secrets, and cookie misconfiguration that create direct account takeover paths.
            </p>
          </article>

          <article className="rounded-xl border border-slate-800 bg-slate-950/65 p-5">
            <h2 className="text-lg font-semibold text-white">Solution</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Automated crawling and JWT analysis identify exploitable auth flaws, rank severity, and provide remediation details mapped to OWASP and CWE.
            </p>
          </article>

          <article className="rounded-xl border border-slate-800 bg-slate-950/65 p-5">
            <h2 className="text-lg font-semibold text-white">Outcome</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Engineering leads gain continuous security confidence in CI/CD without hiring dedicated appsec staff or running one-off consulting audits.
            </p>
          </article>
        </section>

        <PricingTable />

        <section className="mt-12 grid gap-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-6 md:grid-cols-[1fr_1fr] md:p-8">
          <div>
            <h2 className="text-2xl font-semibold text-white">Unlock your paid dashboard</h2>
            <p className="mt-3 text-sm text-slate-300">
              After checkout and webhook delivery, enter your Stripe receipt email to set your access cookie for dashboard and scanner APIs.
            </p>
          </div>

          <form action="/api/paywall/unlock" method="post" className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <label htmlFor="email" className="text-sm font-medium text-slate-100">
              Purchase Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="security@your-startup.com"
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-cyan-400"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Unlock Access
              <CheckCircle2 className="h-4 w-4" />
            </button>
            <p className="text-xs text-slate-400">This stores an HTTP-only signed cookie for dashboard access.</p>
          </form>
        </section>

        <section id="faq" className="mt-14">
          <h2 className="text-2xl font-semibold text-white">FAQ</h2>
          <div className="mt-5 space-y-3">
            {faqItems.map((item) => (
              <details key={item.question} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <summary className="cursor-pointer list-none text-sm font-semibold text-slate-100">{item.question}</summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
