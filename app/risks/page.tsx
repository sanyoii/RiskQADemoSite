import type { ReactNode } from "react";
import { siteHref } from "../_site";
import { T } from "../_i18n";
import { RecordPage } from "../_record-page";
import { dashboardData } from "../dashboard-data";
import catalog from "../../data/risks.json";
import { exclusionScope, sortRisks } from "../../lib/p3-pages.mjs";

export const dynamic = "force-static";

type RiskRow = {
  id: string;
  repository: string;
  riskLevel: string;
  riskLevelLabel: { en: string; zh: string };
  title: { en: string; zh: string };
  owner: string;
  handling: { en: string; zh: string };
  relatedExitCriterion: string | null;
  status: { en: string; zh: string };
  synthetic: boolean;
};

function Cell({ en, zh, children }: { en: string; zh: string; children: ReactNode }) {
  return <td data-label={en} data-label-en={en} data-label-zh={zh}>{children}</td>;
}

const MEDIUM_ACCOUNTS_ID = "RISK-auth-orders-funds";

function exclusionAlsoListedAsMedium(item: { repository: string; en: string }, medium: RiskRow | undefined) {
  return medium?.id === MEDIUM_ACCOUNTS_ID
    && item.repository === medium.repository
    && item.en === "Authenticated accounts, orders and funds";
}

export default function RisksPage() {
  const rows = sortRisks(catalog.risks) as RiskRow[];
  const mediumAccounts = rows.find((risk) => risk.id === MEDIUM_ACCOUNTS_ID);
  const excluded = exclusionScope(dashboardData.repositories) as Array<{ repository: string; en: string; zh: string }>;
  return (
    <RecordPage
      active="risks"
      title={{ en: "Risks — QA Decision Desk", zh: "風險 — QA 決策台" }}
      description={{
        en: "Risks ordered by risk level (High to Low), plus excluded scope with no risk level. Defect Severity (S1–S4) is tracked separately.",
        zh: "依風險等級（高／中／低）排列的風險，以及不評風險等級的排除範圍。缺陷嚴重度（S1–S4）另外獨立記錄。",
      }}
      heading={{ en: "Risks", zh: "風險" }}
      eyebrow={{ en: "Risk levels: High to Low", zh: "風險等級：高／中／低" }}
    >
      <p className="record-lead">
        <T
          en="Risk level (High / Medium / Low), case priority (P0–P2, P0 is highest) and defect severity (S1–S4, S1 is most severe) are separate. S1–S4 is used only for defects that were actually observed."
          zh="風險等級（高／中／低）、案例優先序（P0–P2，P0 最高）與缺陷嚴重度（S1–S4，S1 最嚴重）彼此分開。S1–S4 只用在已發生的缺陷。"
        />
      </p>
      <p className="record-lead">
        <T
          en="The approvals for both projects have expired, and the archived projects will not be retested. The passing results below describe September 2026 only."
          zh="兩個專案的核准都已過期，封存後不再重測。下表的通過結果只代表 2026 年 9 月當時。"
        />
      </p>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="risk-table-wrap" tabIndex={0} role="region" aria-label="Risk table" data-aria-label-en="Risk table" data-aria-label-zh="風險表">
        <table className="risk-table">
          <thead>
            <tr>
              <th scope="col"><T en="Risk level" zh="風險等級" /></th>
              <th scope="col"><T en="Repository" zh="專案" /></th>
              <th scope="col"><T en="Risk" zh="風險" /></th>
              <th scope="col"><T en="Owner" zh="負責人" /></th>
              <th scope="col"><T en="Handling" zh="處置" /></th>
              <th scope="col"><T en="Related exit criterion (EC)" zh="相關結束條件（EC）" /></th>
              <th scope="col"><T en="Status" zh="狀態" /></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((risk) => (
              <tr id={risk.id} data-risk-id={risk.id} data-risk-level={risk.riskLevel} data-synthetic={risk.synthetic ? "true" : "false"} key={risk.id}>
                <Cell en="Risk level" zh="風險等級"><code><T en={risk.riskLevelLabel.en} zh={risk.riskLevelLabel.zh} /></code></Cell>
                <Cell en="Repository" zh="專案">{risk.repository}</Cell>
                <Cell en="Risk" zh="風險"><code>{risk.id}</code>{" "}<T en={risk.title.en} zh={risk.title.zh} /></Cell>
                <Cell en="Owner" zh="負責人">{risk.owner}</Cell>
                <Cell en="Handling" zh="處置"><T en={risk.handling.en} zh={risk.handling.zh} /></Cell>
                <Cell en="Related exit criterion (EC)" zh="相關結束條件（EC）">
                  {risk.relatedExitCriterion
                    ? <a href={siteHref(`/exit-criteria/#${risk.repository}-${risk.relatedExitCriterion}`)}>{risk.relatedExitCriterion}</a>
                    : <T en="None" zh="無" />}
                </Cell>
                <Cell en="Status" zh="狀態"><T en={risk.status.en} zh={risk.status.zh} /></Cell>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="exclusion-block" id="excluded-scope" aria-labelledby="excluded-scope-title">
        <h2 id="excluded-scope-title"><T en="Excluded scope" zh="排除範圍" /></h2>
        <p>
          <T
            en="By default, load testing, browsers other than Chromium, and the boundaries below have no risk level (any item also tracked in the risk table above is linked)."
            zh="以下排除範圍原則上不評風險等級（若已轉列上方風險表，會另外標註連結）。"
          />
        </p>
        <ul className="exclusion-list">
          {excluded.map((item) => (
            <li data-repository={item.repository} key={`${item.repository}-${item.en}`}>
              <span>{item.repository}</span>
              <T en={item.en} zh={item.zh} />
              {exclusionAlsoListedAsMedium(item, mediumAccounts) ? (
                <a href={`#${MEDIUM_ACCOUNTS_ID}`}><T en="also listed as Medium risk" zh="另列中風險" /></a>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </RecordPage>
  );
}
