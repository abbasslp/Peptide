import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { JsonLd } from "../../components/JsonLd";
import { getPageHtml } from "../../lib/content";
import { HOME_FAQS, buildPageMetadata, faqJsonLd } from "../../lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "FAQ | Ordering Peptides in Toronto",
  description:
    "Toronto FAQ: cool-packed shipping across the GTA, CAD pricing, cold packing, and storage for DRS Peptide pens.",
  path: "/faq",
  keywords: [
    "peptide faq toronto",
    "peptide shipping toronto",
  ],
});

export default function FaqPage() {
  return (
    <>
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <MirroredPage html={getPageHtml("faq.html")} />
    </>
  );
}
