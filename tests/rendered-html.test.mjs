import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import { comparisonTone } from "../lib/homepage-brief.mjs";

const projectRoot = new URL("../", import.meta.url);
async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the bilingual contract on every public route", async () => {
  const routes = ["/", "/exit-criteria", "/risks", "/run-records", "/run-records/fail-demo", "/templates", "/history", "/dashboard-demo", "/dashboard-demo/ac", "/dashboard-demo/abc"];

  for (const route of routes) {
    const response = await render(route);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, /class="qa-language-toggle"/, route);
    assert.match(html, /data-page-title-en="[^"]+"/, route);
    assert.match(html, /data-page-title-zh="[^"]+"/, route);
    assert.match(html, /data-page-description-en="[^"]+"/, route);
    assert.match(html, /data-page-description-zh="[^"]+"/, route);
    assert.match(html, /data-en="[^"]+" data-zh="[^"]+"/, route);
  }
});

test("server-renders a bilingual not-found page", async () => {
  const response = await render("/missing-page");
  assert.equal(response.status, 404);
  const html = await response.text();
  assert.match(html, /data-en="Page not found" data-zh="找不到頁面"/);
  assert.match(html, /href="\/"/);
  assert.match(html, /class="qa-language-toggle"/);
});

test("English page content has no untranslated Chinese, including collapsed evidence", async () => {
  for (const route of ["/", "/exit-criteria", "/risks", "/run-records", "/run-records/fail-demo", "/templates", "/history", "/dashboard-demo", "/dashboard-demo/ac", "/dashboard-demo/abc"]) {
    const html = await (await render(route)).text();
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.ok(main, `missing main content: ${route}`);
    const text = main
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
      .replace(/<div class="qa-language-toggle"[\s\S]*?<\/div>/g, "")
      .replace(/<[^>]*>/g, "");
    assert.doesNotMatch(text, /\p{Script=Han}/u, `untranslated English content: ${route}`);
  }
});

test("before JavaScript runs, the homepage holds both projects and shows no current approval", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  for (const text of ["QA Decision Desk", "cex-market-data-quality-lab", "sanyoii.github.io", "Sanitized public projection"]) {
    assert.ok(html.includes(text), `missing ${text}`);
  }
  const bar = html.match(/<section class="decision-bar-shell"[\s\S]*?<\/section>/)?.[0] ?? "";
  const timeline = bar.match(/<table class="decision-timeline"[\s\S]*?<\/table>/)?.[0] ?? "";
  assert.equal((timeline.match(/status-lamp--warning/g) ?? []).length, 2, "one hold lamp per project");
  assert.doesNotMatch(bar, /status-lamp--good|data-status="ready"/);
  const cards = html.split(/<div class="lt-repo-card(?= |")/).slice(1, 3);
  assert.equal(cards.length, 2);
  for (const card of cards) assert.match(card, /<span class="status-lamp status-lamp--warning"(?:(?!<\/strong>|<details)[\s\S])*?data-en="Hold" data-zh="暫緩"/, "project card says Hold");
  for (const href of ["/run-records/", "/run-records/fail-demo/", "/history/"]) assert.ok(html.includes(`href="${href}"`), `missing ${href}`);
  assert.doesNotMatch(html, /2 releases ready|st-merged|effort-bars|142 Total Bugs|92%|85\/100/);
  assert.doesNotMatch(html, /test-records\/pilot-0|current-status\.json|authorityRef|internalNotes/);
  assert.match(html, /run-records\/#RUN-20260906-/);
});

test("current record links resolve and retain the blocked Portfolio attempt", async () => {
  const html = await (await render("/run-records")).text();
  const records = JSON.parse(await readFile(new URL("../data/release-records.json", import.meta.url), "utf8"));
  for (const record of records) for (const run of record.runs) {
    assert.ok(html.includes(`id="${run.id}"`), run.id);
    assert.ok(html.includes(run.rawJUnitSha256));
    assert.equal(run.tests.length, run.total);
  }
  assert.match(html, /Owner self-review/);
  assert.match(html, /RUN-20260906-portfolio-chromium-initial/);
  assert.match(html, /Blocked/);
  assert.doesNotMatch(html, /hostname=|C:\\\\Users|D:\\\\Codex|authorityRef/);
});

