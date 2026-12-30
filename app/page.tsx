import type { ReactNode } from "react";
import { PORTFOLIO_BACK_LABEL, PORTFOLIO_URL, siteHref } from "./_site";
import { pageLanguageData, T } from "./_i18n";
import { DecisionDashboard } from "./_dashboard";
import { DecisionBar } from "./_decision-bar";
import { ControlTowerNav } from "./_shared-nav";
import { homepageEvidenceNotes, homepageExitCriteria, homepageExitCriteriaLine, homepagePreviousComparisons, homepageRisks } from "./dashboard-data";
import { NAV_ITEMS, navRoute, type ActivePageId } from "./_nav-items";
import { StatusLamp, type LampTone } from "./_status-lamp";
import { LiveExpiryComparison } from "./_view-time-approval";

function PendingPageLink({ id, children }: { id: ActivePageId; children: ReactNode }) {
  const route = navRoute(id);
  if (route.enabled) return <a className="home-page-link" href={siteHref(route.path)}>{children}</a>;
  return (
    <p className="home-pending-link">
      <span className="home-page-link is-pending" data-pending-route={route.path}>{children}</span>
      <span className="home-pending-note"><T en="This page is not in this build yet." zh="這個版本還沒有這一頁。" /></span>
    </p>
  );
}

const EVIDENCE_LINK_IDS = ["run-records", "fail-demo", "templates"] as const;

function HomeEvidenceLinks() {
  const notes = homepageEvidenceNotes();
  return (
    <nav className="home-evidence-links" aria-label="Evidence" data-aria-label-en="Evidence" data-aria-label-zh="證據入口">
      {EVIDENCE_LINK_IDS.map((id) => {
        const item = NAV_ITEMS.find((entry) => entry.id === id);
        if (!item?.enabled) return null;
        return (
          <p key={id}>
            <a href={siteHref(item.path)}><T en={`${item.en} →`} zh={`${item.zh} →`} /></a>
            <T en={notes[id].en} zh={notes[id].zh} />
          </p>
        );
      })}
    </nav>
  );
}

