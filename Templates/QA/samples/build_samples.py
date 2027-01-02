"""Build static, offline QA templates (v0.4.0) with the ShopLite synthetic checkout example."""
from pathlib import Path
from html import escape
import json
import re
from html.parser import HTMLParser
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[3] / "public" / "qa-templates"
# One ordered catalog for navigation and all nine canonical template mappings.
FILES = [
    ('index.html', '使用入口'),
    ('qa-test-request.html', '00 QA Test Request'),
    ('quality-risk-assessment.html', '01 Quality Risk Assessment'),
    ('test-spec-template.html', '02 Test Specification'),
    ('test-scenario-template.html', '03 Test Scenario'),
    ('test-case-template.html', '04 Test Case'),
    ('run-log.html', '05 Test Run Record'),
    ('bug-report-template.html', '06 Defect Report'),
    ('quality-report.html', '07 Release Quality Summary'),
    ('dashboard-status-contract.html', '08 Dashboard Status Contract'),
]

CSS = r'''
:root{--nav:#0f172a;--ink:#263447;--muted:#58677b;--blue:#2456be;--line:#dce3ec;--paper:#f8fafc;--wash:#eef4ff;--warn:#805000}
*{box-sizing:border-box}html{scroll-padding-top:24px}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.8 "Segoe UI","Microsoft JhengHei",sans-serif}a{color:var(--blue);text-underline-offset:3px}a:hover{text-decoration-thickness:2px}a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #a66013;outline-offset:4px}.skip{position:absolute;top:-70px;left:18px;background:white;padding:10px;z-index:10}.skip:focus{top:10px}.sidebar{position:fixed;inset:0 auto 0 0;width:252px;background:var(--nav);padding:28px 20px;color:#dbe4f0;overflow-y:auto}.sidebar strong{display:block;color:white;font-size:18px;margin-bottom:20px}.sidebar a{display:block;color:#dbe4f0;text-decoration:none;padding:7px 0;font-size:14px;line-height:1.55}.sidebar a[aria-current=page]{color:white;font-weight:700}.sidebar p{font-size:12px;color:#bac8da;border-top:1px solid #344155;padding-top:18px;margin-top:24px}.mobile-nav{display:none}main{margin-left:252px;max-width:1360px;padding:36px 44px 50px;min-width:0}h1,h2,h3{color:#0f172a;line-height:1.45}h1{font-size:32px;margin:0 0 10px;letter-spacing:-.02em}h2{font-size:24px;margin:0 0 18px;padding-left:12px;border-left:5px solid var(--blue)}h3{font-size:18px;margin:26px 0 10px}p{margin:0 0 14px}section{margin-top:42px}header p,.muted{font-size:14px;color:var(--muted)}.eyebrow{color:var(--blue);font-size:13px;font-weight:700;margin-bottom:8px;letter-spacing:.05em}.intro{background:var(--wash);border:1px solid #c7d8f5;padding:18px 22px;border-radius:6px}.notice{border-left:3px solid #c78b28;background:#fff5e4;padding:12px 16px;color:var(--warn);font-size:14px;margin-top:20px}.notice p:last-child,.intro p:last-child{margin-bottom:0}.actions{display:flex;gap:12px 22px;flex-wrap:wrap;align-items:center;margin-top:18px;font-size:14px}button{font:inherit;background:white;color:#223b67;border:1px solid #8c9aaf;padding:7px 13px;border-radius:4px;cursor:pointer}button:hover{background:#eef4ff}.blank-bar{display:flex;gap:12px 18px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:8px}.blank-bar p{margin:0;flex:1 1 320px}.copy-btn{font-size:13px;font-weight:600;padding:6px 12px;background:#eef4ff;border-color:#2456be;color:#1d4291;white-space:nowrap}.label{font-size:12px;color:var(--muted);background:#e9eef5;padding:3px 7px;border-radius:3px;margin-left:6px;white-space:nowrap}.panel{background:white;border:1px solid var(--line);padding:20px 22px;border-radius:6px;margin:16px 0}.panel h3:first-child{margin-top:0}.steps{padding-left:24px}.steps li{padding-left:4px;margin:9px 0}.flow{font:14px/1.9 Consolas,"Microsoft JhengHei",monospace;white-space:pre-wrap;background:white;border-left:3px solid #9db6dd;padding:15px 18px;overflow-wrap:anywhere}pre.template{font:14px/1.75 Consolas,"Microsoft JhengHei",monospace;white-space:pre-wrap;overflow-wrap:anywhere;background:white;border:1px solid var(--line);padding:20px;border-radius:6px;margin:8px 0 16px}.small{font-size:13px;color:var(--muted)}table{border-collapse:collapse;width:100%;table-layout:fixed;background:white;font-size:14px;line-height:1.68;margin:14px 0 22px}th,td{border:1px solid var(--line);padding:10px 12px;text-align:left;vertical-align:top}th{background:#e7edfb;color:#18365b;font-weight:600}th:first-child{width:22%}.compact th:first-child{width:13.5%}td:first-child{font-weight:600}p,li,a,td,th,h1,h2,h3{overflow-wrap:anywhere}ul{padding-left:23px}li{margin:6px 0}.summary{border-left:4px solid #9c3b30;background:#fff2ef;padding:14px 18px}.kicker{color:var(--muted);font-size:13px}footer{border-top:1px solid var(--line);padding-top:18px;margin-top:40px;font-size:12px;color:var(--muted)}
@media(max-width:800px){.sidebar{display:none}.mobile-nav{display:block;background:var(--nav);padding:12px 18px;color:white}.mobile-nav summary{cursor:pointer;min-height:32px}.mobile-nav nav{padding-top:12px}.mobile-nav a{display:block;color:#dbe4f0;padding:8px 0;font-size:14px}main{margin:0;padding:25px 18px 36px;max-width:none}h1{font-size:28px}h2{font-size:22px}section{margin-top:34px}.intro,.panel{padding:16px}.responsive,.responsive tbody,.responsive tr,.responsive td{display:block;width:100%}.responsive thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.responsive tr{border:1px solid var(--line);margin-bottom:12px;padding:10px 13px;background:white}.responsive td{border:0;padding:6px 0}.responsive td[data-label]::before{content:attr(data-label)"：";display:block;font-weight:600;color:#18365b}pre.template{font-size:13px;padding:15px}.label{white-space:normal}}
@page{size:A4;margin:15mm}
@media print{html{scroll-padding-top:0}body{background:white;color:#111827;font-size:10pt;line-height:1.6}.sidebar,.mobile-nav,.skip,.actions,.copy-btn{display:none!important}main{margin:0;padding:0;max-width:none}h1{font-size:23pt}h2{font-size:15pt;break-after:avoid;margin-bottom:3mm}h3{font-size:11pt;break-after:avoid;margin:4mm 0 2mm}section{margin-top:7mm}p{margin-bottom:2mm;orphans:3;widows:3}.notice,.intro,.panel,.summary{padding:3mm 4mm}.notice,.intro,.summary{break-inside:avoid}.panel{border-radius:0}.eyebrow,.kicker,.small,header p{font-size:8pt}table{font-size:8.5pt;line-height:1.55;table-layout:fixed}thead{display:table-header-group}tr{break-inside:avoid}th,td{padding:2mm 2.5mm}pre.template,.flow{font-size:8.5pt;line-height:1.6;padding:3mm;white-space:pre-wrap}.template{break-inside:auto}.steps li{margin:2mm 0}a{color:#18365b}footer{font-size:8pt;margin-top:5mm}.label{font-size:7.5pt}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
'''

NOTICE = '<div class="notice"><strong>本區為 ShopLite 教學模擬範例，所有帳號、訂單與金額皆為虛構。</strong></div>'
COPY_JS = "var b=this,p=b.parentElement.nextElementSibling,t=b.textContent,f=function(){b.textContent=b.dataset.failed;setTimeout(function(){b.textContent=t},1800)},s=function(){b.textContent=b.dataset.copied;setTimeout(function(){b.textContent=t},1800)},fb=function(){try{var a=document.createElement('textarea');a.value=p.textContent;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();var ok=document.execCommand('copy');document.body.removeChild(a);ok?s():f()}catch(e){f()}};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(p.textContent).then(s,fb)}else{fb()}"


def table(headers, rows):
    return (
        f'<table class="responsive{" compact" if len(headers) > 5 or headers[0] == "步驟" else ""}"><thead><tr>'
        + ''.join('<th scope="col">' + escape(x) + '</th>' for x in headers)
        + '</tr></thead><tbody>'
        + ''.join(
            '<tr>'
            + ''.join('<td data-label="' + escape(headers[i]) + '">' + v + '</td>' for i, v in enumerate(row))
            + '</tr>'
            for row in rows
        )
        + '</tbody></table>'
    )


def section(id, title, content):
    return f'<section id="{id}" aria-labelledby="{id}-title"><h2 id="{id}-title">{title}</h2>{content}</section>'


def blank(text):
    return (
        '<div class="blank-bar">'
        '<p class="small">〔必填〕每案都要填；〔條件式〕適用時才填，不適用寫原因。點右上角按鈕複製後，把方括號換成你的案件內容。</p>'
        f'<button type="button" class="copy-btn" data-copied="已複製" data-failed="複製失敗" onclick="{COPY_JS}">複製空白範本</button>'
        '</div>'
        '<pre class="template">' + escape(text.strip()) + '</pre>'
    )


def page(file, title, subtitle, body, local_nav):
    nav = ''.join(
        '<a href="' + f + '"' + (' aria-current="page"' if f == file else '') + '>' + t + '</a>'
        for f, t in FILES
    )
    links = ''.join('<a href="#' + i + '">' + t + '</a>' for i, t in local_nav)
    action_links = (
        '<a href="#blank">查看文件入口</a><a href="#sample">查看完整追溯鏈</a>'
        if file == 'index.html'
        else '<a href="#blank">查看空白範本</a><a href="#sample">查看填寫範例</a>'
    )
    return f'''<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>{escape(title)} · QA 範本與範例</title><style>{CSS}</style></head>
<body><a class="skip" href="#main">跳到正文</a><aside class="sidebar" aria-label="文件導覽"><strong>QA 文件範本</strong><nav aria-label="文件">{nav}</nav><p>本頁內容</p><nav aria-label="章節">{links}</nav><p>範本與模擬範例 v0.4.0<br>2026 年 12 月 22 日<br>可離線閱讀與列印</p></aside><details class="mobile-nav"><summary>目錄與相關文件</summary><nav>{nav}{links}</nav></details><main id="main"><header><p class="eyebrow">QA TEMPLATE / SAMPLE · v0.4.0</p><h1>{escape(title)}</h1><p>{escape(subtitle)}</p><div class="actions"><a class="language-switch" lang="en" hreflang="en" href="{file.replace(".html", ".en.html")}">English</a>{action_links}<button type="button" onclick="window.print()">列印／另存 PDF</button></div></header>{NOTICE}{body}<footer>QA 範本與範例 v0.4.0 · ShopLite 教學模擬範例 · 與主站作品集歷史紀錄各自獨立。本組中英文共 20 份 HTML，請保留同一資料夾與相對連結。</footer></main></body></html>'''


# ---------------------------------------------------------------------------
# Structured Markdown blank templates (v0.4.0)
# ---------------------------------------------------------------------------

request_blank = """# 00 QA Test Request（templateVersion: 0.4.0）

## 基本資訊（全案主檔）
- 〔必填〕Request ID：[ ]
- 〔必填〕文件狀態：[draft / accepted / needs-information / rejected]
- 〔必填〕Requester / QA owner：[ ]
- 〔必填〕提出日期 / 預計決定日期：[ ] / [ ]
- 〔必填〕Repository：[ ]
- 〔必填〕Release / Branch：[ ] / [ ]
- 〔必填〕candidateSha：[ ]

## 決策問題與範圍
- 〔必填〕這輪要回答的發布問題：[ ]
- 〔必填〕業務目標與受影響使用者：[ ]
- 〔必填〕變更摘要：[ ]
- 〔必填〕納入測試範圍：[ ]
- 〔必填〕明確不測範圍：[ ]

## 已知背景與限制
- 〔必填〕已知風險／缺陷／依賴：[ ]
- 〔必填〕可用需求、設計文件與既有測試：[ ]
- 〔必填〕測試環境、資料與帳號限制：[ ]
- 〔必填〕時程、人力與其他限制：[ ]

## 公開分類與授權（NDA / AI 邊界）
- 〔必填〕公開分類：[internal / public-candidate / public]
- 〔必填〕遮蔽要求與禁止欄位：[ ]
- 〔必填〕允許的帳號、操作與費用上限：[ ]
- 〔必填〕允許使用的 AI 模型、可讀資料與外傳範圍：[ ]
- 〔必填〕證據保存位置、期限與清理授權：[ ]

## 待確認問題（Questions）
- 〔條件式〕Q ID | 問題 | 責任人 | 影響 ID | 回答來源／日期：[ ]

## QA Intake 決定（放文件最底）
- 〔必填〕Intake 狀態：[accepted / needs-information / rejected]
- 〔必填〕風險層級：[QA-Lite / QA-Standard / QA-High-Risk / Unknown]
- 〔必填〕缺項與審閱時間：[ ]"""

