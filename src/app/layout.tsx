import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import {
  CONTACT_EMAIL,
  REGION_KEY,
  SITE_NAME,
  WHATSAPP_DISPLAY,
} from "../lib/site";
import {
  DEFAULT_OG_IMAGE,
  SITE_KEYWORDS,
  SITE_URL,
  organizationJsonLd,
  websiteJsonLd,
} from "../lib/seo";
import { RegionGate } from "../components/RegionGate";
import { MetaPixel } from "../components/MetaPixel";
import { JsonLd } from "../components/JsonLd";

const REGION_BOOT_SCRIPT = `try{var r=localStorage.getItem(${JSON.stringify(REGION_KEY)});if(r==="CA"||r==="ZA")document.documentElement.dataset.region=r}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Buy Peptides in Canada · CAD Pricing`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Buy peptide pens in Canada from DRS Peptide. Retatrutide, Tesamorelin, GHK-Cu and more with clear CAD prices, cool-packed shipping, and WhatsApp checkout.",
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "health",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: SITE_URL,
    languages: {
      "en-CA": SITE_URL,
      en: SITE_URL,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_CA",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Buy Peptides in Canada · CAD Pricing`,
    description:
      "Peptide pens for Canada with published CAD prices, cool shipping, and WhatsApp ordering.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: `${SITE_NAME} peptide pen`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | Buy Peptides in Canada`,
    description:
      "Retatrutide, Tesamorelin, GHK-Cu and more — CAD pricing and Canadian shipping.",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  other: {
    "geo.region": "CA",
    "geo.placename": "Canada",
    "og:locale:alternate": "en_ZA",
    "contact:email": CONTACT_EMAIL,
    "contact:phone_number": WHATSAPP_DISPLAY,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-CA" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: REGION_BOOT_SCRIPT }} />
        <link rel="stylesheet" href="/styles/ngpeptide.css?v=4" />
        <link rel="stylesheet" href="/styles/dispatch-whatsapp.css?v=2" />
        <link rel="stylesheet" href="/styles/pdp-drs.css?v=6" />
        <link rel="stylesheet" href="/styles/web-match.css?v=67" />
        <link rel="stylesheet" href="/styles/region.css?v=10" />
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
      </head>
      <body>
        {children}
        <RegionGate />
        <MetaPixel />
        <Analytics />
      </body>
    </html>
  );
}
