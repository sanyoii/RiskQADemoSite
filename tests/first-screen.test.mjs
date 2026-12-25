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
  assert.ok(cex.includes(pair("Checks on public crypto-exchange market data", "交易所公開行情的檢查工具")));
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
    "Every unmet exit criterion is caused by the expired approval. The traceability matrix was not checked line by line, so it is marked to be confirmed.",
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
  assert.ok(!bar.includes("not approved for release for now"), "legend row is replaced on the homepage");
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

  assert.ok(!html.includes("Not met 6, to be confirmed 2, met 0"), "the raw unmet count no longer leads the brief");
});

// Status board: moved up to sit right under the evidence links, dated, and reworded (approved 2026-12-25).
// Board-view copy the server renders: [English, Chinese]. Unchanged labels (effort, a few chips) are not listed.
const BOARD_COPY = [
  // view switch and project filter
  ["View", "檢視"],
  ["Board", "白板"],
  ["Evidence and traceability", "證據與追溯"],
  ["Preview a failure", "預覽失敗情況"],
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
  ["Failure preview", "失敗預覽"],
  ["What happens when a required case fails?", "必要案例失敗時會怎樣？"],
  ["About this example (TC-MDQ-017)", "這個例子的說明（TC-MDQ-017）"],
  [
    "TC-MDQ-017 is a simulated case from the failure drill. It checks that an older update (sequence 103) cannot overwrite a newer one (sequence 104). The button below shows the board as it would look if it failed.",
    "TC-MDQ-017 是失敗演練用的模擬案例，檢查舊的更新（序號 103）不能蓋掉新的（序號 104）。按下面的按鈕，可以看它失敗時白板會變成什麼樣子。",
  ],
  ["Show the failed case on the board", "在白板上看失敗時的樣子"],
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
    "Price-level updates, ignoring stale updates, reporting sequence gaps, and syncing a snapshot with buffered updates all passed.",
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
  ["Portfolio · Bilingual & Chromium RWD", "作品集 · 雙語內容與 Chromium RWD"],
  ["RISK-I18N · EN/ZH parity and desktop/mobile viewports", "RISK-I18N · 中英文內容一致，桌機與手機版面"],
  ["◌ Safari not tested", "◌ Safari 未測"],
  [
    "Static HTML checks and Playwright browser checks passed. The first run, which the local environment blocked, is kept on record.",
    "靜態結構檢查與 Playwright 瀏覽器檢查全數通過。第一次執行被本機環境擋下（Blocked），紀錄保留。",
  ],
  ["Both projects · Claims match the evidence", "兩個專案 · 文件寫的和證據對得上"],
  ["RISK-DOC · Public claims stay inside the tested scope", "RISK-DOC · 公開的說法不超出測過的範圍"],
  ["✓ Digest check", "✓ 雜湊核對"],
  [
    "Every published number is tied to a Git commit and the SHA-256 digest of a JUnit report. No coverage percentage is claimed.",
    "公開的每個數字都對得到 Git commit 和 JUnit 報告的 SHA-256 雜湊。沒有宣稱覆蓋率百分比。",
  ],
  ["Not tested · API-key orders / load / Safari", "未測 · 需要 API 金鑰的下單／高流量壓力測試／Safari"],
  ["Out of scope", "不在測試範圍內"],
  ["None", "無"],
  ["Not tested. Risk here is unknown.", "未測，這部分的風險未知。"],
  [
    "Orders with real funds and production load tests were left out on purpose. A pass in the other rows says nothing about these areas.",
    "真實資金下單和正式環境壓力測試是刻意不測的。其他列通過，不代表這幾項沒有風險。",
  ],
  // evidence shortcuts under the table
  ["More evidence", "更多證據"],
  ["canonical cases (34 automated, 5 live, 2 manual)", "個標準案例（34 自動、5 即時、2 人工）"],
  ["JUnit report digests (SHA-256)", "份 JUnit 報告的 SHA-256 雜湊"],
  ["Traceability board", "追溯看板"],
  ["Decision rules", "判定規則"],
];

