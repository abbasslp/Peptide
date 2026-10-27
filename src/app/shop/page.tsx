import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { getPageHtml } from "../../lib/content";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Shop the DRS Peptide collection in Canada and South Africa, priced in CAD or ZAR. Build your basket and continue on WhatsApp.",
};

export default function ShopPage() {
  return <MirroredPage html={getPageHtml("shop.html")} />;
}