test("server-renders human-readable Test Case and Run records", async () => {
  const response = await render("/run-records");
  assert.equal(response.status, 200);
  const html = await response.text();

  for (const text of [
    "執行紀錄",
    "35 自動化＋5 Live",
    "2026-08-17 人工檢查",
    "OB-001",
    "OB-009",
    "DEMO-RUN-FAIL-001",
  ]) {
    assert.match(html, new RegExp(text));
  }

  assert.match(html, /href="\/"/);
  assert.match(html, /href="\/run-records\/fail-demo\/"/);
  assert.doesNotMatch(html, /測試證據|本次測試證據/);
});

test("server-renders the synthetic failed Test Case and Run demo", async () => {
  const response = await render("/run-records/fail-demo");
  assert.equal(response.status, 200);
  const html = await response.text();

  for (const text of [
    "Failure drill",
    "Simulated scenario · not a real test result",
    "模擬情境 · 不是真實測試結果",
    "No-Go",
    "1 failed, 2 passed",
    "TC-MDQ-016",
    "TC-MDQ-017",
    "TC-MDQ-018",
    "Expected",
    "Actual",
    "過期 update 被接受",
    "DEF-MDQ-004",
    "QA suggestion",
    "demo/fictional",
    "S1 · demo only, not a client ruling",
    "New Run for the failed case; original Fail kept",
    "Regression: same RISK-OB-SEQ cases",
    "Execution Log",
    "Exit code 1",
    "python -m pytest tests/test_order_book.py -q",
    "expected=reject actual=accepted incoming_sequence=103",
    "stale update replaced current order-book state",
    "查看原始 log 摘錄",
    "1 failed, 2 passed in 0.83s",
  ]) {
    assert.match(html, new RegExp(text));
  }

  assert.match(html, /id="execution-log"/);
  assert.match(html, /<details class="raw-log" open=""/);
  assert.match(html, /data-state="Fail"/);
  assert.match(html, /href="\/run-records\/"/);
  assert.doesNotMatch(html, /RUN-20260817/);
});

test("failure result icon styles do not constrain localized text", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.doesNotMatch(css, /\.fail-result\s*>\s*span\s*\{/);
  assert.match(css, /\.fail-result\s*>\s*span\[aria-hidden="true"\]\s*\{/);
});

test("timeline styles apply only to the homepage timeline table", async () => {
  const css = (await readFile(new URL("../app/globals.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = [...css.matchAll(/([^{}]+)\{/g)]
    .flatMap((match) => match[1].split(","))
    .map((selector) => selector.trim().replace(/\s+/g, " "))
    .filter((selector) => /\.decision-timeline(?![-\w])/.test(selector));
  assert.ok(selectors.some((selector) => selector.startsWith("table.decision-timeline")), "timeline table rules exist");
  assert.deepEqual(selectors.filter((selector) => !selector.startsWith("table.decision-timeline")), []);
});

test("archived projects on the homepage do not show a pending approval", async () => {
  const html = await (await render("/")).text();
  assert.equal((html.match(/data-marker="archived-demo"/g) ?? []).length, 2);
  assert.doesNotMatch(html, /Approval pending|核准待完成/);
  assert.doesNotMatch(html, /obtain an approval for the exact subject|取得針對此受測版本的核准/);
});

test("old design URLs meta-refresh to the archived history page", async () => {
  for (const route of ["/dashboard-demo", "/dashboard-demo/ac", "/dashboard-demo/abc"]) {
    const response = await render(route);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, /http-equiv="refresh"/, route);
    assert.match(html, /content="0; url=\/test-status\/history\/"/, route);
    assert.equal(html.match(/rel="canonical"/g)?.length, 1, route);
    assert.match(html, /href="https:\/\/sanyoii\.github\.io\/test-status\/history\/"/, route);
    assert.match(html, /<a href="\/test-status\/history\/">/, route);
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
    const pageBody = main.replace(/<section class="decision-bar-shell(?:\s+[^"]*)?"[\s\S]*?<\/section>/, "");
    assert.doesNotMatch(pageBody, /cex-market-data-quality-lab|Formal Go approved|data-status="ready"/, route);
  }
});

test("removes starter-only files and keeps public metadata complete", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /Personal project · William Lu · Senior QA Engineer \/ QA Lead/);
  assert.match(page, /DecisionDashboard/);
  assert.match(layout, /\/og\.png/);
  assert.match(layout, /https:\/\/sanyoii\.github\.io\/test-status/);
  assert.doesNotMatch(layout, /from "next\/headers"/);
  assert.doesNotMatch(page, /_sites-preview|SkeletonPreview/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("../app/_sites-preview", import.meta.url)));
  await access(new URL("../public/og.png", import.meta.url));
  await access(new URL("../.openai/hosting.json", import.meta.url));
  await access(projectRoot);
});