risk_blank = """# 01 Quality Risk Assessment（templateVersion: 0.4.0）

## Subject（引用主檔）
- 〔必填〕Assessment ID：[ ]
- 〔必填〕subjectRef（對應 00 Request ID）：[ ]
- 〔必填〕candidateSha：[ ]
- 〔必填〕風險層級：[QA-Lite / QA-Standard / QA-High-Risk / Unknown]

## 風險評分與測試回應（8 欄）
- 〔必填〕Risk ID | 產品區域 | 風險與失效模式 | 受影響對象 | 影響/發生/偵測/復原 | Target coverage | 測試回應 | Owner：[ ]

## 殘餘風險與接受簽核（6 欄，有殘餘風險才填）
- 〔條件式〕Risk ID | 既有控制與證據 | 殘餘風險 | 接受人 | 重評日期 | 備註：[ ]

## 未知與假設 / 條件式觸發
- 〔必填〕UA ID | 類型(unknown/assumption) | 敘述 | 決策影響 | Owner | 處置：[ ]
- 〔條件式〕敏感資料/跨服務權限/資安隱私/無障礙/正式環境變更：[ ]

## 變更與追溯檢查
- 〔必填〕Requirement ↔ Risk ↔ Scenario ↔ Case ↔ Run/Defect 缺口：[ ]

## Review（放文件最底）
- 〔必填〕關鍵區域都有 target coverage：[yes / no]
- 〔必填〕是否需要真人獨立覆核：[yes / no]
- 〔必填〕Review 結果 / 覆核人 / 日期：[ ]"""

spec_blank = """# 02 Test Specification（templateVersion: 0.4.0）

## Subject（引用主檔）
- 〔必填〕Spec ID：[ ]
- 〔必填〕subjectRef：[ ]
- 〔必填〕candidateSha：[ ]
- 〔必填〕測試環境與 branch：[ ]

## 目的、範圍與測法
- 〔必填〕目的與要支援的決策：[ ]
- 〔必填〕納入範圍 / 排除範圍：[ ]
- 〔必填〕覆蓋設計（區域 / 風險 / Target coverage / 測試類型 / 證據 / Owner）：[ ]
- 〔必填〕Test design decision（風險 / 規格特徵 / 可觀察限制 / 測法 / 參數 / Oracle / 覆蓋範圍 / 排除）：[ ]

## 執行前關卡、暫停與結束條件
- 〔必填〕執行前核對（版本/帳號/判準/資料/觀察/停止/授權）：[ ]
- 〔必填〕暫停與恢復條件：[ ]
- 〔必填〕結束條件（關鍵路徑證據、未解 S1/S2 處置、追溯無缺口）：[ ]

## 環境、資料與執行計畫
- 〔必填〕測試環境與資料準備：[ ]
- 〔必填〕執行順序、指令或步驟來源、時限與執行人：[ ]
- 〔必填〕證據保存、Hash 驗證與覆核方式：[ ]
- 〔必填〕缺陷分級、重測與回歸規則：[ ]

## 共用資料契約（條件式）
- 〔條件式〕DC ID / 版本 / 核准狀態：[ ]
- 〔條件式〕單位 / 公式 / 四捨五入與容差 / 缺值與零值 / 時區：[ ]

## 覆核分歧與 AI 非確定性測試（條件式）
- 〔必填〕覆核分歧處理與 AI 輔助邊界：[ ]
- 〔條件式〕AI 模型 / prompt / 資料版本 / K 次 / 變異允許範圍：[ ]

## Approval（放文件最底）
- 〔必填〕Review 結果：[approved / changes-required / blocked]
- 〔必填〕Approved by / Approved at：[ ] / [ ]"""

scenario_blank = """# 03 Test Scenario（templateVersion: 0.4.0）

## 基本資訊
- 〔必填〕Scenario ID：[ ]
- 〔必填〕subjectRef：[ ]
- 〔必填〕標題（驗證＿當＿）：[ ]
- 〔必填〕關聯需求 / 風險 ID：[ ] / [ ]
- 〔必填〕預設 Priority（案例可覆寫）/ Target coverage：[ ] / [ ]

## 起始狀態與流程邊界
- 〔必填〕角色與起始狀態：[ ]
- 〔必填〕觸發動作與預期商業結果：[ ]
- 〔必填〕環境與必要資料：[ ]

## 路徑覆蓋
- 〔必填〕正常路徑（Happy path）：[ ]
- 〔必填〕失敗路徑（Sad path）：[ ]
- 〔必填〕邊界與狀態變化：[ ]

## 排除與假設
- 〔必填〕明確排除 / 假設 / 已知盲點：[ ]

## Case 選取（Case selection）
- 〔必填〕Case ID | 單一目的 | 資料分區/邊界 | Priority/依據 | 自動化適合度：[ ]

## Review（放文件最底）
- 〔必填〕覆核人 / 結果 / 日期：[ ]"""

case_blank = """# 04 Test Case（templateVersion: 0.4.0）

## 精簡表模式（Batch table mode，一般案例適用）
- 〔條件式〕Case ID | 標題 | 前置條件 | 步驟 | 預期結果 | Oracle | Priority：[ ]

## 完整單案模式（高風險或需對資料契約時展開）
- 〔必填〕Case ID / 版本 / 標題：[ ]
- 〔必填〕subjectRef / 需求 / 風險 / Scenario ID：[ ]
- 〔必填〕案例 Priority（執行順序）與風險依據：[ ]
- 〔必填〕Oracle（核准判準來源 / Assumption / Unknown）：[ ]
- 〔必填〕自動化適合度與腳本狀態：[ ]

## 前置條件與步驟
- 〔必填〕Preconditions（版本 candidateSha / 環境 / 帳號 / 資料）：[ ]
- 〔必填〕S1 操作 → CP1 檢查點：[ ]
- 〔必填〕S2 操作 → CP2 檢查點：[ ]
- 〔必填〕Cleanup / 還原方式：[ ]

## 資料契約與停止條件
- 〔條件式〕引用 DC ID / 條款 / 具體輸入與預期值：[ ]
- 〔必填〕等待條件、時限、停止條件與證據要求：[ ]

## 執行連結（不手填實際結果）
- 〔必填〕Run Record 連結 / Defect 連結：[ ]

## Review（放文件最底）
- 〔必填〕測法對應風險、Oracle 清楚、他人可重現：[yes / no]
- 〔必填〕Review 結果 / 備註：[ ]"""

run_blank = """# 05 Test Run Record（templateVersion: 0.4.0）

## Subject（引用主檔）
- 〔必填〕Run ID：[ ]
- 〔必填〕subjectRef：[ ]
- 〔必填〕testedSha / Branch：[ ] / [ ]
- 〔必填〕Worktree 狀態 / 範圍 / 排除：[ ]

## 環境與執行程序
- 〔必填〕OS / Runtime / 測試工具 / 瀏覽器或裝置：[ ]
- 〔必填〕測試資料重置方式與遮蔽規範：[ ]
- 〔必填〕執行指令或手動程序 / 版本：[ ]

## Attempt log（9 欄，只能追加）
- 〔必填〕Event ID | Attempt | Started–Ended | 指令/程序 | Exit code | 筆數 | P/F/B/S | 警告或重試原因 | Artifact/Hash：[ ]

## 逐案結果（Case results）
- 〔必填〕Case ID | 資料列/檢查點 | 實際結果 | Status | Defect/阻塞 | 證據：[ ]

## 證據與截圖規範（Artifacts）
- 〔必填〕檔案路徑 / SHA-256 / 保存期限 / 可公開：[ ]
- 〔條件式〕截圖紅框標註、遮個資、另留原圖；改 viewport 或縮放後讀回並還原：[ ]

## 執行前就緒與結果依據（Readiness）
- 〔必填〕就緒檢查 / 實際案例版本 / 資料契約版本 / 系統時間與時區：[ ]
- 〔必填〕完成率 = (Pass + Fail) / 選定案例數（0 記 N/A）：[ ]

## 結束狀態與 Review（放文件最底）
- 〔必填〕最終 Run 狀態：[Not Run / Skipped / Blocked / Pass / Fail]
- 〔必填〕證據可讀 / 可重現 / 覆核結果 / 日期：[ ]"""

bug_blank = """# 06 Defect Report（templateVersion: 0.4.0）

## 摘要（Summary）
- 〔必填〕Defect ID / 標題（觸發條件 + 觀察影響）：[ ]
- 〔必填〕影響與發布影響：[ ]
- 〔必填〕Defect 狀態：[New / Triaged / In Progress / Fixed / Verified / Closed / Reopened / Rejected / Duplicate / Deferred]
- 〔必填〕成因分類：[product / test / environment / data / unknown]

## Severity（S1–S4，兩方並存不覆寫）
- 〔必填〕QA 建議 / 依據 / 日期：[ ]
- 〔條件式〕委託方裁定 / 依據 / 日期：[ ]
- 〔必填〕最終等級與修復 Priority（與 Severity 分開）：[ ]

## Subject 與追溯
- 〔必填〕subjectRef / testedSha / 環境：[ ]
- 〔必填〕需求 / 風險 / Scenario / Case / Run ID：[ ]

## 重現步驟與結果
- 〔必填〕前置條件與測試資料：[ ]
- 〔必填〕步驟 1 → 2 → 3（照畫面按鈕與欄位名寫）：[ ]
- 〔必填〕Expected / Actual：[ ]
- 〔必填〕重現率（例如 3/3 或 1/5）：[ ]

## 證據與根因
- 〔必填〕截圖或 log 連結（紅框標註、遮個資、另留原圖）：[ ]
- 〔必填〕推測成因 vs 已確認根因（沒證據寫 unknown）：[ ]

## 修復與重測（Resolution & Verification）
- 〔條件式〕Fixed SHA / 修復說明 / 預防措施：[ ]
- 〔條件式〕Retest Run ID（開新 Run，留原 Fail）/ 回歸範圍 / 驗證結果：[ ]

## 詳細 Run 關聯（Detailed Run linkage）
- 〔必填〕Run ID | Case ID | 資料列 | Attempt | 失敗步驟 | 證據 | 重測 Run：[ ]

## Disposition（放文件最底，只留延期/拒絕/風險接受簽核）
- 〔條件式〕Decision owner / 理由 / 殘餘風險 / 重評日期：[ ]"""

quality_blank = """# 07 Release Quality Summary（templateVersion: 0.4.0）

## 決策摘要（Decision at a glance）
- 〔必填〕Decision ID：[ ]
- 〔必填〕測試交付狀態：[Ready / At Risk / Blocked / Unknown]
- 〔必填〕覆核方式：[跨模型 AI 覆核 / 同家 AI 唯讀覆核 / 真人獨立覆核]
- 〔必填〕為什麼 / 證據在哪 / 下一個必要動作：[ ]

## Subject 與範圍風險
- 〔必填〕subjectRef / testedSha / Branch / 環境 / 效期：[ ]
- 〔必填〕納入範圍 / 排除範圍 / 限制 / 本次證據不證明：[ ]

## 四面向與結束證據（Four dimensions）
- 〔必填〕已知問題（未解 S1–S4 與處置）：[ ]
- 〔必填〕執行完整性（Pass/Fail/Blocked/Skipped/Not Run，完成率）：[ ]
- 〔必填〕結束條件判定：[ ]
- 〔必填〕未測部分（原因、影響、責任人）：[ ]

## 覆蓋、Run 清單與未解項目
- 〔必填〕各區域 Target vs Actual coverage / Quality：[ ]
- 〔必填〕Run 清單（Run ID / 環境 / 結果 / Freshness）：[ ]
- 〔必填〕未解項目與處置：[ ]

## Ready 規則檢查與建議
- 〔必填〕範圍、關鍵路徑、Freshness、四面向一致檢查：[ ]
- 〔必填〕推導建議：[Ready / At Risk / Blocked / Unknown]

## 人類決策紀錄（Human decision record，放文件最底）
- 〔必填〕QA owner 建議 / Reviewer 結果：[ ]
- 〔必填〕Decision owner 決定：[Go / No-Go / Hold / Unknown]
- 〔必填〕決定人 / 日期：[ ]

## Override / Waiver（條件式，最底）
- 〔條件式〕是否適用 / 原判定 / 補償措施 / 核准人 / 到期日：[ ]"""

