import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { attachPaidAccessCookie } from "@/lib/auth";
import { getPurchaseByEmail } from "@/lib/database";

const unlockSchema = z.object({
  email: z.string().email()
});

async function readInput(request: NextRequest): Promise<{ email: string } | null> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const payload = await request.json();
    const parsed = unlockSchema.safeParse(payload);
    return parsed.success ? parsed.data : null;
  }

  const formData = await request.formData();
  const parsed = unlockSchema.safeParse({
    email: formData.get("email")
  });

  return parsed.success ? parsed.data : null;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let input: { email: string } | null = null;

  try {
    input = await readInput(request);
  } catch {
    input = null;
  }

  const wantsJson = (request.headers.get("accept") ?? "").includes("application/json");

  if (!input) {
    if (wantsJson) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    return NextResponse.redirect(new URL("/?paywall=invalid-email", request.url));
  }

  const purchase = await getPurchaseByEmail(input.email);

  if (!purchase) {
    if (wantsJson) {
      return NextResponse.json({ error: "No paid access found for this email" }, { status: 404 });
    }

    return NextResponse.redirect(new URL("/?paywall=not-found", request.url));
  }

  const response = wantsJson
    ? NextResponse.json({ unlocked: true })
    : NextResponse.redirect(new URL("/dashboard", request.url));

  return attachPaidAccessCookie(response, {
    email: purchase.email,
    provider: purchase.provider,
    purchasedAt: purchase.createdAt
  });
}
