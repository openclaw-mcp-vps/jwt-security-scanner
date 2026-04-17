import { NextResponse } from "next/server";
import { requirePaidAccess } from "@/lib/auth";
import { getScanById } from "@/lib/database";

export const runtime = "nodejs";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requirePaidAccess();
  if (!access.allowed) {
    return NextResponse.json({ error: access.reason }, { status: 403 });
  }

  const { id } = await context.params;
  const scan = await getScanById(id);
  if (!scan || scan.userEmail !== access.email) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  return NextResponse.json(scan);
}
