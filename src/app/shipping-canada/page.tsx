import type { Metadata } from "next";
import { MirroredPage } from "../../components/MirroredPage";
import { JsonLd } from "../../components/JsonLd";
import { getPageHtml } from "../../lib/content";
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  faqJsonLd,
} from "../../lib/seo";

const FAQS = [
  {
    question: "How are peptide pens shipped in Canada?",
    answer:
      "DRS Peptide packs Canadian orders to stay cool in transit. Most confirmed orders ship with FedEx and usually arrive within about two business days after dispatch. Refrigerate at 2–8 °C when the parcel arrives.",
  },
  {
    question: "How fast is dispatch for Canada orders?",
    answer:
      "Most orders are processed and dispatched within about 36 hours after WhatsApp confirmation. Stock limits or backorders can take longer; the team confirms before payment.",
  },
  {
    question: "Do you ship peptides outside Canada?",
    answer:
      "DRS Peptide currently ships to Canada and South Africa. Courier details for South Africa are confirmed with the team. See the shipping policy for liability and protection options.",
  },
];

export const metadata: Metadata = buildPageMetadata({
  title: "Peptide Shipping in Canada | Cool-Packed FedEx Delivery",
  description:
    "How DRS Peptide ships pens across Canada: cool packing, FedEx timing estimates, dispatch windows, and what to do when your order arrives.",
  path: "/shipping-canada",
  keywords: [
    "peptide shipping canada",
    "cool shipping peptides canada",
    "fedex peptide delivery canada",
    "cold pack peptides canada",
    "buy peptides canada shipping",
  ],
});

export default function ShippingCanadaPage() {
  return (
    <>
      <JsonLd
        data={[
          faqJsonLd(FAQS),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Shipping Canada", path: "/shipping-canada" },
          ]),
        ]}
      />
      <MirroredPage html={getPageHtml("shipping-canada.html")} />
    </>
  );
}
