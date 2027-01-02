// Acceptance contract for the homepage first screen (plan batch A; second mock and copy approved 2026-12-25).
// Runs against the built worker in dist/, like rendered-html.test.mjs.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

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

const decode = (html) => html.replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
const page = async (pathname) => decode(await (await render(pathname)).text());
const pair = (en, zh) => `data-en="${en}" data-zh="${zh}"`;
const count = (text, needle) => text.split(needle).length - 1;

function slice(html, pattern, label) {
  const found = html.match(pattern)?.[0];
  assert.ok(found, `missing ${label}`);
  return found;
}

test("masthead says whose project this is and what it demonstrates", async () => {
  const html = await page("/");
  const header = slice(html, /<header\b[\s\S]*?<\/header>/, "masthead");

  assert.match(header, /<a class="ct-back-btn" href="https:\/\/sanyoii\.us\.ci\/">/);
  assert.ok(header.includes(pair("← William Lu's portfolio", "← William Lu 作品集")), "back link label");
  assert.ok(header.includes(pair(
    "Personal project · William Lu · Senior QA Engineer / QA Lead",
    "個人專案 · William Lu · 資深 QA 工程師／QA Lead",
  )), "byline");
  assert.ok(header.includes(pair(
    "Every release approval names one commit and an expiry time. Once it expires, the approval no longer counts.",
    "每一次發布核准都寫明版本和效期。效期到了，核准就失效。",
  )), "claim sentence");
  assert.ok(header.includes(pair(
    "Adapted from James Bach's Low-Tech Testing Dashboard (1997)",
    "做法參考 James Bach 的 Low-Tech Testing Dashboard（1997）",
  )), "attribution is one short credit line");
  assert.ok(!header.includes("ct-brand-dot"), "the decorative green dot is gone");

  for (const gone of ["DO NOT ERASE", "vanity", "虛榮數字", "Why are both projects on Hold?", "sanyoii.github.io Portfolio", "stale green light", "過期的綠燈", "instead of test counts", "取代數數字"]) {
    assert.ok(!header.includes(gone), `masthead still contains: ${gone}`);
  }
});

test("primary nav drops Design history and keeps the page reachable", async () => {
  const html = await page("/");
  const nav = slice(html, /<nav class="decision-nav ct-nav ct-hybrid-nav"[\s\S]*?<\/nav>/, "primary nav");
  assert.equal((nav.match(/class="ct-nav-pill(?:\s|")/g) ?? []).length, 6);
  assert.ok(!nav.includes("Design history"), "Design history is still in the primary nav");
  assert.ok(nav.includes(pair("Test runs", "執行紀錄")), "run records nav label");
  const theme = slice(nav, /<div class="ct-theme-switch"[\s\S]*?<\/div>/, "theme switch");
  assert.ok(theme.includes(pair("🌙 Dark", "🌙 深色模式")), "dark theme button stays");
  assert.ok(theme.includes(pair("☀️ Whiteboard", "☀️ 淺色白板")), "light theme button stays");
  assert.equal((await render("/history")).status, 200);
  const footer = slice(html, /<footer class="footer"[\s\S]*?<\/footer>/, "page footer");
  assert.match(footer, /href="\/history\/?"/);
});

test("home decision card states the hold, its cause, and the dated record", async () => {
  const html = await page("/");
  const bar = slice(html, /<section class="decision-bar-shell(?:\s+[^"]*)?"[\s\S]*?<\/section>/, "decision bar");

  assert.ok(bar.includes(pair(
    "Both projects are currently on hold because their approvals expired.",
    "兩個專案皆因核准過期目前暫緩。",
  )), "verdict");
  assert.ok(bar.includes(pair(
    "All tests had passed when they were approved.",
    "核准時的測試全數通過。",
  )), "tests passed at approval time");
  assert.ok(bar.includes(pair(
    "These are archived records from September 2026 and will not be updated.",
    "這兩筆是 2026-09 的封存紀錄，不再更新。",
  )), "archived-record sentence");

  const table = slice(bar, /<table class="decision-timeline"[\s\S]*?<\/table>/, "timeline table");
  assert.match(table, /<caption\b/);
  assert.equal(count(table, 'scope="col"'), 4);
  assert.equal(count(table, 'scope="row"'), 2);
  for (const [en, zh] of [
    ["Project", "專案"],
    ["Tested and approved", "測試與核准"],
    ["Approval expired (UTC+8)", "核准到期（台北時間）"],
    ["Now", "現在"],
  ]) assert.ok(table.includes(pair(en, zh)), `column: ${en}`);

  const rows = table.match(/<tr\b[\s\S]*?<\/tr>/g)?.filter((row) => row.includes('scope="row"')) ?? [];
  assert.equal(rows.length, 2);
  const [cex, portfolio] = rows;

  assert.ok(cex.includes("cex-market-data-quality-lab"));
  assert.ok(cex.includes(pair("Checks on public market data from a crypto exchange (CEX)", "加密貨幣交易所（CEX）公開行情的檢查工具")));
  assert.ok(cex.includes(pair("45/45 passed", "45/45 通過")));
  assert.ok(cex.includes(pair("Sep 7, 2026", "2026-09-07")), "cex decided day (Taipei)");
  assert.ok(cex.includes(pair("Sep 8, 2026, 23:59", "2026-09-08 23:59")), "cex expiry");

  assert.ok(portfolio.includes("sanyoii.github.io"));
  assert.ok(portfolio.includes(pair("My portfolio", "我的作品集")));
  assert.ok(portfolio.includes(pair("22/22 passed", "22/22 通過")));
  assert.ok(portfolio.includes(pair("Sep 6, 2026", "2026-09-06")), "portfolio decided day (Taipei)");
  assert.ok(portfolio.includes(pair("Sep 13, 2026, 20:40", "2026-09-13 20:40")), "portfolio expiry");

  for (const row of rows) {
    assert.ok(row.includes(pair("approved", "已核准")), "approval is plain text");
    assert.match(row, /status-lamp--warning[\s\S]{0,400}data-en="Hold" data-zh="暫緩"/);
    assert.ok(!row.includes(pair("UTC+8", "台北時間")), "time zone lives in the column heading");
    assert.ok(!row.includes(pair("automatic", "自動轉入")), "no per-row 'automatic' note");
  }

  // No green on the first screen, and neither Chinese word for Ready.
  // The collapsed details panel keeps its own wording, so word checks look at what is visible before expanding.
  const visible = bar.replace(/<details class="decision-bar-details">[\s\S]*<\/details>/, "");
  assert.ok(!bar.includes("status-lamp--good"), "no green lamp in the home decision card");
  for (const gone of ["Assessed then", "當時判定", "可發布", "就緒", "blocked by the environment", "被環境擋下", "deliberate demonstration", "刻意保留的示範"]) {
    assert.ok(!visible.includes(gone), `decision card still contains: ${gone}`);
  }
  assert.ok(!table.includes("→"), "no arrows between columns");
  assert.ok(!table.includes("decision-timeline-step"), "no numbered steps in the headings");

  // The one-cause sentence moved down next to the exit-criteria numbers.
  assert.ok(!visible.includes("traceability matrix") && !visible.includes("追溯矩陣"), "one-cause sentence left the decision card");
  assert.ok(!visible.includes("View exit criteria"), "exit-criteria link left the decision card");
  const exitCard = slice(html, /<section class="home-brief-card" data-home-section="exit-criteria"[\s\S]*?<\/section>/, "exit-criteria card");
  assert.ok(exitCard.includes(pair(
    "Every unmet exit criterion is caused by the expired approval. The traceability matrix was not checked line by line, so it is marked not verified.",
    "未滿足的結束條件都是核准過期造成的。追溯矩陣當時沒有逐條核對，標為待確認。",
  )), "one-cause sentence sits in the exit-criteria card");

  assert.ok(bar.includes(pair(
    "This is a solo project, so I do both the approval and the review myself.",
    "因為是一人專案，核准與覆核都自己執行。",
  )), "self-review disclosure");
  for (const gone of ["I was both approver and reviewer", "不是獨立覆核", "Both entries are archived records", "不會再更新"]) {
    assert.ok(!visible.includes(gone), `decision card still contains: ${gone}`);
  }

  assert.match(bar, /<details class="decision-bar-details">/, "details stay available");
  assert.ok(!bar.includes('class="decision-bar-rows"'), "the three stacked Hold rows are replaced on the homepage");
  assert.ok(!bar.includes("not approved for release"), "legend row is replaced on the homepage");
});

