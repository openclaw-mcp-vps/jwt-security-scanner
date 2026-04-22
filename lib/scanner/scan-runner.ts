import { markScanCompleted, markScanFailed, markScanRunning } from "@/lib/database";
import { detectJwtVulnerabilities } from "@/lib/scanner/vulnerability-detector";

const activeScans = new Set<string>();

export function isScanActive(scanId: string): boolean {
  return activeScans.has(scanId);
}

export function scheduleScan(scanId: string, targetUrl: string): void {
  if (activeScans.has(scanId)) {
    return;
  }

  activeScans.add(scanId);

  setTimeout(async () => {
    try {
      await markScanRunning(scanId);
      const result = await detectJwtVulnerabilities(targetUrl);

      await markScanCompleted(scanId, {
        pagesScanned: result.pagesScanned,
        vulnerabilities: result.vulnerabilities,
        summary: result.summary,
        findings: result.findings
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown scanner failure";
      await markScanFailed(scanId, message);
    } finally {
      activeScans.delete(scanId);
    }
  }, 0);
}
