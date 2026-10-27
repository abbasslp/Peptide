import type { Metadata } from "next";
import { preload } from "react-dom";
import { MirroredPage } from "../components/MirroredPage";
import { getPageHtml } from "../lib/content";

export const metadata: Metadata = {
  title: "Precision Peptide Science · Canada & South Africa",
};

export default function HomePage() {
  preload("/media/hero-v2.webp", { as: "image", fetchPriority: "high" });
  const html = getPageHtml("home.html");
  return <MirroredPage html={html} />;
}
