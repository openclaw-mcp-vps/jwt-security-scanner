import { NextResponse } from "next/server";

import { clearPaidAccessCookie } from "@/lib/auth";

export async function POST(request: Request): Promise<NextResponse> {
  const response = NextResponse.redirect(new URL("/", request.url));
  return clearPaidAccessCookie(response);
}
