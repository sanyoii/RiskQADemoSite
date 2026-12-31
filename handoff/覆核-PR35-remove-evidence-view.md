# 覆核紀錄：PR #35 `refactor(home): 刪除證據檢視，兩項獨有內容搬到原本的頁面`

- **標的**：`sanyoii/RiskQADemoSite` PR #35（`feat/remove-evidence-view` → `main`）
- **受覆核 commit**：`6adcb8e79bf6e77e76ee06ed9e3bdb45269b415b`
- **覆核日期**：`2026-12-31`（台灣時間 `2027-01-01`）
- **覆核方式**：**AI 獨立唯讀子代理覆核（帶 `[STAGE:review]`，非真人獨立重現或真人驗收）**
- **對應 CI 驗證**：`Tests` workflow Run `53002568141`（`headSha` 吻合 `6adcb8e79bf6e77e76ee06ed9e3bdb45269b415b`，全數 `success`）
- **最終處置**：經使用者確認後合併 PR #35

## 主責逐項採用／駁回理由

| 編號 | 嚴重度 | 項目摘要 | 處置 | 主責理由 |
|---|---|---|---|---|
| `R1` | Medium | 失敗演練頁合成路徑 `tests/test_order_book.py` 與真實 CEX 檔名（`tests/unit/test_order_book.py`，12 項）撞名且來源標 `sanitized excerpt` | 採用（不擋合併，留待後續微調） | 採納覆核者判斷，不將合成路徑硬改為真實路徑 `tests/unit/test_order_book.py` 以免混淆合成與真實紀錄邊界；後續若異動 `fail-demo` 時再將 `sanitized excerpt` 補標為 `synthetic excerpt`。 |
| `R2` | Low | 失敗演練頁總耗時 `0.83s` 殘留於 L115／L244 | 採用（延後處理，不擋合併） | L244 屬 pytest 終端格式可保留，L115 後續順手檢視是否移除。 |
| `R3` | Low | `recordedGates` 二元顯示「已完成／未完成」未細分 `blocked`／`unknown` | 駁回立即修改（記錄備查） | 目前兩份 2026-09 核准快照的 6 個關卡皆為 `complete`，現行畫面完全正確；待未來出現非 `complete` 快照時再改三態對照表，避免在無實際案例前過度設計。 |
| `R4` | Low | `app/globals.css` 殘留 5 條空註解／舊區段標題 | 採用（延後處理，不擋合併） | 純可讀性，零樣式影響，併入下一輪 CSS 清理。 |
| `R5` | Low | `.fail-case-row` 在 `<= 48rem` 2 欄 Grid 左下略留白 | 駁回立即修改（記錄備查） | 無橫向溢位且文字不擠壓；待實機手機檢視確認有視覺必要再調。 |
| `R6` | Note | 相依樣式、連結、G1／G3／G6 揭露、深淺色主題、台灣用詞與機密排查無異常 | 確認存查 | 已逐項核對覆核證據，無跨頁回歸或殘留風險。 |

## 獨立覆核者結論原文

完成

## 覆核結論

**建議可合併**（本次覆核為 **AI 獨立唯讀覆核，非真人獨立重現或真人驗收**）。

PR #35 完整移除首頁證據檢視與其專用樣式，未造成跨頁樣式斷裂或語意殘留；兩項獨有資訊（核准當時的 G1／G3／G6 關卡、失敗演練頁 3 個模擬案例清單與指令修正）皆已落位且與 CI 綠燈一致。本輪未發現 `Blocker` 或 `High` 問題；列出 1 項 `Medium` 邊界提醒與 4 項 `Low` 清理／防呆建議，皆不影響合併，可視需要於本 PR 或後續清理處理。

---

## 事實核對摘要

- **PR 識別**：`sanyoii/RiskQADemoSite#35`（`feat/remove-evidence-view` → `main`），標題：`refactor(home): 刪除證據檢視，兩項獨有內容搬到原本的頁面`
- **Commit SHA 核對**：
  - PR #35 最新 `headRefOid`：`6adcb8e79bf6e77e76ee06ed9e3bdb45269b415b`（單一 commit）
  - CI Workflow `Tests` Run `53002568141`（Job `test`, ID `164112161434`）`headSha`：`6adcb8e79bf6e77e76ee06ed9e3bdb45269b415b` — **完全吻合**，狀態 `completed`／`success`
