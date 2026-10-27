import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { getPageHtml } from "../../lib/content";

export const metadata: Metadata = { title: "FAQ" };

export default function FaqPage() {
  return <MirroredPage html={getPageHtml("faq.html")} />;
}
