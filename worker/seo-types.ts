export type SeoMeta = {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
  ogType?: "website" | "product";
  noindex?: boolean;
};

export type SeoPayload = {
  meta: SeoMeta;
  /** HTML inserted at the start of `#root` (replaced by React after hydrate). */
  bodyHtml: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};