- **修改檔案清單（6 檔，+325 / -1056）**：
  1. `app/_dashboard.tsx`（+211 / -751）
  2. `app/globals.css`（+7 / -264）
  3. `app/run-records/fail-demo/page.tsx`（+17 / -15）
  4. `app/run-records/page.tsx`（+22 / -0）
  5. `tests/first-screen.test.mjs`（+66 / -15）
  6. `tests/rendered-html.test.mjs`（+2 / -11）
- **驗證覆蓋邊界**：
  - **CI 實測已通過（run `53002568141`）**：
    - `python3 -m unittest discover -s tests -p test_static_artifact.py -v`：13/13 OK
    - `npm run validate:archive`：2 repos 通過（`HISTORICAL_ONLY_NOT_RELEASE_APPROVAL`）
    - `npm run test:contract`：**97/97 pass、0 skipped**（CI 有安裝 Chrome，故作者本機略過的那 1 項 Chrome 契約測試在 CI 已實跑通過）
    - `npm run test:playbooks`：12/12 pass ＋ 14 fixtures `VALID`
    - `npm run test:rendered`：`vinext build` ＋ **44/44 pass、0 skipped**（含本次新增 3 項測試）
    - `npm run lint`：`eslint .` 通過
    - `GITHUB_PAGES=true npm run build`：靜態預渲染 11/11 routes（0 skipped）通過
  - **僅 PR 敘述自報、CI 未覆蓋**：`tsc --noEmit`（`.github/workflows/tests.yml` 未單獨跑 TypeScript 型別檢查）、無頭 Edge 1280px／375px 視覺與 console error 檢查
  - **未測項目**：真實手機實機檢視、真人獨立重現、實際點按互動流程（白板切換／篩選／語系切換／深淺色主題切換）

---

## 逐項發現清單

### R1（Medium）失敗演練頁指令已修掉內部矛盾，但路徑與案例數仍為合成假檔，與真實 CEX 測試檔不一致
- **位置**：`app/run-records/fail-demo/page.tsx` L24–27（`cases`）、L94（`Suite Target`）、L229–230（`Command`／`Source`）、L240–244（raw log）
- **證據**：
  - 本 PR 將 L229 指令由 `python -m pytest tests/test_order_book.py::test_rejects_stale_update -q` 改為 `python -m pytest tests/test_order_book.py -q`，已解決「指令只選單一測試函式，log 卻寫 `1 failed, 2 passed`」的內部矛盾，且與 L165–174 的 3 個模擬案例（`TC-MDQ-016`／`017`／`018`）及 L240 `FAILED tests/test_order_book.py::test_rejects_stale_update` 一致。
  - 但對照本庫鎖定的真實 CEX 快照（`test-records/releases/2026-09-07/cex/raw/deterministic.xml`、`artifacts/RUN-20260907-cex-deterministic-1.json`、`sources/docs--test-cases.md`）：
    1. 真實檔案路徑為 `tests/unit/test_order_book.py`（非 `tests/test_order_book.py`）；
    2. 該檔實際有 **12** 項 pytest 檢查（對應 9 個標準案例 `OB-001`–`OB-009`），並非 3 個（`TC-MDQ-016`–`018` 為既有合成編號）；
    3. 真實的過期序號測試函式為 `test_stale_update_is_ignored_without_changing_state`（非 `test_rejects_stale_update`）。
  - 雖頁首與頁尾已多次標明為合成模擬情境，但因為 `test_order_book.py` 與真實檔名撞名，且 L224／L230 寫的是 `Sanitized execution output`／`DEMO-RUN-FAIL-001 · sanitized excerpt`（沿用既有文案），技術讀者若把 L229 指令複製到真實 `cex-market-data-quality-lab` 執行會找不到檔案，且數量對不上。
- **建議處置**：不建議把合成演練硬改成真實路徑 `tests/unit/test_order_book.py`（否則又會與 3 案例／`1 failed, 2 passed` 矛盾，且混淆合成與真實紀錄邊界）；建議保留現狀即可合併，後續可考慮將 L230 補充標註為 `synthetic excerpt`（或備註路徑為示範用合成檔），避免誤當成真實 repo 可直接複製執行的指令。

