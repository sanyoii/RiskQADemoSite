import { T } from "../_i18n";
import { RecordPage } from "../_record-page";
import { dashboardData } from "../dashboard-data";
import { exitCriteriaByRepo } from "../../lib/p3-pages.mjs";
import { ExitCriterionArticle } from "../_view-time-approval";

export const dynamic = "force-static";

export default function ExitCriteriaPage() {
  const pages = exitCriteriaByRepo(dashboardData.repositories);
  return (
    <RecordPage
      active="exit-criteria"
      title={{ en: "Exit criteria — QA Decision Desk", zh: "結束條件 — QA 決策台" }}
      description={{
        en: "The four exit criteria for each repository, with links to the run records.",
        zh: "每個 repo 的四項結束條件，以及連到執行紀錄的證據。",
      }}
      heading={{ en: "Exit criteria", zh: "結束條件" }}
      eyebrow={{ en: "The same four criteria for every repository, EC-1 to EC-4", zh: "每個 repo 都是同一組四項結束條件，編號 EC-1 到 EC-4" }}
    >
      <p className="record-lead">
        <T
          en="The approver sets how long each approval lasts. The CEX project's first approval ran for about a day; after a rerun the next day it was renewed for about another day. The portfolio's ran for 7 days. The records give the dates but not the reason for these lengths."
          zh="核准效期由核准人指定。CEX 專案第一次核准約 1 天，隔天重跑後續核，再給約 1 天。作品集是 7 天。紀錄只寫了日期，沒有寫為什麼是這個長度。"
        />
      </p>
      <p className="record-lead">
        <T
          en="This process is heavier than two small projects need. It is oversized on purpose, as a demonstration. On a real project I would scale it to the risk."
          zh="對兩個小專案來說，這套流程偏重。這是刻意放大的示範，真實專案會依風險縮放。"
        />
      </p>
      {pages.map((page: { repository: string; criteria: Array<{ id: string; title: { en: string; zh: string }; resultLabel: { en: string; zh: string }; tone: "good" | "warning" | "bad" | "unknown"; evidence: { en: string; zh: string }; links: string[]; anchorId: string }> }) => (
        <section className="exit-criteria-repo" aria-labelledby={`exit-${page.repository}`} key={page.repository}>
          <h2 id={`exit-${page.repository}`}>{page.repository}</h2>
          {page.criteria.map((item) => (
            <ExitCriterionArticle repository={page.repository} item={item} key={item.id} />
          ))}
        </section>
      ))}
    </RecordPage>
  );
}
