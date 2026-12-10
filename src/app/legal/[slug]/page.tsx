import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { existsSync } from "fs";
import path from "path";
import { MirroredPage } from "../../../components/MirroredPage";
import { getPageHtml } from "../../../lib/content";
import { buildPageMetadata } from "../../../lib/seo";

const LEGAL = {
  "terms-conditions": {
    title: "Terms & Conditions",
    description:
      "Terms and conditions for ordering DRS Peptide products in Toronto and South Africa.",
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description:
      "How DRS Peptide collects, uses, stores, and safeguards personal information through our website and related services.",
  },
  "refund-return-policy": {
    title: "Returns & Refunds Policy",
    description:
      "DRS Peptide returns and refunds policy: all sales final, with limited remedies for damaged, defective, or incorrect items.",
  },
  "shipping-policy": {
    title: "Shipping Policy | Toronto Delivery",
    description:
      "Toronto and South African shipping details for DRS Peptide pens, including cool packing and processing times.",
  },
  disclaimer: {
    title: "Medical Disclaimer",
    description:
      "Medical and product disclaimer for DRS Peptide educational product information.",
  },
} as const;

type Slug = keyof typeof LEGAL;
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(LEGAL).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = LEGAL[slug as SoftSlug];
  if (!entry) return { title: slug.replace(/-/g, " ") };
  return buildPageMetadata({
    title: entry.title,
    description: entry.description,
    path: `/legal/${slug}`,
  });
}

type SoftSlug = keyof typeof LEGAL;

export default async function LegalPage({ params }: Props) {
  const { slug } = await params;
  const file = path.join(
    process.cwd(),
    "src",
    "content",
    "legal",
    `${slug}.html`,
  );
  if (!existsSync(file) || !(slug in LEGAL)) notFound();
  return <MirroredPage html={getPageHtml(`legal/${slug}.html`)} />;
}
