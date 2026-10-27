import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MirroredPage } from "../../../components/MirroredPage";
import {
  getPageHtml,
  listProductSlugs,
  productExists,
} from "../../../lib/content";
import products from "../../../data/products.json";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return listProductSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((p) => p.slug === slug);
  return {
    title: product?.title || product?.name || slug,
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  if (!productExists(slug)) notFound();
  return <MirroredPage html={getPageHtml(`products/${slug}.html`)} />;
}
