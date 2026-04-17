import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type VulnerabilitySeverity = "critical" | "high" | "medium" | "low";

export interface Vulnerability {
  id: string;
  title: string;
  severity: VulnerabilitySeverity;
  category: "secret" | "algorithm" | "validation" | "transport" | "storage" | "implementation";
  description: string;
  evidence: string;
  recommendation: string;
}

export interface ScanRecord {
  id: string;
  userEmail: string;
  targetUrl: string;
  status: "queued" | "running" | "completed" | "failed";
  startedAt: string;
  completedAt?: string;
  summary?: {
    totalPages: number;
    totalTokens: number;
    score: number;
  };
  vulnerabilities: Vulnerability[];
  error?: string;
}

export interface PurchaseRecord {
  id: string;
  email: string;
  source: "lemonsqueezy";
  orderId: string;
  createdAt: string;
}

interface DatabaseShape {
  scans: ScanRecord[];
  purchases: PurchaseRecord[];
}

const dbPath = path.join(process.cwd(), "data", "db.json");
let writeLock: Promise<void> = Promise.resolve();

async function ensureDbFile() {
  try {
    await fs.access(dbPath);
  } catch {
    await fs.mkdir(path.dirname(dbPath), { recursive: true });
    await fs.writeFile(dbPath, JSON.stringify({ scans: [], purchases: [] }, null, 2), "utf-8");
  }
}

async function readDb(): Promise<DatabaseShape> {
  await ensureDbFile();
  const raw = await fs.readFile(dbPath, "utf-8");
  return JSON.parse(raw) as DatabaseShape;
}

function enqueueWrite(task: () => Promise<void>) {
  writeLock = writeLock.then(task).catch(() => Promise.resolve());
  return writeLock;
}

async function writeDb(data: DatabaseShape) {
  await enqueueWrite(async () => {
    await fs.writeFile(dbPath, JSON.stringify(data, null, 2), "utf-8");
  });
}

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomBytes(7).toString("hex")}`;
}

export async function createScan(scan: Omit<ScanRecord, "id">) {
  const db = await readDb();
  const created: ScanRecord = { ...scan, id: createId("scan") };
  db.scans.unshift(created);
  await writeDb(db);
  return created;
}

export async function updateScan(id: string, patch: Partial<ScanRecord>) {
  const db = await readDb();
  const idx = db.scans.findIndex((s) => s.id === id);
  if (idx < 0) {
    return null;
  }
  db.scans[idx] = { ...db.scans[idx], ...patch };
  await writeDb(db);
  return db.scans[idx];
}

export async function getScansByUser(userEmail: string) {
  const db = await readDb();
  return db.scans.filter((scan) => scan.userEmail === userEmail);
}

export async function getScanById(id: string) {
  const db = await readDb();
  return db.scans.find((scan) => scan.id === id) ?? null;
}

export async function createPurchase(input: Omit<PurchaseRecord, "id" | "createdAt">) {
  const db = await readDb();
  const existing = db.purchases.find((p) => p.orderId === input.orderId);
  if (existing) {
    return existing;
  }
  const created: PurchaseRecord = {
    ...input,
    id: createId("pay"),
    createdAt: new Date().toISOString()
  };
  db.purchases.unshift(created);
  await writeDb(db);
  return created;
}

export async function hasActivePurchase(email: string) {
  const db = await readDb();
  return db.purchases.some((p) => p.email.toLowerCase() === email.toLowerCase());
}