test("evidence links sit between the decision card and the brief", async () => {
  const html = await page("/");
  const links = slice(html, /<(nav|div|section|ul)\b[^>]*class="home-evidence-links"[\s\S]*?<\/\1>/, "evidence links");
  for (const [href, label, note] of [
    [/href="\/run-records\/?"/, pair("Test runs →", "執行紀錄 →"), pair("Commands and results for all 6 runs", "6 次執行的指令與結果")],
    [/href="\/run-records\/fail-demo\/?"/, pair("Failure drill →", "失敗演練 →"), pair("How a failed required case blocks a release", "必要案例失敗時怎麼擋下發布")],
    [/href="\/templates\/?"/, pair("QA templates →", "QA 範本 →"), pair("9 templates with worked examples", "9 份，附填好的範例")],
  ]) {
    assert.match(links, href);
    assert.ok(links.includes(label), `link label: ${label}`);
    assert.ok(links.includes(note), `link note: ${note}`);
  }

  const order = ["<header", '<nav class="decision-nav', '<section class="decision-bar-shell', 'class="home-evidence-links"', 'id="home-brief"'].map((mark) => html.indexOf(mark));
  assert.ok(order.every((index) => index >= 0), `missing landmark: ${order}`);
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "first-screen order");

  assert.ok(!html.includes("6 not met, 2 not verified, 0 met"), "the raw unmet count no longer leads the brief");
});