status_blank = """# 08 Dashboard Status Contract（templateVersion: 0.4.0）

## 權威來源與欄位映射
- 〔必填〕subjectRef（展開為 JSON repository 物件）：[ ]
- 〔必填〕testedSha（映射至 repository.fullSha 與 provenance.sourceSha）：[ ]
- 〔必填〕來源 07 Decision ID / contractVersion / schema：[ ]

## 公開投影欄位
- 〔必填〕releaseAssessment（status: ready/at-risk/blocked/hold/unknown）：[ ]
- 〔必填〕summary / productAreas（effortLevel, executionState, coverage, quality）：[ ]
- 〔必填〕gates（G3 / G6）/ runs / provenance（generatedAt, syncedAt, sourceSha）：[ ]
- 〔必填〕dataStatus（fresh/stale/invalid/not-configured/unreachable）：[ ]

## Fail-closed 檢查
- 〔必填〕subject 與 SHA 相符 / 來源已核准 / schema 合法 / 未過期：[ ]
- 〔必填〕allowlist 欄位檢查 / 機密與個資掃描 / atomic manifest：[ ]

## 發布與修正（放文件最底）
- 〔必填〕產生時間 / 同步時間 / manifest hash / last-known-good：[ ]
- 〔必填〕Rollback owner / 發布後 smoke 證據：[ ]

## 公開揭露覆核（Public disclosure review，放文件最底）
- 〔必填〕Reviewer / 結果（approved/changes-required/blocked）/ 日期：[ ]"""


# ---------------------------------------------------------------------------
# ShopLite story facts: check_story() compares every page with these before writing.
# ---------------------------------------------------------------------------

SHA = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2'
LAUNCH_DAY = 12  # the 2026-12-12 promotion; every other December date must be earlier
RISKS = {'RISK-CHK-001': ('3', '2+'), 'RISK-CHK-002': ('2', '2')}  # target, actual coverage
CASES = {  # case: (shopper, result, amount of each new charge)
    'TC-CHK-001': ('buyer_tc001', 'Pass', '1,100'),
    'TC-CHK-002': ('buyer_tc002', 'Fail', '1,100'),
    'TC-CHK-003': ('buyer_tc003', 'Pass', '1,100'),
    'TC-CHK-004': ('buyer_tc004', 'Pass', '999'),
    'TC-CHK-005': ('buyer_tc005', 'Pass', '900'),
    'TC-CHK-006': ('buyer_tc006', 'Pass', '901'),
    'TC-CHK-007': ('buyer_tc007', 'Pass', '1,200'),
}
ATTEMPTS = {'EVT-CHK-001': '6/1/0/0', 'EVT-CHK-002': '0/1/0/0', 'EVT-CHK-003': '0/1/0/0'}
PASSED = sum(result == 'Pass' for _, result, _ in CASES.values())
FAILED = len(CASES) - PASSED

# ---------------------------------------------------------------------------
# Page bodies (ShopLite Checkout synthetic example, v0.4.0)
# ---------------------------------------------------------------------------

index_body = section(
    'blank',
    '從需要的文件開始',
    '<div class="intro">'
    '<p><strong>背景故事（ShopLite 結帳折扣碼）：</strong>ShopLite 結帳頁準備上線「滿千折百」折扣碼（<code>SAVE100</code>）。買家把 1,200 元商品放進購物車、輸入 <code>SAVE100</code> 後，應該實付 1,100 元。如果網路慢、買家連點兩次「確認付款」，系統不該扣兩次款或開兩筆訂單——但測試發現連點真的扣了兩次 1,100 元。</p>'
    '<p>先看每頁的填寫範例，再按右上角按鈕複製空白範本到你的案件文件。全站 10 頁繁中與 10 頁英文皆為靜態離線閱讀版，不與主站作品集的歷史紀錄混在一起。</p>'
    '</div>'
    + table(
        ['文件', '負責內容', 'QA-Lite 做法', '入口'],
        [
            ('00 QA Test Request', '鎖定主檔、範圍、授權與 NDA、AI 邊界與待決問題。', '併入摘要與設計', '<a href="qa-test-request.html#sample">看範例</a> · <a href="qa-test-request.html#blank">空白範本</a>'),
            ('01 Quality Risk Assessment', '風險分級、覆蓋目標與殘餘風險簽核。', '併入摘要與設計', '<a href="quality-risk-assessment.html#sample">看範例</a> · <a href="quality-risk-assessment.html#blank">空白範本</a>'),
            ('02 Test Specification', '測法、判準、共用資料契約與停止條件。', '併入摘要與設計', '<a href="test-spec-template.html#sample">看範例</a> · <a href="test-spec-template.html#blank">空白範本</a>'),
            ('03 Test Scenario', '正常、失敗與邊界情境及案例選取。', '併入摘要與設計', '<a href="test-scenario-template.html#sample">看範例</a> · <a href="test-scenario-template.html#blank">空白範本</a>'),
            ('04 Test Case', '精簡表與完整單案步驟、預期結果與檢查點。', '併入摘要與設計', '<a href="test-case-template.html#sample">看範例</a> · <a href="test-case-template.html#blank">空白範本</a>'),
            ('05 Test Run Record', '每次執行的實際結果與證據（只能追加）。', '必出', '<a href="run-log.html#sample">看範例</a> · <a href="run-log.html#blank">空白範本</a>'),
            ('06 Defect Report', '重現步驟、嚴重度、截圖證據與修復重測。', '有缺陷才開', '<a href="bug-report-template.html#sample">看範例</a> · <a href="bug-report-template.html#blank">空白範本</a>'),
            ('07 Release Quality Summary', '覆核方式、四面向證據、測試判定與人拍板。', '必出', '<a href="quality-report.html#sample">看範例</a> · <a href="quality-report.html#blank">空白範本</a>'),
            ('08 Dashboard Status Contract', '把核准後的 07 投影成公開唯讀狀態 JSON。', '有看板才用', '<a href="dashboard-status-contract.html#sample">看範例</a> · <a href="dashboard-status-contract.html#blank">空白範本</a>'),
        ],
    ),
)
index_body += section(
    'sample',
    'ShopLite 完整追溯鏈',
    '<p class="flow">'
    '00 REQ-CHK-001 (accepted, QA-Standard)\n'
    '  └─ 01 RISK-CHK-001 (連點重複扣款, Target coverage: 3)\n'
    '     01 RISK-CHK-002 (折扣門檻或期限判錯, Target coverage: 2)\n'
    '       └─ 02 SPEC-CHK-001 (approved) + DC-CHK-001 v1.0 (TWD, 容差 0 元)\n'
    '            ├─ Q-CHK-001 (Unknown：退貨是否退回 SAVE100，待 PM 定案)\n'
    '            └─ 03 SCN-CHK-001 (正常 / 失敗 / 邊界)\n'
    '                 ├─ 04 TC-CHK-001 (P0, 正常折抵 1,100 元)     → Pass\n'
    '                 ├─ 04 TC-CHK-002 (P0, 連點防重複扣款)       → Fail\n'
    '                 ├─ 04 TC-CHK-003 (P0, 逾時重試不重複開單)   → Pass\n'
    '                 ├─ 04 TC-CHK-004 (P1, 小計 999 元不能折)     → Pass\n'
    '                 ├─ 04 TC-CHK-005 (P1, 小計 1,000 元剛好可折) → Pass\n'
    '                 ├─ 04 TC-CHK-006 (P1, 小計 1,001 元可折)     → Pass\n'
    '                 └─ 04 TC-CHK-007 (P1, 折扣碼過期不能折)     → Pass\n'
    '                      └─ 05 RUN-CHK-001 (6 Pass / 1 Fail, 完成率 100%)\n'
    '                           └─ 06 DEF-CHK-001 (S1 / Triaged / 重現率 3/3)\n'
    '                                └─ 07 SUM-CHK-001 (Blocked / 人拍板 No-Go)\n'
    '                                     └─ 08 JSON 投影 (status: "blocked")'
    '</p>'
    '<p>整條鏈裡<strong>只有 <code>Q-CHK-001</code> 刻意留 <code>Unknown</code></strong>，用來示範「沒有核准來源就不讓 AI 亂猜判準」。其餘欄位都填了可直接照抄的範例值。</p>',
)
index_body += section(
    'use',
    '怎麼套用到自己的案件',
    '<ol class="steps">'
    '<li>如果是輕量案（<code>QA-Lite</code>），只要維護 3 份文件：<strong><code>brief/design</code>（摘要與設計）</strong>、<strong><code>run ledger</code>（執行紀錄）</strong>、<strong>放行決定</strong>；有產品缺陷再補開 <code>06</code>。</li>'
    '<li>標準或高風險案（<code>QA-Standard</code> / <code>QA-High-Risk</code>），依序由 <code>00</code> 鎖定主檔，<code>01</code>～<code>08</code> 只填 <code>subjectRef</code> 避免改版漏改。</li>'
    '<li>設計階段（<code>00</code>、<code>01</code>、<code>02</code>）記 <code>candidateSha</code>；執行與交付階段（<code>05</code>、<code>06</code>、<code>07</code>、<code>08</code>）記 <code>testedSha</code>。</li>'
    '<li>每次重測都開新的 Run，保留原本的 Fail；審批與人類決策一律放在每份文件最底部。</li>'
    '</ol>',
)
index_body += section(
    'confirm',
    '範本維護與邊界',
    '<p>這組範本結構已同步至 <strong>v0.4.0</strong>，並保留本 repo 專屬的 <code>08</code> 公開狀態契約。教學範例與主站作品集（<code>cex-market-data-quality-lab</code>、<code>sanyoii.github.io</code> 歷史紀錄與 Fail Demo）各自獨立。</p>',
)

request_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>00 QA Test Request 是整案的主檔，用來鎖定要測什麼、為什麼現在要測、授權與 AI 邊界在哪裡，以及哪些問題還沒定案。</p></div>',
)
request_body += section('blank', '空白範本', blank(request_blank))
request_body += section(
    'sample',
    '填寫範例：ShopLite 折扣碼與防重複扣款申請',
    '<div class="panel" id="REQ-CHK-001"><h3>REQ-CHK-001 · 結帳頁折扣碼與防重複扣款測試申請</h3><p>狀態：<code>accepted</code>｜風險層級：<code>QA-Standard</code>｜主檔角色：<code>01</code>～<code>08</code> 統一引用 <code>subjectRef: REQ-CHK-001</code>，不重複抄寫 Repo 與版號。</p></div>'
    + table(
        ['欄位', '範例值'],
        [
            ('申請人 / QA Owner', '林怡君（ShopLite PM）/ 陳柏宇（QA Owner）'),
            ('提出 / 預計決定', '2026-12-01 / 2026-12-04（系統時間 UTC+08:00）'),
            ('業務目標與受影響使用者', '雙十二活動要用滿千折百拉高客單價；影響所有在活動期間結帳的買家。'),
            ('變更摘要', '結帳頁新增折扣碼欄位；「確認付款」按下後要鎖住按鈕；付款逾時可以按「重試付款」。'),
            ('Subject 主檔', 'Repo：<code>shoplite/checkout-web</code>｜Branch：<code>release/2026.12-save100</code>｜<code>candidateSha</code>：<code>a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2</code>'),
            ('決策問題', '結帳頁新增 <code>SAVE100</code> 折扣碼與付款防連點鎖定，這輪驗證結果夠不夠讓我們在雙十二活動（2026-12-12）前決定上線？'),
            ('納入 / 不測範圍', '納入：滿 1,000 元折 100 元（含 999／1,000／1,001 元邊界與折扣碼過期）、連點付款防重複扣款、逾時後重試不重複開單。排除：物流運費規則、會員點數折抵、信用卡拒刷，以及兩個付款請求同時抵達不同伺服器的併發測試。'),
            ('可用來源', 'PRD-SAVE100 v1.2、Checkout API 規格 v2.4、既有結帳 Smoke test 12 案。'),
            ('已知限制', '只有一套單台伺服器的測試環境，所以本輪測不了併發；活動前只排得出一輪完整測試加一輪重測。'),
            ('授權與 NDA', '僅限使用獨立測試環境 <code>staging-checkout</code> 與測試卡號；禁止真實信用卡交易與正式環境下單。'),
            ('AI 使用邊界', '允許 AI 協助整理案例與檢查缺口，不可讀取買家真實個資與金流金鑰；所有產出須經 QA Owner 覆核。'),
            ('證據保存與清理', '測試截圖與 log 保留於內部加密空間 90 天，引用前要遮蔽帳號與卡號，卡號最多只留末四碼。'),
            ('QA Intake 決定', '<code>accepted</code>｜風險層級：<code>QA-Standard</code>｜審閱時間：2026-12-01 16:30 (UTC+08:00)。'),
        ],
    ),
)
request_body += section(
    'roles',
    '誰負責什麼',
    table(
        ['姓名', '本案角色', '負責', '跟這次改動的關係'],
        [
            ('林怡君', 'PM、Decision owner', '提出申請、回答規則問題、裁定嚴重度、決定要不要上線', '需求提出人'),
            ('陳柏宇', 'QA Owner', '寫 01～06、執行測試、提出放行建議', '測試設計與執行人，所以不能覆核自己的結果'),
            ('王志豪', '獨立覆核人', '核准 02，覆核 01、03、04、05、07 與 08 的公開內容', '同公司另一個產品線的 QA；沒寫案例、沒執行測試，也沒參與開發'),
        ],
    )
    + '<p class="small">三位都是虛構人物。王志豪和本案團隊同屬一家公司，所以這裡的「獨立」是指沒參與設計與執行，不是第三方驗證。</p>',
)
request_body += section(
    'questions',
    '待確認問題與接續',
    table(
        ['Q ID', '問題與責任人', '影響範圍', '目前狀態'],
        [
            ('<a href="test-spec-template.html#Q-CHK-001">Q-CHK-001</a>', '退貨後已使用的 <code>SAVE100</code> 折扣碼是否退回給買家？責任人：林怡君（PM）。', '退貨相關規格與未來回歸案例；不影響本次結帳扣款驗證。', '<code>Unknown</code>（刻意保留範例：尚未定案，不讓 AI 自行補判準）'),
        ],
    ),
)

