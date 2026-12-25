import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import index from "../data/decision-index.json" with { type: "json" };
import risks from "../data/risks.json" with { type: "json" };
import {
  DUE_WHEN_ARCHIVED,
  DUE_WHEN_UNSET,
  dueLabel,
  exclusionScope,
  exitCriteriaByRepo,
  historyRoutes,
  qaTemplateLinks,
  sortRisks,
} from "../lib/p3-pages.mjs";

test("each repository lists EC-1 through EC-4, including approval validity, with run-record anchors", () => {
  const pages = exitCriteriaByRepo(index.repositories);
  assert.equal(pages.length, 2);
  for (const page of pages) {
    assert.deepEqual(page.criteria.map((item) => item.id), ["EC-1", "EC-2", "EC-3", "EC-4"]);
    const approval = page.criteria.find((item) => item.id === "EC-4");
    assert.equal(approval.title.zh, "核准仍在效期內");
    assert.ok(approval.links.length > 0, page.repository);
    for (const link of approval.links) {
      assert.match(link, /^\/run-records\/#RUN-/);
    }
  }
});

test("risks sort high then medium then low, and an unset due date on an archived repository is not applicable", () => {
  const archived = index.repositories.filter((repo) => repo.archived).map((repo) => repo.snapshot.repository.name);
  assert.equal(archived.length, 2);
  const sorted = sortRisks(risks.risks, archived);
  assert.deepEqual(sorted.map((risk) => risk.riskLevel), ["high", "high", "medium", "low", "low", "low"]);
  assert.equal(sorted[2].id, "RISK-auth-orders-funds");
  for (const risk of sorted) {
    assert.equal(risk.dueLabel.zh, "不適用（封存）");
    assert.equal(risk.dueLabel.en, "Not applicable (archived)");
    assert.equal(risk.dueLabel, DUE_WHEN_ARCHIVED);
    assert.equal(risk.synthetic, false);
  }
  assert.equal(sorted.some((risk) => /範例資料/.test(JSON.stringify(risk))), false);
});

test("an unset due date is only called archived when the repository is archived", () => {
  for (const risk of sortRisks(risks.risks)) {
    assert.equal(risk.dueLabel, DUE_WHEN_UNSET);
    assert.equal(risk.dueLabel.zh, "未設定");
    assert.equal(risk.dueLabel.en, "Not set");
  }
  const onlyCex = sortRisks(risks.risks, ["cex-market-data-quality-lab"]);
  assert.deepEqual(
    onlyCex.map((risk) => [risk.repository, risk.dueLabel.en]).filter(([repository]) => repository === "sanyoii.github.io"),
    [["sanyoii.github.io", "Not set"], ["sanyoii.github.io", "Not set"]],
  );
  assert.deepEqual(dueLabel("2027-01-15", true), { en: "2027-01-15", zh: "2027-01-15" });
});

test("load testing and non-Chromium browsers stay in the exclusion block without a risk level", () => {
  const items = exclusionScope(index.repositories);
  assert.ok(items.some((item) => /load|負載/i.test(`${item.en} ${item.zh}`)));
  assert.ok(items.some((item) => /Chromium/.test(item.en) && /以外/.test(item.zh)));
  for (const item of items) {
    assert.equal(Object.hasOwn(item, "riskLevel"), false);
    assert.equal(Object.hasOwn(item, "severity"), false);
    assert.equal(/S1|S2|S3/.test(JSON.stringify(item)), false);
  }
});

test("the QA template page has nine links that exist in both languages", async () => {
  const links = qaTemplateLinks();
  assert.equal(links.length, 9);
  const slugs = new Set(links.map((item) => item.slug));
  assert.equal(slugs.size, 9);
  for (const item of links) {
    assert.match(item.hrefEn, new RegExp(`/qa-templates/${item.slug}\\.en\\.html$`));
    assert.match(item.hrefZh, new RegExp(`/qa-templates/${item.slug}\\.html$`));
    await access(new URL(`../public${item.hrefZh}`, import.meta.url));
    await access(new URL(`../public${item.hrefEn}`, import.meta.url));
  }
});

test("design history names the three previous URLs and the later published destination", () => {
  const history = historyRoutes();
  assert.equal(history.archived.zh, "已封存");
  assert.equal(history.destination, "/test-status/history/");
  assert.equal(history.redirectsInThisBuild, true);
  assert.deepEqual(history.previous.map((item) => item.route), [
    "/dashboard-demo",
    "/dashboard-demo/abc",
    "/dashboard-demo/ac",
  ]);
  assert.deepEqual(history.previous.map((item) => item.shortName), ["/dashboard-demo", "/abc", "/ac"]);
  for (const item of history.previous) {
    assert.match(item.published, /^\/test-status\/dashboard-demo\/(abc\/|ac\/)?$/);
    assert.equal(item.redirectsNow, true);
  }
});
