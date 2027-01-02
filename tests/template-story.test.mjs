// The ShopLite example must agree with itself across pages. Reads the delivered HTML, not the generator's data.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { validateStatus } from "../lib/status-contract.mjs";

const STEMS = ["index", "qa-test-request", "quality-risk-assessment", "test-spec-template", "test-scenario-template", "test-case-template", "run-log", "bug-report-template", "quality-report", "dashboard-status-contract"];
const CASES = ["001", "002", "003", "004", "005", "006", "007"].map(n => `TC-CHK-${n}`);
const load = async suffix => Object.fromEntries(await Promise.all(STEMS.map(async stem => [stem, await readFile(new URL(`../public/qa-templates/${stem}${suffix}`, import.meta.url), "utf8")])));
const text = html => html.replace(/<[^>]+>/g, " ").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ");
const rows = html => [...html.matchAll(/<tr>(<td[\s\S]*?)<\/tr>/g)].map(m => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(c => text(c[1]).trim()));
const section = (html, id) => html.match(new RegExp(`<section id="${id}"[\\s\\S]*?</section>`))?.[0] ?? "";

for (const [lang, suffix] of [["zh", ".html"], ["en", ".en.html"]]) {
  test(`${lang}: every case runs on its own shopper and counts only what it added`, async () => {
    const html = (await load(suffix))["test-case-template"];
    assert.doesNotMatch(html, /buyer_demo_01/, "shared shopper makes the second case fail");
    for (const id of CASES) assert.ok(html.includes(`id="${id}"`), `${id} needs its own anchor`);
    const buyers = new Set(html.match(/buyer_tc\d{3}/g));
    assert.equal(buyers.size, CASES.length);
    assert.match(text(html), lang === "zh" ? /Cleanup.*?退款/ : /Cleanup.*?refund/i);
    assert.match(text(html), lang === "zh" ? /本案新增/ : /added by this case/);
    assert.match(html, /STAGING_PAY_API=/, "say where the API variable comes from");
    assert.match(text(html), lang === "zh" ? /金流模擬器/ : /Payment Simulator/, "say how to simulate the timeout");
  });

  test(`${lang}: boundary and expired-coupon cases are designed, selected and executed`, async () => {
    const pages = await load(suffix);
    for (const stem of ["test-spec-template", "test-scenario-template", "test-case-template", "run-log"]) {
      for (const id of CASES) assert.ok(pages[stem].includes(id), `${stem}: missing ${id}`);
    }
    for (const amount of ["999", "1,000", "1,001", "900", "901", "SAVE100-OLD"]) {
      assert.ok(text(section(pages["test-case-template"], "other-cases")).includes(amount), `missing ${amount}`);
    }
  });

  test(`${lang}: totals derive from the case results and match everywhere`, async () => {
    const pages = await load(suffix);
    const results = rows(section(pages["run-log"], "coverage")).map(r => [r[0], r.find(c => /^(Pass|Fail)$/.test(c))]);
    assert.deepEqual(results.map(r => r[0]), CASES);
    const pass = results.filter(r => r[1] === "Pass").length;
    const fail = results.filter(r => r[1] === "Fail").length;
    assert.equal(pass + fail, CASES.length);
    for (const stem of ["index", "run-log", "quality-report"]) {
      assert.ok(text(pages[stem]).includes(`${pass} Pass / ${fail} Fail`), `${stem}: totals drifted`);
      assert.doesNotMatch(text(section(pages[stem], "sample")), /\b2 Pass \/ 1 Fail/);
    }
    assert.ok(text(pages["quality-report"]).includes(`(${pass}+${fail})/${CASES.length} = 100%`));
  });

  test(`${lang}: the 3/3 reproduction rate is backed by three logged attempts`, async () => {
    const pages = await load(suffix);
    assert.match(text(pages["bug-report-template"]), /3\/3/);
    const attempts = rows(section(pages["run-log"], "sample")).filter(r => /^EVT-CHK-\d+$/.test(r[0]));
    assert.deepEqual(attempts.map(r => r[1]), ["1", "2", "3"]);
    for (const row of attempts) assert.match(row[6], /^\d+\/1\/0\/0$/, `${row[0]} must record the failure`);
    for (const [event] of attempts) assert.ok(pages["bug-report-template"].includes(event), `defect must cite ${event}`);
  });

  test(`${lang}: the whole story happens before the Double-Twelve launch`, async () => {
    for (const [stem, html] of Object.entries(await load(suffix))) {
      for (const [date, day] of text(html).matchAll(/2026-12-(\d{2})/g)) {
        assert.ok(Number(day) <= 12, `${stem}: ${date} is after the promotion`);
      }
      assert.doesNotMatch(html, /20261221/, stem);
    }
  });

  test(`${lang}: verdict order follows template 07 and Hold is a human decision`, async () => {
    const report = text((await load(suffix))["quality-report"]);
    assert.doesNotMatch(report, /Hold = Unknown/);
    assert.match(report, /Blocked > At Risk > Unknown > Ready/);
  });

  test(`${lang}: target and actual coverage are both stated and match the status JSON`, async () => {
    const pages = await load(suffix);
    const json = JSON.parse(pages["dashboard-status-contract"].match(/<pre class="template">(\{[\s\S]*?\})<\/pre>/)[1].replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&amp;/g, "&"));
    const verdict = validateStatus(json, { now: new Date(json.provenance.syncedAt), expectedSha: json.repository.fullSha });
    assert.deepEqual(verdict.errors ?? [], []);
    assert.equal(verdict.ok, true);
    assert.equal(json.releaseAssessment.status, "blocked");
    const coverage = rows(pages["quality-report"]).filter(r => /^RISK-CHK-\d+/.test(r[0]));
    assert.equal(coverage.length, 2);
    for (const [risk, , target, actual] of coverage) {
      const area = json.productAreas.find(a => a.comment.includes(risk));
      assert.ok(area, `${risk} missing from JSON`);
      assert.equal(area.targetCoverage, target);
      assert.equal(area.coverage, actual);
      const planned = rows(section(pages["quality-risk-assessment"], "sample")).find(r => r[0] === risk && r.includes(target));
      assert.ok(planned, `${risk}: 01 and 07 disagree on the target`);
    }
  });

  test(`${lang}: one idempotency story explains both the Fail and the retry Pass`, async () => {
    const pages = await load(suffix);
    const all = Object.values(pages).map(text).join(" ");
    assert.doesNotMatch(all, /尚未驗證 Idempotency Key|does not yet validate|後端補 Idempotency Key|Add backend idempotency/);
    assert.match(text(pages["bug-report-template"]), lang === "zh" ? /每次點「確認付款」，前端都產生新的/ : /new Idempotency Key every time Confirm Payment is clicked/);
    assert.match(text(section(pages["run-log"], "coverage")), lang === "zh" ? /同一個 Idempotency Key/ : /same Idempotency Key/);
  });

  test(`${lang}: concurrency is not called load testing, and masking keeps at most the last four digits`, async () => {
    const all = Object.values(await load(suffix)).map(text).join(" ");
    assert.doesNotMatch(all, /load test|壓測|壓力測試|Chrome 131|卡號末四碼|雙十二活動版/i);
  });
}
