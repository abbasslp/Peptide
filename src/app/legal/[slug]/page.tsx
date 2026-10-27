import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { existsSync } from "fs";
import path from "path";
import { MirroredPage } from "../../../components/MirroredPage";
import { getPageHtml } from "../../../lib/content";

const SLUGS = [
  "terms-conditions",
  "privacy-policy",
  "refund-return-policy",
  "shipping-policy",
  "disclaimer",
] as const;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: slug.replace(/-/g, " ") };
}

export default async function LegalPage({ params }: Props) {
  const { slug } = await params;
  const file = path.join(
    process.cwd(),
    "src",
    "content",
    "legal",
    `${slug}.html`,
  );
  if (!existsSync(file)) notFound();
  return <MirroredPage html={getPageHtml(`legal/${slug}.html`)} />;
}
