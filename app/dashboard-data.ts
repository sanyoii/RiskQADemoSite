import data from "../data/decision-index.json";
import registry from "../data/repos/index.json";
import cexPreviousRelease from "../test-records/releases/2026-09-06/cex/release-evidence.json";
import cexCurrentRelease from "../test-records/releases/2026-09-07/cex/release-evidence.json";
import { exitCriteriaLine, openHighRisks, readApprovalExpired } from "../lib/decision-bar-copy.mjs";
import { comparisonRows, evidenceLinkNotes, previousComparisonUrls, summarizeExitCriteria, summarizeRisks } from "../lib/homepage-brief.mjs";
import { QA_TEMPLATES } from "../lib/p3-pages.mjs";

export const dashboardData = data;

const releasePackets: Record<string, { previous: typeof cexPreviousRelease; current: typeof cexCurrentRelease }> = {
  "https://github.com/sanyoii/cex-market-data-quality-lab": {
    previous: cexPreviousRelease,
    current: cexCurrentRelease,
  },
};

export function repositoryDescription(url: string): { en: string; zh: string } | null {
  return registry.repositories.find((entry) => entry.url === url)?.description ?? null;
}

export function homepageEvidenceNotes() {
  const totalRuns = dashboardData.repositories.reduce((sum, repo) => sum + repo.runMetrics.totalRuns, 0);
  return evidenceLinkNotes({ totalRuns, templateCount: QA_TEMPLATES.length });
}

export function homepageExitCriteria() {
  return summarizeExitCriteria(dashboardData.repositories.map((repo) => ({
    repository: repo.snapshot.repository.name,
    exitCriteria: repo.decision.exitCriteria,
  })));
}

// One sentence above the exit-criteria counts, built from the same build-time decision as those counts.
export function homepageExitCriteriaLine(): { en: string; zh: string } {
  return exitCriteriaLine(dashboardData.repositories.map((repo) => ({
    status: repo.decisionBar.status,
    approvalExpired: readApprovalExpired(repo.decision, repo.risks),
    historicalStatus: repo.decision.historicalStatus,
    latestChecksPassed: repo.runMetrics.latestChecksPassed,
    latestChecksTotal: repo.runMetrics.latestChecksTotal,
    exitCriteria: repo.decision.exitCriteria,
    openHighRisks: openHighRisks(repo.risks),
  })));
}

export function homepageRisks() {
  return summarizeRisks(dashboardData.repositories.flatMap((repo) => repo.risks ?? []));
}

export function homepagePreviousComparisons(now = new Date()) {
  const allowed = new Set(previousComparisonUrls(registry));
  return dashboardData.repositories.flatMap((repo) => {
    const url = repo.snapshot.repository.url;
    if (!allowed.has(url)) return [];
    const packets = releasePackets[url];
    if (!packets) return [];
    return [{
      repository: repo.snapshot.repository.name,
      rows: comparisonRows(packets.previous, packets.current, now),
    }];
  });
}
export type DashboardEntry = typeof data.repositories[number];
export const statusLabels: Record<string, { en: string; zh: string }> = {
  ready: { en: "Ready", zh: "就緒" },
  "at-risk": { en: "At Risk", zh: "有風險" },
  blocked: { en: "Blocked", zh: "受阻" },
  unknown: { en: "Unknown", zh: "未知" },
  stale: { en: "Expired", zh: "已過期" },
  unreachable: { en: "Unreachable", zh: "無法取得" },
  unverified: { en: "Unverified", zh: "尚未驗證" },
  fresh: { en: "Fresh", zh: "有效期內" },
};
