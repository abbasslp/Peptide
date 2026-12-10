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
  title: "Shop Peptides in Toronto | Full Catalogue · CAD",
  description:
    "Shop peptide pens in Toronto — compare strengths and CAD prices across the Toronto catalogue, then confirm cool-packed GTA shipping with DRS Peptide.",
  path: "/shop",
  keywords: [...SITE_KEYWORDS, "peptide shop toronto", "peptide catalogue toronto"],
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
