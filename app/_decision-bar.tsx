"use client";

import { entryDecisionAt } from "../lib/approval-expiry.mjs";
import {
  archivedRecordLine,
  decisionVerdict,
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
import { suggestedAction } from "../lib/decision-actions.mjs";
import { dashboardData, repositoryDescription, type DashboardEntry } from "./dashboard-data";
import { DecisionBarDetails } from "./_decision-bar-details";
import { T } from "./_i18n";
import { StatusLamp, type LampTone } from "./_status-lamp";
import { ApprovalComputedNote, LiveDecisionLamp, useViewNow } from "./_view-time-approval";

function toRepo(entry: DashboardEntry, now: number | null) {
  const assessment = entry.snapshot.releaseAssessment;
  const live = now == null ? null : entryDecisionAt(entry, new Date(now));
  const decision = live ? live.view : entry.decision;
  return {
    name: entry.snapshot.repository.name,
    description: repositoryDescription(entry.snapshot.repository.url),
    archived: entry.archived === true,
    decisionOwner: entry.decisionBar.decisionOwner,
    decidedAt: entry.decisionBar.decidedAt,
    expiresAt: entry.decisionBar.expiresAt,
    decidedLabel: taipeiParts(entry.decisionBar.decidedAt),
    expiresLabel: taipeiParts(entry.decisionBar.expiresAt),
    status: live ? live.status : entry.decisionBar.status,
    approvalExpired: live ? live.expired === true : readApprovalExpired(entry.decision, entry.risks),
    nextStep: live ? suggestedAction(live.view) : entry.decisionBar.nextStep,
    shortSha: entry.snapshot.repository.fullSha.slice(0, 7),
    selfReview: Boolean(assessment.reviewer) && assessment.reviewer === assessment.decisionOwner,
    historicalStatus: decision.historicalStatus,
    latestChecksPassed: entry.runMetrics.latestChecksPassed,
    latestChecksTotal: entry.runMetrics.latestChecksTotal,
    exitCriteria: decision.exitCriteria,
    openHighRisks: openHighRisks(entry.risks),
  };
}

type BarRepo = ReturnType<typeof toRepo>;

// Shown inside each cell on narrow screens, where the header row is hidden.
function StepLabel({ label }: { label: { en: string; zh: string } }) {
  return <span className="decision-timeline-label"><T en={label.en} zh={label.zh} /></span>;
}

// Homepage only: approval, expiry, and current status of each project, read left to right.
// The roles are explicit on purpose: at narrow widths the CSS sets these elements to display: block,
// and Chromium and WebKit then drop the implicit table semantics.
/* eslint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */
function DecisionTimeline({ repos }: { repos: BarRepo[] }) {
  const passedAtApproval = passedAtApprovalLine(repos);
  const archivedRecord = archivedRecordLine(repos);
  const selfReview = selfReviewLine(repos);
  const [approved, expiry, current] = timelineHeadings(repos);
  return (
    <>
      {passedAtApproval || archivedRecord ? (
        <p className="decision-bar-context">
          {passedAtApproval ? <T en={passedAtApproval.en} zh={passedAtApproval.zh} /> : null}
          {passedAtApproval && archivedRecord ? <span className="decision-bar-context-gap"> </span> : null}
          {archivedRecord ? <T en={archivedRecord.en} zh={archivedRecord.zh} /> : null}
        </p>
      ) : null}
      <table className="decision-timeline" role="table">
        <caption><T en="Each project from approval to expiry to its current status" zh="每個專案從核准、到期到現況的經過" /></caption>
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader"><T en="Project" zh="專案" /></th>
            {[approved, expiry, current].map((heading) => (
              <th scope="col" role="columnheader" key={heading.en}><T en={heading.en} zh={heading.zh} /></th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {repos.map((repo) => {
            const cells = timelineCells(repo);
            return (
              <tr role="row" data-status={repo.status} key={repo.name}>
                <th scope="row" role="rowheader">
                  <span className="decision-bar-repo">{repo.name}</span>
                  {repo.description ? <span className="decision-timeline-minor"><T en={repo.description.en} zh={repo.description.zh} /></span> : null}
                </th>
                <td role="cell">
                  <StepLabel label={approved} />
                  {cells.decidedDay ? <time dateTime={repo.decidedAt}><T en={cells.decidedDay.en} zh={cells.decidedDay.zh} /></time> : null}
                  {cells.decidedDay && cells.checks ? " · " : null}
                  {cells.checks ? <T en={cells.checks.en} zh={cells.checks.zh} /> : null}
                  {cells.approved ? <>{" · "}<T en="approved" zh="已核准" /></> : null}
                </td>
                <td role="cell">
                  <StepLabel label={expiry} />
                  {cells.expiry ? <time dateTime={repo.expiresAt}><T en={cells.expiry.en} zh={cells.expiry.zh} /></time> : null}
                </td>
                <td role="cell">
                  <StepLabel label={current} />
                  <LiveDecisionLamp repositoryName={repo.name} buildStatus={repo.status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="decision-bar-notes">
        {selfReview ? <p className="decision-bar-aside"><T en={selfReview.en} zh={selfReview.zh} /></p> : null}
      </div>
    </>
  );
}
/* eslint-enable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */

export function DecisionBar({ compact = false }: { compact?: boolean } = {}) {
  const now = useViewNow();
  const repos = dashboardData.repositories.map((entry) => toRepo(entry, now));
  const verdict = decisionVerdict(repos);
  const legends = lampLegends(repos);
  const snapshot = pinnedSnapshotLine(repos);

  return (
    <section
      className={compact ? "decision-bar-shell decision-bar-shell--compact" : "decision-bar-shell"}
      aria-label="Release decisions"
      data-aria-label-en="Release decisions"
      data-aria-label-zh="發布決策"
    >
      <h2 className="decision-bar-title"><T en="Release decisions" zh="發布決策" /></h2>
      <p className="decision-bar-verdict"><T en={verdict.en} zh={verdict.zh} /></p>
      {compact ? (
        <>
          <ol className="decision-bar-rows">
            {repos.map((repo) => {
              const line = projectStatusLine({
                status: repo.status,
                approvalExpired: repo.approvalExpired,
                expiresEn: repo.expiresLabel?.en ?? "",
                expiresZh: repo.expiresLabel?.zh ?? "",
              });
              return (
                <li className="decision-bar-row" data-status={repo.status} key={repo.name}>
                  <LiveDecisionLamp repositoryName={repo.name} buildStatus={repo.status} />
                  <span className="decision-bar-repo">{repo.name}</span>
                  <span className="decision-bar-status-line"><T en={line.en} zh={line.zh} /></span>
                </li>
              );
            })}
          </ol>
          <div className="decision-bar-legend">
            {legends.map((legend) => (
              <p className="decision-bar-legend-item" key={legend.status}>
                <StatusLamp tone={legend.tone as LampTone} label={{ en: legend.en, zh: legend.zh }} />
                <span className="decision-bar-legend-text"><T en={legend.explanation.en} zh={legend.explanation.zh} /></span>
              </p>
            ))}
          </div>
        </>
      ) : <DecisionTimeline repos={repos} />}
      <DecisionBarDetails>
        <summary className="decision-bar-summary" aria-expanded="false" aria-controls="decision-bar-panel">
          <span className="when-closed"><T en="Show decision details" zh="展開決策細節" /></span>
          <span className="when-open"><T en="Collapse" zh="收合" /></span>
        </summary>
        <div className="decision-bar-panel" id="decision-bar-panel">
          <ol className="decision-bar-details-list">
            {repos.map((repo) => (
              <li className="decision-bar-detail" key={repo.name}>
                <div className="decision-bar-detail-head">
                  <LiveDecisionLamp repositoryName={repo.name} buildStatus={repo.status} />
                  {repo.archived ? (
                    <span className="archived-demo" data-marker="archived-demo">
                      <T en="Archived demo" zh="封存展示" />
                    </span>
                  ) : null}
                  <span className="decision-bar-repo">{repo.name}</span>
                </div>
                <p className="decision-bar-field">
                  <span className="decision-bar-kicker"><T en="Decision maker" zh="決策人" /></span>
                  <strong>{repo.decisionOwner}</strong>
                </p>
                <p className="decision-bar-field">
                  <span className="decision-bar-kicker"><T en="Decision date" zh="決策日" /></span>
                  <time dateTime={repo.decidedAt}><T en={repo.decidedLabel?.en ?? ""} zh={repo.decidedLabel?.zh ?? ""} /></time>
                </p>
                <p className="decision-bar-field">
                  <span className="decision-bar-kicker"><T en="Expiry" zh="到期日" /></span>
                  <time dateTime={repo.expiresAt}><T en={repo.expiresLabel?.en ?? ""} zh={repo.expiresLabel?.zh ?? ""} /></time>
                </p>
                <p className="decision-bar-field decision-bar-next">
                  <span className="decision-bar-kicker"><T en="Next step" zh="下一步" /></span>
                  {repo.nextStep ? <T en={repo.nextStep.en} zh={repo.nextStep.zh} /> : <T en="No further action." zh="沒有後續動作。" />}
                </p>
              </li>
            ))}
          </ol>
          <p className="decision-bar-snapshot"><T en={snapshot.en} zh={snapshot.zh} /></p>
        </div>
      </DecisionBarDetails>
      <ApprovalComputedNote computedOn={dashboardData.evaluatedOn} />
    </section>
  );
}
