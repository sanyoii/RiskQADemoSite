import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  archivedRecordLine,
  decisionVerdict,
  exitCriteriaLine,
  lampLegends,
  openHighRisks,
  passedAtApprovalLine,
  pinnedSnapshotLine,
  projectStatusLine,
  readApprovalExpired,
  selfReviewLine,
  taipeiParts,
  timelineCells,
  timelineHeadings,
} from "../lib/decision-bar-copy.mjs";

const index = JSON.parse(await readFile(new URL("../data/decision-index.json", import.meta.url), "utf8"));

function repoFrom(entry, overrides = {}) {
  const assessment = entry.snapshot.releaseAssessment;
  const expires = taipeiParts(entry.decisionBar.expiresAt);
  return {
    name: entry.snapshot.repository.name,
    archived: entry.archived === true,
    decisionOwner: entry.decisionBar.decisionOwner,
    status: entry.decisionBar.status,
    historicalStatus: entry.decision.historicalStatus,
    nextStep: entry.decisionBar.nextStep,
    approvalExpired: readApprovalExpired(entry.decision, entry.risks),
    expiresEn: expires?.en ?? "",
    expiresZh: expires?.zh ?? "",
    shortSha: entry.snapshot.repository.fullSha.slice(0, 7),
    decidedAt: entry.decisionBar.decidedAt,
    expiresAt: entry.decisionBar.expiresAt,
    selfReview: assessment.reviewer === assessment.decisionOwner,
    latestChecksPassed: entry.runMetrics.latestChecksPassed,
    latestChecksTotal: entry.runMetrics.latestChecksTotal,
    exitCriteria: entry.decision.exitCriteria,
    openHighRisks: openHighRisks(entry.risks),
    ...overrides,
  };
}

const recorded = index.repositories.map((entry) => repoFrom(entry));
const GENERIC_HOLD = { en: "Both projects are on Hold: approval is paused.", zh: "目前 2 個專案都暫緩核准。" };

test("current decision data produces the expired-approval verdict and status lines", () => {
  assert.deepEqual(decisionVerdict(recorded), {
    en: "Both projects are currently on hold because their approvals expired.",
    zh: "兩個專案皆因核准過期目前暫緩。",
  });
  assert.equal(recorded.every((repo) => repo.approvalExpired), true);
  assert.deepEqual(projectStatusLine(recorded[0]), {
    en: "Approval on hold; the approval expired on 2026-09-08 23:59 (Taipei time).",
    zh: "暫緩核准；核准已於 2026-09-08 23:59（台北時間）到期。",
  });
  assert.deepEqual(projectStatusLine(recorded[1]), {
    en: "Approval on hold; the approval expired on 2026-09-13 20:40 (Taipei time).",
    zh: "暫緩核准；核准已於 2026-09-13 20:40（台北時間）到期。",
  });
  assert.deepEqual(lampLegends(recorded).map((item) => item.status), ["hold"]);
  assert.equal(lampLegends(recorded)[0].explanation.zh, "暫緩：目前不核准發布。");
  assert.equal(lampLegends(recorded)[0].explanation.en, "Hold: not approved for release.");
  assert.deepEqual(pinnedSnapshotLine(recorded), {
    en: "Pinned snapshot: 2026-09-07 · Tested versions (commit SHA): fc1e060 & 643b017 · expired self-review, not a current Go",
    zh: "鎖定快照：2026-09-07 · 受測版本（commit SHA）：fc1e060 與 643b017 · 自審已過期，不是目前的 Go",
  });
});

test("the expired-approval verdict follows the project count", () => {
  const one = recorded.slice(0, 1);
  assert.deepEqual(decisionVerdict(one), {
    en: "The project is currently on hold because its approval expired.",
    zh: "這個專案因核准過期目前暫緩。",
  });

  const three = [...recorded, { ...recorded[0] }];
  assert.deepEqual(decisionVerdict(three), {
    en: "All 3 projects are currently on hold because their approvals expired.",
    zh: "3 個專案皆因核准過期目前暫緩。",
  });
});