risk_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>01 Quality Risk Assessment 先排出最怕出事的地方與需要的測試深度（<code>Target coverage</code>），再決定怎麼測。風險等級（高／中／低）、案例 Priority（<code>P0</code>–<code>P2</code>）與缺陷 Severity（<code>S1</code>–<code>S4</code>）彼此分開，不能混用。</p></div>',
)
risk_body += section('blank', '空白範本', blank(risk_blank))
risk_body += section(
    'guide',
    'Target coverage 白話定義',
    table(
        ['Target coverage', '測試深度', '最低要求'],
        [
            ('0', '不測', '明確排除或未改動區塊，寫清楚理由與同意人。'),
            ('1', 'Smoke test', '低風險區，確認主流程跑得動、設定沒錯。'),
            ('1+', '主流程＋常見錯誤', '低到中風險，補空值、權限不足與常見錯誤。'),
            ('2', '正常＋異常＋邊界', '中高風險，正反路徑、邊界值與狀態切換都要測到。'),
            ('2+', '完整測試＋跨層回歸', '改動面大或高風險，多加 API 與資料核對及回歸。'),
            ('3', '最高規格', '金流、扣款與核心主流程；全邊界＋狀態組合，留原始證據並找真人獨立覆核。'),
        ],
    ),
)
risk_body += section(
    'sample',
    '填寫範例：重複扣款與折扣判錯的風險評分',
    '<div class="panel" id="RISK-CHK-001"><h3>RISK-CHK-001 · 連點付款導致重複扣款／重複開單</h3><p><code>subjectRef: REQ-CHK-001</code>｜<code>candidateSha: a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2</code>｜風險層級：<code>QA-Standard</code>（本案核心風險為高）。</p></div>'
    '<div class="panel" id="RISK-CHK-002"><h3>RISK-CHK-002 · 折扣門檻或期限判錯，多折或少折</h3><p>跟重複扣款分開評分：金額會算錯，但不會多扣一次款，所以測試深度訂得比較低。</p></div>'
    + table(
        ['Risk ID', '產品區域', '風險與失效模式', '受影響對象', '影響/發生/偵測/復原', 'Target coverage', '測試回應', 'Owner'],
        [
            ('RISK-CHK-001', '結帳與金流', '網路慢時連點兩次「確認付款」，送出兩筆扣款請求並產生重複訂單。', '所有付款的買家、客服與財務', '高 / 中 / 中 / 高成本', '3', '必測單次付款、連點、逾時重試（TC-CHK-001～003）；留測試前後的訂單與金流紀錄，並找人獨立覆核。', '陳柏宇'),
            ('RISK-CHK-002', '折扣規則', '小計剛好 1,000 元卻不能折、999 元卻能折，或過期的折扣碼還能用。', '使用折扣碼的買家與財務', '中 / 中 / 低 / 低成本', '2', '測門檻前後 999／1,000／1,001 元與過期折扣碼（TC-CHK-004～007）。', '陳柏宇'),
        ],
    )
    + table(
        ['Risk ID', '既有控制與證據', '殘餘風險', '接受人', '重評日期', '備註'],
        [
            ('RISK-CHK-001', '設計上有兩道：前端送出後停用按鈕；後端收到相同的 Idempotency Key（防止重送造成重複扣款的唯一識別碼）時回傳原交易。兩道都待本輪驗證。', '兩個付款請求同時抵達不同伺服器時會不會各扣一次（race condition），本輪沒測。', '未接受（林怡君待重測後決定）', '2026-12-09', '併發測試要先有兩台伺服器的測試環境。'),
            ('RISK-CHK-002', '折扣由後端計算，前端只顯示結果。', '到期當下那一秒（2026-12-12 23:59:59）前後沒測。', '林怡君（2026-12-01 接受）', '2026-12-09', '退貨是否退回折扣碼另見 Q-CHK-001。'),
        ],
    )
    + table(
        ['UA ID', '類型', '敘述', '決策影響', 'Owner', '處置'],
        [
            ('UA-CHK-001', 'unknown', '退貨後折扣碼要不要退回，規則還沒定。', '不影響本次結帳；會影響退貨功能的驗收。', '林怡君', '記成 Q-CHK-001，定案前不納入。'),
        ],
    ),
)
risk_body += section(
    'trace',
    'Review 與分級原則',
    '<p>重複扣款的追溯：<code>REQ-CHK-001</code> ↔ <code>RISK-CHK-001</code> ↔ <a href="test-spec-template.html#SPEC-CHK-001">SPEC-CHK-001</a> ↔ <a href="test-scenario-template.html#SCN-CHK-001">SCN-CHK-001</a> ↔ <a href="test-case-template.html#TC-CHK-002">TC-CHK-002</a> ↔ <a href="run-log.html#RUN-CHK-001">RUN-CHK-001</a> ↔ <a href="bug-report-template.html#DEF-CHK-001">DEF-CHK-001</a>。</p>'
    '<p>Review 結果：<code>approved</code>（關鍵區域已設定 <code>Target coverage: 3</code>，需真人獨立覆核；覆核人：王志豪，2026-12-01）。</p>',
)
spec_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>02 Test Specification 把風險轉成明確的測法、判準、資料契約與停止條件。這一頁寫的是規格與契約，不含實際執行結果。</p></div>',
)
spec_body += section('blank', '空白範本', blank(spec_blank))
spec_body += section(
    'sample',
    '填寫範例：ShopLite 結帳計算與防重複提交規格',
    '<div class="panel" id="SPEC-CHK-001"><h3>SPEC-CHK-001 · 結帳計算、防重複提交與逾時重試規格</h3><p>狀態：<code>approved</code>｜<code>subjectRef: REQ-CHK-001</code>｜<code>candidateSha: a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2</code>｜環境：<code>staging-checkout</code>。</p></div>'
    + table(
        ['規格項目', '內容與判準', '測法與覆蓋'],
        [
            ('正常折扣計算', '商品小計滿 1,000 元輸入 <code>SAVE100</code>，實付金額為 <code>小計 - 100</code>（例：1,200 - 100 = 1,100 元）。', 'Equivalence partitioning（等價類分區）＋資料契約比對（TC-CHK-001）。'),
            ('折扣門檻', '「滿 1,000 元」包含剛好 1,000 元。未滿時顯示「未滿 1,000 元，無法使用」，不折抵。', 'Boundary value analysis（邊界值分析）：999／1,000／1,001 元（TC-CHK-004～006）。'),
            ('折扣碼期限', '過期的折扣碼顯示「折扣碼已過期」，不折抵，買家仍可用原價結帳。', '負面測試（TC-CHK-007）。'),
            ('防重複提交', '同一次結帳只能有一個 <code>Idempotency Key</code>（防止重送造成重複扣款的唯一識別碼）。買家在 1 秒內連點兩次「確認付款」，只能扣款 1 次並建立 1 筆訂單。', '異常操作＋狀態與金流查核（TC-CHK-002）。'),
            ('逾時重試', '付款逾時後按「重試付款」，要沿用原本的 <code>Idempotency Key</code>；後端收到相同的 Key 要回傳原交易，不可重複扣款或開單。', '失敗恢復（TC-CHK-003）。'),
        ],
    ),
)
spec_body += section(
    'contract',
    '共用資料契約 DC-CHK-001',
    '<div class="panel" id="DC-CHK-001"><h3>DC-CHK-001 · v1.0（金額計算與容差契約）</h3><p>單份範例文件自帶版本號 v1.0，所有結帳金額案例統一以這份契約為準。</p></div>'
    + table(
        ['條款', '定義'],
        [
            ('幣別與單位', '<code>TWD</code> 新台幣，整數元，不含小數。'),
            ('計算公式', '<code>實付金額 = 商品小計 - 折扣金額</code>（本範例：<code>1200 - 100 = 1100</code>）。'),
            ('折扣門檻', '商品小計 ≥ 1,000 元才折 100 元；小計不含運費。'),
            ('折扣期限', '<code>SAVE100</code>：2026-12-01 00:00:00 到 2026-12-12 23:59:59 (UTC+08:00)。'),
            ('四捨五入與容差', '不涉及百分比計算，不四捨五入；絕對容差 <strong>0 元</strong>。'),
            ('缺值與零值', '折扣欄為空視為「未使用折扣碼」（0 元）；若系統沒回傳商品小計，視為異常，不可當 0 處理。'),
            ('系統時間與時區', '統一記 <code>YYYY-MM-DD HH:mm:ss (UTC+08:00)</code>。'),
        ],
    ),
)
spec_body += section(
    'risk',
    '風險追溯與執行關卡',
    table(
        ['風險 / 契約', '對應情境與案例', '結果入口'],
        [
            ('<a href="quality-risk-assessment.html#RISK-CHK-001">RISK-CHK-001</a> / SPEC-CHK-001', '<a href="test-scenario-template.html#SCN-CHK-001">SCN-CHK-001</a> → <a href="test-case-template.html#TC-CHK-001">TC-CHK-001</a>、<a href="test-case-template.html#TC-CHK-002">TC-CHK-002</a>、<a href="test-case-template.html#TC-CHK-003">TC-CHK-003</a>', '<a href="run-log.html#RUN-CHK-001">RUN-CHK-001</a> → <a href="bug-report-template.html#DEF-CHK-001">DEF-CHK-001</a>'),
            ('<a href="quality-risk-assessment.html#RISK-CHK-002">RISK-CHK-002</a> / DC-CHK-001 v1.0', '<a href="test-scenario-template.html#SCN-CHK-001">SCN-CHK-001</a> → <a href="test-case-template.html#TC-CHK-004">TC-CHK-004</a>、<a href="test-case-template.html#TC-CHK-005">TC-CHK-005</a>、<a href="test-case-template.html#TC-CHK-006">TC-CHK-006</a>、<a href="test-case-template.html#TC-CHK-007">TC-CHK-007</a>', '<a href="run-log.html#RUN-CHK-001">RUN-CHK-001</a>'),
        ],
    )
    + '<p>結束條件：1) 選定的 7 案都有本輪有效證據；2) 沒有未解 S1，S2 已修復或經有權人簽核延期；3) 追溯表沒有未解釋缺口；4) 每個風險的實際覆蓋都達到目標，沒達到的差距要有人簽核。</p>',
)
spec_body += section(
    'questions',
    '待確認問題（保留 1 處 Unknown 示範）',
    '<div class="panel" id="Q-CHK-001"><h3>Q-CHK-001 · 退貨後已使用的 SAVE100 折扣碼要不要退回？</h3><p>目前狀態：<strong><code>Unknown</code></strong>｜責任人：林怡君（PM）｜處理原則：PM 尚未定案前，不可讓 AI 或 QA 自行補判準，暫不納入本輪結帳驗收；定案後另開新版規格與測試案例。</p></div>',
)
spec_body += section(
    'gates',
    'Approval（放文件最底）',
    '<p>Review 結果：<code>approved</code>（範圍、判準與 <code>DC-CHK-001 v1.0</code> 已確認；核准人：王志豪，2026-12-01 18:00 (UTC+08:00)）。</p>',
)

