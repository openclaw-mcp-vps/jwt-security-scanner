import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

import { requirePaidApiAccess } from "@/lib/auth";
import { createScan, listScans } from "@/lib/database";
import { scheduleScan } from "@/lib/scanner/scan-runner";

const createScanSchema = z.object({
  targetUrl: z.string().url(),
  triggerSource: z.string().min(2).max(100).optional()
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  const paidSession = requirePaidApiAccess(request);

  if (paidSession instanceof NextResponse) {
    return paidSession;
  }

  const scans = await listScans(100);
  return NextResponse.json(
    {
      scans
    },
    {
      headers: {
        "cache-control": "no-store"
      }
    }
  );
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const paidSession = requirePaidApiAccess(request);

  if (paidSession instanceof NextResponse) {
    return paidSession;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createScanSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request payload",
        details: parsed.error.flatten()
      },
      { status: 400 }
    );
  }

  const scan = await createScan(parsed.data.targetUrl, paidSession.email);
  scheduleScan(scan.id, parsed.data.targetUrl);

  return NextResponse.json(
    {
      message: "Scan queued",
      scan
    },
    {
      status: 202,
      headers: {
        "cache-control": "no-store"
      }
    }
  );
}