// Status board: moved up to sit right under the evidence links, dated, and reworded (approved 2026-12-25).
// Board-view copy the server renders: [English, Chinese]. Unchanged labels (effort, a few chips) are not listed.
const BOARD_COPY = [
  // project filter
  ["All (6)", "全部（6）"],
  ["CEX", "CEX"],
  ["Portfolio", "作品集"],
  // project cards beside the board
  ["Show this project only", "只看這個專案"],
  ["Sep 7, 2026 · 45/45 passed", "2026-09-07 · 45/45 通過"],
  ["Sep 6, 2026 · 22/22 passed", "2026-09-06 · 22/22 通過"],
  ["2 runs ↗", "2 次執行 ↗"],
  ["Assessment and exclusions", "評估與排除範圍"],
  [
    "Order book sequencing and the REST/WebSocket contract checks all passed offline, and the results are repeatable. Orders that need an API key and high-load stress testing were not covered.",
    "Order Book 序號與 REST／WebSocket 契約的檢查在離線環境全數通過，結果可重現。需要 API 金鑰的下單和高流量壓力測試未測。",
  ],
  ["Assessment and rerun history", "評估與重跑紀錄"],
  [
    "The language toggle, the static HTML structure, and the Chromium desktop and mobile layouts all passed their checks. In the first run, 9 of 22 checks passed and the other 13 could not launch Chromium in the local environment (Blocked). The rerun passed 22/22. Both runs are kept on record.",
    "雙語切換、靜態結構與 Chromium 桌機、手機版面的檢查全數通過。第一次執行 22 項只過 9 項，其餘 13 項因本機環境無法啟動 Chromium（Blocked）。重跑後 22/22 通過，兩次紀錄都保留。",
  ],
  ["Failure drill", "失敗演練"],
  ["What happens when a required case fails?", "必要案例失敗時會怎樣？"],
  ["About this example (TC-MDQ-017)", "這個例子的說明（TC-MDQ-017）"],
  [
    "TC-MDQ-017 is a simulated case. It checks that an older update (sequence 103) cannot overwrite a newer one (sequence 104). In the drill it fails, and the release is blocked.",
    "TC-MDQ-017 是模擬案例，檢查舊的更新（序號 103）不能蓋掉新的（序號 104）。演練裡它失敗了，發布因此被擋下。",
  ],
  ["Open the failure drill →", "看失敗演練 →"],
  // board heading
  ["Test status board", "測試狀態白板"],
  ["6 areas", "6 個功能區"],
  [
    "This board summarizes the test results behind the September 2026 approvals. Nothing has been retested since. Each row says how deep the testing went and what was left untested.",
    "這張表整理 2026-09 核准時的測試結果，之後沒有重測。每一列寫測到多深，以及哪些未測。",
  ],
  ["Passed", "通過"],
  ["Limited", "受限"],
  ["Not tested", "未測"],
  ["Product area", "功能區"],
  ["Effort", "投入"],
  ["Coverage", "覆蓋深度"],
  ["Quality", "品質"],
  ["Comments and evidence", "說明與證據"],
  // rows
  ["CEX · Order Book Sequence & State", "CEX · Order Book 序號與狀態"],
  ["RISK-OB-SEQ · An older update must not overwrite a newer one", "RISK-OB-SEQ · 舊的更新不能蓋掉新的"],
  ["12 checks ↗", "12 項 ↗"],
  ["✓ Basic checks", "✓ 基本檢查"],
  ["✓ Edge & negative", "✓ 異常與邊界"],
  ["◌ Stress not tested", "◌ 壓力測試未測"],
  [
    "Price-level updates, ignoring stale updates, reporting sequence gaps and syncing snapshots all passed.",
    "價位更新、忽略過期更新、回報序號缺口、快照與緩衝更新同步，都通過。",
  ],
  ["CEX · REST & WebSocket Contracts", "CEX · REST & WebSocket 契約"],
  ["RISK-CONTRACT · Schema and malformed payloads", "RISK-CONTRACT · 結構與異常 payload"],
  ["23 checks ↗", "23 項 ↗"],
  [
    "Offline, repeatable checks covered normal subscriptions, HTTP error statuses, and malformed payloads.",
    "離線、可重現的檢查，涵蓋正常訂閱、HTTP 錯誤狀態與格式錯誤的 payload。",
  ],
  ["CEX · Binance Public Live Feed", "CEX · Binance 公開即時行情"],
  ["RISK-LIVE · Public exchange endpoint, outside this repo", "RISK-LIVE · 交易所的公開端點，不在本 repo 內"],
  ["▲ Public feed only", "▲ 僅公開端點"],
  ["◌ Chaos not tested", "◌ 混沌測試未測"],
  [
    "The live BTCUSDT REST and WebSocket connections worked when tested. The result depends on the network and the exchange's rate limits and cannot be reproduced offline.",
    "測試當時 BTCUSDT 的 REST 與 WebSocket 即時連線正常。結果受網路與交易所限流影響，無法離線重現。",
  ],
  ["5 live checks ↗", "5 項即時檢查 ↗"],
  ["Portfolio · Bilingual content & responsive layout (Chromium)", "作品集 · 雙語內容與響應式版面（Chromium）"],
  ["RISK-I18N · EN/ZH parity and desktop/mobile viewports", "RISK-I18N · 中英文內容一致，桌機與手機版面"],
  ["◌ Safari not tested", "◌ Safari 未測"],
  [
    "Static HTML checks and Playwright browser checks passed. The first run, which the local environment blocked, is kept on record.",
    "靜態結構檢查與 Playwright 瀏覽器檢查全數通過。第一次執行被本機環境擋下（Blocked），紀錄保留。",
  ],
  ["CEX · Docs match the tests", "CEX · 文件和測試對得上"],
  ["RISK-DOC · Public claims stay inside the tested scope", "RISK-DOC · 公開的說法不超出測過的範圍"],
  ["✓ ID mapping", "✓ ID 對應"],
  [
    "All 5 automated documentation checks passed. Two of them check that requirement IDs match the traceability matrix and that every case ID maps to a test. They compare IDs and don't read the content.",
    "5 項自動檢查都通過，包括需求 ID 和追溯矩陣一致、每個案例 ID 對得到測試程式、只用公開行情介面。前兩項是 ID 比對，沒有逐條核對內容。",
  ],
  ["Not tested · API-key orders / load / Safari", "未測 · 需要 API 金鑰的下單／高流量壓力測試／Safari"],
  ["RISK-auth-orders-funds · Orders and funds not tested", "RISK-auth-orders-funds · 下單與資金未測"],
  ["None", "無"],
  ["Not tested. Risk here is unknown.", "未測，這部分的風險未知。"],
  [
    "Orders with real funds and production load tests were left out on purpose. A pass in the other rows says nothing about these areas.",
    "真實資金下單和正式環境壓力測試是刻意不測的。其他列通過，不代表這幾項沒有風險。",
  ],
  ["Excluded scope ↗", "排除範圍 ↗"],
  // evidence shortcuts under the table
  ["More evidence", "更多證據"],
  ["canonical cases (35 automated, 5 live), run as 45 checks", "個標準案例（35 自動、5 即時），執行時是 45 項檢查"],
  ["JUnit report digests (SHA-256)", "份 JUnit 報告的 SHA-256 雜湊"],
  ["QA templates", "QA 範本"],
  ["exit criteria, the same for both projects", "項結束條件，兩個專案相同"],
];

