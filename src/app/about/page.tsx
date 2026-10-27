import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { getPageHtml } from "../../lib/content";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return <MirroredPage html={getPageHtml("about.html")} />;
}