scenario_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>03 Test Scenario 把結帳流程拆成正常、失敗與邊界三種情境，清楚列出要選哪些案例，但不塞逐步點擊細節。</p></div>',
)
scenario_body += section('blank', '空白範本', blank(scenario_blank))
scenario_body += section(
    'sample',
    '填寫範例：使用折扣碼結帳與付款異常情境',
    '<div class="panel" id="SCN-CHK-001"><h3>SCN-CHK-001 · 使用折扣碼結帳與付款異常情境</h3><p><code>subjectRef: REQ-CHK-001</code>｜角色：已登入一般買家｜起始狀態：購物車是空的｜預設 Priority：<code>P1</code>（高風險案例可覆寫為 <code>P0</code>）。</p></div>'
    + table(
        ['路徑類型', '情境說明', '選取案例'],
        [
            ('正常路徑', '輸入 <code>SAVE100</code> 折抵 100 元並單次付款成功，訂單實付 1,100 元。', '<a href="test-case-template.html#TC-CHK-001">TC-CHK-001</a>（P0）'),
            ('異常操作', '網路延遲時 1 秒內連點兩次「確認付款」，只應扣款 1 次、建立 1 筆訂單。', '<a href="test-case-template.html#TC-CHK-002">TC-CHK-002</a>（P0）'),
            ('失敗恢復', '付款逾時後按下「重試付款」，只應沿用原交易，不可重複扣款或開單。', '<a href="test-case-template.html#TC-CHK-003">TC-CHK-003</a>（P0）'),
            ('邊界', '小計 999 元不能折，剛好 1,000 元與 1,001 元都折 100 元。', '<a href="test-case-template.html#TC-CHK-004">TC-CHK-004</a>、<a href="test-case-template.html#TC-CHK-005">TC-CHK-005</a>、<a href="test-case-template.html#TC-CHK-006">TC-CHK-006</a>（P1）'),
            ('失敗路徑', '輸入過期的折扣碼，不折抵，仍可用原價結帳。', '<a href="test-case-template.html#TC-CHK-007">TC-CHK-007</a>（P1）'),
        ],
    ),
)
scenario_body += section(
    'boundaries',
    '排除與假設',
    '<p>本情境沒有涵蓋：兩個付款請求同時抵達不同伺服器的併發測試、信用卡拒刷、折扣碼到期當下那一秒，以及退貨（受 <a href="test-spec-template.html#Q-CHK-001">Q-CHK-001</a> 影響）。</p>',
)
scenario_body += section(
    'trace',
    'Review 與執行追溯',
    '<p>完整步驟見 <a href="test-case-template.html#sample">04 Test Case</a>；本輪實際結果見 <a href="run-log.html#RUN-CHK-001">05 Test Run Record</a>。</p>'
    '<p>Review 結果：<code>approved</code>（覆核人：王志豪，2026-12-02 10:00 (UTC+08:00)）。</p>',
)