test("the verdict falls back to the generic sentence when the data does not support the story", () => {
  const notExpired = recorded.map((repo) => ({ ...repo, approvalExpired: false }));
  assert.deepEqual(decisionVerdict(notExpired), GENERIC_HOLD);

  const oneCheckFailed = recorded.map((repo, at) => (at === 0 ? { ...repo, latestChecksPassed: repo.latestChecksTotal - 1 } : repo));
  assert.deepEqual(decisionVerdict(oneCheckFailed), GENERIC_HOLD);

  const noChecks = recorded.map((repo) => ({ ...repo, latestChecksPassed: 0, latestChecksTotal: 0 }));
  assert.deepEqual(decisionVerdict(noChecks), GENERIC_HOLD);

  const neverReady = recorded.map((repo, at) => (at === 1 ? { ...repo, historicalStatus: "at-risk" } : repo));
  assert.deepEqual(decisionVerdict(neverReady), GENERIC_HOLD);

  // The verdict names no month, so approvals from different months still share it.
  const otherMonth = recorded.map((repo, at) => (at === 1 ? { ...repo, decidedAt: "2026-10-02T03:00:00Z" } : repo));
  assert.deepEqual(decisionVerdict(otherMonth), decisionVerdict(recorded));

  const oneHeld = notExpired.slice(0, 1);
  assert.equal(decisionVerdict(oneHeld).en, "The project is on Hold: approval is paused.");
  assert.equal(decisionVerdict(oneHeld).zh, "目前 1 個專案暫緩核准。");

  const three = [...notExpired, { ...notExpired[0] }];
  assert.match(decisionVerdict(three).en, /^All 3 projects are on Hold:/);
  assert.match(decisionVerdict(three).zh, /^目前 3 個專案都暫緩核准/);

  const ready = recorded.map((repo) => ({ ...repo, status: "ready", approvalExpired: false, nextStep: null }));
  assert.equal(decisionVerdict(ready).en, "Both projects are Ready.");
  assert.equal(decisionVerdict(ready).zh, "目前 2 個專案都已就緒。");
  assert.deepEqual(lampLegends(ready).map((item) => item.status), ["ready"]);

  const mixed = [
    { ...recorded[0], status: "blocked" },
    { ...recorded[1], status: "ready", approvalExpired: false },
  ];
  assert.equal(decisionVerdict(mixed).en, "1 project is Blocked and 1 project is Ready.");
  assert.equal(decisionVerdict(mixed).zh, "目前 1 個專案受阻、1 個專案已就緒。");
  assert.deepEqual(lampLegends(mixed).map((item) => item.status), ["blocked", "ready"]);

  const mixedHold = [recorded[0], { ...recorded[1], status: "blocked" }];
  assert.equal(decisionVerdict(mixedHold).en, "1 project is Blocked and 1 project is on Hold.");
});

test("an open high risk that is not the expired approval withdraws the verdict, the passed-at-approval line, and the one-cause line together", () => {
  const otherHighRisk = recorded.map((repo, at) => (at === 0
    ? { ...repo, openHighRisks: [...repo.openHighRisks, { id: "RISK-data-loss", riskLevel: "high", relatedExitCriterion: "EC-2" }] }
    : repo));
  assert.deepEqual(decisionVerdict(otherHighRisk), GENERIC_HOLD);
  assert.equal(passedAtApprovalLine(otherHighRisk), null);
  assert.match(exitCriteriaLine(otherHighRisk).en, /^6 not met, 2 not verified, 0 met\./);

  const unlinkedHighRisk = recorded.map((repo, at) => (at === 1
    ? { ...repo, openHighRisks: [{ id: "RISK-unlinked", riskLevel: "high", relatedExitCriterion: null }] }
    : repo));
  assert.deepEqual(decisionVerdict(unlinkedHighRisk), GENERIC_HOLD);
  assert.equal(passedAtApprovalLine(unlinkedHighRisk), null);

  const noOpenHighRisk = recorded.map((repo) => ({ ...repo, openHighRisks: [] }));
  assert.deepEqual(decisionVerdict(noOpenHighRisk), decisionVerdict(recorded));
  assert.notEqual(decisionVerdict(noOpenHighRisk).en, GENERIC_HOLD.en);
  assert.notEqual(passedAtApprovalLine(noOpenHighRisk), null);
});

test("the recorded approval validity decides expiry; risk ids are only a fallback when it is missing", () => {
  const expiredRisk = [{ id: "RISK-approval-expired-x", riskLevel: "high" }];
  assert.equal(readApprovalExpired({ approvalValidity: { expired: false } }, expiredRisk), false);
  assert.equal(readApprovalExpired({ approvalValidity: { expired: false }, reasons: [{ code: "APPROVAL_EXPIRED" }] }, expiredRisk), false);
  assert.equal(readApprovalExpired({ approvalValidity: { expired: true } }, []), true);
  assert.equal(readApprovalExpired({}, expiredRisk), true);
  assert.equal(readApprovalExpired({ approvalValidity: { expiresAt: "2026-09-08T23:59:00+08:00" } }, expiredRisk), true);
  assert.equal(readApprovalExpired({ reasons: [{ code: "APPROVAL_EXPIRED" }] }, []), true);
  assert.equal(readApprovalExpired({}, []), false);

  // Server render of a still-valid approval whose risk catalog already lists an approval-expired risk.
  const stillValid = index.repositories.map((entry) => repoFrom({
    ...entry,
    decision: { ...entry.decision, approvalValidity: { ...entry.decision.approvalValidity, expired: false } },
  }));
  assert.equal(stillValid.every((repo) => repo.approvalExpired === false), true);
  assert.deepEqual(decisionVerdict(stillValid), GENERIC_HOLD);
  assert.equal(passedAtApprovalLine(stillValid), null);
  assert.equal(timelineHeadings(stillValid)[1].en, "Approval expires (UTC+8)");
});

