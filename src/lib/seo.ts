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

export { SITE_URL };

export const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/products/pen.webp`;

type CatalogProduct = (typeof catalog)[number];

/** Canada-focused SEO copy for each catalogue product. */
export const PRODUCT_SEO: Record<
  string,
  { title: string; description: string; keywords: string[] }
> = {
  retatrutide: {
    title: "Buy Retatrutide in Canada | 30mg & 40mg Pens",
    description:
      "Order Retatrutide peptide pens in Canada (30mg or 40mg). Priced in CAD, cool-packed shipping, and WhatsApp checkout with DRS Peptide.",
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
      "Shop AOD 9604 20mg peptide pens in Canada. CAD pricing, discreet cool shipping, and order confirmation on WhatsApp.",
    keywords: ["aod 9604 canada", "buy aod 9604", "aod9604 peptide"],
  },
  tesamorelin: {
    title: "Buy Tesamorelin in Canada | 20mg Peptide Pen",
    description:
      "Order Tesamorelin 20mg in Canada from DRS Peptide. Clear CAD prices, cool-packed delivery, WhatsApp ordering.",
    keywords: ["tesamorelin canada", "buy tesamorelin canada"],
  },
  "mots-c": {
    title: "Buy MOTS-C in Canada | 30mg Peptide Pen",
    description:
      "MOTS-C 30mg peptide pens shipped across Canada. CAD pricing and simple WhatsApp checkout with DRS Peptide.",
    keywords: ["mots-c canada", "mots c peptide canada"],
  },
  "nad-plus": {
    title: "Buy NAD+ in Canada | 1000mg Peptide Pen",
    description:
      "NAD+ 1000mg pens available in Canada. Published CAD prices, cool transit packing, order via WhatsApp.",
    keywords: ["nad+ canada", "buy nad plus canada", "nad peptide"],
  },
  "cjc-ipamorelin": {
    title: "Buy CJC + Ipamorelin in Canada | Peptide Blend",
    description:
      "CJC (DAC) 10mg + Ipamorelin 10mg blend for Canada. CAD pricing and WhatsApp order confirmation.",
    keywords: ["cjc ipamorelin canada", "cjc dac canada"],
  },
  glow: {
    title: "Buy GLOW Peptide Blend in Canada | BPC + GHK-Cu + TB-500",
    description:
      "GLOW blend (BPC-157, GHK-Cu, TB-500) available in Canada. CAD prices, cool shipping, WhatsApp checkout.",
    keywords: ["glow peptide canada", "bpc 157 ghk tb500 canada"],
  },
  "ghk-cu": {
    title: "Buy GHK-Cu in Canada | 100mg Peptide Pen",
    description:
      "GHK-Cu 100mg peptide pens in Canada. Transparent CAD pricing and discreet cool-packed shipping.",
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

  const offers = (product.offers || []).map((offer) => ({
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
      offers.length === 1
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
      "Yes. Each pen holds a ready-to-use solution, so Canadian orders are packed to stay cool in transit. Refrigerate at 2–8 °C as soon as the package arrives.",
  },
  {
    question: "How long does shipping take in Canada?",
    answer:
      "Most confirmed WhatsApp orders are dispatched within 36 hours and usually arrive within about 2 business days across Canada with FedEx. Timing is an estimate, not a guarantee.",
  },
  {
    question: "Do I need an account to order?",
    answer:
      "No. Build your basket on the site and continue on WhatsApp. Availability, final total, shipping and payment are confirmed in the chat. Card details are not taken on the website.",
  },
  {
    question: "Are prices shown in CAD?",
    answer:
      "Yes. Canadian shoppers see published prices in CAD. South African shoppers can switch to ZAR. Shipping and taxes are confirmed on WhatsApp before payment.",
  },
];

export const SITE_KEYWORDS = [
  "peptides canada",
  "buy peptides canada",
  "retatrutide canada",
  "peptide pens canada",
  "DRS Peptide",
  "CAD peptides",
  "tesamorelin canada",
  "ghk-cu canada",
];