test("server-renders the homepage, records, failure drill and design history with portfolio back-links", async () => {
  const [homeHtml, recordsHtml, failDemoHtml, evolutionHtml] = await Promise.all([
    render("/").then(r => r.text()),
    render("/run-records").then(r => r.text()),
    render("/run-records/fail-demo").then(r => r.text()),
    render("/dashboard-demo").then(r => r.text()),
  ]);

  for (const html of [homeHtml, recordsHtml, failDemoHtml, evolutionHtml]) {
    assert.match(html, /<a class="ct-back-btn" href="https:\/\/sanyoii\.us\.ci\/">/);
    assert.match(html, /data-en="← William Lu&#x27;s portfolio" data-zh="← William Lu 作品集"/);
    assert.doesNotMatch(html, /href="https:\/\/sanyoii\.github\.io\/"/);
    assert.match(html, /class="decision-nav ct-nav ct-hybrid-nav"/);
  }

  assert.ok(!recordsHtml.includes("D:\\Codex") && !recordsHtml.includes("D:/Codex") && !recordsHtml.includes(".venv/Scripts"), "local Windows path must be sanitized from /run-records");

  assert.doesNotMatch(homeHtml, /class="ct-visitor-note"/);
  // One paragraph under the verdict: what the tests showed at approval time, then that the records are archived.
  assert.match(homeHtml, /<p class="decision-bar-context"><span data-en="All tests had passed when they were approved\." data-zh="核准時的測試全數通過。"[^>]*>[^<]*<\/span><span class="decision-bar-context-gap"> <\/span><span data-en="These are archived records from September 2026 and will not be updated\." data-zh="這兩筆是 2026-09 的封存紀錄，不再更新。"/);
  assert.match(homeHtml, /id="ctThemeDark"[^>]*aria-pressed="true"/);
  assert.ok(!recordsHtml.includes("tests.unit.test_order_book::tests.unit.test_order_book"), "JUnit duplicate rows should be summarized");
  for (const snippet of [
    "SECTION 01 · PINNED SNAPSHOT RUNS",
    "SECTION 02 · LOGICAL TEST CASE CATALOG",
    "SECTION 03 · SIMULATED FAILURE DRILL",
    "Part 1 · Test runs (Sep 6–7, 2026)",
    "Part 2 · Test case catalog",
  ]) {
    assert.ok(recordsHtml.includes(snippet), `missing chronology/workbench snippet on /run-records: ${snippet}`);
  }
});