function HomeBrief() {
  const exitCriteria = homepageExitCriteria();
  const exitCriteriaCause = homepageExitCriteriaLine();
  const risks = homepageRisks();
  const comparisons = homepagePreviousComparisons();
  const counts = exitCriteria.counts;
  return (
    <div className="home-brief" id="home-brief">
      <section className="home-brief-card" data-home-section="exit-criteria" data-met={counts.met} data-not-met={counts.notMet} data-unknown={counts.unknown} aria-labelledby="home-exit-title">
        <h2 id="home-exit-title"><T en="Exit criteria (EC)" zh="結束條件（EC）" /></h2>
        <p className="home-brief-lead"><T en={exitCriteriaCause.en} zh={exitCriteriaCause.zh} /></p>
        <ul className="home-brief-list">
          {exitCriteria.byId.map((item: { id: string; title: { en: string; zh: string }; notMet: number; unknown: number; met: number }) => (
            <li key={item.id} data-criterion={item.id}>
              <code>{item.id}</code>
              <T en={item.title.en} zh={item.title.zh} />
              <T
                en={`${item.notMet} not met · ${item.unknown} not verified · ${item.met} met`}
                zh={`未滿足 ${item.notMet}、待確認 ${item.unknown}、已滿足 ${item.met}`}
              />
            </li>
          ))}
        </ul>
        <h3><T en="Unmet items" zh="未滿足項" /></h3>
        <ul className="home-brief-list">
          {exitCriteria.unmet.map((item: { id: string; title: { en: string; zh: string }; repository: string }) => (
            <li key={`${item.repository}-${item.id}`} data-unmet={item.id} data-repository={item.repository}>
              <code>{item.id}</code>
              <T en={item.title.en} zh={item.title.zh} />
              <span>{item.repository}</span>
            </li>
          ))}
        </ul>
        <PendingPageLink id="exit-criteria"><T en="See all" zh="看全部" /></PendingPageLink>
      </section>
      <section className="home-brief-card" data-home-section="risks" data-high-risk-count={risks.high.length} data-other-risks={risks.otherCount} aria-labelledby="home-risk-title">
        <h2 id="home-risk-title"><T en="Risks" zh="風險" /></h2>
        <p className="home-brief-lead"><T en="By risk level, the homepage shows High risk only." zh="依風險等級，首頁只顯示高風險項目。" /></p>
        <ul className="home-brief-list">
          {risks.high.map((risk: { id: string; riskLevel: string; repository: string; title: { en: string; zh: string }; handling: { en: string; zh: string } }) => (
            <li key={risk.id} data-risk-id={risk.id} data-risk-level={risk.riskLevel}>
              <code><T en="High" zh="高" /></code>
              <span>{risk.repository}</span>
              <T en={risk.title.en} zh={risk.title.zh} />
              <T en={risk.handling.en} zh={risk.handling.zh} />
            </li>
          ))}
        </ul>
        <PendingPageLink id="risks">
          <T en={`Open the risks page (${risks.otherCount} others)`} zh={`看風險頁（其餘 ${risks.otherCount} 項）`} />
        </PendingPageLink>
      </section>
      {comparisons.map((section) => (
        <section className="home-brief-card" data-home-section="previous-comparison" data-repository={section.repository} aria-labelledby="home-compare-title" key={section.repository}>
          <h2 id="home-compare-title"><T en={`Changes since the last assessment · ${section.repository}`} zh={`跟上次相比 · ${section.repository}`} /></h2>
          <ul className="home-brief-list">
            {section.rows.map((row) => (
              <li className="home-compare-row" data-comparison-row={row.id} key={row.id}>
                <span><T en={row.field.en} zh={row.field.zh} /></span>
                {row.id === "expiry"
                  ? <LiveExpiryComparison repository={section.repository} initial={{ tone: row.tone as LampTone, label: row.label }} />
                  : <StatusLamp tone={row.tone as LampTone} label={row.label} />}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export const dynamic = "force-static";
export default function Home() {
  return <main className="shell decision-desk ct-shell" {...pageLanguageData(
    { en: "QA Decision Desk — Risk-Based QA Records", zh: "QA 決策台 — 風險導向 QA 紀錄" },
    { en: "Current release readiness, missing evidence and accountable next actions.", zh: "目前發布就緒度、缺少的證據與負責人的下一步。" },
  )}>
    <a className="vs-skip" href="#formal-dashboard"><T en="Skip to the test status board" zh="跳到測試狀態白板" /></a>
    <header className="masthead decision-masthead ct-topbar">
      <div className="ct-topbar-main">
        <div className="ct-topbar-left">
          <a className="ct-back-btn" href={PORTFOLIO_URL}>
            <T en={PORTFOLIO_BACK_LABEL.en} zh={PORTFOLIO_BACK_LABEL.zh} />
          </a>
          <div className="ct-brand">
            <div>
              <p className="eyebrow"><T en="Personal project · William Lu · Senior QA Engineer / QA Lead" zh="個人專案 · William Lu · 資深 QA 工程師／QA Lead" /></p>
              <h1>QA Decision Desk</h1>
            </div>
            <span className="ct-brand-tag ct-sr-compat"><T en="B+C HYBRID · CONTROL TOWER" zh="風險決策控制台" /></span>
          </div>
        </div>
      </div>
      <p className="ct-masthead-claim">
        <T
          en="Every release approval names one commit and an expiry time. Once it expires, the approval no longer counts."
          zh="每一次發布核准都寫明版本和效期。效期到了，核准就失效。"
        />
      </p>
      <p className="ct-masthead-sub">
        <T en="Adapted from James Bach's Low-Tech Testing Dashboard (1997)" zh="做法參考 James Bach 的 Low-Tech Testing Dashboard（1997）" />
      </p>
    </header>
    <ControlTowerNav active="dashboard" />
    <DecisionBar />
    <HomeEvidenceLinks />
    <div id="formal-dashboard">
      <DecisionDashboard />
      <HomeBrief />
    </div>
    <div className="ct-legacy-ssr-contract" aria-hidden="true">
      <details className="decision-boundary"><summary><T en="Reading rules and limitations" zh="閱讀規則與限制" /></summary>
        <p><T en="Ready requires a coherent snapshot, current evidence and a linked, owner-approved release packet. Historical Ready is not current authorization." zh="Ready 需要一致的 snapshot、有效證據，以及已連結且由負責人核准的發布證據包。歷史 Ready 不是目前的發布授權。" /></p>
        <p><T en="Unknown means the evidence does not support a current decision; Unreachable does not mean product failure. This is not real-time monitoring." zh="Unknown 表示證據不足以支援目前判斷；Unreachable 不是產品故障，也不是即時監控。" /></p>
        <p><T en="No metric without measurement. Coverage levels describe the stated scope, not a percentage or quality guarantee. Automated review validates consistency, not oracle correctness or reviewer identity." zh="未量測就不顯示數字。覆蓋等級只描述已聲明的範圍，不是百分比或品質保證。自動審查驗證一致性，不證明 oracle 正確或審查者身分。" /></p>
      </details>
    </div>
    <footer className="footer">
      <span><T en="Sanitized public projection · original evidence retained" zh="已隱去敏感資訊的公開版 · 原始證據完整保留" /></span>
      <div className="ct-footer-links">
        <a href={PORTFOLIO_URL}><T en="← Back to Main Portfolio" zh="← 返回個人主作品集" /></a>
        <a href={siteHref("/history")}><T en="Design evolution" zh="設計演進" /></a>
      </div>
    </footer>
  </main>;
}
