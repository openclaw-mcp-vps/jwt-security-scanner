import { NextRequest, NextResponse } from "next/server";

import { savePurchase } from "@/lib/database";
import {
  extractPurchaseFromWebhook,
  verifyLemonSqueezyWebhookSignature,
  verifyStripeWebhookSignature
} from "@/lib/lemonsqueezy";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    endpoint: "/api/webhooks/lemonsqueezy",
    accepts: ["Stripe Payment Link webhook events", "LemonSqueezy order events"],
    status: "ready"
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = await request.text();

  if (!secret) {
    return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET is not configured" }, { status: 500 });
  }

  const stripeSignature = request.headers.get("stripe-signature");
  const lemonSignature = request.headers.get("x-signature");

  let signatureValid = false;

  if (stripeSignature) {
    signatureValid = verifyStripeWebhookSignature(rawBody, stripeSignature, secret);
  } else if (lemonSignature) {
    signatureValid = verifyLemonSqueezyWebhookSignature(rawBody, lemonSignature, secret);
  }

  if (!signatureValid) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: unknown;

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid webhook JSON" }, { status: 400 });
  }

  const purchase = extractPurchaseFromWebhook(payload);

  if (!purchase) {
    return NextResponse.json({ received: true, ignored: true });
  }

  await savePurchase({
    email: purchase.email,
    provider: purchase.provider,
    customerId: purchase.customerId,
    orderId: purchase.orderId,
    raw: purchase.raw
  });

  return NextResponse.json({ received: true, stored: true });
}
