import { cookies } from "next/headers";
import { hasActivePurchase } from "@/lib/database";

const USER_COOKIE = "jwt_scanner_user";
const PAID_COOKIE = "jwt_scanner_paid";

export async function getSession() {
  const jar = await cookies();
  const email = jar.get(USER_COOKIE)?.value;
  const paidCookie = jar.get(PAID_COOKIE)?.value === "true";

  return {
    email,
    paidCookie
  };
}

export async function setSession(email: string) {
  const jar = await cookies();
  jar.set(USER_COOKIE, email.trim().toLowerCase(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(USER_COOKIE);
  jar.delete(PAID_COOKIE);
}

export async function refreshPaidCookie(email: string) {
  const paid = await hasActivePurchase(email);
  const jar = await cookies();

  if (paid) {
    jar.set(PAID_COOKIE, "true", {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30
    });
  } else {
    jar.delete(PAID_COOKIE);
  }

  return paid;
}

export type PaidAccessResult =
  | {
      allowed: true;
      email: string;
    }
  | {
      allowed: false;
      reason: string;
    };

export async function requirePaidAccess(): Promise<PaidAccessResult> {
  const session = await getSession();
  if (!session.email) {
    return { allowed: false, reason: "Please sign in with your work email first." };
  }

  if (session.paidCookie) {
    return { allowed: true, email: session.email };
  }

  const paid = await refreshPaidCookie(session.email);
  if (!paid) {
    return { allowed: false, reason: "This feature requires an active paid subscription." };
  }

  return { allowed: true, email: session.email };
}
