import crypto from "node:crypto";
import { z } from "zod";

const webhookEventSchema = z.object({
  meta: z.object({
    event_name: z.string()
  }),
  data: z.object({
    id: z.string(),
    attributes: z.object({
      user_email: z.string().email().optional(),
      custom_data: z.record(z.any()).optional()
    })
  })
});

export type LemonWebhookEvent = z.infer<typeof webhookEventSchema>;

export function verifyLemonWebhook(rawBody: string, signature: string | null) {
  const secret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;
  if (!secret || !signature) {
    return false;
  }

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected, "utf-8"), Buffer.from(signature, "utf-8"));
}

export function parseWebhookPayload(rawBody: string) {
  const parsed = JSON.parse(rawBody);
  return webhookEventSchema.parse(parsed);
}

export function getCheckoutUrl(prefillEmail?: string) {
  const productId = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID;
  if (!productId) {
    return null;
  }

  const params = new URLSearchParams();
  if (prefillEmail) {
    params.set("checkout[custom][email]", prefillEmail);
  }

  const query = params.toString();
  return `https://checkout.lemonsqueezy.com/buy/${productId}${query ? `?${query}` : ""}`;
}
