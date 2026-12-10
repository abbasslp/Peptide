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
import { TORONTO_CLUSTER } from "../data/seo-cluster-toronto";

export { SITE_URL };

export const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/products/pen.webp`;

type CatalogProduct = (typeof catalog)[number];

/** Toronto-focused SEO copy for each catalogue product. */
export const PRODUCT_SEO: Record<
  string,
  { title: string; description: string; keywords: string[] }
> = {
  retatrutide: {
    title: "Buy Retatrutide in Toronto | 30mg & 40mg Peptide Pen",
    description:
      "Toronto shoppers can buy Retatrutide pens with published CAD prices. Compare 30 mg and 40 mg listings, then confirm cool-packed Toronto delivery by email.",
    keywords: [
      "retatrutide toronto",
      "buy retatrutide toronto",
      "retatrutide toronto ontario",
      "retatrutide pen",
      "retatrutide 30mg",
      "retatrutide 40mg",
    ],
  },
  "aod-9604": {
    title: "Buy AOD 9604 in Toronto | 20mg Peptide Pen",
    description:
      "AOD 9604 20mg pens for Toronto buyers — body-composition listings with CAD pricing and cool-packed Toronto shipping from DRS Peptide.",
    keywords: ["aod 9604 toronto", "buy aod 9604 toronto", "aod9604 peptide"],
  },
  tesamorelin: {
    title: "Buy Tesamorelin in Toronto | 20mg Peptide Pen",
    description:
      "Tesamorelin 20mg pens listed for Toronto with clear CAD prices and cool packing for local delivery.",
    keywords: ["tesamorelin toronto", "buy tesamorelin toronto"],
  },
  "mots-c": {
    title: "Buy MOTS-C in Toronto | 30mg Peptide Pen",
    description:
      "MOTS-C 30mg pens available to Toronto shoppers with CAD pricing and cool-packed local shipping.",
    keywords: ["mots-c toronto", "mots c peptide toronto"],
  },
  "nad-plus": {
    title: "Buy NAD+ in Toronto | 1000mg Peptide Pen",
    description:
      "NAD+ 1000mg pens for Toronto — published CAD prices and cool transit packing for Greater Toronto delivery.",
    keywords: ["nad+ toronto", "buy nad plus toronto", "nad peptide toronto"],
  },
  "cjc-ipamorelin": {
    title: "Buy CJC + Ipamorelin in Toronto | Peptide Blend",
    description:
      "CJC (DAC) 10mg + Ipamorelin 10mg blend for Toronto shoppers with clear CAD pricing from DRS Peptide.",
    keywords: ["cjc ipamorelin toronto", "cjc dac toronto"],
  },
  glow: {
    title: "Buy GLOW Peptide Blend in Toronto | BPC + GHK-Cu + TB-500",
    description:
      "GLOW blend (BPC-157, GHK-Cu, TB-500) listed for Toronto with CAD prices and cool-packed shipping.",
    keywords: ["glow peptide toronto", "bpc 157 ghk tb500 toronto"],
  },
  "ghk-cu": {
    title: "Buy GHK-Cu in Toronto | 100mg Peptide Pen",
    description:
      "GHK-Cu 100mg copper-peptide pens for Toronto shoppers — transparent CAD pricing and cool-packed delivery.",
    keywords: ["ghk-cu toronto", "buy ghk cu toronto", "copper peptide toronto"],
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
      {
        "@type": "City",
        name: "Toronto",
        containedInPlace: { "@type": "AdministrativeArea", name: "Ontario" },
      },
      { "@type": "Country", name: "South Africa" },
    ],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Toronto",
      addressRegion: "ON",
      addressCountry: "CA",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: `+${WHATSAPP_NUMBER}`,
        email: CONTACT_EMAIL,
        areaServed: ["Toronto", "CA"],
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
    question: "Are the pens shipped cold in Toronto?",
    answer:
      "Yes. Each pen holds a ready-to-use solution, so Toronto orders are packed to stay cool in transit across the city and GTA. Refrigerate at 2–8 °C as soon as the package arrives. See our Shipping Toronto guide for dispatch and FedEx timing.",
  },
  {
    question: "How long does shipping take in Toronto?",
    answer:
      "Most confirmed Toronto orders are dispatched within 36 hours and usually arrive within about 2 business days across Toronto with FedEx. Timing is an estimate, not a guarantee.",
  },
  {
    question: "Do I need an account to order?",
    answer:
      "No. Build your Toronto basket on the site and send your order. Availability, final CAD total, shipping and payment are confirmed with the team. Card details are not taken on the website.",
  },
  {
    question: "Are prices shown in CAD?",
    answer:
      "Yes. Toronto shoppers see published prices in CAD. South African shoppers can switch to ZAR. Shipping and taxes are confirmed before payment.",
  },
  {
    question: "Can I buy Retatrutide in Toronto from DRS Peptide?",
    answer:
      "Yes. Retatrutide pens are listed in the Toronto catalogue with CAD pricing. Open the Retatrutide product page to compare strengths, then confirm stock and Toronto shipping with the team.",
  },
];

export const SITE_KEYWORDS = [
  TORONTO_CLUSTER.hub.primary,
  ...TORONTO_CLUSTER.hub.secondary,
  "DRS Peptide",
  "DRS Peptide Toronto",
  "peptide catalogue toronto",
  "buy peptides toronto ontario",
  "toronto peptide pens",
  "tesamorelin toronto",
  "ghk-cu toronto",
  "peptide shipping toronto",
  "cool packed peptides toronto",
];
