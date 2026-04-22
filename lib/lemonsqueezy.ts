import { createHmac, timingSafeEqual } from "node:crypto";

interface NormalizedPurchasePayload {
  email: string;
  provider: "stripe" | "lemonsqueezy";
  customerId?: string;
  orderId?: string;
  raw: unknown;
}

function safeCompareHex(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, "hex");
  const bufferB = Buffer.from(b, "hex");

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return timingSafeEqual(bufferA, bufferB);
}

export function verifyStripeWebhookSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader || !secret) {
    return false;
  }

  const fields = signatureHeader.split(",").reduce<Record<string, string[]>>((acc, part) => {
    const [key, value] = part.split("=");

    if (!key || !value) {
      return acc;
    }

    const existing = acc[key] ?? [];
    existing.push(value);
    acc[key] = existing;

    return acc;
  }, {});

  const timestamp = fields.t?.[0];
  const v1Signatures = fields.v1 ?? [];

  if (!timestamp || v1Signatures.length === 0) {
    return false;
  }

  const timestampSeconds = Number.parseInt(timestamp, 10);

  if (!Number.isFinite(timestampSeconds)) {
    return false;
  }

  const currentTimeSeconds = Math.floor(Date.now() / 1000);

  if (Math.abs(currentTimeSeconds - timestampSeconds) > 60 * 5) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedSignature = createHmac("sha256", secret).update(signedPayload).digest("hex");

  return v1Signatures.some((signature) => safeCompareHex(expectedSignature, signature));
}

export function verifyLemonSqueezyWebhookSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader || !secret) {
    return false;
  }

  const expectedSignature = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeCompareHex(expectedSignature, signatureHeader);
}

export function extractPurchaseFromWebhook(payload: unknown): NormalizedPurchasePayload | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const asRecord = payload as Record<string, unknown>;

  const stripeType = typeof asRecord.type === "string" ? asRecord.type : null;

  if (stripeType === "checkout.session.completed") {
    const data = asRecord.data as Record<string, unknown> | undefined;
    const object = data?.object as Record<string, unknown> | undefined;

    const email =
      (typeof object?.customer_email === "string" && object.customer_email) ||
      (typeof (object?.customer_details as Record<string, unknown> | undefined)?.email === "string"
        ? ((object?.customer_details as Record<string, unknown>).email as string)
        : null);

    if (!email) {
      return null;
    }

    return {
      email,
      provider: "stripe",
      customerId: typeof object?.customer === "string" ? object.customer : undefined,
      orderId: typeof object?.id === "string" ? object.id : undefined,
      raw: payload
    };
  }

  const meta = asRecord.meta as Record<string, unknown> | undefined;
  const eventName = typeof meta?.event_name === "string" ? meta.event_name : null;

  if (eventName === "order_created" || eventName === "subscription_created") {
    const data = asRecord.data as Record<string, unknown> | undefined;
    const attributes = data?.attributes as Record<string, unknown> | undefined;

    const email =
      (typeof attributes?.user_email === "string" && attributes.user_email) ||
      (typeof attributes?.customer_email === "string" ? attributes.customer_email : null);

    if (!email) {
      return null;
    }

    return {
      email,
      provider: "lemonsqueezy",
      customerId: typeof attributes?.customer_id === "string" ? attributes.customer_id : undefined,
      orderId: typeof data?.id === "string" ? data.id : undefined,
      raw: payload
    };
  }

  return null;
}
