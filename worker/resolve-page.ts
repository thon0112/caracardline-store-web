import {
  fetchCatalogItem,
  fetchCatalogPage,
  type CatalogListItem,
} from "./catalog-api.js";
import { escapeHtml } from "./escape.js";
import {
  buildCardRepairJsonLd,
  buildHomeJsonLd,
  CARD_REPAIR_FAQS,
  CARD_REPAIR_INTRO,
  CARD_REPAIR_META_DESCRIPTION,
  CARD_REPAIR_NAME,
  CARD_REPAIR_NAME_EN,
} from "./jsonld.js";
import {
  buildCompactProductJsonLd,
  buildProductJsonLd,
  displayTitle,
  imageUrls,
  productDescription,
} from "./product-seo.js";
import type { SeoPayload } from "./seo-types.js";
import {
  DEFAULT_OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_TITLE,
  WHATSAPP_CHAT_URL,
  formatPageTitle,
} from "./site.js";

function p(text: string): string {
  return `<p>${escapeHtml(text)}</p>`;
}

function h1(text: string): string {
  return `<h1>${escapeHtml(text)}</h1>`;
}

function h2(text: string): string {
  return `<h2>${escapeHtml(text)}</h2>`;
}

function ul(items: string[]): string {
  return `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
}

function productListHtml(items: CatalogListItem[]): string {
  if (items.length === 0) return p("暫時沒有商品。");
  const lis = items.map((item) => {
    const href = `/item/${encodeURIComponent(item.slug.trim())}`;
    const title = displayTitle(item);
    const price = item.askForPrice
      ? "查詢價錢"
      : `HK$${Number(item.listPrice).toFixed(2)}`;
    return `<li><a href="${escapeHtml(href)}">${escapeHtml(title)}</a> — ${escapeHtml(price)}${item.soldOut ? "（售罄）" : ""}</li>`;
  });
  return `<ul>${lis.join("")}</ul>`;
}

const STATIC: Record<string, SeoPayload> = {
  "/about": {
    meta: {
      title: formatPageTitle("關於我們"),
      description:
        "關於我們：卡拉卡LINE是一家專業的卡牌修復、卡牌回收、卡牌買賣、代鑑代收等。",
      canonicalPath: "/about",
    },
    bodyHtml: [
      h1("關於卡拉卡LINE"),
      p(
        "我哋同大家一樣，都係對 Pokemon Card 有份執著嘅小粉絲。每一張卡由抽到嗰一刻、到決定寄去鑑定、再到放入防潮箱收藏，背後都係一份對PTCG嘅熱愛同回憶。",
      ),
      p(
        "我哋成立呢間小店，係希望用自己累積落嚟嘅經驗，幫大家喺收藏之路上面行得更輕鬆。唔需要擔心繁瑣嘅程序，只需要享受拆盒同收藏嘅快樂。",
      ),
      h2("我哋提供嘅服務："),
      ul([
        "<strong>鑑定卡與原盒販售</strong> — PSA 鑑定卡‧原盒，上架前把關。",
        "<strong>PSA 專業代鑑服務</strong> — 填表到寄送一條龍。",
        `<strong>卡牌維修與護理</strong> — <a href="/card-repair">${CARD_REPAIR_NAME}（${CARD_REPAIR_NAME_EN}）</a>，HK$300 起。`,
        "<strong>高價回收與 Trade-in</strong> — 誠懇評估每張卡。",
      ]),
      p("喺卡拉卡LINE，我哋想做嘅唔單止係買賣。歡迎 DM @cara.cardline。"),
    ].join(""),
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: "關於卡拉卡LINE",
      url: "https://caracardline.com/about",
      description:
        "關於我們：卡拉卡LINE是一家專業的卡牌修復、卡牌回收、卡牌買賣、代鑑代收等。",
      isPartOf: { "@type": "WebSite", name: SITE_TITLE, url: "https://caracardline.com" },
    },
  },
  "/services": {
    meta: {
      title: formatPageTitle("其他服務"),
      description:
        "其他服務：包括卡牌修復、卡牌回收、卡牌買賣、代鑑代收等。",
      canonicalPath: "/services",
    },
    bodyHtml: [
      h1("更多服務"),
      p(
        "除網店購物外，若您需要鑑定送評、批量洽購、寄賣或其他合作，歡迎與我們聯繫；以下為常見服務方向，實際內容與費用以洽談為準。",
      ),
      ul([
        `<a href="/card-repair">${CARD_REPAIR_NAME}（${CARD_REPAIR_NAME_EN}）</a>（HK$300 起，約 14–21 個工作日）`,
        "PSA 代鑑代辦諮詢",
        "高價回收與 Trade-in",
        `<a href="${WHATSAPP_CHAT_URL}">WhatsApp 聯絡</a>`,
      ]),
    ].join(""),
  },
  "/card-repair": {
    meta: {
      title: formatPageTitle(`${CARD_REPAIR_NAME} · Hong Kong Card Repair`),
      description: CARD_REPAIR_META_DESCRIPTION,
      canonicalPath: "/card-repair",
    },
    bodyHtml: [
      h1(CARD_REPAIR_NAME),
      p(CARD_REPAIR_NAME_EN),
      p(CARD_REPAIR_INTRO),
      p("修復費用 HK$300 起"),
      p("需時 14–21 個工作日（加急另議）"),
      p("可面交或順豐郵寄。視乎修復項目及卡牌價錢調整。"),
      h2("常見問題"),
      ...CARD_REPAIR_FAQS.flatMap((item) => [h2(item.q), p(item.a)]),
      h2("注意事項"),
      ul([
        "修復服務旨在改善外觀觀感與基本護理；不保證達到特定鑑定分數。",
        "修復屬不可逆處理，建議先諮詢評估可行性與風險。",
        "若需加急或特別處理，請先說明交期與需求。",
      ]),
      `<p><a href="${WHATSAPP_CHAT_URL}">WhatsApp查詢</a>（建議附上卡牌正反面清晰照片）</p>`,
    ].join(""),
    jsonLd: buildCardRepairJsonLd(),
  },
  "/shipping": {
    meta: {
      title: formatPageTitle("運送政策"),
      description:
        "卡拉卡LINE 香港運送政策：順豐速運、到付自取，訂單通常於付款確認後 1–3 個工作天內寄出。",
      canonicalPath: "/shipping",
    },
    bodyHtml: [
      h1("運送政策"),
      p("以下是我們的運送條款及細則："),
      h2("1. 訂單處理時間"),
      ul([
        "<strong>處理時間：</strong>所有現貨訂單在確認付款後，通常會在 1–3 個工作天內處理並寄出（不包括週六、週日及公眾假期）。",
        "<strong>特別情況：</strong>若訂單量較大或遇上特殊節日，發貨時間可能稍有延遲。",
      ]),
      h2("2. 配送方式及運費（香港本地）"),
      ul([
        "<strong>主要配送商：</strong>順豐速運 (SF Express)。",
        "<strong>自取／自助點：</strong>順豐站 / 智能櫃 / 營業點自取：運費為到付方式。",
      ]),
      h2("3. 收貨注意事項"),
      ul([
        "<strong>開箱錄影：</strong>請在收到包裹及開箱時全程錄影。",
        "<strong>收貨地址：</strong>請確保送貨地址及聯絡電話準確。",
      ]),
    ].join(""),
  },
  "/refund": {
    meta: {
      title: formatPageTitle("退款政策"),
      description:
        "卡拉卡LINE 退款與換貨說明：收藏性商品可能有例外；請於購買前細閱政策。",
      canonicalPath: "/refund",
    },
    bodyHtml: [
      h1("退款政策"),
      p(
        "為保障雙方權益，請於購買前細閱以下退款與換貨相關說明；特定服務（例如代鑑、維修、回收）另有獨立約定者，以該次約定為準。",
      ),
      h2("1. 一般商品（網店購買）"),
      ul([
        "<strong>七日與例外：</strong>收藏性商品、已拆封或依性質不宜退還之商品，可能不適用無條件退貨。",
        "<strong>瑕疵與漏發：</strong>請於收件後儘快透過客服聯繫並提供訂單資料與影像說明。",
      ]),
      `<p>詳情見完整頁面，或 <a href="${WHATSAPP_CHAT_URL}">WhatsApp 聯絡</a>。</p>`,
    ].join(""),
  },
  "/disclaimer": {
    meta: {
      title: formatPageTitle("免責聲明"),
      description:
        "卡拉卡LINE 免責聲明：產品真偽、PSA 代鑑結果、卡牌維修限制與物流風險說明。",
      canonicalPath: "/disclaimer",
    },
    bodyHtml: [
      h1("免責聲明"),
      p(
        "感謝您選擇 卡拉卡LINE。在使用本網店服務前，請先細閱條款。凡購買產品或使用相關服務，即代表您同意並接受相關聲明。",
      ),
      h2("重點摘要"),
      ul([
        "PSA 鑑定卡及原盒經審核為正品；圖片僅供參考。",
        "PSA 代鑑無法保證、預測或干預最終鑑定分數。",
        "卡牌維修不保證達到特定鑑定分數，且屬不可逆處理。",
        "產品寄出後風險轉移至買方或物流公司。",
      ]),
    ].join(""),
  },
};

const CATALOG_META: Record<
  string,
  { title: string; path: string; productType?: string }
> = {
  "/catalog": { title: formatPageTitle("所有商品"), path: "/catalog" },
  "/catalog/booster_box": {
    title: formatPageTitle("PTCG原盒"),
    path: "/catalog/booster_box",
    productType: "booster_box",
  },
  "/catalog/card": {
    title: formatPageTitle("單卡 & 鑑定卡"),
    path: "/catalog/card",
    productType: "card",
  },
  "/catalog/accessory": {
    title: formatPageTitle("周邊產品"),
    path: "/catalog/accessory",
    productType: "accessory",
  },
  "/catalog/card_pool": {
    title: formatPageTitle("卡拉卡池 & 卡拉福袋"),
    path: "/catalog/card_pool",
    productType: "card_pool",
  },
};

async function resolveHome(apiOrigin: string): Promise<SeoPayload> {
  let items: CatalogListItem[] = [];
  try {
    const page = await fetchCatalogPage(apiOrigin, {
      limit: 24,
      highlight: true,
      availability: "in_stock",
    });
    items = page.items.filter((i) => i.hideInList !== true).slice(0, 24);
  } catch {
    items = [];
  }

  const featured = items.map((i) => buildCompactProductJsonLd(i));
  return {
    meta: {
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      canonicalPath: "/",
      ogImage: DEFAULT_OG_IMAGE,
    },
    bodyHtml: [
      h1(SITE_TITLE),
      p(SITE_DESCRIPTION),
      h2("精選商品"),
      productListHtml(items),
      `<p><a href="/catalog">瀏覽全部商品</a> · <a href="/card-repair">卡牌修復</a> · <a href="/about">關於我們</a></p>`,
    ].join(""),
    jsonLd: buildHomeJsonLd(featured),
  };
}

async function resolveCatalog(
  apiOrigin: string,
  path: string,
  search: URLSearchParams,
): Promise<SeoPayload> {
  const q = (search.get("q") || "").trim();
  const base = CATALOG_META[path] || CATALOG_META["/catalog"];

  if (q) {
    let items: CatalogListItem[] = [];
    try {
      // Search endpoint
      const qs = new URLSearchParams({
        q,
        limit: "24",
        availability: "in_stock",
      });
      const res = await fetch(`${apiOrigin}/api/catalog/search?${qs}`, {
        headers: {
          Accept: "application/json",
          "User-Agent": "caracardline-edge-seo/1.0",
        },
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: CatalogListItem[] };
        items = Array.isArray(data.items) ? data.items : [];
      }
    } catch {
      items = [];
    }
    return {
      meta: {
        title: formatPageTitle(`搜尋「${q}」`),
        description: `在卡拉卡LINE 搜尋「${q}」相關的 PTCG 卡牌、原盒及周邊商品。`,
        canonicalPath: `/catalog?q=${encodeURIComponent(q)}`,
      },
      bodyHtml: [
        h1("搜尋結果"),
        p(`搜尋「${q}」`),
        productListHtml(items),
      ].join(""),
    };
  }

  let items: CatalogListItem[] = [];
  try {
    const page = await fetchCatalogPage(apiOrigin, {
      limit: 40,
      productType: base.productType,
      availability: "in_stock",
    });
    items = page.items.filter((i) => i.hideInList !== true);
  } catch {
    items = [];
  }

  return {
    meta: {
      title: base.title,
      description: SITE_DESCRIPTION,
      canonicalPath: base.path,
    },
    bodyHtml: [h1(base.title.replace(` | 卡拉卡LINE`, "")), productListHtml(items)].join(
      "",
    ),
  };
}

async function resolveProduct(
  apiOrigin: string,
  slug: string,
): Promise<SeoPayload> {
  let item: CatalogListItem | null = null;
  try {
    item = await fetchCatalogItem(apiOrigin, slug);
  } catch {
    item = null;
  }

  if (!item) {
    return {
      meta: {
        title: formatPageTitle("找不到商品"),
        description: SITE_DESCRIPTION,
        canonicalPath: `/item/${encodeURIComponent(slug)}`,
        noindex: true,
      },
      bodyHtml: [
        h1("找不到商品"),
        p("此商品不存在或已下架。"),
        `<p><a href="/catalog">返回商品目錄</a></p>`,
      ].join(""),
    };
  }

  const title = displayTitle(item);
  const desc = productDescription(item);
  const imgs = imageUrls(item);
  const price = item.askForPrice
    ? "價錢請查詢"
    : `HK$${Number(item.listPrice).toFixed(2)}`;

  const details: string[] = [];
  if (item.card?.collection) {
    details.push(`<strong>系列</strong>：${escapeHtml(item.card.collection)}`);
  }
  if (item.card?.rare) {
    details.push(`<strong>稀有度</strong>：${escapeHtml(item.card.rare)}`);
  }
  if (item.condition) {
    details.push(`<strong>評級／品相</strong>：${escapeHtml(item.condition)}`);
  }
  if (item.psaId) {
    details.push(`<strong>PSA 編號</strong>：${escapeHtml(item.psaId)}`);
  }

  return {
    meta: {
      title: formatPageTitle(title),
      description: desc,
      canonicalPath: `/item/${encodeURIComponent(item.slug.trim())}`,
      ogImage: imgs[0] || DEFAULT_OG_IMAGE,
      ogType: "product",
    },
    bodyHtml: [
      h1(title),
      p(desc),
      p(price + (item.soldOut ? "（售罄）" : "")),
      details.length ? ul(details) : "",
      imgs[0]
        ? `<p><img src="${escapeHtml(imgs[0])}" alt="${escapeHtml(title)}" width="400" height="400" /></p>`
        : "",
      `<p><a href="/catalog">返回商品目錄</a></p>`,
    ].join(""),
    jsonLd: buildProductJsonLd(item),
  };
}

/** Returns SEO payload for indexable HTML routes; null = pass through assets unchanged. */
export async function resolveSeoPayload(
  url: URL,
  apiOrigin: string,
): Promise<SeoPayload | null> {
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (path === "/") return resolveHome(apiOrigin);

  if (STATIC[path]) return STATIC[path];

  if (path === "/catalog" || path.startsWith("/catalog/")) {
    if (CATALOG_META[path] || path === "/catalog") {
      return resolveCatalog(apiOrigin, path === "/catalog" ? "/catalog" : path, url.searchParams);
    }
    return null;
  }

  const itemMatch = path.match(/^\/item\/([^/]+)$/);
  if (itemMatch) {
    return resolveProduct(apiOrigin, decodeURIComponent(itemMatch[1]));
  }

  return null;
}
