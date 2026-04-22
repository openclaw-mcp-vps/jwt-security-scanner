import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";

const ACCESS_COOKIE_NAME = "jwt_scanner_access";
const ACCESS_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export interface PaidAccessSession {
  email: string;
  provider: "stripe" | "lemonsqueezy";
  purchasedAt: string;
  iat: number;
  exp: number;
}

function getSigningSecret(): string {
  return process.env.STRIPE_WEBHOOK_SECRET || "dev-only-secret-change-me";
}

export function createPaidAccessToken(input: {
  email: string;
  provider: "stripe" | "lemonsqueezy";
  purchasedAt: string;
}): string {
  return jwt.sign(
    {
      email: input.email,
      provider: input.provider,
      purchasedAt: input.purchasedAt
    },
    getSigningSecret(),
    {
      algorithm: "HS256",
      expiresIn: ACCESS_MAX_AGE_SECONDS
    }
  );
}

export function verifyPaidAccessToken(token: string): PaidAccessSession | null {
  try {
    const decoded = jwt.verify(token, getSigningSecret());

    if (!decoded || typeof decoded !== "object") {
      return null;
    }

    const email = typeof decoded.email === "string" ? decoded.email : null;
    const provider = decoded.provider === "stripe" || decoded.provider === "lemonsqueezy" ? decoded.provider : null;
    const purchasedAt = typeof decoded.purchasedAt === "string" ? decoded.purchasedAt : null;

    if (!email || !provider || !purchasedAt) {
      return null;
    }

    return {
      email,
      provider,
      purchasedAt,
      iat: typeof decoded.iat === "number" ? decoded.iat : 0,
      exp: typeof decoded.exp === "number" ? decoded.exp : 0
    };
  } catch {
    return null;
  }
}

export function getPaidSessionFromRequest(request: NextRequest): PaidAccessSession | null {
  const token = request.cookies.get(ACCESS_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifyPaidAccessToken(token);
}

export function requirePaidApiAccess(request: NextRequest): PaidAccessSession | NextResponse {
  const session = getPaidSessionFromRequest(request);

  if (!session) {
    return NextResponse.json(
      {
        error: "Paid access required",
        hint: "Complete checkout and unlock access with your receipt email on the landing page."
      },
      { status: 402 }
    );
  }

  return session;
}

export async function requirePaidPageAccess(): Promise<PaidAccessSession> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (!token) {
    redirect("/?paywall=locked");
  }

  const session = verifyPaidAccessToken(token);

  if (!session) {
    redirect("/?paywall=locked");
  }

  return session;
}

export function attachPaidAccessCookie(
  response: NextResponse,
  session: {
    email: string;
    provider: "stripe" | "lemonsqueezy";
    purchasedAt: string;
  }
): NextResponse {
  const token = createPaidAccessToken(session);

  response.cookies.set({
    name: ACCESS_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_MAX_AGE_SECONDS
  });

  return response;
}

export function clearPaidAccessCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: ACCESS_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0
  });

  return response;
}