### R2（Low）失敗演練頁已拿掉單題寫死秒數，但三題加總的合成總耗時 `0.83s` 仍留在兩處
- **位置**：`app/run-records/fail-demo/page.tsx` L115、L244；`tests/first-screen.test.mjs` L702
- **證據**：
  - 本 PR 移除 `cases` 中三筆寫死秒數 `0.18s`、`0.21s`、`0.44s`（`0.18 + 0.21 + 0.44 = 0.83`），並於 `tests/first-screen.test.mjs:702` 檢查不含這三個數字。
  - 其總和 `0.83s` 仍殘留於 L115（`Exit code 1 (0.83s)`，收合區 PART 1）與 L244（`1 failed, 2 passed in 0.83s`，預設展開的 raw log 摘錄）。
- **建議處置**：L244 屬模擬 pytest 終端格式可保留或標為示範值；若目標是徹底去除無實測依據的耗時數字，後續可一併檢視 L115 的 `(0.83s)`。不擋合併。

### R3（Low）執行紀錄頁 `recordedGates` 的狀態顯示將 `blocked` 與 `unknown` 併為「未完成」，且新測試未斷言渲染後的「已完成」文案
- **位置**：`app/run-records/page.tsx` L218–222；`schema/test-status.schema.json`（`$defs.gate.properties.state`）；`tests/first-screen.test.mjs` L682–686
- **證據**：
  - `schema/test-status.schema.json` 定義 `gate.state` 的合法值為 `"complete" | "blocked" | "unknown"`。
  - `app/run-records/page.tsx:220` 以二元判斷 `gate.state === "complete" ? "Done / 已完成" : "Not done / 未完成"` 呈現。目前兩份 2026-09 核准快照的 6 個關卡皆為 `"complete"`，故現行畫面完全正確；但若未來快照出現 `"unknown"` 或 `"blocked"`，會一律顯示成「未完成」，弱化全站區分 `Unknown` 與 `Blocked` 的原則。
  - 另 `tests/first-screen.test.mjs:683` 僅對 JSON 斷言 `assert.equal(gate.state, "complete")`，未順便斷言該 `<li>` HTML 確有輸出 `Done`／`已完成`。
- **建議處置**：不擋合併；後續若有非 `complete` 快照需求，建議以對應表區分 `complete`（`✓ Done / 已完成`）、`blocked`（`× Blocked / 受阻`）、`unknown`（`? Unknown / 待確認`），並補上 HTML 狀態文案斷言。

### R4（Low）`app/globals.css` 殘留 5 條已刪除區塊的空註解／舊區段標題
- **位置**：`app/globals.css` L739、L781、L914、L965、L1284
- **證據**：
  - L739：`/* Control Strip: Scenario Switcher + 4 Telemetry KPIs */`（下方僅剩 `.ct-theme-switch`）
  - L781：`/* Telemetry KPIs */`（空註解）
  - L914：`/* Counterfactual Hold Box inside Column 3 */`（空註解）
  - L965：`/* PART 2: 7x3 Cross-Repo Signal & Coverage Matrix */`（下方 `.ct-matrix-panel` 現僅由 `/run-records` 使用）
  - L1284：`/* Option C Stage-Mapped Deep-Dive Buttons inside Part 1 Traceability Board */`（空註解）
- **建議處置**：純可讀性清理，不影響任何樣式執行，可於後續順手移除。

### R5（Low）`.fail-case-row` 在窄螢幕（`<= 48rem`）的 2 欄 Grid 會留出左下空格
- **位置**：`app/globals.css` L380–381；`app/run-records/fail-demo/page.tsx` L168–172
- **證據**：
  - 每個 `.fail-case-row` 有 3 個子節點（標題 `<div>`、優先序 `<span>`、結果 `.fail-result`）。
  - 在 `<= 48rem` 時設定 `grid-template-columns: minmax(0, 1fr) auto;` 且 `.fail-case-row > .fail-result { grid-column: 2; justify-self: end; }`：標題占第 1 列左欄、優先序占第 1 列右欄、結果（Pass／Fail）落到第 2 列右欄，第 2 列左欄留空。此改法避免了結果被擠到左側且無橫向溢位，但窄螢幕視覺呈 L 形略顯留白。
- **建議處置**：不擋合併；實機手機檢視時若覺得留白偏寬，可將優先序與結果改包或讓標題占滿首列（`grid-column: 1 / -1`）。

