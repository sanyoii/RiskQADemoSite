"use client";

import { useEffect, useRef, useState } from "react";
import { decisionView, safeEvidenceUrl, coverageLevels, POLICY_VERSION } from "../lib/decision-policy.mjs";
import { dashboardData, statusLabels } from "./dashboard-data";
import { T, type LocalizedText } from "./_i18n";
import { siteHref } from "./_site";
import { suggestedAction } from "../lib/decision-actions.mjs";
import { StatusLamp } from "./_status-lamp";
import { boardQualityTone } from "../lib/homepage-brief.mjs";

const verdicts = {
  ready: { en: "Ready", zh: "可發布", icon: "✓" },
  "at-risk": { en: "At Risk", zh: "有風險", icon: "!" },
  blocked: { en: "No-Go", zh: "不可發布", icon: "×" },
  unknown: { en: "Unknown", zh: "待確認", icon: "?" },
};
type Verdict = keyof typeof verdicts;
type ScenarioId = "cex-go" | "portfolio-go" | "hold-sim";
type BoardViewMode = "whiteboard" | "evidence" | "hold-preview";
type RepoFilterId = "all" | "cex" | "portfolio";

// Translate exact recorded wording only; snapshots and their integrity digests stay unchanged.
const historicalGateEnglish: Record<string, string> = {
  "範圍已鎖定": "Scope locked",
  "測試已通過": "Tests passed",
  "3 類測試完成": "3 test categories completed",
  "測試範圍已定義": "Test scope defined",
};

function HistoricalGateText({ value }: { value: string }) {
  return <T en={historicalGateEnglish[value] ?? value} zh={value} />;
}

function Label({ value }: { value: string }) {
  return <T {...(statusLabels[value] ?? { en: value, zh: value })} />;
}
function EvidenceLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return safeEvidenceUrl(href) ? <a className={className} href={href.startsWith("/") ? siteHref(href) : href}>{children}</a> : <span><T en="Link withheld" zh="連結已隱藏" /></span>;
}

function qualityLampLabel(label: LocalizedText): LocalizedText {
  const strip = (value: string) => value.replace(/^[●▲×◌■]+\s*/, "");
  return { en: strip(label.en), zh: strip(label.zh) };
}

interface MilestoneChip {
  label: LocalizedText;
  tone: "pass" | "warn" | "fail" | "off" | "oos-span";
}

interface WhiteboardAreaRow {
  id: string;
  repoGroup: "cex" | "portfolio" | "shared";
  areaTitle: LocalizedText;
  areaRisk: LocalizedText;
  effortLabel: LocalizedText;
  effortTone: "high" | "med" | "low" | "oos";
  milestones: MilestoneChip[];
  holdMilestones?: MilestoneChip[];
  qualityLabel: LocalizedText;
  qualityTone: "good" | "warn" | "bad" | "oos";
  holdQualityLabel?: LocalizedText;
  holdQualityTone?: "good" | "warn" | "bad" | "oos";
  comment: LocalizedText;
  holdComment?: LocalizedText;
  evidenceHref: string;
  evidenceLabel: LocalizedText;
  holdEvidenceHref?: string;
  holdEvidenceLabel?: LocalizedText;
}

const whiteboardRows: WhiteboardAreaRow[] = [
  {
    id: "cex-orderbook",
    repoGroup: "cex",
    areaTitle: { en: "CEX · Order Book Sequence & State", zh: "CEX · Order Book 序號與狀態" },
    areaRisk: { en: "RISK-OB-SEQ · An older update must not overwrite a newer one", zh: "RISK-OB-SEQ · 舊的更新不能蓋掉新的" },
    effortLabel: { en: "High · Done", zh: "高 · 已完成" },
    effortTone: "high",
    milestones: [
      { label: { en: "✓ Basic checks", zh: "✓ 基本檢查" }, tone: "pass" },
      { label: { en: "✓ Edge & negative", zh: "✓ 異常與邊界" }, tone: "pass" },
      { label: { en: "◌ Stress not tested", zh: "◌ 壓力測試未測" }, tone: "off" },
    ],
    holdMilestones: [
      { label: { en: "✓ Basic checks", zh: "✓ 基本檢查" }, tone: "pass" },
      { label: { en: "× Case failed", zh: "× 案例失敗" }, tone: "fail" },
      { label: { en: "◌ Stress not tested", zh: "◌ 壓力測試未測" }, tone: "off" },
    ],
    qualityLabel: { en: "● Good", zh: "● 良好" },
    qualityTone: "good",
    holdQualityLabel: { en: "× Failed", zh: "× 失敗" },
    holdQualityTone: "bad",
    comment: {
      en: "Price-level updates, ignoring stale updates, reporting sequence gaps and syncing snapshots all passed.",
      zh: "價位更新、忽略過期更新、回報序號缺口、快照與緩衝更新同步，都通過。",
    },
    holdComment: {
      en: "DEF-MDQ-004 (simulated). TC-MDQ-017 failed because sequence 103 overwrote the newer sequence 104. The release is blocked.",
      zh: "DEF-MDQ-004（模擬）。TC-MDQ-017 失敗，舊序號 103 蓋掉了較新的 104，發布被擋下。",
    },
    evidenceHref: "/run-records/#RUN-20260907-cex-deterministic-1",
    evidenceLabel: { en: "12 checks ↗", zh: "12 項 ↗" },
    holdEvidenceHref: "/run-records/fail-demo",
    holdEvidenceLabel: { en: "Failure log ↗", zh: "失敗紀錄 ↗" },
  },
  {
    id: "cex-contracts",
    repoGroup: "cex",
    areaTitle: { en: "CEX · REST & WebSocket Contracts", zh: "CEX · REST & WebSocket 契約" },
    areaRisk: { en: "RISK-CONTRACT · Schema and malformed payloads", zh: "RISK-CONTRACT · 結構與異常 payload" },
    effortLabel: { en: "High · Done", zh: "高 · 已完成" },
    effortTone: "high",
    milestones: [
      { label: { en: "✓ Basic checks", zh: "✓ 基本檢查" }, tone: "pass" },
      { label: { en: "✓ Edge & negative", zh: "✓ 異常與邊界" }, tone: "pass" },
      { label: { en: "◌ Stress not tested", zh: "◌ 壓力測試未測" }, tone: "off" },
    ],
    qualityLabel: { en: "● Good", zh: "● 良好" },
    qualityTone: "good",
    comment: {
      en: "Offline, repeatable checks covered normal subscriptions, HTTP error statuses, and malformed payloads.",
      zh: "離線、可重現的檢查，涵蓋正常訂閱、HTTP 錯誤狀態與格式錯誤的 payload。",
    },
    evidenceHref: "/run-records/#RUN-20260907-cex-deterministic-1",
    evidenceLabel: { en: "23 checks ↗", zh: "23 項 ↗" },
  },
  {
    id: "cex-live",
    repoGroup: "cex",
    areaTitle: { en: "CEX · Binance Public Live Feed", zh: "CEX · Binance 公開即時行情" },
    areaRisk: { en: "RISK-LIVE · Public exchange endpoint, outside this repo", zh: "RISK-LIVE · 交易所的公開端點，不在本 repo 內" },
    effortLabel: { en: "Med · Done", zh: "中 · 已完成" },
    effortTone: "med",
    milestones: [
      { label: { en: "✓ Basic checks", zh: "✓ 基本檢查" }, tone: "pass" },
      { label: { en: "▲ Public feed only", zh: "▲ 僅公開端點" }, tone: "warn" },
      { label: { en: "◌ Chaos not tested", zh: "◌ 混沌測試未測" }, tone: "off" },
    ],
    qualityLabel: { en: "▲ Limited", zh: "▲ 受限" },
    qualityTone: "warn",
    comment: {
      en: "The live BTCUSDT REST and WebSocket connections worked when tested. The result depends on the network and the exchange's rate limits and cannot be reproduced offline.",
      zh: "測試當時 BTCUSDT 的 REST 與 WebSocket 即時連線正常。結果受網路與交易所限流影響，無法離線重現。",
    },
    evidenceHref: "/run-records/#RUN-20260907-cex-live-1",
    evidenceLabel: { en: "5 live checks ↗", zh: "5 項即時檢查 ↗" },
  },
  {
    id: "portfolio-rwd",
    repoGroup: "portfolio",
    areaTitle: { en: "Portfolio · Bilingual & Chromium RWD", zh: "作品集 · 雙語內容與 Chromium RWD" },
    areaRisk: { en: "RISK-I18N · EN/ZH parity and desktop/mobile viewports", zh: "RISK-I18N · 中英文內容一致，桌機與手機版面" },
    effortLabel: { en: "Med · Done", zh: "中 · 已完成" },
    effortTone: "med",
    milestones: [
      { label: { en: "✓ Basic checks", zh: "✓ 基本檢查" }, tone: "pass" },
      { label: { en: "✓ EN/ZH & RWD", zh: "✓ 雙語與 RWD" }, tone: "pass" },
      { label: { en: "◌ Safari not tested", zh: "◌ Safari 未測" }, tone: "off" },
    ],
    qualityLabel: { en: "● Good", zh: "● 良好" },
    qualityTone: "good",
    comment: {
      en: "Static HTML checks and Playwright browser checks passed. The first run, which the local environment blocked, is kept on record.",
      zh: "靜態結構檢查與 Playwright 瀏覽器檢查全數通過。第一次執行被本機環境擋下（Blocked），紀錄保留。",
    },
    evidenceHref: "/run-records/#RUN-20260906-portfolio-chromium-retry",
    evidenceLabel: { en: "22 checks ↗", zh: "22 項 ↗" },
  },
  {
    id: "shared-doc-integrity",
    repoGroup: "cex",
    areaTitle: { en: "CEX · Docs match the tests", zh: "CEX · 文件和測試對得上" },
    areaRisk: { en: "RISK-DOC · Public claims stay inside the tested scope", zh: "RISK-DOC · 公開的說法不超出測過的範圍" },
    effortLabel: { en: "Low · Done", zh: "低 · 已完成" },
    effortTone: "low",
    milestones: [
      { label: { en: "✓ Basic checks", zh: "✓ 基本檢查" }, tone: "pass" },
      { label: { en: "✓ ID mapping", zh: "✓ ID 對應" }, tone: "pass" },
      { label: { en: "◌ —", zh: "◌ —" }, tone: "off" },
    ],
    qualityLabel: { en: "● Good", zh: "● 良好" },
    qualityTone: "good",
    holdQualityLabel: { en: "▲ On hold", zh: "▲ 暫緩" },
    holdQualityTone: "warn",
    comment: {
      en: "All 5 automated documentation checks passed. Two of them check that requirement IDs match the traceability matrix and that every case ID maps to a test. They compare IDs and don't read the content.",
      zh: "5 項自動檢查都通過，包括需求 ID 和追溯矩陣一致、每個案例 ID 對得到測試程式、只用公開行情介面。前兩項是 ID 比對，沒有逐條核對內容。",
    },
    holdComment: {
      en: "A later pass is a new run. It does not erase this failure, and it does not approve the release by itself.",
      zh: "之後就算通過，也是另一次新的執行，不會抹掉這次失敗，也不等於核准發布。",
    },
    evidenceHref: "/run-records/#RUN-20260907-cex-deterministic-1",
    evidenceLabel: { en: "5 checks ↗", zh: "5 項 ↗" },
  },
  {
    id: "explicit-exclusions",
    repoGroup: "shared",
    areaTitle: { en: "Not tested · API-key orders / load / Safari", zh: "未測 · 需要 API 金鑰的下單／高流量壓力測試／Safari" },
    areaRisk: { en: "Out of scope", zh: "不在測試範圍內" },
    effortLabel: { en: "None", zh: "無" },
    effortTone: "oos",
    milestones: [
      { label: { en: "Not tested. Risk here is unknown.", zh: "未測，這部分的風險未知。" }, tone: "oos-span" },
    ],
    qualityLabel: { en: "◌ Not tested", zh: "◌ 未測" },
    qualityTone: "oos",
    comment: {
      en: "Orders with real funds and production load tests were left out on purpose. A pass in the other rows says nothing about these areas.",
      zh: "真實資金下單和正式環境壓力測試是刻意不測的。其他列通過，不代表這幾項沒有風險。",
    },
    evidenceHref: "/risks/#excluded-scope",
    evidenceLabel: { en: "Excluded scope ↗", zh: "排除範圍 ↗" },
  },
];