// Shown only while the failure preview is on, so the server never renders them; checked in the source.
const BOARD_PREVIEW_COPY = [
  ["Failure preview (simulated)", "失敗預覽（模擬）"],
  [
    "DEF-MDQ-004 is a simulated S1 defect. In TC-MDQ-017, sequence 103 overwrote the newer sequence 104. A confirmed failure with an S1 defect blocks the release.",
    "DEF-MDQ-004 是模擬的 S1 缺陷。TC-MDQ-017 裡，舊序號 103 蓋掉了較新的 104。案例確認失敗且缺陷是 S1 時，發布會被擋下。",
  ],
  ["Failure preview · DEF-MDQ-004", "失敗預覽 · DEF-MDQ-004"],
  ["Back to the recorded results", "回到實際紀錄"],
  ["× Case failed", "× 案例失敗"],
  ["× Failed", "× 失敗"],
  ["▲ On hold", "▲ 暫緩"],
  [
    "DEF-MDQ-004 (simulated). TC-MDQ-017 failed because sequence 103 overwrote the newer sequence 104. The release is blocked.",
    "DEF-MDQ-004（模擬）。TC-MDQ-017 失敗，舊序號 103 蓋掉了較新的 104，發布被擋下。",
  ],
  [
    "A later pass is a new run. It does not erase this failure, and it does not approve the release by itself.",
    "之後就算通過，也是另一次新的執行，不會抹掉這次失敗，也不等於核准發布。",
  ],
  ["Failure log ↗", "失敗紀錄 ↗"],
  ["× Blocked (simulated)", "× 不可發布（模擬）"],
  ["Show all projects", "顯示全部專案"],
];

test("status board sits right under the evidence links, dated and in plain words", async () => {
  const html = await page("/");

  const order = ['class="home-evidence-links"', '<section class="decision-dashboard"', 'id="home-brief"'].map((mark) => html.indexOf(mark));
  assert.ok(order.every((index) => index >= 0), `missing landmark: ${order}`);
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "evidence links, then the board, then the brief");

  // Board view only: from the view switch to the start of the (visually hidden) evidence view.
  const start = html.indexOf('class="lt-mode-bar"');
  const end = html.indexOf('class="ct-control-strip"');
  assert.ok(start >= 0 && end > start, "board view not found");
  const board = html.slice(start, end);

  for (const [en, zh] of BOARD_COPY) assert.ok(board.includes(pair(en, zh)), `board copy missing: ${en}`);

  assert.match(board, /<h2 class="lt-board-title">\s*<span data-en="Test status board"/, "board heading");
  assert.equal(count(board, pair("Show this project only", "只看這個專案")), 2, "one filter trigger per project card");
  assert.equal(count(board, pair("Good", "良好")), 4, "four areas rated Good");
  assert.ok(count(board, pair("Limited", "受限")) >= 2, "legend entry and the live-feed rating");
  assert.ok(count(board, pair("Not tested", "未測")) >= 2, "legend entry and the excluded row");
  assert.equal(count(board, "<tr"), 7, "heading row plus six areas");
  assert.equal((board.match(/<button[^>]*class="lt-rc-filter-trigger"[^>]*aria-pressed="false"/g) ?? []).length, 2, "project filter triggers expose their toggle state");
  assert.ok(html.includes(pair("Skip to the test status board", "跳到測試狀態白板")), "skip link names the board it lands on");
  assert.ok(board.includes("cex-market-data-quality-lab"), "project card uses the full repository name");
  assert.ok(!/cex-market-data-lab/.test(board), "shortened repository name is gone");

  for (const gone of [
    "vanity", "虛榮", "Honest", "honestly", "誠實", "冒充", "Progressive Disclosure", "PROGRESSIVE DISCLOSURE", "漸進式揭露",
    "Good 良好", "Warning 受限", "Warning (Bounded)", "SUBJECT 0", "FAIL-CLOSED", "fake alarms", "假警報", "深潛", "白話里程碑",
    "右側", "30s", "30-second", "Zero-Risk", "零風險", "CLICK TO FILTER", "5-Column", "五欄",
    "heartbeat", "reconnect", "重連", "sanitized", "去識別化", "rivate", "私密", "for this round", "這一輪", "沒有測", "底層", "12 cases", "23 cases",
    "——", " — ", "！", "📋", "🔬", "👁️", "🛑", "⚡", "🚫",
  ]) assert.ok(!board.includes(gone), `board view still contains: ${gone}`);

  const { readFileSync } = await import("node:fs");
  const source = readFileSync(new URL("../app/_dashboard.tsx", import.meta.url), "utf8");
  for (const [en, zh] of BOARD_PREVIEW_COPY) {
    assert.ok(source.includes(en), `preview copy missing in source: ${en}`);
    assert.ok(source.includes(zh), `preview copy missing in source: ${zh}`);
  }
  for (const gone of ['"× HOLD"', "HOLD PREVIEW", "轉紅燈攔截", "BLOCKER DEF-MDQ-004", "Release gate locked", "Bad 阻擋", "Bad (Blocked)", "Hold · not a Go", "Hold · 不是 Go", "右側白板", "右側五欄"]) {
    assert.ok(!source.includes(gone), `dashboard source still contains: ${gone}`);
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
