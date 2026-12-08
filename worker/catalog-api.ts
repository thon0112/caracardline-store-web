export type CatalogListItem = {
  productId: string;
  createdAt?: string;
  slug: string;
  title: string;
  description: string | null;
  listPrice: number;
  soldOut: boolean;
  askForPrice?: boolean;
  productType: string;
  condition: string | null;
  psaId: string | null;
  imageUrls: string[] | null;
  hideInList?: boolean;
  card: {
    id: number;
    name: string;
    collection: string | null;
    image: string | null;
    largeImage: string | null;
    rare: string | null;
  } | null;
};

type CatalogPage = {
  items: CatalogListItem[];
  nextCursor: string | null;
};

export async function fetchCatalogPage(
  apiOrigin: string,
  opts: {
    limit?: number;
    cursor?: string | null;
    productType?: string;
    highlight?: boolean;
    availability?: "in_stock";
  } = {},
): Promise<CatalogPage> {
  const qs = new URLSearchParams();
  qs.set("limit", String(opts.limit ?? 24));
  if (opts.cursor) qs.set("cursor", opts.cursor);
  if (opts.productType) qs.set("productType", opts.productType);
  if (opts.highlight) qs.set("highlight", "true");
  if (opts.availability) qs.set("availability", opts.availability);

  const res = await fetch(`${apiOrigin}/api/catalog?${qs}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "caracardline-edge-seo/1.0",
    },
  });
  if (!res.ok) {
    throw new Error(`catalog ${res.status}`);
  }
  const data = (await res.json()) as CatalogPage;
  return {
    items: Array.isArray(data.items) ? data.items : [],
    nextCursor: data.nextCursor ?? null,
  };
}

export async function fetchCatalogItem(
  apiOrigin: string,
  slug: string,
): Promise<CatalogListItem | null> {
  const res = await fetch(
    `${apiOrigin}/api/catalog/item/${encodeURIComponent(slug)}`,
    {
      headers: {
        Accept: "application/json",
        "User-Agent": "caracardline-edge-seo/1.0",
      },
    },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`item ${res.status}`);
  return (await res.json()) as CatalogListItem;
}