interface ScenarioConfig {
  id: ScenarioId;
  tabTitle: LocalizedText;
  badgeText: string;
  badgeType: "go" | "hold";
  tabSub: LocalizedText;
  activeLabel: string;
  risks: Array<{ tier: "RISK" | "case P0" | "case P1" | "rule"; label: LocalizedText; status: LocalizedText }>;
  exclusions: LocalizedText[];
  suiteTitle: LocalizedText;
  suiteBadge: string;
  suiteBadgeType: "go" | "hold";
  suites: Array<{ label: LocalizedText; result: string; tone: "pass" | "fail" | "warn" }>;
  secondaryTitle: LocalizedText;
  secondaryTag: string;
  secondaryItems: Array<{ label: LocalizedText; result: string; tone: "pass" | "fail" | "warn" | "info" }>;
  triageTitle: LocalizedText;
  triageBadge: string;
  triageBadgeType: "go" | "hold";
  triageItems: Array<{ label: LocalizedText; result: LocalizedText; tone: "pass" | "warn" | "fail" }>;
  verdictBig: LocalizedText;
  verdictSub: LocalizedText;
  verdictTone: "go" | "hold";
  criteriaCount: string;
  criteria: Array<{ label: LocalizedText; result: LocalizedText; tone: "pass" | "warn" | "fail" }>;
  evidenceAnchor: string;
  evidenceAnchorLabel: string;
}

