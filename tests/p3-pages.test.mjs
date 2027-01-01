import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import index from "../data/decision-index.json" with { type: "json" };
import risks from "../data/risks.json" with { type: "json" };
import {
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

test("risks sort high then medium then low, and each one says whether it was tested", () => {
  const sorted = sortRisks(risks.risks);
  assert.deepEqual(sorted.map((risk) => [risk.id, risk.riskLevel]), [
    ["RISK-OB-SEQ", "high"],
    ["RISK-CONTRACT", "medium"],
    ["RISK-LIVE", "medium"],
    ["RISK-auth-orders-funds", "medium"],
    ["RISK-I18N", "low"],
    ["RISK-DOC", "low"],
  ]);
  for (const risk of sorted) {
    assert.equal(risk.synthetic, false);
    assert.match(risk.status.zh, risk.resolved ? /^2026-09-0[67] 測過，\d+ 項通過/ : /^未測/, risk.id);
    assert.match(risk.status.en, risk.resolved ? /^Tested Sep [67], 2026; (all )?\d+ checks passed/ : /^Not tested/, risk.id);
  }
});

test("the whiteboard and the risks page use the same risk IDs and the same check counts", async () => {
  const board = await readFile(new URL("../app/_dashboard.tsx", import.meta.url), "utf8");
  const rows = [...board.matchAll(/areaRisk: \{ en: "(RISK-[\w-]+) [\s\S]*?evidenceLabel: \{ en: "([^"]+)"/g)];
  assert.deepEqual(rows.map((row) => row[1]).sort(), risks.risks.map((risk) => risk.id).sort());
  for (const [, id, label] of rows) {
    const count = label.match(/^\d+/)?.[0];
    const { status } = risks.risks.find((risk) => risk.id === id);
    if (count) assert.match(status.zh, new RegExp(`測過，${count} 項通過`), id);
  }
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
