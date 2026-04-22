import Link from "next/link";
import type { ReactNode } from "react";

import { requirePaidPageAccess } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }): Promise<ReactNode> {
  const session = await requirePaidPageAccess();

  return (
    <main className="min-h-screen bg-[#0d1117]">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm text-slate-300">Logged in as {session.email}</p>
            <h1 className="text-xl font-semibold text-white">JWT Security Dashboard</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard" className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-200">
              Overview
            </Link>
            <Link
              href="/dashboard/scans"
              className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-200"
            >
              Scans
            </Link>
            <form action="/api/paywall/logout" method="post">
              <button
                type="submit"
                className="rounded-md border border-red-800/80 px-3 py-2 text-sm text-red-200 transition hover:border-red-600 hover:text-red-100"
              >
                Sign Out
              </button>
            </form>
          </div>
        </header>

        {children}
      </div>
    </main>
  );
}
