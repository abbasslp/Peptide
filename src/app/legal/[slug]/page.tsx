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
      "Terms and conditions for ordering DRS Peptide products in Canada and South Africa.",
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description:
      "How DRS Peptide collects and uses personal information for website visits, orders and customer support.",
  },
  "refund-return-policy": {
    title: "Refund & Return Policy",
    description:
      "Refund and return terms for DRS Peptide orders confirmed on WhatsApp.",
  },
  "shipping-policy": {
    title: "Shipping Policy | Canada Delivery",
    description:
      "Canadian and South African shipping details for DRS Peptide pens, including cool packing and processing times.",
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
