"use client";

import { useState } from "react";
import { safeEvidenceUrl } from "../lib/decision-policy.mjs";
import { T, type LocalizedText } from "./_i18n";
import { siteHref } from "./_site";
import { StatusLamp } from "./_status-lamp";
import { dashboardData } from "./dashboard-data";
import { LiveDecisionLamp } from "./_view-time-approval";
import { boardQualityTone } from "../lib/homepage-brief.mjs";

type RepoFilterId = "all" | "cex" | "portfolio";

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
  qualityLabel: LocalizedText;
  qualityTone: "good" | "warn" | "bad" | "oos";
  comment: LocalizedText;
  evidenceHref: string;
  evidenceLabel: LocalizedText;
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
    qualityLabel: { en: "● Good", zh: "● 良好" },
    qualityTone: "good",
    comment: {
      en: "Price-level updates, ignoring stale updates, reporting sequence gaps and syncing snapshots all passed.",
      zh: "價位更新、忽略過期更新、回報序號缺口、快照與緩衝更新同步，都通過。",
    },
    evidenceHref: "/run-records/#RUN-20260907-cex-deterministic-1",
    evidenceLabel: { en: "12 checks ↗", zh: "12 項 ↗" },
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
    comment: {
      en: "All 5 automated documentation checks passed. Two of them check that requirement IDs match the traceability matrix and that every case ID maps to a test. They compare IDs and don't read the content.",
      zh: "5 項自動檢查都通過，包括需求 ID 和追溯矩陣一致、每個案例 ID 對得到測試程式、只用公開行情介面。前兩項是 ID 比對，沒有逐條核對內容。",
    },
    evidenceHref: "/run-records/#RUN-20260907-cex-deterministic-1",
    evidenceLabel: { en: "5 checks ↗", zh: "5 項 ↗" },
  },
  {
    id: "explicit-exclusions",
    repoGroup: "shared",
    areaTitle: { en: "Not tested · API-key orders / load / Safari", zh: "未測 · 需要 API 金鑰的下單／高流量壓力測試／Safari" },
    areaRisk: { en: "RISK-auth-orders-funds · Orders and funds not tested", zh: "RISK-auth-orders-funds · 下單與資金未測" },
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

// The same lamp as the decision bar, so a card cannot disagree with it.
function ProjectStatus({ name }: { name: string }) {
  const entry = dashboardData.repositories.find((item) => item.snapshot.repository.name === name);
  return <LiveDecisionLamp repositoryName={name} buildStatus={entry?.decisionBar.status ?? "unknown"} />;
}

export function DecisionDashboard() {
  const [repoFilter, setRepoFilter] = useState<RepoFilterId>("all");
  const filteredWhiteboardRows = whiteboardRows.filter(row => {
    if (repoFilter === "all") return true;
    return row.repoGroup === repoFilter || row.repoGroup === "shared";
  });

  // The project filters sit in the board heading row.
  const projectFilters = (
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
  );

  return <section className="decision-dashboard" aria-labelledby="board-title">
    {/* =====================================================================
        LOW-TECH WHITEBOARD
        ===================================================================== */}
    <div className="lt-whiteboard-view">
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
              <ProjectStatus name="cex-market-data-quality-lab" />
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
              <ProjectStatus name="sanyoii.github.io" />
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

          {/* Failure drill card */}
          <div className="lt-repo-card lt-hold-card">
            <div className="lt-rc-kicker">
              <span className="ct-text-red"><T en="Failure drill" zh="失敗演練" /></span>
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
                    en="TC-MDQ-017 is a simulated case. It checks that an older update (sequence 103) cannot overwrite a newer one (sequence 104). In the drill it fails, and the release is blocked."
                    zh="TC-MDQ-017 是模擬案例，檢查舊的更新（序號 103）不能蓋掉新的（序號 104）。演練裡它失敗了，發布因此被擋下。"
                  />
                </p>
              </div>
            </details>
            <EvidenceLink className="lt-hold-preview-btn" href="/run-records/fail-demo"><T en="Open the failure drill →" zh="看失敗演練 →" /></EvidenceLink>
          </div>
        </aside>

        {/* Right Main Board: James Bach 5-Column Table with 3-Stage Plain-Language Milestones */}
        <div className="lt-board-panel">
          <div className="lt-board-header">
            <div>
              <h2 className="lt-board-title" id="board-title">
                <T en="Test status board" zh="測試狀態白板" />
                <code className="lt-board-count">
                  <T en={`${filteredWhiteboardRows.length} areas`} zh={`${filteredWhiteboardRows.length} 個功能區`} />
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
            {projectFilters}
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
                {filteredWhiteboardRows.map(row => (
                    <tr key={row.id} className={row.effortTone === "oos" ? "lt-row-oos" : ""}>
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
                          {row.milestones.map((ms, idx) => (
                            <span key={idx} className={`lt-ms-chip lt-ms-${ms.tone}`}>
                              <T {...ms.label} />
                            </span>
                          ))}
                        </div>
                      </td>
                      <td data-board-quality={row.qualityTone}>
                        <StatusLamp tone={boardQualityTone(row.qualityTone)} label={qualityLampLabel(row.qualityLabel)} />
                      </td>
                      <td>
                        <div className="lt-comment-cell">
                          <span className="lt-comment-text"><T {...row.comment} /></span>
                          <EvidenceLink className="lt-ev-link" href={row.evidenceHref}><T {...row.evidenceLabel} /></EvidenceLink>
                        </div>
                      </td>
                    </tr>
                ))}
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
  </section>;
}
