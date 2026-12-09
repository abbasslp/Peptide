import { canOrderProduct } from "./order-availability";
import type { Metadata } from "next";
import {
  CONTACT_EMAIL,
  INSTAGRAM_URL,
  SITE_NAME,
  SITE_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from "./site";
import catalog from "../data/catalog.json";
import { CANADA_CLUSTER } from "../data/seo-cluster-canada";

export { SITE_URL };

export const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/products/pen.webp`;

type CatalogProduct = (typeof catalog)[number];

/** Canada-focused SEO copy for each catalogue product. */
export const PRODUCT_SEO: Record<
  string,
  { title: string; description: string; keywords: string[] }
> = {
  retatrutide: {
    title: "Buy Retatrutide in Canada | 30mg & 40mg Peptide Pen",
    description:
      "Buy Retatrutide pens in Canada with published CAD prices. 30 mg and 40 mg listings, cool-packed shipping, and WhatsApp order confirmation.",
    keywords: [
      "retatrutide canada",
      "buy retatrutide canada",
      "retatrutide pen",
      "retatrutide 30mg",
      "retatrutide 40mg",
    ],
  },
  "aod-9604": {
    title: "Buy AOD 9604 in Canada | 20mg Peptide Pen",
    description:
      "AOD 9604 20mg pens often discussed for body-composition protocols. CAD pricing and cool-packed shipping from DRS Peptide.",
    keywords: ["aod 9604 canada", "buy aod 9604", "aod9604 peptide"],
  },
  tesamorelin: {
    title: "Buy Tesamorelin in Canada | 20mg Peptide Pen",
    description:
      "Tesamorelin 20mg GHRH-analogue pens for clinician-guided body-composition discussions. Clear CAD prices and cool packing.",
    keywords: ["tesamorelin canada", "buy tesamorelin canada"],
  },
  "mots-c": {
    title: "Buy MOTS-C in Canada | 30mg Peptide Pen",
    description:
      "MOTS-C 30mg mitochondrial peptide pens for metabolic-performance discussions. CAD pricing and cool shipping.",
    keywords: ["mots-c canada", "mots c peptide canada"],
  },
  "nad-plus": {
    title: "Buy NAD+ in Canada | 1000mg Peptide Pen",
    description:
      "NAD+ 1000mg pens commonly discussed for cellular-energy and recovery protocols. Published CAD prices, cool transit packing.",
    keywords: ["nad+ canada", "buy nad plus canada", "nad peptide"],
  },
  "cjc-ipamorelin": {
    title: "Buy CJC + Ipamorelin in Canada | Peptide Blend",
    description:
      "CJC (DAC) 10mg + Ipamorelin 10mg blend for recovery and GH-pathway discussions. Clear CAD pricing from DRS Peptide.",
    keywords: ["cjc ipamorelin canada", "cjc dac canada"],
  },
  glow: {
    title: "Buy GLOW Peptide Blend in Canada | BPC + GHK-Cu + TB-500",
    description:
      "GLOW blend (BPC-157, GHK-Cu, TB-500) for recovery and tissue-support discussions. CAD prices and cool shipping.",
    keywords: ["glow peptide canada", "bpc 157 ghk tb500 canada"],
  },
  "ghk-cu": {
    title: "Buy GHK-Cu in Canada | 100mg Peptide Pen",
    description:
      "GHK-Cu 100mg copper-peptide pens for skin-appearance discussions. Transparent CAD pricing and cool-packed shipping.",
    keywords: ["ghk-cu canada", "buy ghk cu canada", "copper peptide canada"],
  },
};

export function absoluteUrl(path = "/") {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function absoluteImage(path?: string | null) {
  if (!path) return DEFAULT_OG_IMAGE;
  return absoluteUrl(path);
}

export function getCatalogProduct(slug: string): CatalogProduct | undefined {
  return catalog.find((p) => p.slug === slug);
}

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const url = absoluteUrl(input.path);
  const image = absoluteImage(input.image);
  const fullTitle = input.title.includes(SITE_NAME)
    ? input.title
    : `${input.title} | ${SITE_NAME}`;

  return {
    title: { absolute: fullTitle },
    description: input.description,
    keywords: input.keywords,
    alternates: { canonical: url },
    robots: input.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: "en_CA",
      url,
      siteName: SITE_NAME,
      title: fullTitle,
      description: input.description,
      images: [{ url: image, alt: input.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: input.description,
      images: [image],
    },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl("/icon.png"),
    email: CONTACT_EMAIL,
    telephone: `+${WHATSAPP_NUMBER}`,
    sameAs: [INSTAGRAM_URL],
    areaServed: [
      { "@type": "Country", name: "Canada" },
      { "@type": "Country", name: "South Africa" },
    ],
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: `+${WHATSAPP_NUMBER}`,
        email: CONTACT_EMAIL,
        areaServed: "CA",
        availableLanguage: ["English"],
      },
    ],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "en-CA",
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };
}

export function productJsonLd(slug: string) {
  const product = getCatalogProduct(slug);
  const seo = PRODUCT_SEO[slug];
  if (!product) return null;

  const offers = (canOrderProduct(slug, "CA") ? product.offers || [] : []).map((offer) => ({
    "@type": "Offer",
    name: offer.name,
    price: offer.price,
    priceCurrency: "CAD",
    availability: "https://schema.org/InStock",
    url: absoluteUrl(offer.url || product.href),
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingDestination: {
        "@type": "DefinedRegion",
        addressCountry: "CA",
      },
    },
  }));

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: seo?.description || product.description,
    image: [absoluteImage(product.labelImage || product.image)],
    sku: product.slug,
    brand: { "@type": "Brand", name: SITE_NAME },
    category: product.group || "Peptides",
    offers:
      offers.length === 0
        ? undefined
        : offers.length === 1
        ? offers[0]
        : {
            "@type": "AggregateOffer",
            priceCurrency: "CAD",
            lowPrice: Math.min(...offers.map((o) => Number(o.price))),
            highPrice: Math.max(...offers.map((o) => Number(o.price))),
            offerCount: offers.length,
            offers,
          },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(
  faqs: { question: string; answer: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export const HOME_FAQS = [
  {
    question: "Are the pens shipped cold in Canada?",
    answer:
      "Yes. Each pen holds a ready-to-use solution, so Canadian orders are packed to stay cool in transit. Refrigerate at 2–8 °C as soon as the package arrives. See our Shipping Canada guide for dispatch and FedEx timing.",
  },
  {
    question: "How long does shipping take in Canada?",
    answer:
      "Most confirmed orders are dispatched within 36 hours and usually arrive within about 2 business days across Canada with FedEx. Timing is an estimate, not a guarantee.",
  },
  {
    question: "Do I need an account to order?",
    answer:
      "No. Build your basket on the site and send your order. Availability, final total, shipping and payment are confirmed with the team. Card details are not taken on the website.",
  },
  {
    question: "Are prices shown in CAD?",
    answer:
      "Yes. Canadian shoppers see published prices in CAD. South African shoppers can switch to ZAR. Shipping and taxes are confirmed before payment.",
  },
  {
    question: "Can I buy Retatrutide in Canada from DRS Peptide?",
    answer:
      "Yes. Retatrutide pens are listed in the catalogue with CAD pricing. Open the Retatrutide product page to compare strengths, then confirm stock and shipping with the team.",
  },
];

export const SITE_KEYWORDS = [
  CANADA_CLUSTER.hub.primary,
  ...CANADA_CLUSTER.hub.secondary,
  "DRS Peptide",
  "peptide catalogue canada",
  "tesamorelin canada",
  "ghk-cu canada",
  "peptide shipping canada",
];