test("status board sits right under the evidence links, dated and in plain words", async () => {
  const html = await page("/");

  const order = ['class="home-evidence-links"', '<section class="decision-dashboard"', 'id="home-brief"'].map((mark) => html.indexOf(mark));
  assert.ok(order.every((index) => index >= 0), `missing landmark: ${order}`);
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "evidence links, then the board, then the brief");

  // Board only: from the board wrapper to the brief below it.
  const start = html.indexOf('class="lt-whiteboard-view"');
  const end = html.indexOf('id="home-brief"', start);
  assert.ok(start >= 0 && end > start, "board view not found");
  const board = html.slice(start, end);

  for (const [en, zh] of BOARD_COPY) assert.ok(board.includes(pair(en, zh)), `board copy missing: ${en}`);

  assert.match(board, /<h2 class="lt-board-title" id="board-title">\s*<span data-en="Test status board"/, "board heading");
  assert.equal(count(board, pair("Show this project only", "只看這個專案")), 2, "one filter trigger per project card");
  assert.equal(count(board, pair("Good", "良好")), 4, "four areas rated Good");
  assert.ok(count(board, pair("Limited", "受限")) >= 2, "legend entry and the live-feed rating");
  assert.ok(count(board, pair("Not tested", "未測")) >= 2, "legend entry and the excluded row");
  assert.equal(count(board, "<tr"), 7, "heading row plus six areas");
  assert.equal((board.match(/<button[^>]*class="lt-rc-filter-trigger"[^>]*aria-pressed="false"/g) ?? []).length, 2, "project filter triggers expose their toggle state");
  assert.ok(html.includes(pair("Skip to the test status board", "跳到測試狀態白板")), "skip link names the board it lands on");
  assert.ok(board.includes("cex-market-data-quality-lab"), "project card uses the full repository name");
  assert.ok(!/cex-market-data-lab/.test(board), "shortened repository name is gone");

  // The three links changed in this round land on a page that holds what their label promises.
  const docRow = board.slice(board.indexOf(pair("CEX · Docs match the tests", "CEX · 文件和測試對得上")), board.indexOf(pair("Not tested · API-key orders / load / Safari", "未測 · 需要 API 金鑰的下單／高流量壓力測試／Safari")));
  assert.match(docRow, /href="[^"]*\/run-records\/#RUN-20260907-cex-deterministic-1"/, "the documentation row links to the run that holds its 5 checks");
  assert.match(board, /href="[^"]*\/risks\/#excluded-scope"/, "the excluded row links to the excluded-scope section");
  assert.ok((await page("/risks")).includes('id="excluded-scope"'), "the excluded-scope section exists");
  assert.match(board, /href="[^"]*\/exit-criteria\/?"[^>]*>\s*<strong>4<\/strong>/, "the exit-criteria shortcut");
  assert.ok(board.includes("<strong>40</strong>"), "the catalog shortcut counts 40 cases");
  assert.ok(!/href="[^"]*\/history/.test(board), "no board link points at the design-history page");

  for (const gone of [
    "vanity", "虛榮", "Honest", "honestly", "誠實", "冒充", "Progressive Disclosure", "PROGRESSIVE DISCLOSURE", "漸進式揭露",
    "Good 良好", "Warning 受限", "Warning (Bounded)", "SUBJECT 0", "FAIL-CLOSED", "fake alarms", "假警報", "深潛", "白話里程碑",
    "右側", "30s", "30-second", "Zero-Risk", "零風險", "CLICK TO FILTER", "5-Column", "五欄",
    "heartbeat", "reconnect", "重連", "sanitized", "去識別化", "rivate", "私密", "for this round", "這一輪", "沒有測", "底層", "12 cases", "23 cases",
    "G1", "<strong>41</strong>", "2 manual", "2 人工", "Decision rules", "判定規則", "Both projects ·", "兩個專案 ·", "Every published number", "雜湊核對", "追溯表", "✓ Traceability",
    "——", " — ", "！", "📋", "🔬", "👁️", "🛑", "⚡", "🚫",
  ]) assert.ok(!board.includes(gone), `board view still contains: ${gone}`);

  const { readFileSync } = await import("node:fs");
  const source = readFileSync(new URL("../app/_dashboard.tsx", import.meta.url), "utf8");
  for (const gone of ['"× HOLD"', "HOLD PREVIEW", "轉紅燈攔截", "BLOCKER DEF-MDQ-004", "Release gate locked", "Bad 阻擋", "Bad (Blocked)", "Hold · not a Go", "Hold · 不是 Go", "右側白板", "右側五欄", "41 Canonical", "41 項標準案例"]) {
    assert.ok(!source.includes(gone), `dashboard source still contains: ${gone}`);
  }
});

test("case catalog matches the test-case document pinned at approval", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const ids = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);

  const pinned = ids(read("../test-records/releases/2026-09-07/cex/sources/docs--test-cases.md"), /^\| ([A-Z]+(?:-[A-Z]+)?-\d+) \|/gm);
  assert.equal(pinned.length, 40, "pinned document lists 40 cases");
  assert.equal(pinned.filter((id) => !id.startsWith("LIVE-")).length, 35, "35 of them are deterministic");

  const catalog = read("../app/run-records/cases.ts");
  const canonical = catalog.slice(catalog.indexOf("export const deterministicGroups"), catalog.indexOf("export const manualGroups"));
  assert.deepEqual(ids(canonical, /\{ id: "([A-Z]+(?:-[A-Z]+)?-\d+)"/g).sort(), [...pinned].sort(), "site catalog and pinned document list the same case IDs");

  const html = await page("/run-records");
  // The server renders only the first catalog tab, so the tab badges stand in for the full list.
  assert.ok(html.includes("<code>40 Cases</code>"), "the all-cases tab counts 40");
  assert.ok(html.includes(pair("Original JUnit Digests + 40 Canonical Cases (35 auto + 5 live) · Local Paths Stripped", "原始 JUnit 雜湊 ＋ 40 項標準案例（35 自動化＋5 Live）· 已移除本機路徑")), "masthead count");
  // Shown when the reader opens the manual tab, so it is checked in the catalog the tab reads.
  for (const text of ["Manual checks (2026-08-17, commit 8fd5081, 2 checks; outside the September approval)", "人工檢查（2026-08-17，版本 8fd5081，2 項；不在 9 月核准範圍內）"]) assert.ok(catalog.includes(text), "manual checks carry their date, commit and standing");
  assert.ok(html.includes("The 2 manual checks were run on 2026-08-17 against commit 8fd5081. They are listed separately and are outside the September approval."), "masthead says where the manual checks stand");
  assert.ok(html.includes("2 項人工檢查是 2026-08-17 對版本 8fd5081 執行的，另外列出，不在 9 月核准範圍內。"), "masthead says where the manual checks stand (zh)");
  for (const text of ["Compare priority and severity definitions; compare manual cases with manual traceability; inspect allowed statuses.", "比對 priority 與 severity 定義；比對人工案例與人工 traceability；檢查允許的 status。"]) assert.ok(catalog.includes(text), `DOC-005 follows the pinned wording: ${text}`);

  // The run the documentation row links to really holds its 5 checks.
  const docRun = JSON.parse(read("../data/release-records.json")).flatMap((record) => record.runs).find((run) => run.id === "RUN-20260907-cex-deterministic-1");
  const docTests = docRun.tests.filter((item) => item.group === "tests.meta.test_documentation_contract");
  assert.deepEqual([docTests.length, docTests.every((item) => item.status === "Pass")], [5, true], "5 passing documentation checks in that run");
  for (const gone of ["41 Canonical", "41 canonical", "41 項標準", "41 Cases", "34 auto + 5 live + 2 manual", "34 自動化＋5 Live＋2 人工", "17 Aug", "那次執行", "LIVE · MTC"]) {
    assert.ok(!html.includes(gone), `run records still contain: ${gone}`);
  }
  const workbench = read("../app/run-records/_records-workbench.tsx");
  for (const gone of ["41 Cases", '"4 Cases"']) assert.ok(!workbench.includes(gone), `workbench still contains: ${gone}`);
  // Counts in group titles and tab badges are typed by hand; hold them to the catalog.
  const groups = [...catalog.replace(/\r\n/g, "\n").matchAll(/\n {4}id: "([a-z-]+)",\n {4}title: "([^"]+)",\n {4}cases: \[\n([\s\S]*?)\n {4}\],/g)];
  assert.equal(groups.length, 6, "six case groups");
  for (const [, id, title, body] of groups) {
    const size = count(body, '{ id: "');
    assert.match(title, new RegExp(`${size} (個 Test Cases|項)`), `${id} title count`);
    assert.match(workbench, new RegExp(`id: "${id}",[^\\n]*badge: "${size} (Cases|Checks)"`), `${id} tab badge`);
  }
  assert.ok(workbench.includes('en: "Manual checks, 2026-08-17 (MTC)", zh: "2026-08-17 人工檢查 (MTC)"'), "manual tab carries the date");
});