test("shared shell renders lamps, the decision bar, enabled nav items, and the language toggle", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const barRule = css.match(/\.decision-bar-shell\s*\{[^}]*\}/)?.[0] ?? "";
  assert.match(barRule, /position:\s*static/);
  assert.doesNotMatch(barRule, /sticky/);
  const routes = ["/", "/exit-criteria", "/risks", "/run-records", "/run-records/fail-demo", "/templates", "/history", "/dashboard-demo", "/dashboard-demo/ac", "/dashboard-demo/abc"];
  const navLabels = ["Decision", "Exit criteria", "Risks", "Test runs", "Failure drill", "QA templates"];

  for (const route of routes) {
    const html = await (await render(route)).text();
    assert.match(html, /<html[^>]*\blang="en"/, route);
    const enButton = html.match(/<button\b(?=[^>]*\bid="qaLanguageEn")(?=[^>]*\baria-pressed="(true|false)")[^>]*>/);
    const zhButton = html.match(/<button\b(?=[^>]*\bid="qaLanguageZh")(?=[^>]*\baria-pressed="(true|false)")[^>]*>/);
    assert.equal(enButton?.[1], "true", `${route} English toggle`);
    assert.equal(zhButton?.[1], "false", `${route} Chinese toggle`);
    assert.notEqual(enButton?.[1], zhButton?.[1], route);

    const bar = html.match(/<section class="decision-bar-shell(?:\s+[^"]*)?"[\s\S]*?<\/section>/)?.[0];
    assert.ok(bar, `${route} decision bar`);
    assert.match(html, /<\/nav>\s*<section class="decision-bar-shell(?:\s+[^"]*)?"/, `${route} bar follows primary nav`);
    assert.match(bar, /<details class="decision-bar-details">/);
    assert.doesNotMatch(bar, /<details class="decision-bar-details"[^>]*\bopen/);
    assert.match(bar, /<summary\b(?=[^>]*\bclass="decision-bar-summary")(?=[^>]*\baria-expanded="false")(?=[^>]*\baria-controls="decision-bar-panel")[^>]*>/);
    assert.match(bar, /id="decision-bar-panel"/);
    for (const name of ["cex-market-data-quality-lab", "sanyoii.github.io", "William"]) assert.ok(bar.includes(name), `${route} ${name}`);
    assert.match(bar, /data-en="Hold" data-zh="暫緩"/);
    assert.match(bar, /data-marker="archived-demo"/);
    assert.match(bar, /data-en="Archived demo" data-zh="封存展示"/);
    assert.match(bar, /data-en="Decision maker" data-zh="決策人"/);
    assert.match(bar, /data-en="Decision date" data-zh="決策日"/);
    assert.match(bar, /data-en="Expiry" data-zh="到期日"/);
    assert.match(bar, /data-en="Next step" data-zh="下一步"/);
    assert.match(bar, /data-en="Show decision details" data-zh="展開決策細節"/);
    assert.match(bar, /data-en="Collapse" data-zh="收合"/);
    assert.match(bar, /data-en="Both projects are currently on hold because their approvals expired\." data-zh="兩個專案皆因核准過期目前暫緩。"/);
    if (route === "/") {
      // The homepage card replaces the stacked rows and the legend with the timeline table.
      const timeline = bar.match(/<table class="decision-timeline"[\s\S]*?<\/table>/)?.[0] ?? "";
      assert.doesNotMatch(bar, /class="decision-bar-rows"|class="decision-bar-legend"/);
      assert.match(timeline, /data-en="Sep 8, 2026, 23:59" data-zh="2026-09-08 23:59"/);
      assert.match(timeline, /data-en="Sep 13, 2026, 20:40" data-zh="2026-09-13 20:40"/);
      // Each heading is repeated inside its cells for narrow screens, where the header row is hidden.
      assert.equal((timeline.match(/data-en="Approval expired \(UTC\+8\)" data-zh="核准到期（台北時間）"/g) ?? []).length, 3);
      assert.equal((timeline.match(/data-en="approved" data-zh="已核准"/g) ?? []).length, 2);
      assert.equal((timeline.match(/status-lamp--warning/g) ?? []).length, 2);
      // Explicit roles keep the table readable to assistive technology when narrow screens set display: block.
      assert.match(timeline, /^<table class="decision-timeline" role="table">/);
      assert.match(timeline, /<caption\b/);
      for (const [role, expected] of [["rowgroup", 2], ["row", 3], ["columnheader", 4], ["rowheader", 2], ["cell", 6]]) {
        assert.equal((timeline.match(new RegExp(`role="${role}"`, "g")) ?? []).length, expected, `timeline role=${role}`);
      }
      assert.equal((timeline.match(/<th scope="col" role="columnheader"/g) ?? []).length, 4);
      assert.equal((timeline.match(/<th scope="row" role="rowheader"/g) ?? []).length, 2);
    } else {
      assert.doesNotMatch(bar, /class="decision-timeline"/);
      assert.match(bar, /data-en="Approval on hold; the approval expired on 2026-09-08 23:59 \(Taipei time\)\."/);
      assert.match(bar, /data-zh="暫緩核准；核准已於 2026-09-08 23:59（台北時間）到期。"/);
      assert.match(bar, /data-en="Approval on hold; the approval expired on 2026-09-13 20:40 \(Taipei time\)\."/);
      assert.match(bar, /data-zh="暫緩核准；核准已於 2026-09-13 20:40（台北時間）到期。"/);
      assert.match(bar, /data-en="Hold: not approved for release\." data-zh="暫緩：目前不核准發布。"/);
    }
    assert.match(bar, /data-en="Pinned snapshot: 2026-09-07 · Tested versions \(commit SHA\): fc1e060 &amp; 643b017 · expired self-review, not a current Go"/);
    assert.match(bar, /data-zh="鎖定快照：2026-09-07 · 受測版本（commit SHA）：fc1e060 與 643b017 · 自審已過期，不是目前的 Go"/);
    assert.ok(bar.includes("2026-09-07 23:11 (Taipei time)"));
    assert.ok(bar.includes("2026-09-07 23:11（台北時間）"));
    assert.ok(bar.includes("2026-09-08 23:59 (Taipei time)"));
    assert.ok(bar.includes("2026-09-06 20:51 (Taipei time)"));
    assert.ok(bar.includes("2026-09-13 20:40 (Taipei time)"));
    assert.ok(bar.includes("Archived record: it will not be re-approved or retested. Keep the historical approval."));
    assert.ok(bar.includes("封存紀錄：不再重新核准、不再重測；保留歷史核准。"));
    assert.doesNotMatch(bar, /revamp|改版上線/);
    assert.doesNotMatch(bar, /Hold · Archived demo/);
    assert.doesNotMatch(bar, /範例資料|Sample data|同範圍重測後重新核准/);
    assert.doesNotMatch(bar, /status-lamp--bad|status-lamp--unknown/);
    assert.doesNotMatch(bar, /status-lamp--good/, `${route} decision bar has no green lamp`);
    const holdLamp = /class="status-lamp status-lamp--warning"[\s\S]{0,240}![\s\S]{0,240}data-en="Hold" data-zh="暫緩"/;
    assert.match(bar, holdLamp, `${route} hold lamp`);

    const nav = html.match(/<nav class="decision-nav ct-nav ct-hybrid-nav"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(nav, `${route} nav`);
    assert.equal((nav.match(/class="ct-nav-pill(?:\s|")/g) ?? []).length, navLabels.length, route);
    for (const label of navLabels) assert.ok(nav.includes(`data-en="${label}"`), `${route} ${label}`);
  }
});

