# QA 核心模板

這九份檔案是 QA Decision Desk 的 canonical authoring library。套用到 release 時，把填好的文件複製進該 repository，跟著 release version review；不要直接引用這裡的檔案，避免歷史 evidence 隨模板更新。

## Decision flow

```mermaid
flowchart TD
    LITE["QA-Lite：00–04 併成 1 份 Brief／Design（摘要與設計）"]
    REQ["00 Test Request (範圍／授權／NDA／AI 邊界)"]
    RISK["01 Quality Risk Assessment (風險分級與覆蓋目標)"]
    SPEC["02 Test Spec (測法／判準／停止條件)"]
    G1{"Gate 1：人核准設計與範圍"}
    SCN["03 Test Scenario (正常／失敗／邊界)"]
    CASE["04 Test Case (精簡表／完整單案)"]
    RUN["05 Test Run Record (只能追加)"]
    DEF["06 Defect Report (重現／嚴重度／證據)"]
    SUM["07 Release Quality Summary (四面向與測試判定)"]
    G2{"Gate 2：測試判定 vs 人拍板 Go/No-Go/Hold"}
    STATUS["08 Dashboard Status (唯讀公開投影)"]

    REQ --> RISK --> SPEC --> G1
    G1 -->|"approved"| SCN --> CASE --> RUN
    G1 -->|"changes-required／blocked"| SPEC

    LITE --> RUN

    %% 探索式測試捷徑
    SPEC -->|"探索式捷徑 (Exploratory charter)"| RUN
    SCN -->|"探索式捷徑 (Exploratory charter)"| RUN

    RUN -->|"發現異常／Fail"| DEF
    RUN -->|"彙整所有 Run 與證據"| SUM
    DEF -->|"未解缺陷與處置"| SUM
    SUM --> G2
    SUM --> STATUS

    %% 三條回饋迴圈
    DEF -.->|"修復重測：開新 Run＋回歸，留原 Fail"| RUN
    DEF -.->|"新失效模式：補評風險"| RISK
    DEF -.->|"新失效模式：改規格／判準"| SPEC
    RISK -.->|"Unknown／改版：退回上游"| REQ
    SPEC -.->|"Unknown／改版：退回上游"| REQ
    SCN -.->|"Unknown／改版：退回上游"| SPEC
    SPEC -.->|"規格改版：舊 Run 標 Stale"| RUN
```

- **`Gate 1`（人拍板）**：`02 Test Spec` 寫完後先讓真人核准範圍、判準與風險目標，再往下展開測試。
- **`Gate 2`（人拍板）**：`07` 給的是測試判定（`Ready` / `At Risk` / `Blocked` / `Unknown`），要不要上線（`Go` / `No-Go` / `Hold` / `Unknown`）一律由人類 Decision owner 決定並留紀錄。
- **`QA-Lite` 縮減路徑**：輕量案只出 3 份（`brief/design（摘要與設計）`、`run ledger（執行紀錄）`、`decision（放行決定）`），遇到產品缺陷再補開 `06`。

## Template index

| Canonical Markdown | English example | 繁體中文範例 | QA-Lite 做法 | Suggested repository copy |
|---|---|---|---|---|
| [00 QA Test Request](00-qa-test-request.md) | [English](../../public/qa-templates/qa-test-request.en.html) | [繁體中文](../../public/qa-templates/qa-test-request.html) | 併進 Brief／Design 摘要（其餘欄位當字典） | `docs/quality/<release>/quality-decision-brief.md` |
| [01 Quality Risk Assessment](01-quality-risk-assessment.md) | [English](../../public/qa-templates/quality-risk-assessment.en.html) | [繁體中文](../../public/qa-templates/quality-risk-assessment.html) | 併進 Brief／Design 摘要（其餘欄位當字典） | `docs/quality/<release>/risk-assessment.md` |
| [02 Test Spec](02-test-spec.md) | [English](../../public/qa-templates/test-spec-template.en.html) | [繁體中文](../../public/qa-templates/test-spec-template.html) | 併進 Brief／Design 摘要（其餘欄位當字典） | `docs/quality/<release>/test-spec.md` |
| [03 Test Scenario](03-test-scenario.md) | [English](../../public/qa-templates/test-scenario-template.en.html) | [繁體中文](../../public/qa-templates/test-scenario-template.html) | 併進 Brief／Design 摘要（其餘欄位當字典） | `docs/quality/<release>/coverage-inventory.md` |
| [04 Test Case](04-test-case.md) | [English](../../public/qa-templates/test-case-template.en.html) | [繁體中文](../../public/qa-templates/test-case-template.html) | 併進 Brief／Design 摘要（其餘欄位當字典） | `docs/quality/<release>/test-cases.md` |
| [05 Test Run Record](05-test-run-record.md) | [English](../../public/qa-templates/run-log.en.html) | [繁體中文](../../public/qa-templates/run-log.html) | **必出** | `test-records/<run-id>/run-record.md` |
| [06 Defect Report](06-defect-report.md) | [English](../../public/qa-templates/bug-report-template.en.html) | [繁體中文](../../public/qa-templates/bug-report-template.html) | 有缺陷才開 | `docs/quality/<release>/defect-log.md` |
| [07 Release Quality Summary](07-release-quality-summary.md) | [English](../../public/qa-templates/quality-report.en.html) | [繁體中文](../../public/qa-templates/quality-report.html) | **必出** | `docs/quality/<release>/release-quality-summary.md` |
| [08 Dashboard Status Contract](08-dashboard-status-contract.md) | [English](../../public/qa-templates/dashboard-status-contract.en.html) | [繁體中文](../../public/qa-templates/dashboard-status-contract.html) | 需要公開看板時才投影 | `.test-dashboard/status.json` |

