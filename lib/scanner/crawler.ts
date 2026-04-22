import axios from "axios";

export interface ExtractedToken {
  token: string;
  source: "response_body" | "response_header" | "set_cookie" | "inline_script";
  context: string;
}

export interface CrawledPage {
  url: string;
  status: number;
  contentType: string;
  responseTimeMs: number;
  headers: Record<string, string>;
  html: string;
  links: string[];
  scripts: string[];
  setCookies: string[];
  tokens: ExtractedToken[];
  error?: string;
}

export interface CrawlResult {
  baseUrl: string;
  visitedCount: number;
  pages: CrawledPage[];
}

export interface CrawlOptions {
  maxDepth?: number;
  maxPages?: number;
  timeoutMs?: number;
}

const JWT_PATTERN = /(?:eyJ[A-Za-z0-9_-]{6,})\.(?:[A-Za-z0-9_-]{6,})\.(?:[A-Za-z0-9_-]{6,})/g;
const HREF_PATTERN = /href=["']([^"'#]+)["']/gi;
const INLINE_SCRIPT_PATTERN = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;

function normalizeUrl(base: URL, candidate: string): string | null {
  try {
    if (candidate.startsWith("mailto:") || candidate.startsWith("javascript:")) {
      return null;
    }

    const url = new URL(candidate, base);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function normalizeHeaders(input: Record<string, string | string[] | undefined>): Record<string, string> {
  const output: Record<string, string> = {};

  for (const [key, value] of Object.entries(input)) {
    if (Array.isArray(value)) {
      output[key.toLowerCase()] = value.join("; ");
    } else if (typeof value === "string") {
      output[key.toLowerCase()] = value;
    }
  }

  return output;
}

function extractTokens(source: string, context: string, tokenSource: ExtractedToken["source"]): ExtractedToken[] {
  const found = source.match(JWT_PATTERN);

  if (!found) {
    return [];
  }

  const uniqueTokens = Array.from(new Set(found));

  return uniqueTokens.map((token) => ({
    token,
    source: tokenSource,
    context
  }));
}

function extractLinks(html: string, baseUrl: URL): string[] {
  const links = new Set<string>();

  for (const match of html.matchAll(HREF_PATTERN)) {
    const raw = match[1];

    if (!raw) {
      continue;
    }

    const normalized = normalizeUrl(baseUrl, raw);

    if (normalized && new URL(normalized).hostname === baseUrl.hostname) {
      links.add(normalized);
    }
  }

  return Array.from(links);
}

function extractInlineScripts(html: string): string[] {
  const scripts: string[] = [];

  for (const match of html.matchAll(INLINE_SCRIPT_PATTERN)) {
    const scriptContent = match[1]?.trim();

    if (scriptContent) {
      scripts.push(scriptContent);
    }
  }

  return scripts;
}

export async function crawlApplication(baseUrl: string, options: CrawlOptions = {}): Promise<CrawlResult> {
  const maxDepth = options.maxDepth ?? 2;
  const maxPages = options.maxPages ?? 30;
  const timeoutMs = options.timeoutMs ?? 10_000;

  const root = new URL(baseUrl);
  const queue: Array<{ url: string; depth: number }> = [{ url: root.toString(), depth: 0 }];
  const visited = new Set<string>();
  const pages: CrawledPage[] = [];

  while (queue.length > 0 && pages.length < maxPages) {
    const current = queue.shift();

    if (!current) {
      break;
    }

    if (visited.has(current.url)) {
      continue;
    }

    visited.add(current.url);

    try {
      const started = Date.now();
      const response = await axios.get<string>(current.url, {
        timeout: timeoutMs,
        maxRedirects: 3,
        validateStatus: () => true,
        headers: {
          "user-agent": "jwt-security-scanner/1.0 (+https://jwt-security-scanner.dev)"
        }
      });
      const responseTimeMs = Date.now() - started;

      const html = typeof response.data === "string" ? response.data : JSON.stringify(response.data);
      const headers = normalizeHeaders(response.headers as Record<string, string | string[] | undefined>);
      const contentType = headers["content-type"] ?? "unknown";
      const setCookieRaw = response.headers["set-cookie"];
      const setCookies = Array.isArray(setCookieRaw)
        ? setCookieRaw
        : typeof setCookieRaw === "string"
          ? [setCookieRaw]
          : [];

      const scripts = extractInlineScripts(html);
      const links = contentType.includes("text/html") ? extractLinks(html, root) : [];

      const tokens: ExtractedToken[] = [
        ...extractTokens(html, current.url, "response_body"),
        ...extractTokens(JSON.stringify(headers), current.url, "response_header"),
        ...extractTokens(setCookies.join("\n"), current.url, "set_cookie")
      ];

      for (const script of scripts) {
        tokens.push(...extractTokens(script, current.url, "inline_script"));
      }

      pages.push({
        url: current.url,
        status: response.status,
        contentType,
        responseTimeMs,
        headers,
        html,
        links,
        scripts,
        setCookies,
        tokens
      });

      if (current.depth < maxDepth) {
        for (const link of links) {
          if (!visited.has(link)) {
            queue.push({ url: link, depth: current.depth + 1 });
          }
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown crawling error";

      pages.push({
        url: current.url,
        status: 0,
        contentType: "unknown",
        responseTimeMs: 0,
        headers: {},
        html: "",
        links: [],
        scripts: [],
        setCookies: [],
        tokens: [],
        error: message
      });
    }
  }

  return {
    baseUrl: root.toString(),
    visitedCount: visited.size,
    pages
  };
}