test("run totals and case counts say what the records say", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const runs = JSON.parse(read("../data/release-records.json")).flatMap((record) => record.runs);
  const latest = ["RUN-20260907-cex-deterministic-1", "RUN-20260907-cex-live-1", "RUN-20260906-portfolio-chromium-retry"].map((id) => runs.find((run) => run.id === id).total);
  assert.deepEqual([runs.length, latest, latest.reduce((sum, n) => sum + n, 0)], [6, [40, 5, 22], 67], "67 is the latest run of each suite, not all 6 runs");

  const html = await page("/run-records");
  assert.ok(html.includes("6 pinned JUnit run receipts (the latest run of each suite adds up to 67 checks: 40 + 5 + 22) and 40 canonical test case specifications (35 automated + 5 live). Four of the 35 automated cases are parameterized, which gives 40 check results."), "ledger sentence (en)");
  assert.ok(html.includes("6 筆鎖定版本的 JUnit 執行收據（各套件最新一次合計 67 項檢查：40＋5＋22，已移除本機路徑）與 40 項標準測試案例規格（35 自動化＋5 Live）。35 個自動化案例裡有 4 個做了參數化，所以是 40 筆檢查結果。"), "ledger sentence (zh)");
  assert.ok(html.includes("6 Reviewed Runs · 67 Checks in the Latest Run of Each Suite"), "section pill");
  for (const gone of ["run receipts (67 checks)", "執行收據（67 項檢查，", "67 Active Checks"]) assert.ok(!html.includes(gone), `run records still contain: ${gone}`);

  assert.equal(latest[0] + latest[1], 45, "the 40 CEX cases run as 45 checks");
  const source = read("../app/_dashboard.tsx");
  for (const gone of ["6 Policy Rules", "6 條裁決規則", "v4.0 ADR", "HOLD AT G6", '"Release Gate Criteria Check"', "4/4 Met", "是兩套", "Exit · unresolved demo S1", "Inspect 67 Checks &"]) assert.ok(!source.includes(gone), `dashboard source still contains: ${gone}`);
});

test("both READMEs quote the approval expiry and gates that the records hold", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const repositories = JSON.parse(read("../data/decision-index.json")).repositories;
  const expiries = repositories.map((repo) => repo.decision.approvalValidity.expiresAt.replace(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}):00\+08:00$/, "$1 $2"));
  assert.deepEqual(expiries, ["2026-09-08 23:59", "2026-09-13 20:40"], "expiry times in the decision index (Taiwan time)");
  const gates = [...new Set(repositories.flatMap((repo) => repo.snapshot.gates.map((gate) => gate.id)).filter((id) => /^G\d$/.test(id)))];

  // The first CEX approval lapsed before the renewal was recorded; both READMEs must say so.
  const review = (day) => JSON.parse(read(`../test-records/releases/${day}/cex/release-evidence.json`)).review;
  const firstExpiry = review("2026-09-06").expiresAt, renewedAt = new Date(review("2026-09-07").decidedAt);
  assert.equal(firstExpiry, "2026-09-07T20:40:00+08:00");
  const renewedTaipei = new Date(renewedAt.getTime() + 8 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
  assert.equal(renewedTaipei, "2026-09-07 23:11");
  const gapMinutes = Math.floor((renewedAt - new Date(firstExpiry)) / 60e3);
  assert.equal(gapMinutes, 151, "minutes without a valid approval");

  for (const [file, separator, gap] of [
    ["../README.md", ", ", "It was renewed at 23:11 the same day, about two and a half hours after it lapsed"],
    ["../README.zh-TW.md", "、", "同一天 23:11 續核，中間約兩個半小時沒有有效核准"],
  ]) {
    const text = read(file);
    for (const time of ["2026-09-07 20:40", ...expiries]) assert.ok(text.includes(time), `${file} quotes ${time}`);
    assert.ok(text.includes(gap), `${file} states the gap before the renewal`);
    assert.ok(text.includes(gates.join(separator)), `${file} lists the recorded gates ${gates}`);
    for (const gone of ["G5", "expired on"]) assert.ok(!text.includes(gone), `${file} still contains: ${gone}`);
  }
});

test("other pages share the new verdict", async () => {
  for (const route of ["/risks", "/run-records"]) {
    const html = await page(route);
    const bar = slice(html, /<section class="decision-bar-shell(?:\s+[^"]*)?"[\s\S]*?<\/section>/, `${route} decision bar`);
    assert.ok(bar.includes(pair("Both projects are currently on hold because their approvals expired.", "兩個專案皆因核准過期目前暫緩。")), route);
    assert.ok(!bar.includes('class="decision-timeline"'), `${route} keeps the compact bar`);
  }
});

test("archived records no longer promise a retest", (t) => {
  const result = spawnSync("git", ["grep", "-nIE", "revamp|launch date|改版上線|上線日", "--", "app", "lib", "data"], { cwd: projectRoot, encoding: "utf8" });
  if (result.status !== 0 && result.status !== 1) return t.skip("git grep is unavailable here (not a git work tree)");
  assert.equal(result.status, 1, `retest wording still present:\n${result.stdout}`);
});

test("published JUnit files carry no machine name", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  for (const name of ["deterministic", "live"]) {
    const xml = read(`../test-records/releases/2026-09-07/cex/raw/${name}.xml`);
    assert.deepEqual(xml.match(/hostname="[^"]*"/g), ['hostname="redacted"'], `${name}.xml hostname`);
  }
  const note = read("../test-records/releases/2026-09-07/cex/verification.md");
  assert.match(note, /## Redaction, 2026-12-28/);
  assert.match(note, /hostname/);
});

test("filters sit in the board heading row so the table header reaches the first screen", async () => {
  const { readFileSync } = await import("node:fs");
  const html = await page("/");
  const header = slice(html, /<div class="lt-board-header">[\s\S]*?<p class="lt-scroll-hint">/, "board header");
  const marks = ['class="lt-board-title"', 'class="lt-board-tools"', 'class="lt-filter-pills"', 'class="lt-board-legend"'].map((mark) => header.indexOf(mark));
  assert.ok(marks.every((index) => index >= 0), `board header is missing a part: ${marks}`);
  assert.deepEqual(marks, [...marks].sort((a, b) => a - b), "title, then filters and legend");
  assert.equal(count(html, 'class="lt-filter-pills"'), 1, "one filter group in the page");
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.ct-shell \{[^}]*padding-top: 1\.25rem;/, "top gap is 20px");
});

