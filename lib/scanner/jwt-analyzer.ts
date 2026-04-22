import jwt, { type Algorithm, JwtPayload } from "jsonwebtoken";

import type { VulnerabilityRecord, VulnerabilitySeverity } from "@/lib/database";

export interface JwtTokenAnalysisInput {
  token: string;
  location: string;
}

export interface JwtTokenAnalysisResult {
  header: Record<string, unknown>;
  payload: JwtPayload | Record<string, unknown> | null;
  vulnerabilities: Omit<VulnerabilityRecord, "id">[];
}

const COMMON_WEAK_SECRETS = [
  "secret",
  "jwt_secret",
  "changeme",
  "password",
  "123456",
  "dev",
  "test",
  "qwerty",
  "admin",
  "mysecret"
] as const;

const SENSITIVE_CLAIMS = ["password", "passwd", "secret", "ssn", "credit_card", "api_key", "private_key"] as const;

function decodeBase64UrlJson(segment: string): Record<string, unknown> | null {
  try {
    const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(decoded);

    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function pushIssue(
  vulnerabilities: Omit<VulnerabilityRecord, "id">[],
  input: {
    title: string;
    severity: VulnerabilitySeverity;
    description: string;
    recommendation: string;
    location: string;
    evidence?: string;
    cwe?: string;
    owasp?: string;
  }
): void {
  vulnerabilities.push({
    title: input.title,
    severity: input.severity,
    description: input.description,
    recommendation: input.recommendation,
    location: input.location,
    evidence: input.evidence,
    cwe: input.cwe,
    owasp: input.owasp
  });
}

export function analyzeJwtToken(input: JwtTokenAnalysisInput): JwtTokenAnalysisResult {
  const vulnerabilities: Omit<VulnerabilityRecord, "id">[] = [];

  const segments = input.token.split(".");

  if (segments.length !== 3) {
    pushIssue(vulnerabilities, {
      title: "Malformed JWT token format",
      severity: "high",
      description: "A token-like value was found but does not match the 3-segment JWT structure.",
      recommendation: "Reject non-conforming tokens before any downstream auth logic.",
      location: input.location,
      cwe: "CWE-20",
      owasp: "A07:2021"
    });

    return {
      header: {},
      payload: null,
      vulnerabilities
    };
  }

  const header = decodeBase64UrlJson(segments[0]) ?? {};
  const payload = decodeBase64UrlJson(segments[1]) ?? (jwt.decode(input.token) as JwtPayload | null);

  const alg = typeof header.alg === "string" ? header.alg : null;
  const kid = typeof header.kid === "string" ? header.kid : null;

  if (!alg) {
    pushIssue(vulnerabilities, {
      title: "JWT algorithm missing in header",
      severity: "high",
      description: "Token header does not include `alg`, which can break validation assumptions.",
      recommendation: "Enforce strict JWT header validation and reject tokens without an allowed `alg`.",
      location: input.location,
      cwe: "CWE-347",
      owasp: "A07:2021"
    });
  }

  if (alg === "none") {
    pushIssue(vulnerabilities, {
      title: "Unsecured JWT algorithm detected (alg=none)",
      severity: "critical",
      description: "`alg=none` allows unsigned tokens to be accepted if validation is weak.",
      recommendation: "Disable `none` algorithm support and enforce signed algorithms only.",
      location: input.location,
      cwe: "CWE-345",
      owasp: "A07:2021"
    });
  }

  if (alg && alg.startsWith("HS")) {
    for (const weakSecret of COMMON_WEAK_SECRETS) {
      try {
        jwt.verify(input.token, weakSecret, {
          algorithms: [alg as Algorithm]
        });

        pushIssue(vulnerabilities, {
          title: "JWT signed with weak HMAC secret",
          severity: "critical",
          description: "Token signature validates against a common weak secret from dictionary checks.",
          recommendation: "Rotate to a high-entropy secret (>=32 random bytes) and invalidate existing tokens.",
          location: input.location,
          evidence: `Token validated with weak secret candidate: ${weakSecret}`,
          cwe: "CWE-321",
          owasp: "A02:2021"
        });

        break;
      } catch {
        // Keep iterating through the weak secret list.
      }
    }
  }

  if (kid && /(\.\.|\/|\\|https?:\/\/)/i.test(kid)) {
    pushIssue(vulnerabilities, {
      title: "Potential key identifier injection in JWT header",
      severity: "high",
      description: "The `kid` header contains path or URL-like content that may enable key confusion/injection bugs.",
      recommendation: "Allowlist `kid` values and avoid direct filesystem/URL lookups based on untrusted header data.",
      location: input.location,
      evidence: `Suspicious kid: ${kid}`,
      cwe: "CWE-74",
      owasp: "A03:2021"
    });
  }

  const jku = typeof header.jku === "string" ? header.jku : null;

  if (jku && jku.startsWith("http://")) {
    pushIssue(vulnerabilities, {
      title: "Insecure JKU key URL in JWT header",
      severity: "high",
      description: "`jku` uses HTTP, which can allow key tampering via network interception.",
      recommendation: "Require HTTPS for external key URLs and pin trusted issuers.",
      location: input.location,
      evidence: `Insecure jku value: ${jku}`,
      cwe: "CWE-319",
      owasp: "A02:2021"
    });
  }

  const typedPayload = payload && typeof payload === "object" ? payload : null;

  if (typedPayload) {
    if (typeof typedPayload.exp !== "number") {
      pushIssue(vulnerabilities, {
        title: "JWT missing expiration claim",
        severity: "high",
        description: "Token has no `exp` claim, increasing replay and long-lived session risk.",
        recommendation: "Set short expiration windows and rotate refresh tokens separately.",
        location: input.location,
        cwe: "CWE-613",
        owasp: "A07:2021"
      });
    } else {
      const nowSeconds = Math.floor(Date.now() / 1000);
      const maxRecommendedLifetimeSeconds = 60 * 60 * 24 * 30;

      if (typedPayload.exp > nowSeconds + maxRecommendedLifetimeSeconds) {
        pushIssue(vulnerabilities, {
          title: "JWT expiration window is unusually long",
          severity: "medium",
          description: "Token expiry appears longer than 30 days, which increases impact of token theft.",
          recommendation: "Use short-lived access tokens and rotate refresh tokens.",
          location: input.location,
          evidence: `exp=${typedPayload.exp}`,
          cwe: "CWE-613",
          owasp: "A07:2021"
        });
      }
    }

    if (typeof typedPayload.aud !== "string" && !Array.isArray(typedPayload.aud)) {
      pushIssue(vulnerabilities, {
        title: "JWT audience claim is missing",
        severity: "low",
        description: "Missing `aud` can make token replay across services easier if validation is weak.",
        recommendation: "Set and validate expected audience values for every consumer service.",
        location: input.location,
        cwe: "CWE-346",
        owasp: "A07:2021"
      });
    }

    if (typeof typedPayload.iss !== "string") {
      pushIssue(vulnerabilities, {
        title: "JWT issuer claim is missing",
        severity: "low",
        description: "Missing `iss` can weaken token source validation.",
        recommendation: "Set explicit issuer values and validate issuer allowlists.",
        location: input.location,
        cwe: "CWE-346",
        owasp: "A07:2021"
      });
    }

    const exposedClaims = SENSITIVE_CLAIMS.filter((claimKey) => claimKey in typedPayload);

    if (exposedClaims.length > 0) {
      pushIssue(vulnerabilities, {
        title: "Sensitive data embedded in JWT claims",
        severity: "high",
        description: "JWT payload includes sensitive claims that should not be exposed to clients or logs.",
        recommendation: "Store sensitive values server-side and keep JWT payload minimal.",
        location: input.location,
        evidence: `Sensitive claims: ${exposedClaims.join(", ")}`,
        cwe: "CWE-201",
        owasp: "A02:2021"
      });
    }
  }

  return {
    header,
    payload: typedPayload,
    vulnerabilities
  };
}
