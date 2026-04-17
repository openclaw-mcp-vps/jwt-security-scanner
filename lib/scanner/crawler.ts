import axios from "axios";
import * as cheerio from "cheerio";
import puppeteer from "puppeteer";
import { findJwtCandidates } from "@/lib/scanner/jwt-analyzer";

export interface CrawledPage {
  url: string;
  status: number;
  contentType: string;
  setCookieHeaders: string[];
  htmlSnippet: string;
  discoveredLinks: string[];
}

export interface CrawlSnapshot {
  startUrl: string;
  pages: CrawledPage[];
  tokenCandidates: string[];
  storageKeys: string[];
  authHeaders: string[];
  scriptHints: string[];
}

function normalizeLink(base: URL, value: string) {
  try {
    const next = new URL(value, base.origin);
    if (next.origin !== base.origin) {
      return null;
    }
    next.hash = "";
    return next.toString();
  } catch {
    return null;
  }
}

async function crawlWithAxios(startUrl: string, maxPages: number): Promise<CrawledPage[]> {
  const base = new URL(startUrl);
  const queue = [startUrl];
  const visited = new Set<string>();
  const pages: CrawledPage[] = [];

  while (queue.length > 0 && pages.length < maxPages) {
    const current = queue.shift()!;
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);

    try {
      const response = await axios.get(current, {
        timeout: 12000,
        maxRedirects: 5,
        validateStatus: () => true
      });

      const html = typeof response.data === "string" ? response.data : "";
      const $ = cheerio.load(html);
      const links = new Set<string>();
      $("a[href]").each((_, el) => {
        const href = $(el).attr("href");
        if (!href) {
          return;
        }
        const normalized = normalizeLink(base, href);
        if (normalized) {
          links.add(normalized);
        }
      });

      for (const link of links) {
        if (!visited.has(link) && queue.length < maxPages * 2) {
          queue.push(link);
        }
      }

      pages.push({
        url: current,
        status: response.status,
        contentType: String(response.headers["content-type"] ?? ""),
        setCookieHeaders: ([] as string[]).concat(response.headers["set-cookie"] ?? []),
        htmlSnippet: html.slice(0, 5000),
        discoveredLinks: Array.from(links).slice(0, 25)
      });
    } catch {
      pages.push({
        url: current,
        status: 0,
        contentType: "",
        setCookieHeaders: [],
        htmlSnippet: "",
        discoveredLinks: []
      });
    }
  }

  return pages;
}

async function inspectRuntimeSignals(startUrl: string) {
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();
  const authHeaders = new Set<string>();

  page.on("request", (request) => {
    const header = request.headers()["authorization"];
    if (header) {
      authHeaders.add(header);
    }
  });

  await page.goto(startUrl, { waitUntil: "networkidle2", timeout: 30000 });

  const runtime = await page.evaluate(() => {
    const storageKeys: string[] = [];
    const scriptHints: string[] = [];

    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key) {
        storageKeys.push(`localStorage:${key}`);
      }
    }

    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key) {
        storageKeys.push(`sessionStorage:${key}`);
      }
    }

    document.querySelectorAll("script").forEach((script) => {
      const text = script.textContent?.slice(0, 250) ?? "";
      if (/jwt|bearer|authorization|token/i.test(text)) {
        scriptHints.push(text);
      }
    });

    return {
      storageKeys,
      pageContent: document.documentElement.outerHTML,
      scriptHints
    };
  });

  await browser.close();

  return {
    storageKeys: runtime.storageKeys,
    pageContent: runtime.pageContent,
    authHeaders: Array.from(authHeaders),
    scriptHints: runtime.scriptHints
  };
}

export async function crawlTarget(startUrl: string, maxPages = 8): Promise<CrawlSnapshot> {
  const [pages, runtime] = await Promise.all([
    crawlWithAxios(startUrl, maxPages),
    inspectRuntimeSignals(startUrl)
  ]);

  const candidates = new Set<string>();
  for (const page of pages) {
    for (const token of findJwtCandidates(page.htmlSnippet)) {
      candidates.add(token);
    }

    for (const cookie of page.setCookieHeaders) {
      for (const token of findJwtCandidates(cookie)) {
        candidates.add(token);
      }
    }
  }

  for (const token of findJwtCandidates(runtime.pageContent)) {
    candidates.add(token);
  }

  for (const header of runtime.authHeaders) {
    for (const token of findJwtCandidates(header)) {
      candidates.add(token);
    }
  }

  return {
    startUrl,
    pages,
    tokenCandidates: Array.from(candidates),
    storageKeys: runtime.storageKeys,
    authHeaders: runtime.authHeaders,
    scriptHints: runtime.scriptHints
  };
}
