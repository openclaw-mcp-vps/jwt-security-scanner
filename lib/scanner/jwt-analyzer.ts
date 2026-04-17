import jwt from "jsonwebtoken";
import crypto from "node:crypto";

export interface TokenAnalysis {
  token: string;
  isJwt: boolean;
  header: jwt.JwtHeader | null;
  payload: jwt.JwtPayload | null;
  findings: {
    severity: "critical" | "high" | "medium" | "low";
    title: string;
    details: string;
    category: "secret" | "algorithm" | "validation" | "implementation";
  }[];
}

const weakSecrets = [
  "secret",
  "jwtsecret",
  "changeme",
  "password",
  "admin",
  "test",
  "123456",
  "qwerty",
  "dev",
  "default"
];

export function looksLikeJwt(token: string) {
  return /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/.test(token);
}

function inferEntropy(value: string) {
  const unique = new Set(value).size;
  return Math.round((unique / Math.max(value.length, 1)) * 100);
}

function crackWithWeakSecret(token: string) {
  for (const candidate of weakSecrets) {
    try {
      jwt.verify(token, candidate);
      return candidate;
    } catch {
      continue;
    }
  }
  return null;
}

export function analyzeJwtToken(token: string): TokenAnalysis {
  if (!looksLikeJwt(token)) {
    return {
      token,
      isJwt: false,
      header: null,
      payload: null,
      findings: []
    };
  }

  const decoded = jwt.decode(token, { complete: true });
  if (!decoded || typeof decoded === "string") {
    return {
      token,
      isJwt: false,
      header: null,
      payload: null,
      findings: []
    };
  }

  const header = decoded.header as jwt.JwtHeader;
  const payload = decoded.payload as jwt.JwtPayload;
  const findings: TokenAnalysis["findings"] = [];

  if (header.alg === "none") {
    findings.push({
      severity: "critical",
      title: "Unsigned JWT accepted (alg=none)",
      details: "A token using alg=none was discovered. Accepting unsigned tokens enables full account takeover.",
      category: "algorithm"
    });
  }

  if (!payload.exp) {
    findings.push({
      severity: "high",
      title: "Token missing expiration (exp)",
      details: "Tokens without expiration remain valid indefinitely if leaked.",
      category: "validation"
    });
  }

  if (!payload.iss || !payload.aud) {
    findings.push({
      severity: "medium",
      title: "Token missing issuer or audience claims",
      details: "Without iss and aud validation, token reuse across services becomes easier.",
      category: "validation"
    });
  }

  if ((header.alg ?? "").startsWith("HS")) {
    const cracked = crackWithWeakSecret(token);
    if (cracked) {
      findings.push({
        severity: "critical",
        title: "Token signed with weak shared secret",
        details: `Signature was validated using a weak secret candidate: ${cracked}.`,
        category: "secret"
      });
    }
  }

  const signatureFragment = token.split(".")[2] ?? "";
  if (signatureFragment.length < 24 || inferEntropy(signatureFragment) < 30) {
    findings.push({
      severity: "low",
      title: "Low-entropy signature fragment",
      details: "Signature section appears short or repetitive. Review key management and signing algorithm strength.",
      category: "implementation"
    });
  }

  if (!header.kid) {
    findings.push({
      severity: "low",
      title: "Missing key ID (kid)",
      details: "Absent kid can lead to brittle key rotation and insecure key selection fallback patterns.",
      category: "implementation"
    });
  }

  return {
    token,
    isJwt: true,
    header,
    payload,
    findings
  };
}

export function findJwtCandidates(blob: string) {
  const regex = /[A-Za-z0-9-_]{20,}\.[A-Za-z0-9-_]{20,}\.[A-Za-z0-9-_]{10,}/g;
  const matches = blob.match(regex) ?? [];
  return Array.from(new Set(matches));
}

export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex").slice(0, 16);
}
