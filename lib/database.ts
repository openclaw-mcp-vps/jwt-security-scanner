import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export type ScanStatus = "queued" | "running" | "completed" | "failed";
export type VulnerabilitySeverity = "critical" | "high" | "medium" | "low" | "info";

export interface VulnerabilityRecord {
  id: string;
  title: string;
  severity: VulnerabilitySeverity;
  description: string;
  location: string;
  recommendation: string;
  evidence?: string;
  cwe?: string;
  owasp?: string;
}

export interface ScanSummary {
  securityScore: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
}

export interface ScanRecord {
  id: string;
  targetUrl: string;
  createdBy: string;
  status: ScanStatus;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;
  pagesScanned: number;
  vulnerabilities: VulnerabilityRecord[];
  summary: ScanSummary;
  findings: string[];
  error?: string;
}

export interface PurchaseRecord {
  id: string;
  email: string;
  provider: "stripe" | "lemonsqueezy";
  customerId?: string;
  orderId?: string;
  createdAt: string;
  raw?: unknown;
}

interface DatabaseState {
  scans: ScanRecord[];
  purchases: PurchaseRecord[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "database.json");

const DEFAULT_STATE: DatabaseState = {
  scans: [],
  purchases: []
};

let writeChain: Promise<void> = Promise.resolve();

async function ensureDbFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(DB_FILE);
  } catch {
    await fs.writeFile(DB_FILE, JSON.stringify(DEFAULT_STATE, null, 2), "utf8");
  }
}

async function readDb(): Promise<DatabaseState> {
  await ensureDbFile();

  const raw = await fs.readFile(DB_FILE, "utf8");

  try {
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;

    return {
      scans: Array.isArray(parsed.scans) ? parsed.scans : [],
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : []
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

async function writeDb(state: DatabaseState): Promise<void> {
  await ensureDbFile();
  await fs.writeFile(DB_FILE, JSON.stringify(state, null, 2), "utf8");
}

async function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeChain.then(fn, fn);
  writeChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function defaultSummary(): ScanSummary {
  return {
    securityScore: 100,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0
  };
}

export async function listScans(limit = 50): Promise<ScanRecord[]> {
  const state = await readDb();

  return state.scans
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export async function getScanById(id: string): Promise<ScanRecord | null> {
  const state = await readDb();
  return state.scans.find((scan) => scan.id === id) ?? null;
}

export async function createScan(targetUrl: string, createdBy: string): Promise<ScanRecord> {
  return withWriteLock(async () => {
    const state = await readDb();
    const timestamp = new Date().toISOString();

    const scan: ScanRecord = {
      id: randomUUID(),
      targetUrl,
      createdBy,
      status: "queued",
      createdAt: timestamp,
      updatedAt: timestamp,
      pagesScanned: 0,
      vulnerabilities: [],
      summary: defaultSummary(),
      findings: []
    };

    state.scans.push(scan);
    await writeDb(state);

    return scan;
  });
}

export async function markScanRunning(id: string): Promise<void> {
  await withWriteLock(async () => {
    const state = await readDb();
    const target = state.scans.find((scan) => scan.id === id);

    if (!target) {
      return;
    }

    const timestamp = new Date().toISOString();
    target.status = "running";
    target.startedAt = timestamp;
    target.updatedAt = timestamp;

    await writeDb(state);
  });
}

export interface CompleteScanInput {
  pagesScanned: number;
  vulnerabilities: VulnerabilityRecord[];
  summary: ScanSummary;
  findings: string[];
}

export async function markScanCompleted(id: string, input: CompleteScanInput): Promise<void> {
  await withWriteLock(async () => {
    const state = await readDb();
    const target = state.scans.find((scan) => scan.id === id);

    if (!target) {
      return;
    }

    const timestamp = new Date().toISOString();

    target.status = "completed";
    target.completedAt = timestamp;
    target.updatedAt = timestamp;
    target.pagesScanned = input.pagesScanned;
    target.vulnerabilities = input.vulnerabilities;
    target.summary = input.summary;
    target.findings = input.findings;
    target.error = undefined;

    await writeDb(state);
  });
}

export async function markScanFailed(id: string, error: string): Promise<void> {
  await withWriteLock(async () => {
    const state = await readDb();
    const target = state.scans.find((scan) => scan.id === id);

    if (!target) {
      return;
    }

    const timestamp = new Date().toISOString();
    target.status = "failed";
    target.updatedAt = timestamp;
    target.completedAt = timestamp;
    target.error = error;

    await writeDb(state);
  });
}

export async function savePurchase(record: Omit<PurchaseRecord, "id" | "createdAt">): Promise<PurchaseRecord> {
  return withWriteLock(async () => {
    const state = await readDb();
    const normalizedEmail = record.email.trim().toLowerCase();
    const timestamp = new Date().toISOString();

    const purchase: PurchaseRecord = {
      id: randomUUID(),
      email: normalizedEmail,
      provider: record.provider,
      customerId: record.customerId,
      orderId: record.orderId,
      createdAt: timestamp,
      raw: record.raw
    };

    state.purchases = state.purchases.filter((existing) => {
      if (existing.email !== normalizedEmail) {
        return true;
      }

      if (record.orderId && existing.orderId === record.orderId) {
        return false;
      }

      return existing.provider !== record.provider;
    });

    state.purchases.push(purchase);
    await writeDb(state);

    return purchase;
  });
}

export async function getPurchaseByEmail(email: string): Promise<PurchaseRecord | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const state = await readDb();

  return (
    state.purchases
      .filter((purchase) => purchase.email === normalizedEmail)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  );
}
