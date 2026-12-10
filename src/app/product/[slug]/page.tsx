import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MirroredPage } from "../../../components/MirroredPage";
import { JsonLd } from "../../../components/JsonLd";
import {
  getPageHtml,
  listProductSlugs,
  productExists,
} from "../../../lib/content";
import {
  PRODUCT_SEO,
  breadcrumbJsonLd,
  buildPageMetadata,
  getCatalogProduct,
  productJsonLd,
} from "../../../lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return listProductSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getCatalogProduct(slug);
  const seo = PRODUCT_SEO[slug];
  if (!product) {
    return { title: slug };
  }

  return buildPageMetadata({
    title: seo?.title || `Buy ${product.name} in Toronto`,
    description:
      seo?.description ||
      `${product.description} Available in Toronto with CAD pricing from DRS Peptide.`,
    path: `/product/${slug}`,
    keywords: seo?.keywords,
    image: product.labelImage || product.image,
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  if (!productExists(slug)) notFound();

  const product = getCatalogProduct(slug);
  const schema = [
    productJsonLd(slug),
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Shop", path: "/shop" },
      { name: product?.name || slug, path: `/product/${slug}` },
    ]),
  ].filter(Boolean) as Record<string, unknown>[];

  return (
    <>
      <JsonLd data={schema} />
      <MirroredPage html={getPageHtml(`products/${slug}.html`)} />
    </>
  );
}