const scenarioConfigs: Record<ScenarioId, ScenarioConfig> = {
  "cex-go": {
    id: "cex-go",
    tabTitle: { en: "① CEX Market Data Lab", zh: "① CEX 行情品質實驗室" },
    badgeText: "Expired · fc1e060",
    badgeType: "go",
    tabSub: { en: "45/45 checks pass · 40 deterministic + 5 live", zh: "45/45 項檢查通過 · 40 項自動化 + 5 項即時行情" },
    activeLabel: "cex-market-data-quality-lab @ SHA fc1e060",
    risks: [
      { tier: "RISK", label: { en: "Order Book Sequence & State Integrity", zh: "Order Book 序號與狀態完整性" }, status: { en: "Covered", zh: "已覆蓋" } },
      { tier: "RISK", label: { en: "REST & WebSocket Schema Contract", zh: "REST 與 WebSocket 結構契約" }, status: { en: "Covered", zh: "已覆蓋" } },
      { tier: "RISK", label: { en: "Public Binance Live Feed Handshake", zh: "Binance 公開即時行情連線驗證" }, status: { en: "Covered", zh: "已覆蓋" } },
      { tier: "RISK", label: { en: "Documentation & Claim Boundary Sync", zh: "文件與主張邊界一致性檢查" }, status: { en: "Covered", zh: "已覆蓋" } },
    ],
    exclusions: [
      { en: "Authenticated Orders / Funds", zh: "私密金鑰與真實下單資金" },
      { en: "Load / Stress Reconnect", zh: "高流量壓力測試與正式環境斷線重連" },
      { en: "Human Manual UI Tour", zh: "人工手動介面探索" },
    ],
    suiteTitle: { en: "Deterministic Gate Suite", zh: "Deterministic 自動化測試套件" },
    suiteBadge: "40 / 40 PASS",
    suiteBadgeType: "go",
    suites: [
      { label: { en: "Order Book Unit Checks (test_order_book)", zh: "Order Book 單元檢查 (test_order_book)" }, result: "12/12 PASS", tone: "pass" },
      { label: { en: "REST Contract Suite (test_rest_contract)", zh: "REST 契約測試 (test_rest_contract)" }, result: "11/11 PASS", tone: "pass" },
      { label: { en: "WebSocket Contract (test_websocket_contract)", zh: "WebSocket 契約測試 (test_websocket_contract)" }, result: "12/12 PASS", tone: "pass" },
      { label: { en: "Documentation Meta (test_documentation)", zh: "文件一致性檢查 (test_documentation)" }, result: "5/5 PASS", tone: "pass" },
    ],
    secondaryTitle: { en: "Public Market-Data Live Integration", zh: "公開即時行情整合驗證 (Live)" },
    secondaryTag: "5 / 5 PASS",
    secondaryItems: [
      { label: { en: "Live REST Market Endpoint Checks", zh: "即時 REST 行情端點檢查" }, result: "3/3 PASS", tone: "pass" },
      { label: { en: "Live WebSocket Stream Checks", zh: "即時 WebSocket 串流檢查" }, result: "2/2 PASS", tone: "pass" },
      { label: { en: "JUnit SHA-256 digests", zh: "JUnit 原始檔的 SHA-256 雜湊" }, result: "RECORDED", tone: "info" },
    ],
    triageTitle: { en: "Pinned Release Run (SHA fc1e060)", zh: "鎖定版本執行結果 (SHA fc1e060)" },
    triageBadge: "0 S1 · 1 HIGH RISK",
    triageBadgeType: "hold",
    triageItems: [
      { label: { en: "Open S1 defect (product failure)", zh: "未解決的 S1 缺陷（產品故障）" }, result: { en: "0", zh: "0" }, tone: "pass" },
      { label: { en: "Approval expired (tracked as High risk)", zh: "核准已過期（列管為高風險）" }, result: { en: "Hold", zh: "暫緩" }, tone: "warn" },
      { label: { en: "Prior Sept 6 Baseline Runs Retained", zh: "保留 9/6 前置執行歷史紀錄" }, result: { en: "4 Runs Linked", zh: "4 筆 Run 已連結" }, tone: "warn" },
    ],
    verdictBig: { en: "Not a current Go · self-review expired", zh: "不是目前的 Go · 自審已過期" },
    verdictSub: { en: "Pinned SHA fc1e060 · recorded 2026-09-07 · not an independent sign-off", zh: "鎖定 SHA fc1e060 · 2026-09-07 記錄 · 不是獨立簽核" },
    verdictTone: "go",
    criteriaCount: "4/4 Checks",
    criteria: [
      { label: { en: "G1 · Automated Scope & Exclusions Locked", zh: "G1 · 自動化範圍與排除項已鎖定" }, result: { en: "✓ YES", zh: "✓ 通過" }, tone: "pass" },
      { label: { en: "G3 · Deterministic (40) + Live (5) Suites", zh: "G3 · 自動化 (40) + 即時 (5) 套件全過" }, result: { en: "✓ 45/45", zh: "✓ 45/45" }, tone: "pass" },
      { label: { en: "No unresolved S1; no unaccepted S2", zh: "沒有未解決的 S1，也沒有未接受的 S2" }, result: { en: "✓ none", zh: "✓ 無" }, tone: "pass" },
      { label: { en: "G6 · Self-review only, not an independent sign-off", zh: "G6 · 只有自審，不是獨立簽核" }, result: { en: "✓ Disclosed", zh: "✓ 已揭露" }, tone: "warn" },
    ],
    evidenceAnchor: "/run-records/#RUN-20260907-cex-deterministic-1",
    evidenceAnchorLabel: "#RUN-20260907-cex-deterministic-1 ↗",
  },
  "portfolio-go": {
    id: "portfolio-go",
    tabTitle: { en: "② Portfolio Acceptance", zh: "② 個人主站驗收 (sanyoii.github.io)" },
    badgeText: "Expired · 643b017",
    badgeType: "go",
    tabSub: { en: "22/22 checks pass · 1 prior Blocked attempt retained", zh: "22/22 項檢查通過 · 保留 1 次前置 Blocked 紀錄" },
    activeLabel: "sanyoii.github.io @ SHA 643b017",
    risks: [
      { tier: "RISK", label: { en: "Primary CTA, Proof Links & 404 Routing", zh: "主要 CTA、證據連結與 404 路由" }, status: { en: "Covered", zh: "已覆蓋" } },
      { tier: "RISK", label: { en: "Bilingual EN / Traditional Chinese Parity", zh: "英／繁中雙語切換與內容對齊" }, status: { en: "Covered", zh: "已覆蓋" } },
      { tier: "RISK", label: { en: "Responsive Chromium Layouts (Desktop/Mobile)", zh: "Chromium 響應式版面（桌機／手機）" }, status: { en: "Covered", zh: "已覆蓋" } },
      { tier: "RISK", label: { en: "Reduced-Motion & Accessibility Guardrails", zh: "減敏動態與基礎無障礙防線" }, status: { en: "Covered", zh: "已覆蓋" } },
    ],
    exclusions: [
      { en: "Non-Chromium Browsers", zh: "非 Chromium 瀏覽器矩陣" },
      { en: "Load / Performance Stress", zh: "效能與高併發壓力測試" },
      { en: "Full WCAG Certification", zh: "完整無障礙合規認證" },
    ],
    suiteTitle: { en: "Static & Chromium Acceptance Suite", zh: "靜態結構與 Chromium 驗收套件" },
    suiteBadge: "22 / 22 PASS",
    suiteBadgeType: "go",
    suites: [
      { label: { en: "Static HTML & Asset Integrity (test_static)", zh: "靜態 HTML 與資源完整性 (test_static)" }, result: "9/9 PASS", tone: "pass" },
      { label: { en: "Playwright Chromium Runtime (test_runtime)", zh: "Playwright Chromium 執行期檢查 (test_runtime)" }, result: "13/13 PASS", tone: "pass" },
      { label: { en: "Bilingual Toggle & Metadata Sync", zh: "雙語切換與 Metadata 同步檢查" }, result: "VERIFIED", tone: "pass" },
      { label: { en: "Mobile Viewport & Reduced Motion", zh: "行動端視窗與 Reduced Motion 檢查" }, result: "VERIFIED", tone: "pass" },
    ],
    secondaryTitle: { en: "Append-Only Attempt Chronology", zh: "不可竄改之執行歷程 (Append-Only)" },
    secondaryTag: "2 ATTEMPTS",
    secondaryItems: [
      { label: { en: "Attempt 1 · Initial Run (Environment Blocked)", zh: "第 1 次執行 · 初始環境受阻 (Blocked)" }, result: "9/22 BLOCKED", tone: "warn" },
      { label: { en: "Attempt 2 · New Run (suite Pass)", zh: "第 2 次 · 新 Run（整組 Pass）" }, result: "22/22 PASS", tone: "pass" },
      { label: { en: "Prior Attempt Link Preserved in Packet", zh: "前置失敗紀錄完整保留於證據包" }, result: "AUDITED", tone: "pass" },
    ],
    triageTitle: { en: "Pinned Release Run (SHA 643b017)", zh: "鎖定版本執行結果 (SHA 643b017)" },
    triageBadge: "0 S1 · 1 HIGH RISK",
    triageBadgeType: "hold",
    triageItems: [
      { label: { en: "Open S1 defect (product failure)", zh: "未解決的 S1 缺陷（產品故障）" }, result: { en: "0", zh: "0" }, tone: "pass" },
      { label: { en: "Approval expired (tracked as High risk)", zh: "核准已過期（列管為高風險）" }, result: { en: "Hold", zh: "暫緩" }, tone: "warn" },
      { label: { en: "Initial Blocked Run Retained (Not Erased)", zh: "初始 Blocked 紀錄完整保留（未抹除）" }, result: { en: "1 Retained", zh: "保留 1 筆" }, tone: "warn" },
    ],
    verdictBig: { en: "Not a current Go · self-review expired", zh: "不是目前的 Go · 自審已過期" },
    verdictSub: { en: "Pinned SHA 643b017 · recorded 2026-09-06 · not an independent sign-off", zh: "鎖定 SHA 643b017 · 2026-09-06 記錄 · 不是獨立簽核" },
    verdictTone: "go",
    criteriaCount: "4/4 Checks",
    criteria: [
      { label: { en: "G1 · Automated Scope & Exclusions Locked", zh: "G1 · 自動化範圍與排除項已鎖定" }, result: { en: "✓ YES", zh: "✓ 通過" }, tone: "pass" },
      { label: { en: "G3 · Static (9) + Chromium Runtime (13)", zh: "G3 · 靜態 (9) + Chromium 執行期 (13) 全過" }, result: { en: "✓ 22/22", zh: "✓ 22/22" }, tone: "pass" },
      { label: { en: "Earlier Blocked Attempt Linked in Ledger", zh: "前置 Blocked 紀錄已串接於帳本" }, result: { en: "✓ Linked", zh: "✓ 已串接" }, tone: "pass" },
      { label: { en: "G6 · Self-review only, not an independent sign-off", zh: "G6 · 只有自審，不是獨立簽核" }, result: { en: "✓ Disclosed", zh: "✓ 已揭露" }, tone: "warn" },
    ],
    evidenceAnchor: "/run-records/#RUN-20260906-portfolio-chromium-retry",
    evidenceAnchorLabel: "#RUN-20260906-portfolio-chromium-retry ↗",
  },
  "hold-sim": {
    id: "hold-sim",
    tabTitle: { en: "③ Counterfactual Hold Demo", zh: "③ 模擬 S1 失敗攔截演練 (Hold / No-Go)" },
    badgeText: "HOLD · DEMO-FAIL",
    badgeType: "hold",
    tabSub: { en: "Blocked by demo S1 DEF-MDQ-004 and a confirmed Fail", zh: "因示範 S1 DEF-MDQ-004 與已確認 Fail 而 Blocked" },
    activeLabel: "DEMO-RUN-FAIL-001 · Counterfactual Gate Rejection",
    risks: [
      { tier: "case P0", label: { en: "TC-MDQ-017 · Reject Stale Sequence Updates", zh: "TC-MDQ-017 · 拒絕過期序號覆蓋最新狀態" }, status: { en: "Fail", zh: "Fail" } },
      { tier: "case P0", label: { en: "TC-MDQ-016 · Sequential Order Book Update", zh: "TC-MDQ-016 · 依序遞增更新 Order Book" }, status: { en: "Pass", zh: "Pass" } },
      { tier: "case P1", label: { en: "TC-MDQ-018 · Reconnect Snapshot Recovery", zh: "TC-MDQ-018 · 斷線重連後恢復最新快照" }, status: { en: "Pass", zh: "Pass" } },
      { tier: "rule", label: { en: "A new Pass Run cannot approve itself", zh: "新的 Pass Run 不能自己核准" }, status: { en: "Enforced", zh: "強制攔截" } },
    ],
    exclusions: [
      { en: "Synthetic Teaching Scenario", zh: "合成教學情境（非真實產品結果）" },
      { en: "Never Overwrites Real Pass Ledger", zh: "絕不覆寫真實 Pass 帳本" },
    ],
    suiteTitle: { en: "WebSocket Ordering Suite (DEMO-RUN-FAIL-001)", zh: "WebSocket 序號檢查套件 (DEMO-RUN-FAIL-001)" },
    suiteBadge: "1 FAIL · 2 PASS",
    suiteBadgeType: "hold",
    suites: [
      { label: { en: "TC-MDQ-016 · Sequential Update Accepted", zh: "TC-MDQ-016 · 接受依序遞增之更新" }, result: "PASS (0.18s)", tone: "pass" },
      { label: { en: "TC-MDQ-017 · Stale Sequence 103 After 104", zh: "TC-MDQ-017 · 收到 104 後拒絕舊序號 103" }, result: "FAIL (Exit 1)", tone: "fail" },
      { label: { en: "TC-MDQ-018 · Reconnect Snapshot Recovery", zh: "TC-MDQ-018 · 斷線重連後恢復最新快照" }, result: "PASS (0.44s)", tone: "pass" },
      { label: { en: "Pytest Execution Log & Assertion Trace", zh: "Pytest 執行紀錄與 Assertion 追蹤" }, result: "CAPTURED", tone: "warn" },
    ],
    secondaryTitle: { en: "Decision Replay Boundary (3 Stages)", zh: "決策邊界回放（三階段狀態機）" },
    secondaryTag: "STOPS AT HOLD",
    secondaryItems: [
      { label: { en: "Stage 1 · Confirmed Fail on TC-MDQ-017", zh: "階段 1 · TC-MDQ-017 已確認 Fail" }, result: "NO-GO", tone: "fail" },
      { label: { en: "Stage 2 · Fix proposed; no new Run", zh: "階段 2 · 只提出修正，還沒有新 Run" }, result: "NO-GO", tone: "fail" },
      { label: { en: "Stage 3 · Hypothetical Pass is a new Run, not Go", zh: "階段 3 · 假設的 Pass 是新 Run，不是 Go" }, result: "HOLD", tone: "warn" },
    ],
    triageTitle: { en: "Active Blocker Triage (DEF-MDQ-004)", zh: "活躍阻擋缺陷分析 (DEF-MDQ-004)" },
    triageBadge: "1 S1 DEMO",
    triageBadgeType: "hold",
    triageItems: [
      { label: { en: "DEF-MDQ-004 · Stale sequence 103 overwrote 104", zh: "DEF-MDQ-004 · 舊序號 103 覆蓋最新狀態 104" }, result: { en: "S1 · Triaged · demo", zh: "S1 · Triaged · 示範" }, tone: "fail" },
      { label: { en: "Reproduction Rate Across Attempts", zh: "多次執行重現率" }, result: { en: "3 / 3 Fail", zh: "3 / 3 次 Fail" }, tone: "fail" },
    ],
    verdictBig: { en: "× NO-GO / HOLD — RELEASE BLOCKED", zh: "× NO-GO / HOLD — 攔截禁止發布" },
    verdictSub: { en: "Demo S1 not accepted · new Run plus RISK-OB-SEQ regression; not a sign-off", zh: "示範 S1 未接受 · 新 Run 加 RISK-OB-SEQ 回歸；不是簽核" },
    verdictTone: "hold",
    criteriaCount: "Gate Blocked",
    criteria: [
      { label: { en: "No unresolved S1", zh: "沒有未解決的 S1" }, result: { en: "× unmet", zh: "× 不成立" }, tone: "fail" },
      { label: { en: "G3 · Required Automated Suite Pass", zh: "G3 · 必要自動化套件全數通過" }, result: { en: "× 2/3 Pass", zh: "× 2/3 通過" }, tone: "fail" },
      { label: { en: "Unresolved demo S1", zh: "未解決的示範 S1" }, result: { en: "× DEF-MDQ-004", zh: "× DEF-MDQ-004" }, tone: "fail" },
      { label: { en: "A Pass Run alone cannot authorize Go", zh: "單靠 Pass Run 不會變成 Go" }, result: { en: "! Hold", zh: "! 維持 Hold" }, tone: "warn" },
    ],
    evidenceAnchor: "/run-records/fail-demo",
    evidenceAnchorLabel: "Open Fail Demo ↗",
  },
};

