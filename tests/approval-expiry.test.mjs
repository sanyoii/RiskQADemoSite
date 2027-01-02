import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { approvalExpiryState, computedOnLabel, entryDecisionAt, taipeiCalendarDate } from "../lib/approval-expiry.mjs";

const base = JSON.parse(readFileSync(new URL("../fixtures/valid-status.json", import.meta.url)));

test("approval expiry uses the injected clock on both sides of expiresAt", () => {
  const at = Date.parse(base.releaseAssessment.expiresAt);
  const open = approvalExpiryState(base, { now: new Date(at - 1) });
  assert.equal(open.expired, false);
  assert.equal(open.ec4, "met");
  assert.equal(open.status, "ready");
  assert.equal(open.view.reasons.some((reason) => reason.code === "APPROVAL_EXPIRED"), false);

  const expired = approvalExpiryState(base, { now: new Date(at) });
  assert.equal(expired.expired, true);
  assert.equal(expired.ec4, "not-met");
  assert.equal(expired.status, "hold");
  assert.equal(expired.view.reasons.some((reason) => reason.code === "APPROVAL_EXPIRED"), true);
  assert.equal(expired.view.reasons.some((reason) => reason.code === "EVIDENCE_STALE"), false);
});

test("computed-on label is the Taipei calendar date", () => {
  assert.equal(taipeiCalendarDate(new Date("2026-10-27T15:30:00Z")), "2026-10-27");
  assert.equal(taipeiCalendarDate(new Date("2026-10-27T16:30:00Z")), "2026-10-28");
  assert.deepEqual(computedOnLabel("2026-10-27"), {
    en: "computed on 2026-10-27",
    zh: "計算於 2026-10-27",
  });
});

// One way in: the build and the browser must reach the same decision from the same entry at the same time.
test("the build-time decision and the browser's decision agree for every project", () => {
  const index = JSON.parse(readFileSync(new URL("../data/decision-index.json", import.meta.url), "utf8"));
  assert.ok(index.repositories.length > 0);
  for (const entry of index.repositories) {
    const name = entry.snapshot.repository.name;
    const live = entryDecisionAt(entry, new Date(`${index.evaluatedOn}T12:00:00+08:00`));
    assert.equal(live.status, entry.decisionBar.status, `${name}: decision bar`);
    assert.equal(live.status, entry.decision.status, `${name}: decision`);
    assert.deepEqual(live.view.exitCriteria, entry.decision.exitCriteria, `${name}: exit criteria`);
  }
});

test("pages never work out a decision on their own", () => {
  const app = new URL("../app/", import.meta.url);
  const files = readdirSync(app, { recursive: true }).filter((name) => /\.tsx?$/.test(name));
  assert.ok(files.length > 10);
  for (const name of files) {
    const source = readFileSync(new URL(name.replaceAll("\\", "/"), app), "utf8");
    assert.doesNotMatch(source, /\bdecisionView\s*\(/, `${name} calls the policy directly`);
  }
  // The project cards used to print a fixed "Hold" next to a decision bar that is worked out.
  const dashboard = readFileSync(new URL("_dashboard.tsx", app), "utf8");
  assert.doesNotMatch(dashboard, /<T en="(?:Ready|At risk|Hold|Blocked|Unknown)" zh="[^"]*" \/>/, "a typed-in status");
});
