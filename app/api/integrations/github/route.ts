import { NextRequest, NextResponse } from "next/server";

import { createScan } from "@/lib/database";
import { scheduleScan } from "@/lib/scanner/scan-runner";

function pickTargetUrl(payload: Record<string, unknown>): string | null {
  const candidateUrls = [
    typeof payload.targetUrl === "string" ? payload.targetUrl : null,
    typeof (payload.deployment_status as Record<string, unknown> | undefined)?.target_url === "string"
      ? ((payload.deployment_status as Record<string, unknown>).target_url as string)
      : null,
    typeof (payload.deployment as Record<string, unknown> | undefined)?.environment_url === "string"
      ? ((payload.deployment as Record<string, unknown>).environment_url as string)
      : null,
    typeof (payload.repository as Record<string, unknown> | undefined)?.homepage === "string"
      ? ((payload.repository as Record<string, unknown>).homepage as string)
      : null
  ].filter((value): value is string => Boolean(value));

  for (const candidate of candidateUrls) {
    try {
      const parsed = new URL(candidate);

      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.toString();
      }
    } catch {
      // Continue trying other candidates.
    }
  }

  return null;
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    endpoint: "/api/integrations/github",
    usage: "POST GitHub deployment/push payload with targetUrl or repository.homepage",
    examplePayload: {
      targetUrl: "https://app.example.com",
      commit: "abc123"
    }
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Payload must be an object" }, { status: 400 });
  }

  const event = request.headers.get("x-github-event");

  if (event === "ping") {
    return NextResponse.json({ ok: true, message: "GitHub webhook connected" });
  }

  const targetUrl = pickTargetUrl(payload as Record<string, unknown>);

  if (!targetUrl) {
    return NextResponse.json(
      {
        error: "No scannable target URL found in payload",
        hint: "Provide `targetUrl` directly or set repository.homepage/deployment_status.target_url"
      },
      { status: 400 }
    );
  }

  const scan = await createScan(targetUrl, "github-integration");
  scheduleScan(scan.id, targetUrl);

  return NextResponse.json(
    {
      queued: true,
      scanId: scan.id,
      targetUrl
    },
    { status: 202 }
  );
}