### R6（Note）已排查並確認無殘留／符合規格的相依項目
- **跨檔與樣式雙向排查（全庫 79 檔）**：
  - 本 PR 從 `app/globals.css` 刪除的所有 `.ct-*` class 在 `app/` 與 `lib/` 中均為 **0 引用**，未破壞 `/run-records`、`/run-records/fail-demo`、`/history`、`/exit-criteria`、`/risks`、`/templates` 樣式。
  - 本 PR 從 `app/_dashboard.tsx` 移除但保留在 `app/globals.css` 的 `.ct-*` class，逐一確認皆仍被 `/run-records`、`/run-records/fail-demo`、`_records-workbench.tsx` 或 `app/page.tsx` 使用，無新增孤立 CSS 規則。
  - `README.md`、`README.zh-TW.md`、`docs/`、`handoff/` 與其餘頁面均無殘留「證據檢視 / Evidence and traceability / 追溯看板 / Traceability board / 3 views」等失效描述或死連結。
- **白板下方 `00–08` 連結**：`app/_dashboard.tsx:510–512` 改以 `<EvidenceLink className="lt-d-chip" href="/templates">` 輸出，經查 `safeEvidenceUrl("/templates")` 回傳 `true` 且 `siteHref("/templates")` 會在 GitHub Pages 建置時正確帶上 `/test-status/templates/`，亦由 `tests/first-screen.test.mjs:660` 覆蓋。
- **G1／G3／G6 關卡資料一致性與 G6 自審揭露**：
  - 逐一比對 `data/repos/cex-20260907-owner-reviewed.json`、`data/repos/portfolio-20260906-owner-reviewed.json`、`data/decision-index.json`、`test-records/releases/2026-09-07/cex/owner-approval.md` 與 `test-records/releases/2026-09-06/portfolio/owner-approval.md`，兩專案皆記錄 `G1`／`G3`／`G6` 且 `state: "complete"`，`scripts/prepare-decision-data.mjs:36` 已保證 `release-records.json` 與快照 `fullSha` 一致。
  - `app/run-records/page.tsx:27, 214, 220` 在中英文皆明確揭露 G6 為負責人自我審查、非獨立審查（EN：`Owner self-review recorded (not an independent review)`；ZH：`負責人自我審查已記錄（不是獨立審查）`）。
- **深淺色主題相容**：確認 `.fail-case-list` 使用 `--ct-border`／`--panel`，且 `app/globals.css:1178` 已覆寫深色主題的 `.fail-case-row[data-state="Fail"]` 背景（`rgba(244, 63, 94, 0.12)`），不會在深色模式出現刺眼淺粉底。
- **中英文切換、台灣繁體慣用語、禁詞與敏感資訊**：
  - 新增文案與 `aria-label`（含 `data-aria-label-en`／`data-aria-label-zh`）皆符合 `app/_i18n.tsx` 與 `app/_language-toggle.tsx` 切換機制。
  - 全庫 79 檔掃描禁詞 `/複測|出場|示例|台帳/`：僅 `tests/template-contract.test.mjs` 的防呆規則本身出現，所有實作與修改檔 **0 命中**。
  - 修改的 6 檔未混入任何機密、Token、本機絕對路徑或主機名稱（既有 `data/release-records.json` 內的本機指令路徑未受本 PR 異動，且仍經 `sanitizeCommand()` 過濾並由 `tests/rendered-html.test.mjs:271` 守門）。

---

## 未測／限制事項

1. **僅為靜態與 CI 紀錄唯讀覆核**：全程僅透過唯讀 `gh` 指令與 GitHub API 檢視 PR #35 完整 diff、commit `6adcb8e79bf6e77e76ee06ed9e3bdb45269b415b` 全庫檔案內容及 CI run `53002568141` log，未在本機 clone 或另跑 `npm test`／`tsc --noEmit`／瀏覽器實測。
2. **無實機與互動視覺驗證**：未在真實手機、桌面瀏覽器實測深淺色主題、中英文切換動態 DOM 更新、白板／預覽失敗切換與 `.fail-case-row` 375px 視覺排布。
3. **非真人驗收**：本報告屬 **AI 獨立唯讀覆核**，不等同於真人獨立重現、實機視覺確認或正式發版簽核。合併後若要同步更新對外站點，仍須另行將產物部署至 `sanyoii/sanyoii.github.io` 的 `/test-status/`。