test("each board row keeps its risk line folded under the area name", async () => {
  const html = await page("/");
  const board = slice(html, /<table class="lt-bach-table">[\s\S]*?<\/table>/, "board table");
  const rows = board.match(/<details class="lt-area"[^>]*>\s*<summary class="lt-area-name">[\s\S]*?<\/summary>\s*<div class="lt-area-risk">[\s\S]*?<\/details>/g) ?? [];
  assert.equal(rows.length, 6, "one folded risk line per row");
  for (const row of rows) assert.doesNotMatch(row.slice(0, row.indexOf(">")), /\bopen\b/, "folded by default");
  assert.equal(count(board, 'class="lt-area-risk"'), 6, "no risk line outside the fold");
});

test("no tracked file names the machine, and local paths stay where the approval needs them", async (t) => {
  const { readFileSync } = await import("node:fs");
  const { createHash } = await import("node:crypto");
  const listed = spawnSync("git", ["ls-files", "-z"], { cwd: projectRoot, encoding: "utf8" });
  // An export unpacked inside another repository lists nothing here.
  if (listed.status !== 0 || !listed.stdout) return t.skip("not running from this repository's work tree");
  // The machine name is kept only as a hash so this file does not publish it again.
  const machine = "ebdde930e3451c7e1b0c2f87f989aafc2b50e8ceb38cfbcebd04c3a1ad63a407";
  const drivePath = "D:" + "/Codex";
  const named = [], withPath = [];
  for (const file of listed.stdout.split("\0").filter(Boolean)) {
    if (/\.(png|jpe?g|gif|ico|woff2?|ttf|pdf|zip)$/i.test(file)) continue;
    let text;
    try { text = readFileSync(new URL("../" + file, import.meta.url), "utf8"); } catch { continue; }
    if ((text.match(/[A-Za-z0-9][A-Za-z0-9_-]{4,40}/g) ?? []).some((word) => createHash("sha256").update(word).digest("hex") === machine)) named.push(file);
    if (text.includes(drivePath)) withPath.push(file);
  }
  assert.deepEqual(named, [], "files that still contain the machine name");
  assert.deepEqual(withPath.sort(), [
    "data/release-records.json",
    "test-records/releases/2026-09-07/cex/artifacts/RUN-20260907-cex-deterministic-1.json",
    "test-records/releases/2026-09-07/cex/artifacts/RUN-20260907-cex-live-1.json",
    "tests/rendered-html.test.mjs",
  ], "the local output path is allowed only in the sealed run records and the test that keeps it off the page");
});

test("the redaction note names a commit that reproduces the recorded hashes", async (t) => {
  const { readFileSync } = await import("node:fs");
  const { createHash } = await import("node:crypto");
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const git = (...args) => spawnSync("git", args, { cwd: projectRoot });
  const note = read("../test-records/releases/2026-09-07/cex/verification.md");
  assert.doesNotMatch(note, /not published/, "the unredacted files are still in public history");
  const commit = note.match(/reproduced from commit `([0-9a-f]{7,40})`/)?.[1];
  assert.ok(commit, "the note names a commit");

  // Skip only when the history cannot be here. A wrong commit in the note must fail.
  if (git("ls-files", "--error-unmatch", "tests/first-screen.test.mjs").status !== 0) return t.skip("not running from this repository's work tree");
  if (git("rev-parse", "--is-shallow-repository").stdout.toString().trim() === "true") return t.skip("shallow clone: the commit cannot be read");
  for (const name of ["deterministic", "live"]) {
    const shown = git("show", commit + ":test-records/releases/2026-09-07/cex/raw/" + name + ".xml");
    assert.equal(shown.status, 0, name + ".xml can be read at " + commit);
    const recorded = JSON.parse(read("../test-records/releases/2026-09-07/cex/artifacts/RUN-20260907-cex-" + name + "-1.json")).rawJUnitSha256;
    assert.equal(createHash("sha256").update(shown.stdout).digest("hex"), recorded, name + ".xml at " + commit);
  }
});

test("CI fetches the full history that the redaction check reads", async () => {
  const { readFileSync } = await import("node:fs");
  const workflow = readFileSync(new URL("../.github/workflows/tests.yml", import.meta.url), "utf8");
  assert.match(workflow, /uses: actions\/checkout@\S+\r?\n\s+with:\r?\n\s+fetch-depth: 0\b/);
});

test("pages call the JUnit digests recorded, not verified", async () => {
  const { readFileSync } = await import("node:fs");
  const html = await page("/run-records");
  assert.ok(html.includes(pair("Original JUnit Digests + 40 Canonical Cases (35 auto + 5 live) · Local Paths Stripped", "原始 JUnit 雜湊 ＋ 40 項標準案例（35 自動化＋5 Live）· 已移除本機路徑")), "page header calls the digests original");
  assert.equal(count(html, pair("The copy of this JUnit file in the repository has its hostname redacted, so it hashes differently. This digest is for the file as written.", "repo 裡這份 JUnit 檔的 hostname 已遮蔽，雜湊會不同。這裡列的是原檔的雜湊。")), 2, "both 7 September runs carry the redaction note");

  const source = readFileSync(new URL("../app/_dashboard.tsx", import.meta.url), "utf8");
  for (const gone of ["Digest Verification", "雜湊驗證", "SHA-256 Match", "Commit Truth Sync"]) assert.ok(!source.includes(gone), `dashboard source still contains: ${gone}`);
});

test("both READMEs separate what the dashboard shows from what the repository holds", async () => {
  const { existsSync, readFileSync } = await import("node:fs");
  const record = "test-records/releases/2026-09-07/cex/verification.md";
  assert.ok(existsSync(new URL("../" + record, import.meta.url)), "the linked record exists");
  for (const [file, shows, holds, gone] of [
    ["../README.md", "The public dashboard does not show raw logs", "a local output path in the commands recorded for those runs", "The public surface does not include"],
    ["../README.zh-TW.md", "公開儀表板不顯示 raw logs", "那兩次執行記錄的指令裡也留著本機輸出路徑", "公開表面不包含"],
  ]) {
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    for (const wanted of [shows, holds, `](${record})`]) assert.ok(text.includes(wanted), `${file} missing: ${wanted}`);
    assert.ok(!text.includes(gone), `${file} still contains: ${gone}`);
  }
});

// Plan batch A, items A.4, A.6, A.7 and A.9.
const mainOf = (html) => slice(html, /<main\b[\s\S]*<\/main>/, "main");