case_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>04 Test Case 在 <code>v0.4.0</code> 提供兩種模式：一般案例先用 7 欄精簡表（Batch table mode），高風險或要核對資料契約的案例再展開完整單案。實際結果一律寫在 <code>05 Run Record</code>，這裡不填 Pass／Fail。</p></div>',
)
case_body += section('blank', '空白範本', blank(case_blank))
case_body += section(
    'sample',
    '填寫範例：七案精簡表',
    '<h3>Batch table mode（一般案例精簡表）</h3>'
    + table(
        ['Case ID', '標題', '前置條件', '步驟', '預期結果', 'Oracle', 'Priority'],
        [
            ('TC-CHK-001', '[結帳／折扣計算] 小計 1,200 元套用 SAVE100，只扣 1 次 1,100 元', '購物車 1,200 元', '套用 SAVE100 → 按 1 次確認付款', '新增 1 筆 1,100 元扣款、1 筆訂單', 'DC-CHK-001 v1.0', 'P0'),
            ('TC-CHK-002', '[結帳／重複扣款] 網路延遲 2 秒時連點兩次「確認付款」，只應扣款 1 次', '購物車 1,200 元、延遲 2 秒', '1 秒內連點兩次確認付款', '新增 1 筆 1,100 元扣款、1 筆訂單', 'SPEC-CHK-001', 'P0'),
            ('TC-CHK-003', '[結帳／逾時重試] 付款逾時後按「重試付款」，應沿用原交易', '模擬付款逾時 1 次', '按確認付款 → 按重試付款', '新增 1 筆 1,100 元扣款、1 筆訂單', 'SPEC-CHK-001', 'P0'),
            ('TC-CHK-004', '[結帳／折扣門檻] 小計 999 元套用 SAVE100，不折抵', '購物車 999 元', '套用 SAVE100 → 確認付款', '不折抵，新增 1 筆 999 元扣款', 'DC-CHK-001 v1.0', 'P1'),
            ('TC-CHK-005', '[結帳／折扣門檻] 小計剛好 1,000 元套用 SAVE100，折 100 元', '購物車 1,000 元', '套用 SAVE100 → 確認付款', '新增 1 筆 900 元扣款', 'DC-CHK-001 v1.0', 'P1'),
            ('TC-CHK-006', '[結帳／折扣門檻] 小計 1,001 元套用 SAVE100，折 100 元', '購物車 1,001 元', '套用 SAVE100 → 確認付款', '新增 1 筆 901 元扣款', 'DC-CHK-001 v1.0', 'P1'),
            ('TC-CHK-007', '[結帳／折扣期限] 套用過期折扣碼，不折抵', '購物車 1,200 元', '套用 SAVE100-OLD → 確認付款', '不折抵，新增 1 筆 1,200 元扣款', 'SPEC-CHK-001', 'P1'),
        ],
    ),
)
case_body += section(
    'setup',
    '七案共用：開始前準備與 Cleanup',
    '<p>每一案都用自己的買家帳號，判準只看「本案新增幾筆」。這樣單獨跑、依序跑或重跑，結果都一樣。</p>'
    + table(
        ['項目', '內容'],
        [
            ('環境與版本', '<code>staging-checkout</code>，商店網址 <code>https://checkout.staging.shoplite.example</code>（虛構）；版本 <code>candidateSha: a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2</code>，在測試後台首頁核對。'),
            ('測試後台', '<code>https://checkout.staging.shoplite.example/test-console</code>，用來模擬金流逾時和重置買家，只有測試環境才有。'),
            ('買家帳號', '<code>buyer_tc001</code>～<code>buyer_tc007</code>，編號跟案例相同。密碼向 QA Owner 索取，不寫在文件裡。'),
            ('測試商品', '「經典帆布包」1,200 元、「測試商品 A」999 元、「測試商品 B」1,000 元、「測試商品 C」1,001 元。'),
            ('折扣碼', '<code>SAVE100</code>（2026-12-12 到期）；<code>SAVE100-OLD</code>（規則相同，2026-11-30 已到期，用來測過期，不必改系統時間）。'),
            ('金流查詢 API', '網址抄自 <code>staging-checkout</code> 的環境說明頁，只能查詢，不需要金鑰。在終端機（macOS Terminal 或 Git Bash）先執行：<code>export STAGING_PAY_API="https://pay.staging.shoplite.example"</code>'),
        ],
    )
    + '<h3>每案開始前</h3>'
    '<ol class="steps">'
    '<li>用本案的買家登入商店，確認購物車是空的。</li>'
    '<li>在終端機設定本案買家，例如 TC-CHK-002：<code>export BUYER=buyer_tc002</code></li>'
    '<li>執行查核指令 <code>curl -s "$STAGING_PAY_API/v1/charges?buyer=$BUYER"</code>，記下 <code>charges</code> 陣列目前有幾筆。</li>'
    '<li>開啟「我的訂單」，記下目前有幾筆訂單。</li>'
    '</ol>'
    '<h3>每案做完後 Cleanup</h3>'
    '<ol class="steps">'
    '<li>先確認截圖和 API 回應都存好了，再往下做。</li>'
    '<li>在測試後台點「買家重置」，輸入本案買家，按「重置」。系統會取消本案訂單、退款並清空購物車；扣款紀錄會留著，所以下次開始前要重新記筆數。</li>'
    '<li>在測試後台的「金流模擬器」輸入本案買家，確認「下一次付款回應」是「正常」；不是就改回來，按「儲存」。</li>'
    '<li>把開發者工具 Network 分頁的節流選單改回「No throttling」。</li>'
    '</ol>',
)
case_body += section(
    'main-case',
    '完整單案：TC-CHK-002',
    '<div class="panel" id="TC-CHK-002"><h3>TC-CHK-002 v1.0｜[結帳／重複扣款] 網路延遲 2 秒時連點兩次「確認付款」，只應扣款 1 次</h3><p>追溯：<a href="quality-risk-assessment.html#RISK-CHK-001">RISK-CHK-001</a> ↔ <a href="test-spec-template.html#SPEC-CHK-001">SPEC-CHK-001</a> ↔ <a href="test-scenario-template.html#SCN-CHK-001">SCN-CHK-001</a>｜Priority：<code>P0</code>｜自動化適合度：可自動化（Playwright 操作畫面、API 查核扣款，截圖由人看）。</p></div>'
    + table(
        ['欄位', '內容'],
        [
            ('Preconditions', '做完<a href="#setup">開始前準備</a>；買家 <code>buyer_tc002</code>，已記下扣款與訂單的筆數。'),
            ('Test Data', '「經典帆布包」1,200 元、折扣碼 <code>SAVE100</code>、預期實付 1,100 元（依 <a href="test-spec-template.html#DC-CHK-001">DC-CHK-001 v1.0</a>，容差 0 元）。'),
            ('停止條件', '看到重複扣款或兩筆訂單，就不要再按付款；做完步驟 7～9 的查核、存好證據，再做 Cleanup。要重跑確認重現率，須 Decision owner 同意。'),
            ('證據要求', '系統時間、交易編號、訂單編號、付款請求的 <code>Idempotency-Key</code>、測試前後的扣款紀錄。截圖要遮蔽帳號與卡號，卡號最多只留末四碼，並保留沒畫框的原圖。'),
        ],
    )
    + table(
        ['步驟', '操作（照畫面原字、一步一動作）', '預期結果／檢查點'],
        [
            ('1', '開啟「經典帆布包」商品頁，點「加入購物車」。', 'CP1：購物車顯示 1 件商品。'),
            ('2', '進入「結帳頁」。', 'CP2：「商品小計」顯示 1,200 元。'),
            ('3', '在「折扣碼」輸入 <code>SAVE100</code>，點「套用」。', 'CP3：「折扣金額」顯示 -100 元，「應付金額」顯示 1,100 元。'),
            ('4', '按 <code>F12</code> 開啟開發者工具的 Network 分頁，勾選「Preserve log」。', 'CP4：「Preserve log」已勾選，換頁後請求紀錄仍會保留。'),
            ('5', '在節流選單（預設「No throttling」）新增自訂設定，Latency 填 2000 ms，存檔後選用它。', 'CP5：節流選單顯示剛才新增的設定。'),
            ('6', '在 1 秒內連點「確認付款」2 次。', 'CP6：第 1 次點擊後按鈕變成「處理中」且不能再點；Network 分頁只有 1 筆 <code>POST /v1/payments</code>。'),
            ('7', '點開每一筆 <code>POST /v1/payments</code>，抄下 Request Headers 裡的 <code>Idempotency-Key</code>。', 'CP7：只有 1 個 Key。'),
            ('8', '等畫面顯示「付款完成」，開啟「我的訂單」。', 'CP8：本案新增 1 筆訂單。'),
            ('9', '在終端機執行查核指令 <code>curl -s "$STAGING_PAY_API/v1/charges?buyer=$BUYER"</code>。', 'CP9：<code>charges</code> 比開始前多 1 筆，新增那筆的 <code>amount</code> 是 1100。'),
            ('10', '照<a href="#setup">上面的步驟</a>做 Cleanup。', '購物車是空的，節流選單回到「No throttling」。'),
        ],
    ),
)
case_body += section(
    'other-cases',
    '其他六案的步驟',
    '<p class="small">每案的截圖要包含付款結果與「我的訂單」，並存下查核指令的回應。六案都先做完<a href="#setup">開始前準備</a>，最後都要做 Cleanup。</p>'
    '<div class="panel" id="TC-CHK-001"><h3>TC-CHK-001｜[結帳／折扣計算] 小計 1,200 元套用 SAVE100，只扣 1 次 1,100 元</h3><p>Priority：<code>P0</code>｜買家：<code>buyer_tc001</code></p>'
    '<ol class="steps">'
    '<li>開啟「經典帆布包」商品頁，點「加入購物車」，進入「結帳頁」 → CP1：「商品小計」顯示 1,200 元。</li>'
    '<li>在「折扣碼」輸入 <code>SAVE100</code>，點「套用」 → CP2：「折扣金額」顯示 -100 元，「應付金額」顯示 1,100 元。</li>'
    '<li>點 1 次「確認付款」 → CP3：畫面顯示「付款完成」。</li>'
    '<li>開啟「我的訂單」，再執行查核指令 → CP4：本案新增 1 筆訂單、1 筆扣款，<code>amount</code> 是 1100。</li>'
    '</ol></div>'
    '<div class="panel" id="TC-CHK-003"><h3>TC-CHK-003｜[結帳／逾時重試] 付款逾時後按「重試付款」，應沿用原交易</h3><p>Priority：<code>P0</code>｜買家：<code>buyer_tc003</code></p>'
    '<ol class="steps">'
    '<li>開啟測試後台的「金流模擬器」，買家填 <code>buyer_tc003</code>，「下一次付款回應」選「逾時（已扣款，但不回應）」，按「儲存」 → CP1：畫面顯示「設定已生效，只影響下一次付款」。</li>'
    '<li>回到商店，把「經典帆布包」加入購物車，進入「結帳頁」，套用 <code>SAVE100</code> → CP2：「應付金額」顯示 1,100 元。</li>'
    '<li>按 <code>F12</code> 開啟 Network 分頁，勾選「Preserve log」，再點「確認付款」，等大約 30 秒 → CP3：畫面顯示「付款逾時」和「重試付款」按鈕。</li>'
    '<li>點 1 次「重試付款」 → CP4：畫面顯示「付款完成」。模擬器只影響一次，之後會自動回到「正常」。</li>'
    '<li>在 Network 分頁點開兩筆 <code>POST /v1/payments</code>，比對 Request Headers → CP5：兩筆的 <code>Idempotency-Key</code> 相同。</li>'
    '<li>開啟「我的訂單」，再執行查核指令 → CP6：本案新增 1 筆訂單、1 筆扣款，<code>amount</code> 是 1100。</li>'
    '</ol></div>'
    '<h3>TC-CHK-004～007：步驟相同，換資料</h3>'
    '<ol class="steps">'
    '<li>把下表的商品加入購物車，進入「結帳頁」 → CP1：「商品小計」跟商品單價相同。</li>'
    '<li>在「折扣碼」輸入下表的折扣碼，點「套用」 → CP2：訊息、折扣金額與應付金額跟下表相同。</li>'
    '<li>點 1 次「確認付款」 → CP3：畫面顯示「付款完成」。</li>'
    '<li>開啟「我的訂單」，再執行查核指令 → CP4：本案新增 1 筆訂單、1 筆扣款，金額跟下表的應付金額相同。</li>'
    '</ol>'
    + table(
        ['Case ID', '買家', '商品', '折扣碼', '套用後的訊息', '折扣金額', '應付金額'],
        [
            ('<span id="TC-CHK-004">TC-CHK-004</span>', '<code>buyer_tc004</code>', '測試商品 A（999 元）', '<code>SAVE100</code>', '未滿 1,000 元，無法使用', '0 元', '999 元'),
            ('<span id="TC-CHK-005">TC-CHK-005</span>', '<code>buyer_tc005</code>', '測試商品 B（1,000 元）', '<code>SAVE100</code>', '已套用', '-100 元', '900 元'),
            ('<span id="TC-CHK-006">TC-CHK-006</span>', '<code>buyer_tc006</code>', '測試商品 C（1,001 元）', '<code>SAVE100</code>', '已套用', '-100 元', '901 元'),
            ('<span id="TC-CHK-007">TC-CHK-007</span>', '<code>buyer_tc007</code>', '經典帆布包（1,200 元）', '<code>SAVE100-OLD</code>', '折扣碼已過期', '0 元', '1,200 元'),
        ],
    ),
)
case_body += section(
    'records',
    '執行紀錄與 Review',
    '<p>實際執行結果只放 <a href="run-log.html#RUN-CHK-001">05 Test Run Record（RUN-CHK-001）</a>，缺陷見 <a href="bug-report-template.html#DEF-CHK-001">06 Defect Report（DEF-CHK-001）</a>。</p>'
    '<p>Review 結果：<code>approved</code>（七案都對應到風險與核准判準，步驟別人也能照做；覆核人：王志豪，2026-12-02 11:30 (UTC+08:00)）。</p>',
)
run_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>05 Test Run Record（Run Log）以「只能追加、不能覆蓋」的方式記錄每一輪實際測試結果。修好之後要重測，一律開新的 Run，保留原本的 Fail。</p></div>',
)
run_body += section('blank', '空白範本', blank(run_blank))
run_body += section(
    'sample',
    '填寫範例：RUN-CHK-001（6 Pass / 1 Fail）',
    '<div class="panel" id="RUN-CHK-001"><h3>RUN-CHK-001 · 結帳折扣碼與防重複扣款首輪執行</h3><p><code>subjectRef: REQ-CHK-001</code>｜<code>testedSha: a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2</code>｜執行人：陳柏宇｜環境：<code>staging-checkout</code>（Chrome 159、獨立測試環境）。</p><p>範圍：TC-CHK-001～007｜資料重置：每案做完用測試後台「買家重置」｜案例版本 v1.0、資料契約 DC-CHK-001 v1.0。</p></div>'
    + table(
        ['Event ID', 'Attempt', 'Started–Ended (UTC+08:00)', '指令／程序', 'Exit code', '筆數', 'P/F/B/S', '警告或重試原因', 'Artifact／Hash'],
        [
            ('EVT-CHK-001', '1', '2026-12-02 14:00:10–14:32:40', '手動＋Playwright，七案各跑 1 次', '1', '7', '6/1/0/0', 'TC-CHK-002 出現重複扣款，停止該案並留證', 'checkout-run-001-a1.zip / sha256:9f2c...8a11'),
            ('EVT-CHK-002', '2', '2026-12-02 14:35:05–14:38:20', '手動，只重跑 TC-CHK-002', '1', '1', '0/1/0/0', '確認能不能重現，林怡君同意', 'checkout-run-001-a2.zip / sha256:41d7...c03e'),
            ('EVT-CHK-003', '3', '2026-12-02 14:40:00–14:43:10', '手動，只重跑 TC-CHK-002', '1', '1', '0/1/0/0', '同上，3 次都重現', 'checkout-run-001-a3.zip / sha256:b86a...5f92'),
        ],
    )
    + '<p class="small">Hash 在這裡縮寫，實際填寫要放完整的 64 碼。</p>',
)
run_body += section(
    'coverage',
    '逐案結果（Case results）',
    table(
        ['Case ID', '資料列 / 檢查點', '實際結果', 'Status', 'Defect / 證據'],
        [
            ('<a href="test-case-template.html#TC-CHK-001">TC-CHK-001</a>', '1,200 元 + SAVE100 / CP1–CP4', '新增 1 筆 1,100 元扣款（TX-9001）、1 筆訂單。', 'Pass', 'EV-CHK-001（原圖＋遮蔽圖）'),
            ('<a href="test-case-template.html#TC-CHK-002">TC-CHK-002</a>', '連點兩次 / CP6–CP9', '送出 2 筆付款請求，兩筆的 Idempotency Key 不同；新增 2 筆各 1,100 元扣款（TX-9002、TX-9003）、2 筆訂單。另外重跑 2 次，結果相同。', 'Fail', '<a href="bug-report-template.html#DEF-CHK-001">DEF-CHK-001</a> · EV-CHK-002'),
            ('<a href="test-case-template.html#TC-CHK-003">TC-CHK-003</a>', '逾時重試 / CP1–CP6', '重試帶同一個 Idempotency Key，後端回傳原交易 TX-9004；新增 1 筆 1,100 元扣款、1 筆訂單。', 'Pass', 'EV-CHK-003（API 回應紀錄）'),
            ('<a href="test-case-template.html#TC-CHK-004">TC-CHK-004</a>', '999 元 / CP1–CP4', '顯示「未滿 1,000 元，無法使用」；新增 1 筆 999 元扣款（TX-9005）。', 'Pass', 'EV-CHK-004'),
            ('<a href="test-case-template.html#TC-CHK-005">TC-CHK-005</a>', '1,000 元 / CP1–CP4', '折 100 元；新增 1 筆 900 元扣款（TX-9006）。', 'Pass', 'EV-CHK-005'),
            ('<a href="test-case-template.html#TC-CHK-006">TC-CHK-006</a>', '1,001 元 / CP1–CP4', '折 100 元；新增 1 筆 901 元扣款（TX-9007）。', 'Pass', 'EV-CHK-006'),
            ('<a href="test-case-template.html#TC-CHK-007">TC-CHK-007</a>', 'SAVE100-OLD / CP1–CP4', '顯示「折扣碼已過期」；新增 1 筆 1,200 元扣款（TX-9008）。', 'Pass', 'EV-CHK-007'),
        ],
    )
    + '<p>完成率 = <code>(6+1)/7 = 100%</code>。TC-CHK-002 重跑的 2 次只用來算重現率，不重複算進完成率。完成率不等於通過率；本輪最終 Run 狀態為 <strong><code>Fail</code></strong>。</p>',
)
run_body += section(
    'readiness',
    '證據規範與 Review',
    '<ul>'
    '<li>截圖：用紅框標出兩筆重複扣款紀錄，遮蔽帳號與測試卡號，卡號最多只留末四碼，並另外保留 1 份沒畫框的原圖。</li>'
    '<li>視窗設定：若測試期間改過瀏覽器 viewport（瀏覽器可視視窗尺寸）或縮放比例，操作後讀回實際數值確認，測完還原。</li>'
    '<li>就緒檢查：開跑前已核對版本、七個買家帳號、金流查詢 API 與測試後台都能用，<code>DC-CHK-001 v1.0</code> 已核准。</li>'
    '</ul>'
    '<p>Review 結果：<code>accepted</code>（證據齊全且可重現；覆核人：王志豪，2026-12-02 15:20 (UTC+08:00)）。</p>',
)
bug_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>06 Defect Report 記錄清楚的重現步驟、實際與預期差異、截圖證據與嚴重度。QA 建議與委託方裁定分開並存，不能互相覆寫。</p></div>',
)
bug_body += section('blank', '空白範本', blank(bug_blank))
bug_body += section(
    'sample',
    '填寫範例：DEF-CHK-001（連點觸發重複扣款）',
    '<div class="panel" id="DEF-CHK-001"><h3>DEF-CHK-001 · 連點「確認付款」觸發重複扣款（兩筆 1,100 元交易）</h3><p>狀態：<code>Triaged</code>｜最終等級：<strong><code>S1</code></strong>｜成因分類：<code>product</code>｜<code>subjectRef: REQ-CHK-001</code>｜<code>testedSha: a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2</code>。</p></div>'
    + table(
        ['欄位', '內容'],
        [
            ('環境與回報', '<code>staging-checkout</code> / Chrome 159｜回報人：陳柏宇｜時間：2026-12-02 14:50 (UTC+08:00)'),
            ('影響與重現率', '單一買家被多扣 1,100 元（共 2,200 元）並建立 2 筆相同訂單；重現率：<strong><code>3/3</code></strong>。'),
            ('前置條件', '照 04 的<a href="test-case-template.html#setup">開始前準備</a>做完，買家用 <code>buyer_tc002</code>。'),
            ('重現步驟', '1. 把「經典帆布包」（1,200 元）加入購物車，進入「結帳頁」。2. 在「折扣碼」輸入 <code>SAVE100</code>，點「套用」，確認「應付金額」是 1,100 元。3. 在開發者工具的 Network 分頁把延遲設成 2000 ms。4. 在 1 秒內連點「確認付款」2 次。5. 開啟「我的訂單」，再執行查核指令 <code>curl -s "$STAGING_PAY_API/v1/charges?buyer=$BUYER"</code>。'),
            ('Expected vs Actual', '預期：新增 1 筆 1,100 元扣款與 1 筆訂單。實際：新增 2 筆 1,100 元扣款（<code>TX-9002</code>、<code>TX-9003</code>）與 2 筆訂單。'),
            ('證據', 'EV-CHK-002 截圖（紅框標註兩筆交易，已遮蔽帳號與卡號）＋沒畫框的原圖＋兩筆付款請求的 log。'),
            ('已確認的事實', '兩筆付款請求的 <code>Idempotency Key</code>（防止重送造成重複扣款的唯一識別碼）不同，所以後端把它們當成兩次結帳。相同的 Key 依序重送時，後端會回傳原交易，見 <a href="test-case-template.html#TC-CHK-003">TC-CHK-003</a>。'),
            ('推測成因', '每次點「確認付款」，前端都產生新的 Key，而且按鈕停用得太慢，擋不住第 2 次點擊。待開發工程師確認，修好後補 <code>Fixed SHA</code>。'),
        ],
    ),
)
bug_body += section(
    'reproduction',
    '重現紀錄：3 次都發生',
    table(
        ['Event ID', 'Attempt', '新增扣款', '交易編號', '結果'],
        [
            ('EVT-CHK-001', '1', '2 筆，共 2,200 元', 'TX-9002、TX-9003', '重現'),
            ('EVT-CHK-002', '2', '2 筆，共 2,200 元', 'TX-9009、TX-9010', '重現'),
            ('EVT-CHK-003', '3', '2 筆，共 2,200 元', 'TX-9011、TX-9012', '重現'),
        ],
    )
    + '<p>每次都先重置買家、重新記筆數再跑；執行時間見 <a href="run-log.html#RUN-CHK-001">RUN-CHK-001</a>。</p>',
)
bug_body += section(
    'severity',
    'Severity 判定與分級原則',
    table(
        ['判定方', '等級', '依據', '判定者', '日期'],
        [
            ('QA 建議', 'S1', '重複扣款屬金流錯誤，即使事後可退款仍列 S1。', '陳柏宇', '2026-12-02'),
            ('委託方裁定', 'S1', '同意列 S1，阻擋雙十二活動前上線。', '林怡君', '2026-12-02'),
        ],
    )
    + '<p>修復 Priority 由專案排程決定（本案排為最高），與案例 Priority（<code>P0</code>）和缺陷 Severity（<code>S1</code>）分開記錄。</p>',
)
bug_body += section(
    'retest',
    '詳細 Run 關聯與重測計畫',
    table(
        ['Run ID', 'Case ID', '資料列', 'Attempt', '失敗步驟', '原始證據', '重測 Run'],
        [
            ('<a href="run-log.html#RUN-CHK-001">RUN-CHK-001</a>', '<a href="test-case-template.html#TC-CHK-002">TC-CHK-002</a>', '連點兩次', '1、2、3', '步驟 6–9 / CP6–CP9', 'EV-CHK-002', '待修復後開新 Run'),
        ],
    )
    + '<p>修復後必開新 Run 重測 <code>TC-CHK-002</code>，並回歸其他六案，因為每一案都會按「確認付款」，都受這次修改影響。原本的 Fail 不可刪除。</p>',
)
bug_body += section(
    'reports',
    'Disposition（放文件最底）',
    '<p>本缺陷<strong>不延期、不接受帶病上線</strong>，須修復並驗證通過後才可放行。目前狀態統一記於上方摘要（<code>Triaged</code>）。</p>',
)

