import { NextResponse } from "next/server";
import { createPurchase } from "@/lib/database";
import { parseWebhookPayload, verifyLemonWebhook } from "@/lib/lemonsqueezy";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");

  if (!verifyLemonWebhook(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  try {
    const event = parseWebhookPayload(rawBody);

    if (event.meta.event_name === "order_created" || event.meta.event_name === "subscription_created") {
      const email = event.data.attributes.user_email ?? String(event.data.attributes.custom_data?.email ?? "");
      if (email) {
        await createPurchase({
          email: email.toLowerCase(),
          orderId: event.data.id,
          source: "lemonsqueezy"
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Webhook parse error",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 400 }
    );
  }
}
