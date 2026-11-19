import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { getPageHtml } from "../../lib/content";
import { buildPageMetadata } from "../../lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About DRS Peptide | Canada Peptide Brand",
  description:
    "Learn about DRS Peptide — Canadian peptide pens with documented purity, cool shipping, published CAD pricing, and WhatsApp ordering support.",
  path: "/about",
  keywords: ["DRS Peptide", "about DRS Peptide", "peptides canada brand"],
});

export default function AboutPage() {
  return <MirroredPage html={getPageHtml("about.html")} />;
}