test("shared nav and the seven pages link only to routes that exist in the build", async () => {
  const pages = ["/", "/exit-criteria", "/risks", "/run-records", "/run-records/fail-demo", "/templates", "/history"];
  const htmlByPath = new Map();
  const hrefs = [];
  for (const page of pages) {
    const response = await render(page);
    assert.equal(response.status, 200, page);
    const html = await response.text();
    htmlByPath.set(page, html);
    assert.match(html, /<section class="decision-bar-shell(?:\s+[^"]*)?"/, page);
    hrefs.push(...[...html.matchAll(/\b(?:href|data-href-en|data-href-zh)="([^"]+)"/g)].map((match) => match[1]));
  }
  const homeNav = htmlByPath.get("/").match(/<nav class="decision-nav ct-nav ct-hybrid-nav"[\s\S]*?<\/nav>/)?.[0] ?? "";
  for (const path of ["/exit-criteria/", "/risks/", "/templates/"]) assert.match(homeNav, new RegExp(`href="${path}"`));
  assert.doesNotMatch(homeNav, /href="\/history\/"/);
  const homeFooter = htmlByPath.get("/").match(/<footer class="footer"[\s\S]*?<\/footer>/)?.[0] ?? "";
  assert.match(homeFooter, /href="\/history\/"/);
  assert.equal(hrefs.length > 0, true);
  const seen = new Set();
  for (const href of hrefs) {
    if (seen.has(href) || !href.startsWith("/") || href.startsWith("//")) continue;
    seen.add(href);
    const hashAt = href.indexOf("#");
    const withoutHash = hashAt === -1 ? href : href.slice(0, hashAt);
    const hash = hashAt === -1 ? "" : href.slice(hashAt + 1);
    if (withoutHash.startsWith("/_next/") || /\.(?:css|js|png|jpe?g|svg|ico|woff2?)$/i.test(withoutHash)) continue;
    if (withoutHash.startsWith("/qa-templates/")) {
      const relative = withoutHash.slice(1);
      const builtPath = relative.endsWith("/") ? `${relative}index.html` : relative;
      await access(new URL(`../dist/client/${builtPath}`, import.meta.url));
      continue;
    }
    const pathname = withoutHash === "/" || withoutHash === "" ? "/" : withoutHash.replace(/\/$/, "") || "/";
    let target = htmlByPath.get(pathname);
    if (!target) {
      const response = await render(pathname);
      assert.equal(response.status, 200, href);
      target = await response.text();
      htmlByPath.set(pathname, target);
    }
    if (hash) assert.match(target, new RegExp(`id="${hash}"`), href);
  }
});

