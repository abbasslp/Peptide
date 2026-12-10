import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { getPageHtml } from "../../lib/content";
import { buildPageMetadata } from "../../lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About DRS Peptide Toronto | Medical Expertise Meets Peptide Science",
  description:
    "DRS Peptide serves Toronto shoppers with clear peptide listings, CAD pricing, and cool-packed local delivery — medical expertise meets peptide science.",
  path: "/about",
  keywords: [
    "DRS Peptide",
    "DRS Peptide Toronto",
    "about DRS Peptide",
    "Toronto peptide shop",
    "Dr Hamed Tarban",
  ],
});

export default function AboutPage() {
  return <MirroredPage html={getPageHtml("about.html")} />;
}