九份模板是 library，不代表每次 release 都要建立九份文件。依 `QA-Lite`、`QA-Standard`、`QA-High-Risk` 與 conditional triggers 決定所需組合；Test Run Record 與 Release Quality Summary 每次 release 都不能省略。

Test Design Decision 直接放在 02 Test Spec，**不新增第十個核心模板**。它保存這條可審查鏈：

```text
Risk → Failure mode → Method → Oracle → Execution evidence → Decision
```

選擇 Method 時同時考慮 risk、規格特徵與 observability／environment constraint。Expected result 優先引用 approved requirement、business rule、API／schema contract 或 reviewed domain decision；只有 current behavior 時標為 characterization evidence，無核准來源時誠實標 `Assumption`，來源衝突或需求未定義時標 `Unknown／needs-clarification`。

## 命名與寫法約定（v0.4.0）

- **版本**：`00`～`08` frontmatter 統一寫 `templateVersion: 0.4.0`。
- **日期**：統一用 `{{date}}`（`YYYY-MM-DD`；時間戳欄位寫 `{{date}}T00:00:00+08:00`）。
- **SHA**：設計階段（`00`、`01`、`02`）用 `candidateSha`；執行與交付（`05`、`06`、`07`、`08`）用 `testedSha`（修復版本另記 `Fixed SHA`；`08` 投影至 JSON `repository.fullSha` 與 `provenance.sourceSha`）。
- **主檔與 `subjectRef`**：`00` 當主檔；`01`～`08` 只在 frontmatter 留 `subjectRef` 與該階段 SHA，不再重複抄寫 Repo 和版號。
- **審批放最底**：`QA intake decision`、`Review`、`Approval`、`Disposition`、`Human decision record`／`Override／waiver` 與公開審查一律放在各自文件最底部，後面不接補充章節。

## Playbook advisory layer

### 填好之後怎麼驗證

QA-Lite 只維護三份 release-specific 記錄：**brief/design（摘要與設計）、run ledger（執行紀錄）、decision（放行決定）**。Requirement、Risk、Design、Case 使用穩定 ID；machine packet 引用這三份，不新增另一套審批基準。

依 [執行契約](../../docs/decision-workflow.md) 填入 `release-evidence.json`，執行 `npm run review:release -- <packet> --design-only` 檢查設計；實際測試 artifact 與人工 review 齊全後，才執行不含 `--design-only` 的 review 和 `npm run gate:release`。Template heading test 只驗模板，不能代替 filled-packet review。

未解決的必要 oracle、缺少 required case、過期 live/manual run、artifact 雜湊不符與已改變的審查 input 都不得變成 Ready。後續 Pass 追加到台帳；使用 `--previous` 核對不能被刪改的先前 attempts/events。

[`Playbooks/QA`](../../Playbooks/QA/README.md) 提供 requirement readiness、coverage analysis、regression selection、test data、API coverage、defect triage 與 RCA 的 reviewable workflow。Playbook 不是第十個核心模板，也不是 evidence source；reviewed findings 仍要落回上表的 release-specific artifacts。

Coverage Analysis 沿用 03 Test Scenario contract，把完整 Requirement／AC → Scenario → Case → Run matrix 寫到 `docs/quality/<release>/coverage-inventory.md`。07 Release Quality Summary 只保留 target vs actual、重要 gaps、residual risk 與 inventory link，不複製完整矩陣。

## Shared rules

- 所有 evidence 都要綁定 repository、release、branch、full SHA（設計用 `candidateSha`、執行與交付用 `testedSha`）、environment、scope、owner 與 timestamps。
- `Fail`、`Blocked`、retry 與後續 `Pass` 全部保留，不能覆寫 chronology。
- Product Test Status 和 Data Status 分開判定。
- `Ready` 需要 human-owned release assessment；測試全綠不會自動產生 Ready。
- 公開前執行 allowlist projection、secret／PII scan、link review 與 post-publish smoke。

## 中英文 HTML 範本與模擬範例

[繁體中文入口](../../public/qa-templates/index.html)／[English entry](../../public/qa-templates/index.en.html)。每種語言都是入口加九份文件，共 20 頁；00～08 與上表一一對應，每份都有可複製的空白欄位、**ShopLite 電商結帳模擬範例**（滿千折百折扣碼 `SAVE100` 與防重複扣款）及對應語言連結。網站導覽指向 `/test-status/templates/` 與 `/test-status/qa-templates/`。檔案可獨立閱讀與列印，沒有編輯、儲存、實測證據或核准功能。

The HTML library provides a complete English and Traditional Chinese reading version of all nine documents, with copyable blank fields and the same synthetic ShopLite checkout teaching example. Markdown remains canonical for authoring. Applied release records retain their versions; HTML is not another ledger or approval system. QA-Lite retains brief/design, run ledger and decision as three records.

九份 Markdown v0.4.0 同步自 `solo-tech-ops` `v0.4.0` 範本結構，並保留原 repo 的 `08` 狀態契約與 `Playbooks/QA/playbook-contract.md` 連結。教學範例與主站作品集（`cex-market-data-quality-lab`、`sanyoii.github.io` 歷史紀錄與 `/run-records/fail-demo/`）各自獨立，互不改寫。維護方式見 [產生器說明](samples/README.md)。