function homeSection(html, name) {
  const match = html.match(new RegExp(`<section\\b(?=[^>]*\\bdata-home-section="${name}")[^>]*>[\\s\\S]*?</section>`));
  assert.ok(match, name);
  return match[0];
}

test("homepage brief shows four exit criteria, S1 risks, comparison lamps, and board quality lamps", async () => {
  const html = await (await render("/")).text();
  const exitCriteria = homeSection(html, "exit-criteria");
  assert.equal(exitCriteria.includes('data-met="0"'), true);
  assert.match(exitCriteria, /data-not-met="6"/);
  assert.match(exitCriteria, /data-unknown="2"/);
  for (const id of ["EC-1", "EC-2", "EC-3", "EC-4"]) assert.match(exitCriteria, new RegExp(`data-criterion="${id}"`));
  assert.doesNotMatch(exitCriteria, /G1|G3|G6|V1/);
  for (const name of ["cex-market-data-quality-lab", "sanyoii.github.io"]) {
    assert.match(exitCriteria, new RegExp(`data-repository="${name}"`));
  }
  assert.match(exitCriteria, /data-en="See all" data-zh="看全部"/);
  assert.match(exitCriteria, /href="\/exit-criteria\/"/);
  assert.doesNotMatch(exitCriteria, /data-pending-route/);

  const risks = homeSection(html, "risks");
  assert.match(risks, /data-high-risk-count="1"/);
  assert.match(risks, /data-other-risks="5"/);
  assert.match(risks, /data-risk-id="RISK-OB-SEQ"/);
  assert.match(risks, /data-zh="2026-09-07 測過，12 項通過"/);
  assert.doesNotMatch(risks, /approval-expired|RISK-auth-orders-funds|RISK-CONTRACT|RISK-LIVE|RISK-I18N|RISK-DOC|medium|low|S2|S3/);
  assert.doesNotMatch(risks, /範例資料|Sample data/);
  assert.match(risks, /data-zh="看風險頁（其餘 5 項）"/);
  assert.match(risks, /href="\/risks\/"/);
  assert.doesNotMatch(risks, /data-pending-route/);
  assert.match(html, /href="\/exit-criteria\/"/);

  const comparison = homeSection(html, "previous-comparison");
  assert.equal((html.match(/data-home-section="previous-comparison"/g) ?? []).length, 1);
  assert.match(comparison, /data-repository="cex-market-data-quality-lab"/);
  assert.doesNotMatch(comparison, /sanyoii\.github\.io/);
  const lamps = [...comparison.matchAll(/<span class="status-lamp status-lamp--(good|warning|bad|unknown)"[\s\S]*?data-zh="([^"]+)"/g)];
  assert.ok(lamps.length >= 4);
  for (const [, tone, zh] of lamps) assert.equal(tone, comparisonTone(zh), zh);
  assert.ok(lamps.some(([lamp, tone, zh]) => lamp && tone === "bad" && zh === "↑ 延後，但已過期"));
  assert.match(comparison, /status-lamp-symbol[\s\S]*?✕[\s\S]*?data-zh="↑ 延後，但已過期"/);

  const table = html.match(/<table class="lt-bach-table"[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const cells = [...table.matchAll(/<td data-board-quality="([^"]+)">([\s\S]*?)<\/td>/g)];
  assert.ok(cells.length >= 6);
  const toneFor = { good: "good", warn: "warning", bad: "bad", oos: "unknown" };
  for (const [, quality, inner] of cells) {
    assert.match(inner, new RegExp(`status-lamp status-lamp--${toneFor[quality]}`));
    assert.match(inner, /status-lamp-symbol/);
    assert.match(inner, /status-lamp-text/);
  }
  assert.ok(cells.some(([, quality]) => quality === "warn"));
  assert.ok(cells.some(([, quality]) => quality === "oos"));

  const bar = html.match(/<section class="decision-bar-shell"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.doesNotMatch(bar, /範例資料|Sample data/);
  assert.doesNotMatch(bar, /<summary\b[^>]*\brole="button"/);
  assert.doesNotMatch(html, /class="decision-next-action"[\s\S]{0,240}範例資料|範例資料[\s\S]{0,80}class="decision-next-action"/);
});

test("QA template page links to nine readable copies", async () => {
  const html = await (await render("/templates")).text();
  const ids = [...html.matchAll(/data-template-id="(\d\d)"/g)].map((match) => match[1]);
  assert.deepEqual(ids, ["00", "01", "02", "03", "04", "05", "06", "07", "08"]);
  assert.match(html, /target="_blank"/);
  const hrefs = [...html.matchAll(/data-href-en="([^"]+)" data-href-zh="([^"]+)"/g)];
  assert.equal(hrefs.length, 10);
  assert.ok(hrefs.some(([, en, zh]) => en.endsWith("/qa-templates/index.en.html") && zh.endsWith("/qa-templates/index.html")));
  for (const [, en, zh] of hrefs) {
    for (const href of [en, zh]) {
      await access(new URL(`../dist/client${href}`, import.meta.url));
    }
  }
  const sample = await readFile(new URL("../dist/client/qa-templates/test-case-template.html", import.meta.url), "utf8");
  assert.match(sample, /id="sample"/);
});

test("exit criteria, risks, and design history pages match the P3 contract", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.exit-criteria-row\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1\.25fr\)/);
  assert.match(css, /--anchor-scroll-offset:\s*43rem/);
  assert.match(css, /@media \(min-width:\s*1400px\)\s*\{\s*:root\s*\{\s*--anchor-scroll-offset:\s*18rem;\s*\}\s*\}/);
  assert.match(css, /@media \(max-width:\s*480px\)\s*\{[^}]*--anchor-scroll-offset:\s*8rem/);
  assert.match(css, /details\[id\],\s*tr\[id\],\s*\.exit-criteria-row\[id\]\s*\{[^}]*scroll-margin-top:\s*var\(--anchor-scroll-offset\)/);
  assert.doesNotMatch(css, /scroll-padding-top:\s*var\(--anchor-scroll-offset\)/);

  const exitHtml = await (await render("/exit-criteria")).text();
  for (const name of ["cex-market-data-quality-lab", "sanyoii.github.io"]) {
    for (const id of ["EC-1", "EC-2", "EC-3", "EC-4"]) {
      assert.match(exitHtml, new RegExp(`id="${name}-${id}"`));
    }
  }
  assert.match(exitHtml, /data-zh="核准仍在效期內"/);
  assert.match(exitHtml, /href="\/run-records\/#RUN-20260906-cex-deterministic-1"/);
  assert.match(exitHtml, /href="\/run-records\/#RUN-20260906-portfolio-chromium-initial"/);

  const riskHtml = await (await render("/risks")).text();
  const levels = [...riskHtml.matchAll(/data-risk-level="(high|medium|low)"/g)].map((match) => match[1]);
  assert.deepEqual(levels, ["high", "medium", "medium", "medium", "low", "low"]);
  assert.match(riskHtml, /data-en="Status" data-zh="狀態"/);
  assert.doesNotMatch(riskHtml, /approval-expired|證據已過期|data-zh="期限"/);
  assert.match(riskHtml, /兩個專案的核准都已過期，封存後不再重測。下表的通過結果只代表 2026 年 9 月當時。/);
  assert.equal((exitHtml.match(/核准已過期，規則把它當成未解決的阻擋項/g) ?? []).length >= 2, true);
  assert.doesNotMatch(exitHtml, /仍有未解決的高風險項目/);
  const excluded = riskHtml.match(/<section class="exclusion-block"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(excluded, /data-zh="排除範圍"/);
  assert.match(excluded, /Load and production reconnect testing/);
  assert.match(excluded, /Browsers other than Chromium/);
  assert.doesNotMatch(excluded, /data-risk-level|data-severity|Severity|>S1<|>S2<|>S3</);
  const accounts = excluded.match(/Authenticated accounts, orders and funds[\s\S]*?<\/li>/)?.[0] ?? "";
  assert.match(accounts, /data-en="also listed as Medium risk" data-zh="另列中風險"/);
  assert.match(accounts, /href="#RISK-auth-orders-funds"/);
  assert.match(riskHtml, /<tr\b[^>]*\bid="RISK-auth-orders-funds"[^>]*\bdata-risk-level="medium"/);
  assert.equal((excluded.match(/data-zh="另列中風險"/g) ?? []).length, 1);
  assert.doesNotMatch(riskHtml, /範例資料|Sample data/);

  const historyHtml = await (await render("/history")).text();
  assert.match(historyHtml, /data-archive-state="archived"/);
  assert.match(historyHtml, /data-zh="已封存"/);
  assert.match(historyHtml, /href="\/dashboard-demo\/"/);
  assert.match(historyHtml, /href="\/dashboard-demo\/abc\/"/);
  assert.match(historyHtml, /href="\/dashboard-demo\/ac\/"/);
  assert.match(historyHtml, /data-en="This page is archived\. The three previous addresses redirect here\."/);
  assert.match(historyHtml, /data-redirects="yes"/);
  assert.match(historyHtml, /data-zh="是"/);
  assert.doesNotMatch(historyHtml, /不會自動跳轉/);
  assert.match(historyHtml, /data-synthetic="true"/);
  assert.match(historyHtml, /data-zh="範例資料"/);
});

test("approval expiry keeps the build-time lamp and a computed-on label before JavaScript runs", async () => {
  const index = JSON.parse(await readFile(new URL("../data/decision-index.json", import.meta.url), "utf8"));
  assert.match(index.evaluatedOn, /^\d{4}-\d{2}-\d{2}$/);
  const html = await (await render("/")).text();
  const bar = html.match(/<section class="decision-bar-shell"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(bar, new RegExp(`data-en="computed on ${index.evaluatedOn}"`));
  assert.match(bar, new RegExp(`data-zh="計算於 ${index.evaluatedOn}"`));
  assert.match(bar, /class="status-lamp-symbol"/);
  assert.match(bar, /data-en="Hold" data-zh="暫緩"/);
  assert.match(bar, /class="status-lamp-text"/);
});
