import type { Metadata } from "next";
import { preload } from "react-dom";
import { MirroredPage } from "../components/MirroredPage";
import { JsonLd } from "../components/JsonLd";
import { getPageHtml } from "../lib/content";
import {
  HOME_FAQS,
  SITE_KEYWORDS,
  buildPageMetadata,
  faqJsonLd,
} from "../lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Buy Peptides in Canada | CAD Prices & Cool Shipping",
  description:
    "Buy peptide pens in Canada from DRS Peptide — published CAD prices, ready-to-use pens, cool-packed FedEx shipping, and order confirmation by email.",
  path: "/",
  keywords: SITE_KEYWORDS,
  image: "/media/hero-v2.webp",
});

export default function HomePage() {
  preload("/media/hero-v2.webp", { as: "image", fetchPriority: "high" });
  const html = getPageHtml("home.html");
  return (
    <>
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <MirroredPage html={html} />
    </>
  );
}