test("codes are explained where each page first shows them", async () => {
  const home = mainOf(await page("/"));
  assert.ok(home.includes(pair("Checks on public market data from a crypto exchange (CEX)", "加密貨幣交易所（CEX）公開行情的檢查工具")), "CEX");
  assert.ok(home.includes(pair("Exit criteria (EC)", "結束條件（EC）")), "EC on the homepage");
  assert.ok(home.includes(pair("No open high risk or S1 (most severe) defect", "沒有未解決的高風險或 S1（最嚴重）缺陷")), "S1 on the homepage");
  assert.ok(home.includes("Tested versions (commit SHA): fc1e060 & 643b017"), "SHA");

  const exit = mainOf(await page("/exit-criteria"));
  assert.ok(exit.includes(pair("The same four criteria for every repository, EC-1 to EC-4", "每個 repo 都是同一組四項結束條件，編號 EC-1 到 EC-4")), "EC on the exit criteria page");

  const risks = mainOf(await page("/risks"));
  assert.ok(risks.includes("case priority (P0–P2, P0 is highest) and defect severity (S1–S4, S1 is most severe)"), "P0 and S1 on the risks page");
  assert.ok(risks.includes(pair("Related exit criterion (EC)", "相關結束條件（EC）")), "EC on the risks page");

  const runs = mainOf(await page("/run-records"));
  assert.ok(runs.includes(pair("Case priority (P0 is highest)", "案例優先序（P0 最高）")), "P0 on the test runs page");
  assert.ok(runs.includes(pair("Repository and tested version (commit SHA)", "受測專案與版本（commit SHA）")), "SHA on the test runs page");

  const drill = mainOf(await page("/run-records/fail-demo"));
  assert.ok(drill.includes("simulated S1 (most severe) defect DEF-MDQ-004"), "S1 on the failure drill page");
});

test("page headings match the names in the navigation", async () => {
  for (const [path, en, zh] of [
    ["/exit-criteria", "Exit criteria", "結束條件"],
    ["/risks", "Risks", "風險"],
    ["/run-records", "Test runs", "執行紀錄"],
    ["/run-records/fail-demo", "Failure drill", "失敗演練"],
    ["/templates", "QA templates", "QA 範本"],
  ]) {
    const h1 = slice(await page(path), /<h1\b[\s\S]*?<\/h1>/, `h1 of ${path}`);
    assert.ok(h1.includes(pair(en, zh)), `${path}: ${h1}`);
  }
});

test("internal wording and the flagged English phrases are gone", async () => {
  const gone = [
    "定案清單", "流程正本", "九份閱讀版", "閱讀版", "process source", "reading cop", "for now.", "Compared with last time",
    "Honest Boundar", "誠實揭露", "TELEMETRY MATRIX", "TEST CASE WORKBENCH", "Chinese gate wording", "to be confirmed", "To be confirmed",
    "Postponed", "is no longer in the future", "meta refresh", "Release line from the four columns", "Chromium RWD", "EN/ZH &amp; RWD", "EN/ZH & RWD",
  ];
  for (const path of ["/", "/exit-criteria", "/risks", "/run-records", "/run-records/fail-demo", "/history", "/templates"]) {
    const main = mainOf(await page(path));
    for (const text of gone) assert.ok(!main.includes(text), `${path} still says: ${text}`);
  }
});

test("exit criteria page says how long approvals ran and that the process is oversized on purpose", async () => {
  const main = mainOf(await page("/exit-criteria"));
  // The records name the approver and the dates. They give no reason for the length, so the page must not invent one.
  assert.ok(main.includes("The records give the dates but not the reason for these lengths."));
  assert.ok(main.includes("紀錄只寫了日期，沒有寫為什麼是這個長度。"));
  assert.ok(main.includes("On a real project I would scale it to the risk."));
  assert.ok(main.includes("真實專案會依風險縮放。"));
  assert.ok(main.includes("The approval expired on 2026-09-08 23:59 (Taipei time)"));
  assert.ok(!/UNRESOLVED_S1/.test(main));

  const { default: records } = await import("../data/release-records.json", { with: { type: "json" } });
  const days = (record) => (Date.parse(record.expiresAt) - Date.parse(record.decidedAt)) / 86_400_000;
  assert.equal(Math.round(days(records.find((r) => r.repository === "cex-market-data-quality-lab"))), 1);
  assert.equal(Math.round(days(records.find((r) => r.repository === "sanyoii.github.io"))), 7);
});

// Plan batch B: one board, no failure preview, no hidden copies of old screens.
test("the homepage has one board, and the failure card links to the drill", async () => {
  const { readFileSync } = await import("node:fs");
  const html = await page("/");
  assert.ok(!html.includes("lt-mode-tabs"), "no view switch");
  const card = slice(html, /<div class="lt-repo-card lt-hold-card">[\s\S]*?<\/aside>/, "failure card");
  assert.match(card, /<a class="lt-hold-preview-btn" href="[^"]*\/run-records\/fail-demo\/?">/, "the card opens the failure drill");
  assert.ok(!card.includes("<button"), "the card no longer changes the board");
  assert.match(html, /href="[^"]*\/templates\/?"[^>]*>\s*<strong>00–08<\/strong>/, "the 00–08 shortcut opens the templates page");
  assert.match(html, /<section class="decision-dashboard" aria-labelledby="board-title">/, "the board section is named");
  assert.match(html, /<h2 class="lt-board-title" id="board-title">/, "by its visible heading");

  const source = readFileSync(new URL("../app/_dashboard.tsx", import.meta.url), "utf8");
  for (const gone of ["hold-preview\"", "Preview a failure", "預覽失敗情況", "Failure preview", "ct-control-strip", "ct-trace-board", "Evidence and traceability", "證據與追溯", "unaccepted S2", "00–08 Linked"]) {
    assert.ok(!html.includes(gone), `homepage still contains: ${gone}`);
    assert.ok(!source.includes(gone), `dashboard source still contains: ${gone}`);
  }
});

test("no page carries a hidden copy of an old screen", async () => {
  const { readFileSync } = await import("node:fs");
  for (const path of ["/", "/run-records", "/run-records/fail-demo"]) {
    const html = await page(path);
    for (const gone of ["ct-legacy-ssr-contract", "ct-sr-compat"]) assert.ok(!html.includes(gone), `${path} still contains: ${gone}`);
  }
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  for (const gone of [".ct-legacy-ssr-contract", ".ct-sr-compat", ".ct-scenario", ".ct-s-tab", ".ct-kpi", ".ct-hold-sim", ".ct-oos-", ".lt-mode-tabs", ".lt-preview-banner"]) assert.ok(!css.includes(gone), `stylesheet still contains: ${gone}`);
});