test("approval is stated only for a past Ready whose current record is neither unknown nor blocked", () => {
  for (const status of ["unknown", "blocked"]) assert.equal(timelineCells({ ...recorded[0], status }).approved, false, status);
  for (const status of ["hold", "ready", "at-risk"]) assert.equal(timelineCells({ ...recorded[0], status }).approved, true, status);
  for (const historicalStatus of ["hold", "blocked", "at-risk", "unknown", undefined]) {
    assert.equal(timelineCells({ ...recorded[0], historicalStatus }).approved, false, String(historicalStatus));
  }
});

test("a hold that has not expired does not say the approval already ended", () => {
  const open = { ...recorded[0], approvalExpired: false };
  assert.equal(projectStatusLine(open).en, "Approval on hold until 2026-09-08 23:59 (Taipei time).");
  assert.equal(projectStatusLine(open).zh, "暫緩核准；核准至 2026-09-08 23:59（台北時間）。");
  assert.doesNotMatch(projectStatusLine(open).zh, /到期/);
});

test("the passed-at-approval line needs passing checks, an expired approval, and archived entries", () => {
  assert.deepEqual(passedAtApprovalLine(recorded), {
    en: "All tests had passed when they were approved.",
    zh: "核准時的測試全數通過。",
  });
  assert.deepEqual(passedAtApprovalLine(recorded.slice(0, 1)), {
    en: "All tests had passed when it was approved.",
    zh: "核准時的測試全數通過。",
  });
  assert.equal(passedAtApprovalLine(recorded.map((repo) => ({ ...repo, archived: false }))), null);
  assert.equal(passedAtApprovalLine(recorded.map((repo) => ({ ...repo, approvalExpired: false }))), null);
  assert.equal(passedAtApprovalLine(recorded.map((repo) => ({ ...repo, latestChecksPassed: 1 }))), null);
  assert.equal(passedAtApprovalLine([recorded[0], { ...recorded[1], status: "blocked" }]), null);
  assert.equal(passedAtApprovalLine([]), null);
});

test("open high risks leave out resolved and lower-level risks", () => {
  assert.deepEqual(recorded.map((repo) => repo.openHighRisks.map((risk) => risk.id)), [
    ["RISK-approval-expired-cex"],
    ["RISK-approval-expired-portfolio"],
  ]);
  assert.deepEqual(openHighRisks([
    { id: "a", riskLevel: "high", resolved: true },
    { id: "b", riskLevel: "medium" },
    { id: "c", severity: "S1" },
    null,
  ]).map((risk) => risk.id), ["c"]);
  assert.deepEqual(openHighRisks(undefined), []);
});

test("timeline headings carry the time zone and only say expired when every approval has expired", () => {
  assert.deepEqual(timelineHeadings(recorded).map((item) => [item.en, item.zh]), [
    ["Tested and approved", "測試與核准"],
    ["Approval expired (UTC+8)", "核准到期（台北時間）"],
    ["Now", "現在"],
  ]);
  const oneOpen = [recorded[0], { ...recorded[1], approvalExpired: false }];
  assert.equal(timelineHeadings(oneOpen)[1].en, "Approval expires (UTC+8)");
  assert.equal(timelineHeadings(oneOpen)[1].zh, "核准到期（台北時間）");
});

test("timeline cells come from the decision day, the latest checks, and the recorded approval", () => {
  const [cex, portfolio] = recorded.map((repo) => timelineCells(repo));
  assert.deepEqual(cex, {
    decidedDay: { en: "Sep 7, 2026", zh: "2026-09-07" },
    checks: { en: "45/45 passed", zh: "45/45 通過" },
    approved: true,
    expiry: { en: "Sep 8, 2026, 23:59", zh: "2026-09-08 23:59" },
  });
  assert.deepEqual(portfolio, {
    decidedDay: { en: "Sep 6, 2026", zh: "2026-09-06" },
    checks: { en: "22/22 passed", zh: "22/22 通過" },
    approved: true,
    expiry: { en: "Sep 13, 2026, 20:40", zh: "2026-09-13 20:40" },
  });

  const partial = timelineCells({ ...recorded[0], latestChecksPassed: 44 });
  assert.deepEqual(partial.checks, { en: "44/45 passed", zh: "44/45 通過" });
  assert.equal(timelineCells({ ...recorded[0], latestChecksPassed: 0, latestChecksTotal: 0 }).checks, null);
});

