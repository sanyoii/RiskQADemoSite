import { siteHref } from "../_site";
import { T } from "../_i18n";
import { RecordPage } from "../_record-page";
import { qaTemplateLinks } from "../../lib/p3-pages.mjs";

export const dynamic = "force-static";

export default function TemplatesPage() {
  const base = siteHref("/qa-templates/");
  const links = qaTemplateLinks(base) as Array<{ id: string; slug: string; en: string; zh: string; hrefEn: string; hrefZh: string }>;
  return (
    <RecordPage
      active="templates"
      title={{ en: "QA templates — QA Decision Desk", zh: "QA 範本 — QA 決策台" }}
      description={{
        en: "Nine QA templates (v0.4.0) with ShopLite checkout teaching examples for reading and copying fields. They are not an approval system.",
        zh: "九份 QA 範本（v0.4.0），附 ShopLite 電商結帳模擬範例，供閱讀與複製欄位，不是核准系統。",
      }}
      heading={{ en: "QA templates", zh: "QA 範本" }}
      eyebrow={{ en: "9 templates · v0.4.0", zh: "共 9 份 · v0.4.0" }}
    >
      <p className="record-lead">
        <T
          en="Each template comes with the same simulated example, a coupon at the ShopLite checkout, in English and Traditional Chinese."
          zh="每份範本都附同一個模擬範例：ShopLite 電商結帳的折扣碼，中英文各一份。"
        />
      </p>
      <p className="record-lead">
        <a
          className="template-overview-link"
          href={`${base}index.en.html`}
          data-href-en={`${base}index.en.html`}
          data-href-zh={`${base}index.html`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <T
            en="Start from overview (ShopLite full traceability chain) ↗"
            zh="從總覽入口開始（ShopLite 完整追溯鏈） ↗"
          />
        </a>
      </p>
      <ol className="template-list">
        {links.map((item) => (
          <li data-template-id={item.id} key={item.id}>
            <a href={item.hrefEn} data-href-en={item.hrefEn} data-href-zh={item.hrefZh} target="_blank" rel="noopener noreferrer">
              <code>{item.id}</code> <T en={item.en} zh={item.zh} /> <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ol>
    </RecordPage>
  );
}