quality_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>07 Release Quality Summary（放行品質摘要）把已知問題、執行完整性、結束條件與未測部分攤開在同一張表上，最後交由人類決定要不要上線。</p></div>',
)
quality_body += section('blank', '空白範本', blank(quality_blank))
quality_body += section(
    'sample',
    '填寫範例：全部執行完，仍未達成結束條件',
    '<div class="panel" id="SUM-CHK-001"><h3>SUM-CHK-001 · ShopLite 結帳折扣碼放行品質摘要</h3><p><code>subjectRef: REQ-CHK-001</code>｜<code>testedSha: a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2</code>｜環境：<code>staging-checkout</code>｜覆核方式：<strong>真人獨立覆核</strong>（王志豪）。</p></div>'
    + table(
        ['面向', '本輪事實與證據', '缺口與下一步'],
        [
            ('已知問題', '1 筆未解 <code>S1</code>：<a href="bug-report-template.html#DEF-CHK-001">DEF-CHK-001</a>（連點重複扣款，<code>Triaged</code>，無延期核准）。', '前端改成同一次結帳只用一個 Idempotency Key（防止重送造成重複扣款的唯一識別碼），並在第 1 次點擊就停用按鈕；修好後開新 Run 重測。'),
            ('執行完整性', '選定 7 案，6 Pass / 1 Fail / 0 Blocked / 0 Skipped / 0 Not Run；完成率 <code>(6+1)/7 = 100%</code>。', '完成率 100% 不代表可以上線。'),
            ('結束條件判定', '條件 1 通過（7 案都有本輪證據）；條件 2 未過（仍有 1 筆未解 S1）；條件 3 通過（追溯無缺口）；條件 4 未過（RISK-CHK-001 沒達到目標，差距沒人簽核）。', '未達成結束條件。'),
            ('未測部分', '兩個付款請求同時抵達不同伺服器的併發測試、信用卡拒刷、折扣碼到期當下那一秒，以及退貨是否退回 <code>SAVE100</code>（<a href="test-spec-template.html#Q-CHK-001">Q-CHK-001</a>，<code>Unknown</code>）。', '併發測試要先有兩台伺服器的環境：重測前由林怡君決定準備環境補測，或簽核這個差距。退貨規則也等林怡君定案。'),
        ],
    )
    + '<h3>覆蓋：目標與實際</h3>'
    + table(
        ['Risk ID', '產品區域', 'Target', 'Actual', '差距與處置'],
        [
            ('<a href="quality-risk-assessment.html#RISK-CHK-001">RISK-CHK-001</a>', '結帳與金流', '3', '2+', '單次付款、連點、逾時重試都測了；併發沒測，還不到最高規格。'),
            ('<a href="quality-risk-assessment.html#RISK-CHK-002">RISK-CHK-002</a>', '折扣規則', '2', '2', '達到目標：正常、門檻前後與過期都測了。'),
        ],
    )
    + '<p>Run 清單：<a href="run-log.html#RUN-CHK-001">RUN-CHK-001</a>（<code>staging-checkout</code>，2026-12-02，Fail）。本次證據不證明：正式環境、Chrome 以外的瀏覽器，以及大量買家同時結帳的表現。</p>'
    '<div class="summary"><strong>推導摘要（模擬範例）：Blocked</strong><p>7 案都跑完了，但仍有 1 筆未解 S1（<code>DEF-CHK-001</code>）。依優先順序 <code>Blocked &gt; At Risk &gt; Unknown &gt; Ready</code>，測試判定為 <code>Blocked</code>。</p><p><code>Hold</code> 不在這個順序裡：它是 Decision owner 決定暫緩，或核准過期時才會出現的狀態。</p></div>',
)
quality_body += section(
    'decision',
    'Human decision record（放文件最底）',
    table(
        ['角色', '結論與紀錄'],
        [
            ('QA Owner 建議', '陳柏宇：建議 <code>No-Go</code>（未解 S1 阻擋上線）。'),
            ('獨立覆核人', '王志豪：<code>approved</code>（確認證據與 <code>Blocked</code> 推導一致，2026-12-02 16:00 (UTC+08:00)）。'),
            ('Decision owner 決定', '林怡君：<strong><code>No-Go</code></strong>（修好並重測通過前不上線；最晚 2026-12-09 重新決定；2026-12-02 16:30 (UTC+08:00)）。'),
        ],
    )
    + '<p>Override／waiver：<code>no</code>（本輪不使用豁免放行）。</p>',
)

EVIDENCE_URL = 'https://github.com/shoplite/checkout-web/actions/runs/1001'
status_json_example = json.dumps({
    'contractVersion': '1.1.0',
    'snapshotId': 'shoplite--checkout-web--20261202',
    'repository': {
        'name': 'checkout-web',
        'url': 'https://github.com/shoplite/checkout-web',
        'releaseTarget': 'release/2026.12-save100',
        'branch': 'release/2026.12-save100',
        'fullSha': SHA,
    },
    'objective': 'Decide whether SAVE100 and the double-click guard can ship before the 2026-12-12 promotion.',
    'environment': 'staging-checkout; Chrome 159',
    'testedScope': ['SAVE100 discount, threshold and expiry', 'double-click payment', 'payment timeout and retry'],
    'excludedScope': ['concurrent requests across servers', 'card declines', 'the second the coupon expires', 'coupon refund on return (Q-CHK-001)'],
    'releaseAssessment': {
        'status': 'blocked',
        'rationale': 'Open S1 DEF-CHK-001: double-clicking Confirm Payment charges twice, reproduced 3/3.',
        'decidedAt': '2026-12-02T16:30:00+08:00',
        'expiresAt': '2026-12-09T16:30:00+08:00',
        'qaOwner': 'QA owner',
        'reviewer': 'Independent QA reviewer',
        'decisionOwner': 'Product manager',
    },
    'summary': {
        'effortLevel': 'high',
        'coverage': '2+',
        'quality': 'bad',
        'comment': f'{PASSED} Pass / {FAILED} Fail across {len(CASES)} selected cases.',
    },
    'productAreas': [
        {
            'id': 'checkout-payment',
            'name': 'Checkout and payment',
            'effortLevel': 'high',
            'executionState': 'complete',
            'coverage': RISKS['RISK-CHK-001'][1],
            'targetCoverage': RISKS['RISK-CHK-001'][0],
            'quality': 'bad',
            'comment': 'RISK-CHK-001: duplicate charge on double-click; concurrency not tested.',
            'evidenceLinks': [EVIDENCE_URL],
        },
        {
            'id': 'coupon-rules',
            'name': 'Coupon rules',
            'effortLevel': 'medium',
            'executionState': 'complete',
            'coverage': RISKS['RISK-CHK-002'][1],
            'targetCoverage': RISKS['RISK-CHK-002'][0],
            'quality': 'good',
            'comment': 'RISK-CHK-002: threshold and expiry cases passed.',
            'evidenceLinks': [EVIDENCE_URL],
        },
    ],
    'gates': [
        {'id': 'G3', 'title': 'Required checks completed', 'note': 'All 7 selected cases ran, but the concurrency tests needed for target 3 have not.', 'state': 'blocked'},
        {'id': 'G6', 'title': 'Release decision recorded', 'note': 'No-Go recorded by the decision owner.', 'state': 'complete'},
    ],
    'runs': [{'runId': 'RUN-CHK-001', 'executedAt': '2026-12-02T14:43:10+08:00', 'evidenceUrl': EVIDENCE_URL}],
    'provenance': {
        'generatedAt': '2026-12-02T16:35:00+08:00',
        'syncedAt': '2026-12-02T16:45:00+08:00',
        'sourceSha': SHA,
    },
    'dataStatus': 'fresh',
    'publicDisclosure': 'public',
}, indent=2)