test("the failure drill labels its log as simulated", async () => {
  const main = mainOf(await page("/run-records/fail-demo"));
  assert.ok(main.includes("DEMO-RUN-FAIL-001 · synthetic excerpt"), "log source");
  assert.ok(main.includes("Simulated execution output"), "log heading");
  assert.ok(main.includes(pair("This log was written for the drill. It shows only the lines that explain the failure.", "這份 log 是為演練寫的，只列出說明失敗原因的幾行。")), "log note");
  assert.doesNotMatch(main, /sanitized (?:excerpt|execution|pytest)/i, "nothing suggests a real log was cleaned up");
  assert.ok(!main.includes("(0.83s)"), "no duration in the summary card");
});

test("test runs page lists the gates each snapshot recorded at approval", async () => {
  const { readFileSync } = await import("node:fs");
  const html = mainOf(await page("/run-records"));
  const zh = { G1: "自動化測試範圍已接受", G3: "必要的自動化測試全過", G6: "負責人自我審查已記錄（不是獨立審查）" };
  const repositories = JSON.parse(readFileSync(new URL("../data/decision-index.json", import.meta.url), "utf8")).repositories;
  const lists = html.match(/<ul class="recorded-gates">[\s\S]*?<\/ul>/g) ?? [];
  assert.equal(lists.length, repositories.length, "one list per project");
  for (const { snapshot } of repositories) {
    const card = html.slice(html.indexOf(`SHA ${snapshot.repository.fullSha.slice(0, 12)}`));
    const list = slice(card, /<ul class="recorded-gates">[\s\S]*?<\/ul>/, snapshot.repository.name);
    assert.deepEqual([...list.matchAll(/<code>(G\d)<\/code>/g)].map((m) => m[1]), snapshot.gates.map((gate) => gate.id));
    for (const gate of snapshot.gates) {
      assert.equal(gate.state, "complete", `${gate.id} is shown as done`);
      const en = gate.id === "G6" ? `${gate.title} (not an independent review)` : gate.title;
      assert.ok(list.includes(pair(en, zh[gate.id])), `gate copy: ${gate.id}`);
    }
  }
});

test("failure drill names the three cases of the simulated run", async () => {
  const html = mainOf(await page("/run-records/fail-demo"));
  assert.ok(html.includes(pair("Cases in this simulated run: 1 failed, 2 passed", "這次模擬執行的案例：1 個失敗、2 個通過")), "list heading");
  for (const [id, en, zh, state] of [
    ["TC-MDQ-016", "Accept updates that arrive in sequence", "接受依序到達的更新", "Pass"],
    ["TC-MDQ-017", "Reject updates with an old sequence number", "拒絕舊序號的更新", "Fail"],
    ["TC-MDQ-018", "Restore the latest snapshot after reconnecting", "斷線重連後恢復最新快照", "Pass"],
  ]) {
    const row = slice(html, new RegExp(`<article class="fail-case-row"[^>]*>(?:(?!</article>)[\\s\\S])*${id}[\\s\\S]*?</article>`), id);
    assert.ok(row.includes(pair(en, zh)), `${id} title`);
    assert.match(row, new RegExp(`data-state="${state}"`), `${id} result`);
  }
  assert.doesNotMatch(html, /0\.18s|0\.21s|0\.44s/, "no made-up durations");
  // A command that selects one test cannot produce a log with three results.
  const command = html.match(/<code>(python -m pytest [^<]*)<\/code>/)?.[1];
  assert.ok(command, "log command");
  assert.doesNotMatch(command, /::/, "the command runs the whole file, not one test");
  assert.match(html, /1 failed, 2 passed in/, "log total matches the three cases");
});

// Plan item 1.4: the cards beside the board read the same decision as the bar above them.
test("homepage project cards show the same status as the decision bar", async () => {
  const html = await page("/");
  const bar = slice(html, /<table class="decision-timeline"[\s\S]*?<\/table>/, "decision bar table");
  const lamp = /<span class="status-lamp status-lamp--\w+"[\s\S]*?data-en="([^"]+)" data-zh="([^"]+)"/;
  for (const name of ["cex-market-data-quality-lab", "sanyoii.github.io"]) {
    const row = slice(bar, new RegExp(`<span class="decision-bar-repo">${name}</span>[\\s\\S]*?</tr>`), `${name} row`);
    const head = slice(html, new RegExp(`<strong class="lt-rc-title">${name}</strong>[\\s\\S]*?</div>`), `${name} card`);
    assert.ok(head.match(lamp), `${name}: the card has a status lamp`);
    assert.deepEqual(head.match(lamp).slice(1), row.match(lamp).slice(1), name);
  }
});

// Plan item 1.10: every part of the drill has to tell the same story.
test("the failure drill does not contradict itself", async () => {
  const { replayDecision } = await import("../lib/replay-policy.mjs");
  const main = mainOf(await page("/run-records/fail-demo"));

  const badges = [...main.matchAll(/<button[^>]*class="ct-replay-btn[\s\S]*?<code class="ct-badge-hold">([^<]+)<\/code>/g)].map((m) => m[1]);
  assert.deepEqual(badges, ["failed", "fix-proposed", "rerun-passed"].map((stage) => replayDecision(stage).decision.toUpperCase()));
  const replay = (await import("node:fs")).readFileSync(new URL("../app/run-records/fail-demo/_decision-replay.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(replay, /badge:\s*"/, "step badges come from the replay rules");

  // While the required case is failing the decision is No-Go. Hold starts at step 2.
  const verdict = slice(main, /<article class="ct-stage-col ct-verdict-hold-col">[\s\S]*?<\/article>/, "stage 04");
  assert.ok(verdict.includes(pair("Release decision: No-Go", "發布決定：No-Go")));
  assert.doesNotMatch(verdict, />[^<]*\bhold\b/i, "stage 04 names one decision");

  // One run is on the page, so the page may claim one failure.
  assert.doesNotMatch(main, /3\s*\/\s*3|3 of 3/);
  assert.equal(count(main, pair("1 run recorded, and it failed", "只記錄 1 次執行，結果 Fail")), 2);

  for (const [suite] of main.matchAll(/[\w/]*test_order_book\.py/g)) assert.equal(suite, "tests/test_order_book.py");
  assert.doesNotMatch(main, /帳本金額|overwrote amounts|Stale amounts/, "the defect is about prices, as in the risk table");
});
