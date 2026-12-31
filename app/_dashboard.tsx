"use client";

import { useEffect, useState } from "react";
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
type BoardViewMode = "whiteboard" | "hold-preview";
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
    areaTitle: { en: "Portfolio · Bilingual content & responsive layout (Chromium)", zh: "作品集 · 雙語內容與響應式版面（Chromium）" },
    areaRisk: { en: "RISK-I18N · EN/ZH parity and desktop/mobile viewports", zh: "RISK-I18N · 中英文內容一致，桌機與手機版面" },
    effortLabel: { en: "Med · Done", zh: "中 · 已完成" },
    effortTone: "med",
    milestones: [
      { label: { en: "✓ Basic checks", zh: "✓ 基本檢查" }, tone: "pass" },
      { label: { en: "✓ EN/ZH & responsive", zh: "✓ 雙語與響應式" }, tone: "pass" },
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

export function DecisionDashboard() {
  const [clock, setClock] = useState<number | null>(null);
  const [filter, setFilter] = useState<Verdict | null>(null);
  const [viewMode, setViewMode] = useState<BoardViewMode>("whiteboard");
  const [repoFilter, setRepoFilter] = useState<RepoFilterId>("all");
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
  const isHoldPreview = viewMode === "hold-preview";
  const filteredWhiteboardRows = whiteboardRows.filter(row => {
    if (repoFilter === "all") return true;
    return row.repoGroup === repoFilter || row.repoGroup === "shared";
  });

  // The view switch and filters sit in the board heading row.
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
    {/* =====================================================================
        LOW-TECH WHITEBOARD: board and failure preview
        ===================================================================== */}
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
              <EvidenceLink className="lt-d-chip" href="/templates">
                <strong>00–08</strong> <T en="QA templates" zh="QA 範本" /> ↗
              </EvidenceLink>
              <EvidenceLink className="lt-d-chip" href="/exit-criteria">
                <strong>4</strong> <T en="exit criteria, the same for both projects" zh="項結束條件，兩個專案相同" /> ↗
              </EvidenceLink>
            </div>
          </div>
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
