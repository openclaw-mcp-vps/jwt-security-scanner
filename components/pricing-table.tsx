import { CheckCircle2, ShieldAlert } from "lucide-react";

const planFeatures = [
  "Unlimited JWT endpoint crawling across one production app",
  "Weak-secret and algorithm-confusion detection with exploit evidence",
  "Daily scheduled scans with alert-ready risk summaries",
  "GitHub webhook trigger for scans on deploy",
  "Detailed remediation guidance mapped to OWASP and CWE"
];

export function PricingTable() {
  return (
    <section id="pricing" className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 shadow-2xl shadow-slate-950/50 md:p-8">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h3 className="text-2xl font-semibold text-white md:text-3xl">Simple pricing for fast-moving teams</h3>
          <p className="mt-2 max-w-2xl text-sm text-slate-300 md:text-base">
            One plan built for Series A-C engineering teams that need security coverage without adding security headcount.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <ShieldAlert className="h-4 w-4" />
          Includes continuous scan automation
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-[1.5fr_1fr]">
        <ul className="space-y-3">
          {planFeatures.map((feature) => (
            <li key={feature} className="flex items-start gap-3 text-sm text-slate-200 md:text-base">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-5">
          <p className="text-xs uppercase tracking-wider text-cyan-200">Starter Security Plan</p>
          <div className="mt-2 flex items-end gap-1">
            <span className="text-4xl font-bold text-white">$14</span>
            <span className="pb-1 text-slate-300">/ month</span>
          </div>
          <p className="mt-2 text-sm text-slate-300">Hosted checkout. Cancel anytime. Upgrade as your app and threat surface grow.</p>
          <a
            href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
            className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            Buy Secure Access
          </a>
        </div>
      </div>
    </section>
  );
}
