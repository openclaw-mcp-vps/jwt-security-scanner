import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePaidAccess } from "@/lib/auth";
import { createScan, getScansByUser, updateScan } from "@/lib/database";
import { crawlTarget } from "@/lib/scanner/crawler";
import { detectVulnerabilities } from "@/lib/scanner/vulnerability-detector";

export const runtime = "nodejs";

const requestSchema = z.object({
  targetUrl: z.string().url(),
  maxPages: z.number().int().min(1).max(25).optional()
});

export async function GET() {
  const access = await requirePaidAccess();
  if (!access.allowed) {
    return NextResponse.json({ error: access.reason }, { status: 403 });
  }

  const scans = await getScansByUser(access.email);
  return NextResponse.json({ scans });
}

export async function POST(request: Request) {
  const access = await requirePaidAccess();
  if (!access.allowed) {
    return NextResponse.json({ error: access.reason }, { status: 403 });
  }

  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scan input", details: parsed.error.flatten() }, { status: 400 });
  }

  const created = await createScan({
    userEmail: access.email,
    targetUrl: parsed.data.targetUrl,
    status: "queued",
    startedAt: new Date().toISOString(),
    vulnerabilities: []
  });

  await updateScan(created.id, { status: "running" });

  try {
    const snapshot = await crawlTarget(parsed.data.targetUrl, parsed.data.maxPages ?? 8);
    const result = detectVulnerabilities(snapshot);

    const completed = await updateScan(created.id, {
      status: "completed",
      vulnerabilities: result.vulnerabilities,
      summary: {
        score: result.score,
        totalPages: result.pageCount,
        totalTokens: result.tokenCount
      },
      completedAt: new Date().toISOString()
    });

    return NextResponse.json(completed);
  } catch (error) {
    const failed = await updateScan(created.id, {
      status: "failed",
      error: error instanceof Error ? error.message : "Failed to run scan",
      completedAt: new Date().toISOString()
    });

    return NextResponse.json(failed, { status: 500 });
  }
}