status_body = section(
    'purpose',
    '這份文件回答什麼',
    '<div class="intro"><p>08 Dashboard Status Contract 說明怎麼把核准後的 <code>07</code> 摘要，投影成給公開看板讀的唯讀 JSON。它不自己產生第二份判斷。</p></div>',
)
status_body += section('blank', '空白範本', blank(status_blank))
status_body += section(
    'sample',
    '填寫範例：把 SUM-CHK-001 投影成 Blocked JSON',
    table(
        ['欄位映射與詞彙說明', '範例與白話解釋'],
        [
            ('<code>subjectRef</code> → JSON <code>repository</code>', '從 <code>REQ-CHK-001</code> 展開出 <code>name</code>、<code>url</code>、<code>releaseTarget</code>、<code>branch</code>。'),
            ('<code>testedSha</code> → <code>fullSha</code> / <code>sourceSha</code>', 'Markdown 寫 <code>testedSha</code>；JSON 契約保留欄位名 <code>repository.fullSha</code> 與 <code>provenance.sourceSha</code>。'),
            ('<code>G3 / G6</code>（關卡代號）', '<code>G3</code> 代表必要測試是否完成；<code>G6</code> 代表負責人是否已留下發布決定。'),
            ('<code>provenance</code>（來源追蹤）', '記錄這份 JSON 是何時產生、何時同步、對應哪一版 SHA。'),
            ('<code>allowlist</code>（公開白名單）', '只有清單上允許的欄位才能公開，禁止帳號、金鑰、個資與內部網址。'),
            ('<code>atomic manifest</code>（整批切換清單）', '整份資料驗證通過才一起換成新版，避免讀到一半的新舊混雜資料。'),
            ('<code>last-known-good</code>（上一份可用舊版）', '如果新產生的 JSON 格式錯了，就保留上一份驗證通過的舊版資料，並把資料狀態標成失敗。'),
        ],
    )
    + '<p>下面是完整的 JSON，可通過 <code>schema/test-status.schema.json</code> 驗證。公開版只寫職稱，不寫人名；repo 與 Actions 網址都是虛構的。</p>'
    + '<pre class="template">' + escape(status_json_example) + '</pre>',
)
status_body += section(
    'rules',
    '狀態規則與 JSON Enum 對照',
    table(
        ['狀態（顯示名稱 / JSON enum）', '判定說明'],
        [
            ('Blocked / <code>"blocked"</code>', '有未解 S1、未獲接受的 S2 或已確認關鍵路徑失敗；本例 <code>SUM-CHK-001</code> 對應此狀態。'),
            ('At Risk / <code>"at-risk"</code>', '無阻斷問題，但有剩餘缺陷或已接受風險。'),
            ('Unknown / <code>"unknown"</code>', '沒有已知阻斷，但證據、判準或覆核不足。'),
            ('Ready / <code>"ready"</code>', '四面向都支援測試交付且無剩餘缺陷；實際上線仍需人類具名 <code>Go</code>。'),
            ('Hold / <code>"hold"</code>（schema 1.1.0）', '不是測試判定。Decision owner 在 <code>07</code> 的人類決策紀錄寫了 <code>Hold</code>，或核准過期時才用；保留原核准紀錄與重測條件。'),
            ('Data Status（JSON enum）', '<code>"fresh"</code> / <code>"stale"</code> / <code>"invalid"</code> / <code>"not-configured"</code> / <code>"unreachable"</code>，只說明資料是否可用，不等於產品好壞。'),
        ],
    ),
)
status_body += section(
    'recovery',
    '修正與公開揭露覆核（放文件最底）',
    '<p>來源改版時先重跑受影響案例並保留舊 Run；若 JSON 驗證失敗，維持 <code>last-known-good</code> 並通報負責人。公開揭露覆核：王志豪 / <code>approved</code> / 2026-12-02 16:40 (UTC+08:00)。</p>',
)

PAGES = {
    'index.html': page('index.html', 'QA 文件範本與範例', '用 ShopLite 電商結帳與折扣碼案例，練習從申請一路追到 No-Go。', index_body, [('blank', '文件入口'), ('sample', '追溯鏈'), ('use', '如何套用'), ('confirm', '維護與邊界')]),
    'qa-test-request.html': page('qa-test-request.html', '00 QA Test Request', '測試申請｜範圍、授權邊界與全案主檔', request_body, [('purpose', '用途'), ('blank', '空白範本'), ('sample', '填寫範例'), ('roles', '角色'), ('questions', '待確認問題')]),
    'quality-risk-assessment.html': page('quality-risk-assessment.html', '01 Quality Risk Assessment', '風險評估｜風險分級、測試深度與殘餘風險', risk_body, [('purpose', '用途'), ('blank', '空白範本'), ('guide', '覆蓋深度表'), ('sample', '填寫範例'), ('trace', 'Review 與追溯')]),
    'test-spec-template.html': page('test-spec-template.html', '02 Test Specification', '測試規格｜測法、資料契約 DC-CHK-001 與核准', spec_body, [('purpose', '用途'), ('blank', '空白範本'), ('sample', '填寫範例'), ('contract', '資料契約'), ('risk', '追溯與關卡'), ('questions', '待確認問題'), ('gates', 'Approval')]),
    'test-scenario-template.html': page('test-scenario-template.html', '03 Test Scenario', '測試情境｜正常、失敗與邊界路徑', scenario_body, [('purpose', '用途'), ('blank', '空白範本'), ('sample', '填寫範例'), ('boundaries', '排除與假設'), ('trace', 'Review 與追溯')]),
    'test-case-template.html': page('test-case-template.html', '04 Test Case', '測試案例｜精簡表與完整單案步驟', case_body, [('purpose', '用途'), ('blank', '空白範本'), ('sample', '精簡表'), ('setup', '準備與 Cleanup'), ('main-case', '完整單案'), ('other-cases', '其他案例'), ('records', '執行紀錄與 Review')]),
    'run-log.html': page('run-log.html', '05 Test Run Record', '執行紀錄（Run Log）｜逐案結果與證據保留', run_body, [('purpose', '用途'), ('blank', '空白範本'), ('sample', 'Attempt log'), ('coverage', '逐案結果'), ('readiness', '證據與 Review')]),
    'bug-report-template.html': page('bug-report-template.html', '06 Defect Report', '缺陷報告｜重現步驟、嚴重度與處置', bug_body, [('purpose', '用途'), ('blank', '空白範本'), ('sample', '填寫範例'), ('reproduction', '重現紀錄'), ('severity', 'Severity 判定'), ('retest', 'Run 關聯與重測'), ('reports', 'Disposition')]),
    'quality-report.html': page('quality-report.html', '07 Release Quality Summary', '放行品質摘要｜完成率 100% 仍有 S1', quality_body, [('purpose', '用途'), ('blank', '空白範本'), ('sample', '填寫範例'), ('decision', '人類決策紀錄')]),
    'dashboard-status-contract.html': page('dashboard-status-contract.html', '08 Dashboard Status Contract', '公開投影｜JSON Enum 與欄位映射', status_body, [('purpose', '用途'), ('blank', '空白範本'), ('sample', '欄位映射與範例'), ('rules', '狀態規則'), ('recovery', '修正與覆核')]),
}


class EnglishPage(HTMLParser):
    """Translate visible text and labels without changing IDs or document structure."""
    def __init__(self, translations):
        super().__init__(convert_charrefs=True)
        self.translations = translations
        self.parts = []
        self.in_style = False
        self.language_link = False

    def translate(self, value):
        if re.search('[\u3400-\u9fff]', value):
            if value not in self.translations:
                raise ValueError('Missing English translation: ' + repr(value[:120]))
            return self.translations[value]
        out = (
            value.replace('。', '.')
            .replace('／', ' / ')
            .replace('；', '; ')
            .replace('：', ': ')
            .replace('，', ', ')
            .replace('、', ', ')
            .replace('～', '–')
            .replace('｜', ' | ')
            .replace('（', ' (')
            .replace('）', ')')
        )
        out = re.sub(r'[ \t]{2,}', ' ', out)
        return out

    def handle_decl(self, decl):
        self.parts.append('<!' + decl + '>')

    def handle_starttag(self, tag, attrs):
        self.in_style = tag == 'style' or self.in_style
        self.language_link = tag == 'a' and dict(attrs).get('class') == 'language-switch'
        translated = []
        for key, value in attrs:
            if value is None:
                translated.append(key)
                continue
            if key in ('aria-label', 'data-label', 'title', 'data-copied', 'data-failed'):
                value = self.translate(value)
            elif tag == 'html' and key == 'lang':
                value = 'en'
            elif self.language_link and key in ('lang', 'hreflang'):
                value = 'zh-Hant-TW'
            elif key == 'href':
                value = value.replace('.en.html', '.html') if self.language_link else value.replace('.html', '.en.html')
            translated.append(key + '="' + escape(value, quote=True) + '"')
        self.parts.append('<' + tag + (' ' if translated else '') + ' '.join(translated) + '>')

    def handle_endtag(self, tag):
        self.parts.append('</' + tag + '>')
        if tag == 'style':
            self.in_style = False
        if tag == 'a':
            self.language_link = False

    def handle_data(self, value):
        if self.in_style:
            self.parts.append(value.replace('content:attr(data-label)"："', 'content:attr(data-label)": "'))
        else:
            self.parts.append(escape('繁體中文' if self.language_link else self.translate(value)))


def bilingual_pages(chinese_pages, translations):
    result = dict(chinese_pages)
    for name, html in chinese_pages.items():
        translated = EnglishPage(translations)
        translated.feed(html)
        result[name.replace('.html', '.en.html')] = ''.join(translated.parts)
    return result


PAGES = bilingual_pages(PAGES, json.loads(Path(__file__).with_name('translations_en.json').read_text(encoding='utf-8')))


class Check(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.hrefs = []
        self.external = []
        self.tags = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tags.add(tag)
        if 'id' in a:
            self.ids.append(a['id'])
        if 'href' in a:
            self.hrefs.append(a['href'])
        for k in ['src', 'href']:
            if a.get(k, '').startswith(('https://', 'http://', '//')):
                self.external.append(a[k])


def require(ok, *why):
    """Like assert, but still runs under python -O."""
    if not ok:
        raise ValueError(' | '.join(map(str, why)))


def check_story(pages):
    """Fail the build when one page disagrees with the story facts."""
    for name, html in pages.items():
        sample = html[html.index('id="sample"'):]
        for sha in re.findall(r'\b[0-9a-f]{40}\b', sample):
            require(sha == SHA, name, 'SHA drift', sha)
        for day in re.findall(r'2026-?12-?(\d{2})', sample):
            require(int(day) <= LAUNCH_DAY, name, 'date after the promotion', day)
    for suffix in ('.html', '.en.html'):
        cases, runs, risks, report = (pages[stem + suffix] for stem in ('test-case-template', 'run-log', 'quality-risk-assessment', 'quality-report'))
        for case, (buyer, result, amount) in CASES.items():
            row = re.search(r'<tr><td[^>]*><a [^>]*>' + case + r'</a></td>.*?</tr>', runs)
            require(row and f'>{result}</td>' in row[0], suffix, case, 'result drift in 05')
            require(re.search(r'(?<![\d,])' + amount + r'(?![\d,])', row[0]), suffix, case, 'amount drift in 05')
            batch = re.search(r'<tr><td[^>]*>' + case + r'</td>.*?</tr>', cases)
            require(batch and re.search(r'(?<![\d,])' + amount + r'(?![\d,])', batch[0]), suffix, case, 'amount drift in 04')
            require(buyer in cases, suffix, case, 'shopper missing in 04')
        for event, totals in ATTEMPTS.items():
            require(re.search(event + r'</td>.*?>' + re.escape(totals) + '<', runs), suffix, event, 'attempt totals drift')
        for page_name in ('index', 'run-log', 'quality-report'):
            require(f'{PASSED} Pass / {FAILED} Fail' in pages[page_name + suffix], page_name + suffix, 'Pass/Fail totals drift')
        require(f'({PASSED}+{FAILED})/{len(CASES)} = 100%' in report, suffix, 'completion drift')
        for risk, (target, actual) in RISKS.items():
            require(re.search(risk + r'</td>.*?>' + re.escape(target) + '</td>', risks), suffix, risk, 'target drift in 01')
            require(re.search(risk + r'</a></td><td[^>]*>[^<]*</td><td[^>]*>' + re.escape(target) + r'</td><td[^>]*>' + re.escape(actual) + '</td>', report), suffix, risk, 'coverage drift in 07')


if __name__ == '__main__':
    ROOT.mkdir(parents=True, exist_ok=True)
    check_story(PAGES)
    parsed = {}
    for name in PAGES:
        c = Check()
        c.feed(PAGES[name])
        parsed[name] = c
        require(len(c.ids) == len(set(c.ids)), name, 'duplicate IDs')
        require(not c.external, name, 'external dependency')
        allowed = set('html head meta title style body a aside strong nav p br details summary main header div button footer section h1 h2 h3 pre table thead tbody tr th td span ol ul li code'.split())
        require(not c.tags - allowed, name, 'unexpected HTML tag', c.tags - allowed)
        require(('ShopLite synthetic teaching example' if name.endswith('.en.html') else 'ShopLite 教學模擬範例') in PAGES[name], name)
        if name.endswith('.en.html'):
            en_check = PAGES[name].replace('>繁體中文<', '><')
            require(not re.search(r'[\u3000-\u303f\uff00-\uffef]', en_check), name, 'leftover fullwidth CJK punctuation')
        require('\u793a\u4f8b' not in PAGES[name], name, 'leftover non-TW term')
        require('id="blank"' in PAGES[name] and 'id="sample"' in PAGES[name], name)
    count = 0
    for name, c in parsed.items():
        for href in c.hrefs:
            target, _, anchor = href.partition('#')
            target = unquote(target) or name
            require(target in parsed, name, href, 'missing file')
            require(not anchor or unquote(anchor) in parsed[target].ids, name, href, 'missing anchor')
            count += 1
    for name, html in PAGES.items():
        (ROOT / name).write_text(html, encoding='utf-8', newline='\n')
    result = {
        'files': list(PAGES),
        'staticLinksChecked': count,
        'duplicateIds': 0,
        'externalDependencies': 0,
        'syntheticExamplesOnly': True,
        'version': '0.4.0',
    }
    print(json.dumps(result, ensure_ascii=False))
