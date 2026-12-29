# 交接：QA Decision Desk 狀態紀錄（2026-12-29）

> 歷史初版交接保留於 [2026-08-18-repo-based-low-tech-testing-dashboard.md](2026-08-18-repo-based-low-tech-testing-dashboard.md)；本檔記錄 2026-12 底改版與收尾後的最新基線狀態。

## 目前基線與部署狀態

- **來源 Repo 主線**：`sanyoii/RiskQADemoSite` `main` 基線 commit `4aca895`（`2026-12-23 23:00 UTC+8`），GitHub Actions `Tests` workflow 綠燈（run `51363304491`）。
- **正式站發布**：`sanyoii/sanyoii.github.io` 已同步至 `RiskQADemoSite 4aca895`（commit `0c26c74`，`Test and deploy Pages` run `51363403258` `success`），GitHub Pages 狀態 `built`（自訂網域 `https://sanyoii.us.ci/`，看板路徑 `/test-status/`）。
- **目前畫面決策狀態**：兩份歷史作品集快照（CEX `fc1e060` 核准至 `2026-09-08 23:59`、Portfolio `643b017` 核准至 `2026-09-13 20:40`，皆為台灣時間）因核准到期而顯示 `Hold`，屬於刻意保留的過期防呆設計，並非建置異常。

## 近期已完成里程碑

- **`9b2d5d6`（2026-12-22）**：`Templates/QA/`（`00`～`08`＋`README`）升版至 **v0.4.0**，改採 ShopLite 結帳範例並重建 20 頁中英文靜態 HTML；`/risks/` 由 `S1`–`S3` 改為 `riskLevel`（`high`／`medium`／`low`）。
- **`239256d`（2026-12-23）**：補齊 `04 Test Case` 內外行雙標準、清除英文版全形標點並加自動檢查、對齊 `08` `contractVersion 1.1.0`、全站統一台灣慣用語、補上 `.gitattributes` 鎖定 LF。
- **`4aca895`（2026-12-23）**：首頁瘦身與 `Hold` 口徑對齊（補「為什麼現在都是 Hold」10 秒導讀、區分 S1 缺陷與過期高風險、主導覽列移至 DecisionBar 上方並內嵌語系切換、修正 390px 手機版橫向溢位）。
- **2026-12-29 收尾清理**：修正 `README.md` 與 `README.zh-TW.md` 的 CEX 到期時間為 `2026-09-08 23:59`（對齊 `test-records/releases/2026-09-07/cex/owner-approval.md`）；關閉已被 `239256d`／`4aca895` 取代的衝突 PR #30；清除 18 條已合併／已關閉歷史分支。

## 已知限制與後續接手提示

- 本次 2026-12-29 狀態確認以 GitHub Actions 與 Pages API 紀錄為準，未另開瀏覽器實測線上渲染畫面。
- 若未來有新的發布或範本調整，合入 `RiskQADemoSite` `main` 後記得同步重建並推送 `sanyoii/sanyoii.github.io` 的 `/test-status/` 靜態產物。
