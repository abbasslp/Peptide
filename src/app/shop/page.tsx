import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { JsonLd } from "../../components/JsonLd";
import { getPageHtml } from "../../lib/content";
import {
  SITE_KEYWORDS,
  SITE_URL,
  absoluteUrl,
  buildPageMetadata,
  getCatalogProduct,
} from "../../lib/seo";
import { listProductSlugs } from "../../lib/content";

export const metadata: Metadata = buildPageMetadata({
  title: "Shop Peptides in Canada | Full Catalogue",
  description:
    "Shop the full DRS Peptide catalogue in Canada. Eight peptide pens with CAD prices for weight, performance, recovery and skin support.",
  path: "/shop",
  keywords: [...SITE_KEYWORDS, "peptide shop canada", "peptide catalogue canada"],
});

export default function ShopPage() {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "DRS Peptide catalogue",
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: listProductSlugs().length,
    itemListElement: listProductSlugs().map((slug, index) => {
      const product = getCatalogProduct(slug);
      return {
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/product/${slug}`),
        name: product?.name || slug,
      };
    }),
    url: `${SITE_URL}/shop`,
  };

  return (
    <>
      <JsonLd data={itemList} />
      <MirroredPage html={getPageHtml("shop.html")} />
    </>
  );
}
