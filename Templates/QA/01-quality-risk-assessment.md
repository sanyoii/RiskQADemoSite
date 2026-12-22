---
type: quality-risk-assessment
templateVersion: 0.4.0
status: draft
assessmentId:
subjectRef:
candidateSha:
qaOwner:
reviewer:
reviewedAt: # {{date}}
publicDisclosure: internal
tags:
  - qa
  - risk-assessment
---

# Quality Risk Assessment

> 先決定 Product Area 的風險與 target coverage，再安排測試。Unknown 保持 Unknown，不能自行填成 Low。

## Subject

> Repo、版本號、SHA 見 `00` 與 frontmatter，這邊不重抄。

| Field | Value |
|---|---|
| Subject ref | （對應 `00` `requestId` 或 `case.json`） |
| Risk tier | `QA-Lite` / `QA-Standard` / `QA-High-Risk` / `Unknown` |

## Scoring guide

- Impact：失敗造成的使用者、業務、資料或營運後果。
- Likelihood／uncertainty：發生可能性與目前未知程度。
- Detectability：發布前或發布後能否及時發現。
- Recoverability：能否安全、快速復原。

### Coverage target 定義

| Coverage target | 測試深度 | 什麼時候用／最低要求 |
|---|---|---|
| `0` | 不測 | 明確排除或不變動區塊，寫清楚理由跟誰同意的 |
| `1` | Smoke test | 低風險區，確認主流程跑得動、設定沒錯就好 |
| `1+` | 主流程＋常見錯誤 | 低到中風險，補空值、權限不足、常見錯誤處理 |
| `2` | 正常＋異常＋邊界 | 中高風險，正反路徑、邊界值、狀態切換都要測到 |
| `2+` | 完整測試＋跨層回歸 | 改動面大或高風險，多加 API／資料核對跟回歸 |
| `3` | 最高規格 | 金流、點數、資料安全、核心主流程；全邊界＋狀態組合，留原始證據，並找人獨立覆核 |

## Risk register

### Risk scoring and response

| Risk ID | Product Area | Risk／Failure mode | Affected | Impact／Likelihood／Detect／Recover | Target coverage | Test response | Owner |
|---|---|---|---|---|---|---|---|
| RISK-001 | | | | | `0` / `1` / `1+` / `2` / `2+` / `3` | | |

### Residual risk and acceptance

> 只填有殘餘風險或需風險接受簽核的項目。

| Risk ID | Existing control＋evidence | Residual risk | Acceptance owner | Review date | Notes |
|---|---|---|---|---|---|
| RISK-001 | | | | | |

## Unknowns and assumptions

| ID | Type | Statement | Effect on decision | Owner | Due date | Disposition |
|---|---|---|---|---|---|---|
| UA-001 | `unknown` / `assumption` | | | | | |

## Conditional template triggers

| Trigger | Applies | Required template | Owner | Link |
|---|---|---|---|---|
| Complex or sensitive test data | `yes` / `no` / `unknown` | Test Data Sheet | | |
| Cross-service or permission dependency | `yes` / `no` / `unknown` | Environment Readiness | | |
| Security／privacy exposure | `yes` / `no` / `unknown` | Security／Privacy Checklist | | |
| Accessibility／compatibility scope | `yes` / `no` / `unknown` | Accessibility／Compatibility Matrix | | |
| Migration／production behavior change | `yes` / `no` / `unknown` | Migration or Production Validation Plan | | |

## Change and traceability review

| Requirement ID／version | Risk ID | Scenario ID／version | Case ID／version | Run／Defect links | Gap／owner／resolution |
|---|---|---|---|---|---|
| | | | | | |

此表索引原始紀錄，不另維護 Pass／Fail。新失效模式回到風險評估；新流程回到建模；規則新解讀回到判準；帳號、環境或額度不足回到準備。記錄變動理由、受影響 ID 與恢復條件。

Severity 描述已發生缺陷的影響，案例 Priority 描述執行順序；不可從風險排序或 P0／P1 機械轉成 S1／S2。風險接受不能代替關鍵路徑的完成證據。

## Review

- Critical Product Areas all have target coverage：`yes` / `no`
- Untreated risks have a disposition：`yes` / `no`
- Independent review required：`yes` / `no`
- Review outcome：`approved` / `changes-required` / `blocked`
- Notes：