export function DecisionDashboard() {
  const [clock, setClock] = useState<number | null>(null);
  const [filter, setFilter] = useState<Verdict | null>(null);
  const [activeScenario, setActiveScenario] = useState<ScenarioId>("cex-go");
  const [viewMode, setViewMode] = useState<BoardViewMode>("whiteboard");
  const [repoFilter, setRepoFilter] = useState<RepoFilterId>("all");
  const lastViewMode = useRef(viewMode);
  useEffect(() => {
    const movedBar = (lastViewMode.current === "evidence") !== (viewMode === "evidence");
    lastViewMode.current = viewMode;
    if (movedBar) document.querySelector<HTMLElement>('.lt-mode-tabs [aria-pressed="true"]')?.focus();
  }, [viewMode]);

  useEffect(() => {
    const refresh = () => setClock(Date.now());
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);

  const entries = dashboardData.repositories.map(entry => ({ ...entry, current: decisionView(entry.snapshot, {
    now: new Date(clock ?? 0), clockConfirmed: clock !== null, enforceReview: true, releaseReview: entry.releaseReview, archived: entry.archived,
  }) }));
  const visible = entries.filter(entry => !filter || entry.current.status === filter);
  const activeConfig = scenarioConfigs[activeScenario];
  const totalChecksPassed = dashboardData.repositories.reduce((sum, r) => sum + (r.runMetrics?.latestChecksPassed ?? 0), 0);
  const totalChecksCount = dashboardData.repositories.reduce((sum, r) => sum + (r.runMetrics?.latestChecksTotal ?? 0), 0);

  const isHoldPreview = viewMode === "hold-preview";
  const filteredWhiteboardRows = whiteboardRows.filter(row => {
    if (repoFilter === "all") return true;
    return row.repoGroup === repoFilter || row.repoGroup === "shared";
  });

  // The view switch and filters sit in the board heading row; the evidence view has no board, so it shows them as its own bar.
  const viewControls = (
    <div className="lt-mode-bar">
      <div className="lt-mode-left">
        <span className="lt-mode-kicker">
          <T en="View" zh="檢視" />
        </span>
        <div className="lt-mode-tabs" role="group" aria-label="Dashboard view mode" data-aria-label-en="Dashboard view mode" data-aria-label-zh="儀表板檢視模式">
          <button
            type="button"
            className={`lt-m-tab ${viewMode === "whiteboard" ? "is-active" : ""}`}
            aria-pressed={viewMode === "whiteboard"}
            onClick={() => setViewMode("whiteboard")}
          >
            <T en="Board" zh="白板" />
          </button>
          <button
            type="button"
            className={`lt-m-tab ${viewMode === "evidence" ? "is-active" : ""}`}
            aria-pressed={viewMode === "evidence"}
            onClick={() => setViewMode("evidence")}
          >
            <T en="Evidence and traceability" zh="證據與追溯" />
          </button>
          <button
            type="button"
            className={`lt-m-tab lt-m-tab-hold ${viewMode === "hold-preview" ? "is-active-hold" : ""}`}
            aria-pressed={viewMode === "hold-preview"}
            onClick={() => setViewMode(viewMode === "hold-preview" ? "whiteboard" : "hold-preview")}
          >
            <T en="Preview a failure" zh="預覽失敗情況" />
          </button>
        </div>
      </div>
      <div className="lt-filter-pills" role="group" aria-label="Filter product areas by repository" data-aria-label-en="Filter product areas by repository" data-aria-label-zh="依專案篩選功能區域">
        <button type="button" className={`lt-f-pill ${repoFilter === "all" ? "is-on" : ""}`} onClick={() => setRepoFilter("all")}>
          <T en="All (6)" zh="全部（6）" />
        </button>
        <button type="button" className={`lt-f-pill ${repoFilter === "cex" ? "is-on" : ""}`} onClick={() => setRepoFilter("cex")}>
          <T en="CEX" zh="CEX" />
        </button>
        <button type="button" className={`lt-f-pill ${repoFilter === "portfolio" ? "is-on" : ""}`} onClick={() => setRepoFilter("portfolio")}>
          <T en="Portfolio" zh="作品集" />
        </button>
      </div>
    </div>
  );

  return <section className="decision-dashboard" aria-labelledby="repo-quality-title">
    {viewMode === "evidence" && viewControls}

    {/* =====================================================================
        MODE 1 & 3: LOW-TECH WHITEBOARD (Ultimate Hybrid v3)
        ===================================================================== */}
    {viewMode !== "evidence" && (
      <div className="lt-whiteboard-view">
        {isHoldPreview && (
          <div className="lt-preview-banner" role="status">
            <strong><T en="Failure preview (simulated)" zh="失敗預覽（模擬）" /></strong>
            <span>
              <T
                en="DEF-MDQ-004 is a simulated S1 defect. In TC-MDQ-017, sequence 103 overwrote the newer sequence 104. A confirmed failure with an S1 defect blocks the release."
                zh="DEF-MDQ-004 是模擬的 S1 缺陷。TC-MDQ-017 裡，舊序號 103 蓋掉了較新的 104。案例確認失敗且缺陷是 S1 時，發布會被擋下。"
              />
            </span>
          </div>
        )}

        {/* Layer 02: Left Compact Collapsible Cards + Right 5-Column Whiteboard */}
        <div className="lt-workspace">
          <aside className="lt-left-rail">
            {/* Subject 01 Card */}
            <div className={`lt-repo-card ${repoFilter === "cex" || repoFilter === "all" ? "is-focused" : ""}`}>
              <div className="lt-rc-kicker">
                <button type="button" className="lt-rc-filter-trigger" aria-pressed={repoFilter === "cex"} onClick={() => setRepoFilter(repoFilter === "cex" ? "all" : "cex")}>
                  {repoFilter === "cex" ? <T en="Show all projects" zh="顯示全部專案" /> : <T en="Show this project only" zh="只看這個專案" />}
                </button>
                <code>@fc1e060</code>
              </div>
              <div className="lt-rc-head">
                <strong className="lt-rc-title">cex-market-data-quality-lab</strong>
                <code className="ct-badge-hold">
                  {isHoldPreview ? <T en="× Blocked (simulated)" zh="× 不可發布（模擬）" /> : <T en="Hold" zh="暫緩" />}
                </code>
              </div>
              <div className="lt-rc-meta">
                <span><T en="Sep 7, 2026 · 45/45 passed" zh="2026-09-07 · 45/45 通過" /></span>
                <span>QA: William</span>
              </div>
              <details className="lt-rc-details">
                <summary>
                  <span><T en="Assessment and exclusions" zh="評估與排除範圍" /></span>
                  <code><span className="when-closed"><T en="Expand ▸" zh="展開 ▸" /></span><span className="when-open"><T en="Collapse ▾" zh="收合 ▾" /></span></code>
                </summary>
                <div className="lt-rc-details-body">
                  <p>
                    <T
                      en="Order book sequencing and the REST/WebSocket contract checks all passed offline, and the results are repeatable. Orders that need an API key and high-load stress testing were not covered."
                      zh="Order Book 序號與 REST／WebSocket 契約的檢查在離線環境全數通過，結果可重現。需要 API 金鑰的下單和高流量壓力測試未測。"
                    />
                  </p>
                </div>
              </details>
            </div>

            {/* Subject 02 Card */}
            <div className={`lt-repo-card ${repoFilter === "portfolio" ? "is-focused" : ""}`}>
              <div className="lt-rc-kicker">
                <button type="button" className="lt-rc-filter-trigger" aria-pressed={repoFilter === "portfolio"} onClick={() => setRepoFilter(repoFilter === "portfolio" ? "all" : "portfolio")}>
                  {repoFilter === "portfolio" ? <T en="Show all projects" zh="顯示全部專案" /> : <T en="Show this project only" zh="只看這個專案" />}
                </button>
                <code>@643b017</code>
              </div>
              <div className="lt-rc-head">
                <strong className="lt-rc-title">sanyoii.github.io</strong>
                <code className="ct-badge-hold"><T en="Hold" zh="暫緩" /></code>
              </div>
              <div className="lt-rc-meta">
                <span><T en="Sep 6, 2026 · 22/22 passed" zh="2026-09-06 · 22/22 通過" /></span>
                <EvidenceLink href="/run-records/#RUN-20260906-portfolio-chromium-initial"><T en="2 runs ↗" zh="2 次執行 ↗" /></EvidenceLink>
              </div>
              <details className="lt-rc-details">
                <summary>
                  <span><T en="Assessment and rerun history" zh="評估與重跑紀錄" /></span>
                  <code><span className="when-closed"><T en="Expand ▸" zh="展開 ▸" /></span><span className="when-open"><T en="Collapse ▾" zh="收合 ▾" /></span></code>
                </summary>
                <div className="lt-rc-details-body">
                  <p>
                    <T
                      en="The language toggle, the static HTML structure, and the Chromium desktop and mobile layouts all passed their checks. In the first run, 9 of 22 checks passed and the other 13 could not launch Chromium in the local environment (Blocked). The rerun passed 22/22. Both runs are kept on record."
                      zh="雙語切換、靜態結構與 Chromium 桌機、手機版面的檢查全數通過。第一次執行 22 項只過 9 項，其餘 13 項因本機環境無法啟動 Chromium（Blocked）。重跑後 22/22 通過，兩次紀錄都保留。"
                    />
                  </p>
                </div>
              </details>
            </div>

            {/* Counterfactual Hold Proof Card */}
            <div className="lt-repo-card lt-hold-card">
              <div className="lt-rc-kicker">
                <span className="ct-text-red"><T en="Failure preview" zh="失敗預覽" /></span>
                <code className="ct-text-red">DEF-MDQ-004</code>
              </div>
              <div className="lt-rc-head">
                <strong className="lt-rc-title">
                  <T en="What happens when a required case fails?" zh="必要案例失敗時會怎樣？" />
                </strong>
              </div>
              <details className="lt-rc-details lt-rc-details-red">
                <summary>
                  <span><T en="About this example (TC-MDQ-017)" zh="這個例子的說明（TC-MDQ-017）" /></span>
                  <code><span className="when-closed"><T en="Expand ▸" zh="展開 ▸" /></span><span className="when-open"><T en="Collapse ▾" zh="收合 ▾" /></span></code>
                </summary>
                <div className="lt-rc-details-body">
                  <p>
                    <T
                      en="TC-MDQ-017 is a simulated case from the failure drill. It checks that an older update (sequence 103) cannot overwrite a newer one (sequence 104). The button below shows the board as it would look if it failed."
                      zh="TC-MDQ-017 是失敗演練用的模擬案例，檢查舊的更新（序號 103）不能蓋掉新的（序號 104）。按下面的按鈕，可以看它失敗時白板會變成什麼樣子。"
                    />
                  </p>
                </div>
              </details>
              <button
                type="button"
                className="lt-hold-preview-btn"
                onClick={() => setViewMode(isHoldPreview ? "whiteboard" : "hold-preview")}
              >
                {isHoldPreview ? (
                  <T en="Back to the recorded results" zh="回到實際紀錄" />
                ) : (
                  <T en="Show the failed case on the board" zh="在白板上看失敗時的樣子" />
                )}
              </button>
            </div>
          </aside>

          {/* Right Main Board: James Bach 5-Column Table with 3-Stage Plain-Language Milestones */}
          <div className="lt-board-panel">
            <div className="lt-board-header">
              <div>
                <h2 className="lt-board-title">
                  <T en="Test status board" zh="測試狀態白板" />
                  <code className="lt-board-count">
                    {isHoldPreview ? (
                      <T en="Failure preview · DEF-MDQ-004" zh="失敗預覽 · DEF-MDQ-004" />
                    ) : (
                      <T en={`${filteredWhiteboardRows.length} areas`} zh={`${filteredWhiteboardRows.length} 個功能區`} />
                    )}
                  </code>
                </h2>
                <p className="lt-board-sub">
                  <T
                    en="This board summarizes the test results behind the September 2026 approvals. Nothing has been retested since. Each row says how deep the testing went and what was left untested."
                    zh="這張表整理 2026-09 核准時的測試結果，之後沒有重測。每一列寫測到多深，以及哪些未測。"
                  />
                </p>
              </div>
              <div className="lt-board-tools">
              {viewControls}
              <div className="lt-board-legend">
                <span><i className="lt-dot lt-dot-pass" aria-hidden="true" /><T en="Passed" zh="通過" /></span>
                <span><i className="lt-dot lt-dot-warn" aria-hidden="true" /><T en="Limited" zh="受限" /></span>
                <span><i className="lt-dot lt-dot-oos" aria-hidden="true" /><T en="Not tested" zh="未測" /></span>
              </div>
              </div>
            </div>

            <p className="lt-scroll-hint"><T en="← Scroll horizontally to view all 5 columns →" zh="← 左右滑動查看全部 5 欄 →" /></p>
            <div className="lt-table-wrap">
              <table className="lt-bach-table">
                <thead>
                  <tr>
                    <th><T en="Product area" zh="功能區" /></th>
                    <th><T en="Effort" zh="投入" /></th>
                    <th><T en="Coverage" zh="覆蓋深度" /></th>
                    <th><T en="Quality" zh="品質" /></th>
                    <th><T en="Comments and evidence" zh="說明與證據" /></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWhiteboardRows.map(row => {
                    const activeMilestones = isHoldPreview && row.holdMilestones ? row.holdMilestones : row.milestones;
                    const activeQualityLabel = isHoldPreview && row.holdQualityLabel ? row.holdQualityLabel : row.qualityLabel;
                    const activeQualityTone = isHoldPreview && row.holdQualityTone ? row.holdQualityTone : row.qualityTone;
                    const activeComment = isHoldPreview && row.holdComment ? row.holdComment : row.comment;
                    const activeEvHref = isHoldPreview && row.holdEvidenceHref ? row.holdEvidenceHref : row.evidenceHref;
                    const activeEvLabel = isHoldPreview && row.holdEvidenceLabel ? row.holdEvidenceLabel : row.evidenceLabel;

                    return (
                      <tr
                        key={row.id}
                        className={`${row.effortTone === "oos" ? "lt-row-oos" : ""} ${isHoldPreview && row.holdQualityTone === "bad" ? "lt-row-hold-alert" : ""}`}
                      >
                        <td>
                          <details className="lt-area">
                            <summary className="lt-area-name"><T {...row.areaTitle} /></summary>
                            <div className="lt-area-risk"><T {...row.areaRisk} /></div>
                          </details>
                        </td>
                        <td>
                          <code className={`lt-effort-pill lt-ef-${row.effortTone}`}><T {...row.effortLabel} /></code>
                        </td>
                        <td>
                          <div className="lt-ms-grid">
                            {activeMilestones.map((ms, idx) => (
                              <span key={idx} className={`lt-ms-chip lt-ms-${ms.tone}`}>
                                <T {...ms.label} />
                              </span>
                            ))}
                          </div>
                        </td>
                        <td data-board-quality={activeQualityTone}>
                          <StatusLamp tone={boardQualityTone(activeQualityTone)} label={qualityLampLabel(activeQualityLabel)} />
                        </td>
                        <td>
                          <div className="lt-comment-cell">
                            <span className="lt-comment-text"><T {...activeComment} /></span>
                            <EvidenceLink className="lt-ev-link" href={activeEvHref}><T {...activeEvLabel} /></EvidenceLink>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Progressive Disclosure Tray */}
            <div className="lt-drawer-bar">
              <span className="lt-drawer-label">
                <T en="More evidence" zh="更多證據" />
              </span>
              <div className="lt-drawer-chips">
                <EvidenceLink className="lt-d-chip" href="/run-records">
                  <strong>40</strong> <T en="canonical cases (35 automated, 5 live), run as 45 checks" zh="個標準案例（35 自動、5 即時），執行時是 45 項檢查" /> ↗
                </EvidenceLink>
                <EvidenceLink className="lt-d-chip" href="/run-records">
                  <strong>6</strong> <T en="JUnit report digests (SHA-256)" zh="份 JUnit 報告的 SHA-256 雜湊" /> ↗
                </EvidenceLink>
                <button type="button" className="lt-d-chip lt-d-chip-btn" onClick={() => setViewMode("evidence")}>
                  <strong>00–08</strong> <T en="Traceability board" zh="追溯看板" /> ↗
                </button>
                <EvidenceLink className="lt-d-chip" href="/exit-criteria">
                  <strong>4</strong> <T en="exit criteria, the same for both projects" zh="項結束條件，兩個專案相同" /> ↗
                </EvidenceLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* =====================================================================
        MODE 2: ENGINEERING EVIDENCE & 4-STAGE TRACEABILITY (SSR rendered & toggleable)
        ===================================================================== */}
    <div className={viewMode === "evidence" ? "lt-evidence-view" : "ct-sr-compat"}>
      {/* Control Strip: Interactive Scenario Switcher (Option C) + 4 Telemetry KPIs (Option B) */}
      <div className="ct-control-strip">
        <div className="ct-scenario-bar">
          <div className="ct-scenario-header">
            <span className="ct-scenario-label">
              <T en="Interactive Release Decision Scenarios (Click to Switch Traceability Board)" zh="互動式發布決策情境（點選切換下方四步追溯看板）" />
            </span>
            <code className="ct-section-pill"><T en="3 Interactive Scenarios" zh="3 種互動情境" /></code>
          </div>
          <div className="ct-scenario-tabs" role="group" aria-label="Release decision scenarios" data-aria-label-en="Release decision scenarios" data-aria-label-zh="發布決策情境切換">
            {(Object.values(scenarioConfigs)).map(item => (
              <button
                type="button"
                key={item.id}
                className={`ct-s-tab ${activeScenario === item.id ? (item.badgeType === "hold" ? "is-active-hold" : "is-active-go") : ""} ${item.badgeType === "hold" ? "is-hold-tab" : ""}`}
                aria-pressed={activeScenario === item.id}
                onClick={() => setActiveScenario(item.id)}
              >
                <span className="ct-s-tab-top">
                  <strong><T {...item.tabTitle} /></strong>
                  <code className={item.badgeType === "hold" ? "ct-badge-hold" : "ct-badge-go"}>{item.badgeText}</code>
                </span>
                <span className="ct-s-tab-sub"><T {...item.tabSub} /></span>
              </button>
            ))}
          </div>
        </div>

        <div className="ct-kpi-grid">
          <div className="ct-kpi-card">
            <span className="ct-kpi-title"><T en="Pinned Snapshots" zh="鎖定快照決策" /></span>
            <strong className="ct-kpi-val ct-val-green">2 Hold · 1 Fail Demo</strong>
            <span className="ct-kpi-sub"><T en="2 expired approvals on Hold + 1 Fail demo" zh="2 筆核准過期暫緩 ＋ 1 個攔截示範" /></span>
          </div>
          <div className="ct-kpi-card">
            <span className="ct-kpi-title"><T en="Verified Checks" zh="已驗證測試總數" /></span>
            <strong className="ct-kpi-val ct-val-blue">{`${totalChecksPassed} / ${totalChecksCount} PASS`}</strong>
            <span className="ct-kpi-sub"><T en="45 CEX + 22 Portfolio Checks" zh="45 項 CEX + 22 項主站檢查" /></span>
          </div>
          <div className="ct-kpi-card">
            <span className="ct-kpi-title"><T en="Evidence Pack" zh="QA 證據鏈範本" /></span>
            <strong className="ct-kpi-val ct-val-purple">00–08 Linked</strong>
            <span className="ct-kpi-sub"><T en="9 Canonical QA Templates" zh="9 份標準 QA 範本串接" /></span>
          </div>
          <div className="ct-kpi-card">
            <span className="ct-kpi-title"><T en="Run Digests" zh="執行紀錄雜湊" /></span>
            <strong className="ct-kpi-val ct-val-amber">SHA-256 Recorded</strong>
            <span className="ct-kpi-sub"><T en="Digests of 6 JUnit reports" zh="6 份 JUnit 報告的雜湊" /></span>
          </div>
        </div>
      </div>

      {/* PART 1: 4-Column Traceability & Release Decision Workflow Board (Option C Core) */}
      <div className="ct-section-bar">
        <div className="ct-section-title">
          <span><T en="PART 1 · TRACEABILITY & RELEASE DECISION WORKFLOW" zh="第一部分 · 風險追溯與發布決策四步看板" /></span>
          <code className="ct-section-pill">{activeConfig.activeLabel}</code>
        </div>
        <span className="ct-section-note">
          <T en="Trace how QA moves from Risk Identification → Suite Execution → Blocker Triage → Final Verdict" zh="追蹤 QA 如何從「風險識別 → 測試執行 → 缺陷攔截 → 最終簽核」形成有證據的決策" />
        </span>
      </div>

      <div className="ct-trace-board">
        {/* Stage 01 */}
        <article className="ct-stage-col">
          <div>
            <header className="ct-stage-head">
              <div className="ct-stage-step"><span><T en="STAGE 01 · CHARTER & RISK" zh="階段 01 · 測試委託與風險" /></span><code>00–02</code></div>
              <h3><T en="Scope & Risk Prioritization" zh="範圍界定與風險優先順序" /></h3>
              <p><T en="What must not break vs. explicit exclusions" zh="不可退讓的核心風險 vs. 誠實揭露之未測邊界" /></p>
            </header>
            <div className="ct-card-block">
              <div className="ct-card-block-title">
                <span><T en="Prioritized Release Risks" zh="優先納管之發布風險" /></span>
                <code className="ct-text-green"><T en={`${activeConfig.risks.length} Tracked`} zh={`納管 ${activeConfig.risks.length} 項`} /></code>
              </div>
              {activeConfig.risks.map((risk, idx) => (
                <div className="ct-risk-item" key={idx}>
                  <span>
                    <code className={risk.tier === "case P0" ? "ct-p0-tag" : "ct-p1-tag"}>{risk.tier}</code>
                    <T {...risk.label} />
                  </span>
                  <strong className={risk.status.en === "FAILED" ? "ct-text-red" : "ct-text-green"}><T {...risk.status} /></strong>
                </div>
              ))}
            </div>
            <div className="ct-oos-box">
              <div className="ct-oos-title"><T en="◌ Explicit Out-of-Scope (Honest Boundaries)" zh="◌ 明確排除範圍（誠實揭露未測邊界）" /></div>
              <div className="ct-oos-tags">
                {activeConfig.exclusions.map((ex, idx) => (
                  <span className="ct-oos-tag" key={idx}><T {...ex} /></span>
                ))}
              </div>
            </div>
          </div>
          <footer className="ct-artifact-footer">
            <span className="ct-art-chip">00-qa-test-request.md</span>
            <span className="ct-art-chip">01-risk-assessment.md</span>
            <span className="ct-art-chip">02-test-spec.md</span>
          </footer>
        </article>

        {/* Stage 02 */}
        <article className="ct-stage-col">
          <div>
            <header className="ct-stage-head">
              <div className="ct-stage-step"><span><T en="STAGE 02 · VERIFICATION" zh="階段 02 · 執行與驗證信號" /></span><code>03–04</code></div>
              <h3><T en="Execution & Test Signals" zh="測試執行與覆蓋信號" /></h3>
              <p><T en="Deterministic suites, live checks & attempt logs" zh="自動化套件、即時端點驗證與完整執行紀錄" /></p>
            </header>
            <div className="ct-card-block">
              <div className="ct-card-block-title">
                <span><T {...activeConfig.suiteTitle} /></span>
                <code className={activeConfig.suiteBadgeType === "hold" ? "ct-badge-hold" : "ct-badge-go"}>{activeConfig.suiteBadge}</code>
              </div>
              {activeConfig.suites.map((suite, idx) => (
                <div className="ct-risk-item" key={idx}>
                  <span><T {...suite.label} /></span>
                  <code className={suite.tone === "fail" ? "ct-text-red" : suite.tone === "warn" ? "ct-text-amber" : "ct-text-green"}>{suite.result}</code>
                </div>
              ))}
            </div>
            <div className="ct-card-block">
              <div className="ct-card-block-title">
                <span><T {...activeConfig.secondaryTitle} /></span>
                <code className="ct-text-blue">{activeConfig.secondaryTag}</code>
              </div>
              {activeConfig.secondaryItems.map((item, idx) => (
                <div className="ct-risk-item" key={idx}>
                  <span><T {...item.label} /></span>
                  <code className={item.tone === "fail" ? "ct-text-red" : item.tone === "warn" ? "ct-text-amber" : item.tone === "info" ? "ct-text-blue" : "ct-text-green"}>{item.result}</code>
                </div>
              ))}
            </div>
          </div>
          <footer className="ct-artifact-footer">
            <span className="ct-art-chip">03-test-scenario.md</span>
            <span className="ct-art-chip">04-test-case.md</span>
            <EvidenceLink className="ct-art-chip ct-art-link" href={activeConfig.evidenceAnchor}>{activeConfig.evidenceAnchorLabel}</EvidenceLink>
            <EvidenceLink className="ct-stage-deep-link ct-sdl-blue" href="/run-records">
              <T en="🔍 Inspect 67 Checks (CEX 45 + Portfolio 22) & 40 CEX Canonical Cases →" zh="🔍 檢視 67 項檢查（CEX 45＋作品集 22）與 40 項 CEX 標準案例 →" />
            </EvidenceLink>
          </footer>
        </article>

        {/* Stage 03 */}
        <article className="ct-stage-col">
          <div>
            <header className="ct-stage-head">
              <div className="ct-stage-step"><span><T en="STAGE 03 · TRIAGE & GATE" zh="階段 03 · 缺陷分流與攔截" /></span><code>05–06</code></div>
              <h3><T en="Blockers & Hold Counterfactual" zh="阻擋缺陷與模擬攔截證明" /></h3>
              <p><T en="Current blocker state + proof the gate stops bad builds" zh="目前阻擋狀態 ＋ 證明品質門檻能攔截問題版本" /></p>
            </header>
            <div className="ct-card-block">
              <div className="ct-card-block-title">
                <span><T {...activeConfig.triageTitle} /></span>
                <code className={activeConfig.triageBadgeType === "hold" ? "ct-badge-hold" : "ct-badge-go"}>{activeConfig.triageBadge}</code>
              </div>
              {activeConfig.triageItems.map((item, idx) => (
                <div className="ct-risk-item" key={idx}>
                  <span><T {...item.label} /></span>
                  <strong className={item.tone === "fail" ? "ct-text-red" : item.tone === "warn" ? "ct-text-amber" : "ct-text-green"}><T {...item.result} /></strong>
                </div>
              ))}
            </div>

            <div className="ct-hold-sim-box">
              <div className="ct-hold-sim-title">
                <span><T en="🛑 Counterfactual Hold (DEMO-RUN-FAIL-001)" zh="🛑 模擬失敗攔截證明 (DEMO-RUN-FAIL-001)" /></span>
                <code className="ct-badge-hold"><T en="NO-GO PROOF" zh="攔截證明" /></code>
              </div>
              <p className="ct-hold-defect">
                <strong>[DEF-MDQ-004 · S1 demo]</strong>{" "}
                <T en="TC-MDQ-017 failed: stale sequence 103 overwrote sequence 104 in order-book state." zh="TC-MDQ-017 失敗：舊序號 103 覆蓋最新序號 104 之 Order Book 狀態。" />
              </p>
              <p className="ct-hold-defect">
                <strong>[Replay Rule]</strong>{" "}
                <T en="A hypothetical Pass would be a new Run plus RISK-OB-SEQ regression. It is not a Go, and this demo does not record that Run." zh="假設的 Pass 會是新 Run，並加跑 RISK-OB-SEQ 回歸。那不是 Go，本示範也沒有這筆 Run。" />
              </p>
              <div className="ct-hold-actions">
                {activeScenario !== "hold-sim" ? (
                  <button type="button" className="ct-hold-switch-btn" onClick={() => setActiveScenario("hold-sim")}>
                    <T en="⚡ Switch Board to Inspect HOLD State →" zh="⚡ 切換看板檢視 HOLD 攔截狀態 →" />
                  </button>
                ) : (
                  <EvidenceLink className="ct-hold-switch-btn" href="/run-records/fail-demo">
                    <T en="Open Full Failure & Execution Log Demo →" zh="開啟完整失敗案例與 Execution Log →" />
                  </EvidenceLink>
                )}
              </div>
            </div>
          </div>
          <footer className="ct-artifact-footer">
            <span className="ct-art-chip">05-test-run-record.md</span>
            <span className="ct-art-chip">06-defect-report.md</span>
            <EvidenceLink className="ct-art-chip ct-art-link" href="/run-records/fail-demo">Fail Demo ↗</EvidenceLink>
            <EvidenceLink className="ct-stage-deep-link ct-sdl-red" href="/run-records/fail-demo">
              <T en="🛑 Launch S1 Fail replay →" zh="🛑 開啟 S1 Fail 回放 →" />
            </EvidenceLink>
          </footer>
        </article>

        {/* Stage 04 */}
        <article className={`ct-stage-col ${activeConfig.verdictTone === "hold" ? "ct-verdict-hold-col" : "ct-verdict-col"}`}>
          <div>
            <header className="ct-stage-head">
              <div className="ct-stage-step"><span><T en="STAGE 04 · DECISION" zh="階段 04 · 最終發布裁決" /></span><code>07–08</code></div>
              <h3><T en="Release line from the four columns" zh="由四列推出的發布結論" /></h3>
              <p><T en="Evidence-backed recommendation & TTL boundary" zh="具證據支撐之發布裁決與時效防線" /></p>
            </header>
            <div className={activeConfig.verdictTone === "hold" ? "ct-verdict-banner ct-verdict-banner-hold" : "ct-verdict-banner"}>
              <strong className="ct-verdict-big"><T {...activeConfig.verdictBig} /></strong>
              <span className="ct-verdict-sub"><T {...activeConfig.verdictSub} /></span>
            </div>
            <div className="ct-card-block">
              <div className="ct-card-block-title">
                <span><T en="Gate checks (exit criteria are listed on their own page)" zh="關卡核對（結束條件另列一頁）" /></span>
                <code className={activeConfig.verdictTone === "hold" ? "ct-text-red" : "ct-text-green"}>{activeConfig.criteriaCount}</code>
              </div>
              {activeConfig.criteria.map((crit, idx) => (
                <div className="ct-risk-item" key={idx}>
                  <span><T {...crit.label} /></span>
                  <strong className={crit.tone === "fail" ? "ct-text-red" : crit.tone === "warn" ? "ct-text-amber" : "ct-text-green"}><T {...crit.result} /></strong>
                </div>
              ))}
            </div>
          </div>
          <footer className="ct-artifact-footer">
            <span className="ct-art-chip">07-release-quality-summary.md</span>
            <span className="ct-art-chip">08-status-contract.json</span>
            <EvidenceLink className="ct-stage-deep-link ct-sdl-purple" href="/history">
              <T en="📐 View the design evolution →" zh="📐 檢視設計演進 →" />
            </EvidenceLink>
          </footer>
        </article>
      </div>

      {/* PART 2: Cross-Repo Signal & Coverage Matrix (Option B Core) */}
      <div className="ct-section-bar">
        <div className="ct-section-title">
          <span><T en="PART 2 · CROSS-REPO SIGNAL & COVERAGE MATRIX (7 DIMENSIONS × 3 SNAPSHOTS)" zh="第二部分 · 跨專案測試信號與覆蓋度矩陣（7 大維度 × 3 組快照）" /></span>
          <code className="ct-section-pill">Single Source of Truth: data/decision-index.json</code>
        </div>
        <div className="ct-legend-group">
          <span className="ct-legend-item"><i className="ct-dot-pass" aria-hidden="true" /><T en="PASS / VERIFIED" zh="通過／已驗證" /></span>
          <span className="ct-legend-item"><i className="ct-dot-warn" aria-hidden="true" /><T en="RETENTION / DISCLOSED" zh="歷程保留／已揭露" /></span>
          <span className="ct-legend-item"><i className="ct-dot-hold" aria-hidden="true" /><T en="BLOCKED / HOLD" zh="阻擋／禁止發布" /></span>
          <span className="ct-legend-item"><i className="ct-dot-oos" aria-hidden="true" /><T en="EXPLICIT OUT-OF-SCOPE" zh="明確排除範圍" /></span>
        </div>
      </div>

      <div className="ct-matrix-panel">
        <div className="ct-matrix-scroll">
          <table className="ct-sig-table">
            <thead>
              <tr>
                <th><T en="Repository / Snapshot" zh="專案／版本快照" /></th>
                <th><T en="Pinned Verdict" zh="快照裁決" /></th>
                <th><T en="1. Unit / Static" zh="1. 單元／靜態" /></th>
                <th><T en="2. Contract / Runtime" zh="2. 契約／執行期" /></th>
                <th><T en="3. Live / RWD" zh="3. 即時／響應式" /></th>
                <th><T en="4. Triage / Chronology" zh="4. 歷程／分流" /></th>
                <th><T en="5. Risk Coverage" zh="5. 風險覆蓋深度" /></th>
                <th><T en="6. Exclusions" zh="6. 未測邊界揭露" /></th>
                <th><T en="Evidence" zh="證據連結" /></th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div className="ct-repo-cell-title">cex-market-data-quality-lab <code>@fc1e060</code></div>
                  <div className="ct-repo-cell-sub"><T en="Scoped automated market-data acceptance" zh="限定範圍之行情品質自動化驗收" /></div>
                </td>
                <td><code className="ct-badge-hold"><T en="Hold" zh="暫緩" /></code></td>
                <td><span className="ct-cell-pill ct-c-pass">● 12/12 PASS</span></td>
                <td><span className="ct-cell-pill ct-c-pass">● 28/28 PASS</span></td>
                <td><span className="ct-cell-pill ct-c-pass">● 5/5 LIVE</span></td>
                <td><span className="ct-cell-pill ct-c-pass">● 4 RUNS OK</span></td>
                <td><span className="ct-cell-pill ct-c-pass">● CORE &amp; EDGE</span></td>
                <td><span className="ct-cell-pill ct-c-oos">◌ AUTH/LOAD</span></td>
                <td><EvidenceLink className="ct-inspect-link" href="/run-records/#RUN-20260907-cex-deterministic-1">#RUN-20260907 ↗</EvidenceLink></td>
              </tr>
              <tr>
                <td>
                  <div className="ct-repo-cell-title">sanyoii.github.io <code>@643b017</code></div>
                  <div className="ct-repo-cell-sub"><T en="Primary QA portfolio static & Chromium acceptance" zh="個人主作品集靜態與 Chromium 自動化驗收" /></div>
                </td>
                <td><code className="ct-badge-hold"><T en="Hold" zh="暫緩" /></code></td>
                <td><span className="ct-cell-pill ct-c-pass">● 9/9 STATIC</span></td>
                <td><span className="ct-cell-pill ct-c-pass">● 13/13 RUNTIME</span></td>
                <td><span className="ct-cell-pill ct-c-pass">● EN/ZH + RWD</span></td>
                <td><span className="ct-cell-pill ct-c-warn">▲ 1 BLOCKED→PASS</span></td>
                <td><span className="ct-cell-pill ct-c-pass">● CORE &amp; EDGE</span></td>
                <td><span className="ct-cell-pill ct-c-oos">◌ NON-CHROMIUM</span></td>
                <td><EvidenceLink className="ct-inspect-link" href="/run-records/#RUN-20260906-portfolio-chromium-retry">#RUN-20260906 ↗</EvidenceLink></td>
              </tr>
              <tr className="ct-hold-row">
                <td>
                  <div className="ct-repo-cell-title ct-text-red">cex-market-data-quality-lab (Hold Sim) <code>@DEMO-FAIL</code></div>
                  <div className="ct-repo-cell-sub"><T en="Counterfactual S1 Fail; not a real sign-off" zh="模擬 S1 Fail；不是真實簽核" /></div>
                </td>
                <td><code className="ct-badge-hold">■ HOLD / NO-GO</code></td>
                <td><span className="ct-cell-pill ct-c-fail">■ TC-017 FAIL</span></td>
                <td><span className="ct-cell-pill ct-c-pass">● 2/3 PASS</span></td>
                <td><span className="ct-cell-pill ct-c-warn">▲ STALE SEQ</span></td>
                <td><span className="ct-cell-pill ct-c-fail">■ DEF-MDQ-004</span></td>
                <td><span className="ct-cell-pill ct-c-warn">▲ HOLD AT G3</span></td>
                <td><span className="ct-cell-pill ct-c-oos">◌ SYNTHETIC</span></td>
                <td><EvidenceLink className="ct-inspect-link ct-inspect-hold" href="/run-records/fail-demo">Fail Demo ↗</EvidenceLink></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    {/* Legacy SSR Contract Container (hidden from visual UI) */}
    <div className="ct-legacy-ssr-contract" aria-hidden="true">
    <header className="decision-heading">
      <div>
        <h2 id="repo-quality-title"><T en="Release overview" zh="目前發布狀態" /></h2>
        <p className="ct-part3-sub">
          <T en="Historical records stay visible. The clock decides whether they are a current Go." zh="歷史紀錄仍可看。是否為目前的 Go，由時效檢查決定。" />
        </p>
      </div>
      <p className="decision-count"><T en={`${entries.length} repositories · Not live`} zh={`${entries.length} 個 Repo · 非即時`} /></p>
    </header>
    <div className="decision-summary" role="group" aria-label="Filter by current decision" data-aria-label-en="Filter by current decision" data-aria-label-zh="依目前判定篩選">
      {(Object.keys(verdicts) as Verdict[]).map(status => <button type="button" key={status} data-status={status} aria-pressed={filter === status} onClick={() => setFilter(filter === status ? null : status)}>
        <span><i aria-hidden="true">{verdicts[status].icon}</i><T {...verdicts[status]} /></span><strong>{entries.filter(entry => entry.current.status === status).length}</strong>
      </button>)}
    </div>
    <div className="decision-reading-hint"><span><T en="Unknown ≠ failed tests" zh="待確認 ≠ 測試失敗" /></span>{filter ? <button type="button" onClick={() => setFilter(null)}><T en="Show all repositories" zh="顯示全部 Repo" /></button> : <span><T en="Select a status to filter" zh="點選狀態可篩選" /></span>}</div>
    <noscript><p><T en="JavaScript is disabled. Current release readiness is Unknown; historical records remain available." zh="JavaScript 已停用。目前發布就緒度為 Unknown；仍可查看歷史記錄。" /></p></noscript>
    <div className="decision-repositories">
      {visible.map(({ snapshot, snapshotDigest, runMetrics, current }) => {
        const verdict = verdicts[current.status as Verdict] ?? verdicts.unknown;
        const historicalVerdict = verdicts[current.historicalStatus as Verdict] ?? verdicts.unknown;
        const nextAction = suggestedAction(current);
        const lastRun = [...snapshot.runs].filter(run => Number.isFinite(Date.parse(run.executedAt))).sort((a, b) => Date.parse(b.executedAt) - Date.parse(a.executedAt))[0];
        const shortReasons = [];
        if (current.dataStatus === "stale" || snapshot.dataStatus === "stale") shortReasons.push({ en: "Evidence not updated", zh: "證據未更新" });
        if (current.reasons.some(reason => ["RELEASE_EVIDENCE_REQUIRED", "RELEASE_REVIEW_INVALID"].includes(reason.code))) shortReasons.push(current.archived ? { en: "Archived; no further approval", zh: "已封存，不再核准" } : { en: "Approval pending", zh: "核准待完成" });
        if (!shortReasons.length) shortReasons.push(current.reasons[0]?.title ?? ({ ready: { en: "Evidence and approval complete", zh: "證據與核准齊全" }, "at-risk": { en: "Known risk remains", zh: "仍有已知風險" }, blocked: { en: "Release blocked", zh: "發布受到阻擋" }, unknown: { en: "Current decision unconfirmed", zh: "目前判定尚待確認" } }[current.status as Verdict] ?? { en: "Review required", zh: "需要審查" }));
        return <article className="decision-repo" data-status={current.status} key={snapshot.repository.url}>
        <div className="decision-repo-top">
          <div>
            <div className="ct-repo-header-badges">
              <p className="eyebrow">{snapshot.objective}</p>
              <span className="ct-pinned-go-badge">
                <span aria-hidden="true">{historicalVerdict.icon}</span>
                <T en={`Historical record: ${historicalVerdict.en} (${runMetrics.latestChecksPassed}/${runMetrics.latestChecksTotal} Pass) · not a current Go`} zh={`歷史紀錄：${historicalVerdict.zh}（${runMetrics.latestChecksPassed}/${runMetrics.latestChecksTotal} Pass）· 不是目前的 Go`} />
              </span>
            </div>
            <h3><EvidenceLink href={snapshot.repository.url}>{snapshot.repository.name}</EvidenceLink></h3>
            <p className="decision-version">{snapshot.repository.branch} · {snapshot.repository.releaseTarget} · <code>{snapshot.repository.fullSha.slice(0, 7)}</code></p>
          </div>
          <div className="decision-current" data-status={current.status}><span className="decision-status-icon" aria-hidden="true">{verdict.icon}</span><div><strong><T {...verdict} /></strong><p className="decision-short-reason">{shortReasons.map(reason => <T key={reason.en} {...reason} />)}</p></div></div>
          <p className="decision-last-test"><T en="Last recorded test" zh="最後記錄的測試" /> · {lastRun ? <time dateTime={lastRun.executedAt} title={lastRun.executedAt}>{new Date(lastRun.executedAt).toISOString().slice(0, 10)}</time> : <T en="No record" zh="尚無記錄" />}</p>
          <p className="decision-last-test"><T en="Assessment expires" zh="評估到期" /> · <time dateTime={snapshot.releaseAssessment.expiresAt}>{snapshot.releaseAssessment.expiresAt.replace("T", " ")}</time></p>
          {nextAction && <p className="decision-next-action"><strong><T en="Next step" zh="建議處理" /></strong><T {...nextAction} /></p>}
        </div>
        <details className="decision-details">
          <summary><T en="View evidence and details" zh="查看證據與細節" /></summary>
          <div className="decision-detail-body">
          <section className="decision-actions" aria-label="Required actions" data-aria-label-en="Required actions" data-aria-label-zh="必要行動">
          <h4>{current.status === "ready" ? <T en="Current decision" zh="目前決定" /> : <T en="What prevents a current Go?" zh="目前為什麼不能 Go？" />}</h4>
          {current.reasons.length ? <ul>{current.reasons.map(reason => <li key={`${reason.code}-${reason.path}`}><strong><T {...reason.title} /></strong><span><T {...reason.action} /></span><small>{reason.code} · {reason.path} · <T en="Owner" zh="負責人" />: {reason.owner}</small></li>)}</ul>
            : <p>{current.status === "ready" ? <T en="No blocking finding in the current evidence scope. This is not a zero-defect guarantee." zh="目前證據範圍內沒有阻擋項目；不代表零缺陷保證。" /> : <T en="The recorded decision is not Go. Ask the decision owner to resolve the recorded rationale." zh="記錄的決定不是 Go；請決策負責人處理記錄中的原因。" />}</p>}
        </section>
            <p className="source-note"><T en="Evidence state" zh="證據狀態" />: <Label value={current.dataStatus} /></p>
            <h4><T en="Historical decision replay — recorded events only" zh="歷史決定回放 — 只呈現已有記錄" /></h4>
            <ol className="decision-timeline">
              {snapshot.runs.map(run => <li key={run.runId}><time>{run.executedAt}</time><EvidenceLink href={run.evidenceUrl}>{run.runId}</EvidenceLink></li>)}
              <li><time>{snapshot.releaseAssessment.decidedAt}</time><span><T en="Recorded assessment" zh="當時記錄的評估" />: <Label value={current.historicalStatus} /></span><p lang="en">{snapshot.releaseAssessment.rationale}</p></li>
              <li><time>{snapshot.releaseAssessment.expiresAt}</time><T en="Original validity boundary — not renewed by a later site build" zh="原有效期限 — 網站重新建置不會延長" /></li>
              <li><T en="Now — no later verified approval is inferred" zh="現在 — 不推定存在更晚的有效核准" /><strong><Label value={current.status} /></strong></li>
            </ol>
            <p className="source-note"><T en="Chinese gate wording is translated for reading; original snapshots and historical claims are unchanged." zh="中文 Gate 內容提供英文翻譯；原始快照與歷史主張維持不變。" /></p>
            <dl className="decision-facts">
              <dt><T en="Environment" zh="環境" /></dt><dd>{snapshot.environment}</dd>
              <dt><T en="In scope" zh="測試範圍" /></dt><dd>{snapshot.testedScope.join(" · ")}</dd>
              <dt><T en="Excluded" zh="排除範圍" /></dt><dd>{snapshot.excludedScope.join(" · ")}</dd>
              <dt><T en="QA / Reviewer / Decision owner" zh="QA／審查者／決策負責人" /></dt><dd>{snapshot.releaseAssessment.qaOwner} / {snapshot.releaseAssessment.reviewer} / {snapshot.releaseAssessment.decisionOwner}</dd>
              <dt><T en="Role boundary" zh="角色邊界" /></dt><dd><T en="Recorded names are not verified identities or proof of independent review." zh="記錄姓名不等於已驗證身分，也不等於獨立審查證明。" /></dd>
            </dl>
            <h4><T en="Historical coverage and execution" zh="歷史覆蓋與執行" /></h4>
            <div className="decision-area-list">{snapshot.productAreas.map(area => <article key={area.id}>
              <h5>{area.name}</h5><p>{area.executionState} · {area.quality} · <T en="Effort" zh="測試力度" />: {area.effortLevel}</p>
              <div className="coverage-track" role="img" aria-label={`Coverage ${area.coverage}; target ${area.targetCoverage}`} data-aria-label-en={`Coverage ${area.coverage}; target ${area.targetCoverage}`} data-aria-label-zh={`覆蓋 ${area.coverage}；目標 ${area.targetCoverage}`}>
                {coverageLevels.map(level => <span key={level} data-covered={coverageLevels.indexOf(level) <= coverageLevels.indexOf(area.coverage)} data-current={level === area.coverage}>{level}</span>)}
              </div><p><T en="Target" zh="目標" />: {area.targetCoverage} · {area.comment}</p>
              {area.evidenceLinks.map((url, i) => <EvidenceLink key={url} href={url}><T en={`Evidence ${i + 1}`} zh={`證據 ${i + 1}`} /></EvidenceLink>)}
            </article>)}</div>
            <h4><T en="Gates as recorded at the historical decision" zh="歷史決定當時記錄的 Gates" /></h4>
            <ul className="historical-gates">{snapshot.gates.map(gate => <li key={gate.id}><code>{gate.id}</code> · {gate.state} · <HistoricalGateText value={gate.title} /> · <HistoricalGateText value={gate.note} /></li>)}</ul>
            <details><summary><T en="Provenance and integrity" zh="來源與完整性" /></summary><dl className="decision-facts">
              <dt>Snapshot ID</dt><dd>{snapshot.snapshotId}</dd><dt>Source SHA</dt><dd><code>{snapshot.repository.fullSha}</code></dd><dt>SHA-256</dt><dd><code>{snapshotDigest}</code></dd>
              <dt><T en="Synced at" zh="同步時間" /></dt><dd>{snapshot.provenance.syncedAt}</dd><dt><T en="Clock checked" zh="時間檢查" /></dt><dd>{current.checkedAt ?? "Unknown"}</dd>
            </dl></details>
          </div>
        </details>
      </article>;})}
    </div>
    {!visible.length && <p className="decision-empty" role="status"><T en="No repositories in this state." zh="此狀態目前沒有 Repo。" /></p>}
    <details className="decision-policy-note"><summary><T en="How is status determined?" zh="狀態如何判定？" /></summary><p>Policy {POLICY_VERSION}</p><p className="decision-clock"><T en="Clock rechecked every 30 seconds and when returning to this page. Browser time is advisory; the CLI release gate is authoritative." zh="每 30 秒及返回頁面時重新檢查時間。瀏覽器時間僅供參考；發布時以 CLI gate 為準。" /></p></details>
    </div>
  </section>;
}
