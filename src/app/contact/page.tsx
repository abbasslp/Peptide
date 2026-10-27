import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { getPageHtml } from "../../lib/content";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return <MirroredPage html={getPageHtml("contact.html")} />;
}
