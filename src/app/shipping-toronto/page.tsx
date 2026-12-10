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
    question: "How are peptide pens shipped in Toronto?",
    answer:
      "DRS Peptide packs Toronto orders to stay cool in transit. Most confirmed orders ship with FedEx and usually arrive within about two business days after dispatch. Refrigerate at 2–8 °C when the parcel arrives.",
  },
  {
    question: "How fast is dispatch for Toronto orders?",
    answer:
      "Most orders are processed and dispatched within about 36 hours after email confirmation. Stock limits or backorders can take longer; the team confirms before payment.",
  },
  {
    question: "Do you ship peptides outside Toronto?",
    answer:
      "DRS Peptide is Toronto-focused and also ships to South Africa. Courier details for South Africa are confirmed with the team. See the shipping policy for liability and protection options.",
  },
];

export const metadata: Metadata = buildPageMetadata({
  title: "Peptide Shipping in Toronto | Cool-Packed FedEx Delivery",
  description:
    "Toronto peptide shipping from DRS Peptide: cool packing for local and GTA deliveries, FedEx timing estimates, dispatch windows, and what to do when your order arrives.",
  path: "/shipping-toronto",
  keywords: [
    "peptide shipping toronto",
    "cool shipping peptides toronto",
    "fedex peptide delivery toronto",
    "cold pack peptides toronto",
    "buy peptides toronto shipping",
    "toronto peptide delivery",
  ],
});

export default function ShippingTorontoPage() {
  return (
    <>
      <JsonLd
        data={[
          faqJsonLd(FAQS),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Shipping Toronto", path: "/shipping-toronto" },
          ]),
        ]}
      />
      <MirroredPage html={getPageHtml("shipping-toronto.html")} />
    </>
  );
}
