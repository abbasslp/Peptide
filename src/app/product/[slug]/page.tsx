import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MirroredPage } from "../../../components/MirroredPage";
import { canOrderProduct } from "../../../lib/order-availability";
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

  const orderable = canOrderProduct(slug, "CA");
  return buildPageMetadata({
    title: orderable ? seo?.title || `Buy ${product.name} in Canada` : `${product.name} | Catalogue`,
    description: orderable
      ? seo?.description || `${product.description} See the catalogue for details.`
      : `${product.name} is listed for catalogue reference. Not currently available for purchase in Canada.`,
    path: `/product/${slug}`,
    keywords: orderable ? seo?.keywords : undefined,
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
