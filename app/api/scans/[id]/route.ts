import { NextRequest, NextResponse } from "next/server";

import { requirePaidApiAccess } from "@/lib/auth";
import { getScanById } from "@/lib/database";

interface ScanByIdRouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(request: NextRequest, context: ScanByIdRouteContext): Promise<NextResponse> {
  const paidSession = requirePaidApiAccess(request);

  if (paidSession instanceof NextResponse) {
    return paidSession;
  }

  const { id } = await context.params;
  const scan = await getScanById(id);

  if (!scan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  return NextResponse.json(
    {
      scan
    },
    {
      headers: {
        "cache-control": "no-store"
      }
    }
  );
}