test("the exit-criteria line names one cause only when every unmet criterion traces to the expired approval", () => {
  assert.deepEqual(exitCriteriaLine(recorded), {
    en: "Every unmet exit criterion is caused by the expired approval. The traceability matrix was not checked line by line, so it is marked not verified.",
    zh: "未滿足的結束條件都是核准過期造成的。追溯矩陣當時沒有逐條核對，標為待確認。",
  });
  assert.deepEqual(exitCriteriaLine(recorded.slice(0, 1)), exitCriteriaLine(recorded));

  const counts = {
    en: "6 not met, 2 not verified, 0 met. Counts come from each repository's exit criteria.",
    zh: "未滿足 6、待確認 2、已滿足 0。數字由各 repo 的結束條件計算。",
  };
  const otherHighRisk = recorded.map((repo, at) => (at === 0
    ? { ...repo, openHighRisks: [...repo.openHighRisks, { id: "RISK-data-loss", riskLevel: "high", relatedExitCriterion: "EC-2" }] }
    : repo));
  assert.deepEqual(exitCriteriaLine(otherHighRisk), counts);
  assert.deepEqual(exitCriteriaLine(recorded.map((repo) => ({ ...repo, approvalExpired: false }))), counts);
  assert.deepEqual(exitCriteriaLine(recorded.map((repo) => ({ ...repo, latestChecksPassed: 0 }))), counts);
  assert.deepEqual(exitCriteriaLine([recorded[0], { ...recorded[1], status: "blocked" }]), counts);

  const allMet = recorded.map((repo) => ({
    ...repo,
    exitCriteria: repo.exitCriteria.map((item) => ({ ...item, result: "met" })),
  }));
  assert.equal(exitCriteriaLine(allMet).en, "0 not met, 0 not verified, 8 met. Counts come from each repository's exit criteria.");

  const noUnknown = recorded.map((repo) => ({
    ...repo,
    exitCriteria: repo.exitCriteria.filter((item) => item.result !== "unknown"),
  }));
  assert.deepEqual(exitCriteriaLine(noUnknown), {
    en: "Every unmet exit criterion is caused by the expired approval.",
    zh: "未滿足的結束條件都是核准過期造成的。",
  });

  const otherUnknown = recorded.map((repo) => ({
    ...repo,
    exitCriteria: repo.exitCriteria.map((item) => (item.id === "EC-1" ? { ...item, result: "unknown" } : item)),
  }));
  assert.deepEqual(exitCriteriaLine(otherUnknown), {
    en: "Every unmet exit criterion is caused by the expired approval. Also not verified: Valid execution evidence, Traceability matrix.",
    zh: "未滿足的結束條件都是核准過期造成的。另有 2 項待確認：有效執行證據、追溯矩陣。",
  });
});

test("self-review and archived-record lines are stated only when every entry supports them", () => {
  assert.deepEqual(selfReviewLine(recorded), {
    en: "This is a solo project, so I do both the approval and the review myself.",
    zh: "因為是一人專案，核准與覆核都自己執行。",
  });
  assert.equal(selfReviewLine([recorded[0], { ...recorded[1], selfReview: false }]), null);
  assert.equal(selfReviewLine([recorded[0], { ...recorded[1], decisionOwner: "Someone else" }]), null);

  assert.deepEqual(archivedRecordLine(recorded), {
    en: "These are archived records from September 2026 and will not be updated.",
    zh: "這兩筆是 2026-09 的封存紀錄，不再更新。",
  });
  assert.deepEqual(archivedRecordLine(recorded.slice(0, 1)), {
    en: "This is an archived record from September 2026 and will not be updated.",
    zh: "這筆是 2026-09 的封存紀錄，不再更新。",
  });
  assert.deepEqual(archivedRecordLine([...recorded, { ...recorded[0] }]), {
    en: "These are archived records from September 2026 and will not be updated.",
    zh: "這 3 筆是 2026-09 的封存紀錄，不再更新。",
  });
  assert.equal(archivedRecordLine([recorded[0], { ...recorded[1], archived: false }]), null);
  assert.deepEqual(archivedRecordLine([recorded[0], { ...recorded[1], decidedAt: "2026-10-02T03:00:00Z" }]), {
    en: "These are archived records and will not be updated.",
    zh: "這兩筆是封存紀錄，不再更新。",
  });
});
