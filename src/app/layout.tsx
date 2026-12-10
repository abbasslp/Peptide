import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import {
  CONTACT_EMAIL,
  REGION_GEO_COOKIE,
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
import { AgeTermsGate } from "../components/AgeTermsGate";
import { EmailCaptureModal } from "../components/EmailCaptureModal";
import { FooterEmailSignup } from "../components/FooterEmailSignup";
import { ConsultMount } from "../components/ConsultMount";
import { JsonLd } from "../components/JsonLd";

/** Saved preference wins; otherwise apply IP geo cookie (ZA zone → ZA, else CA). */
const REGION_BOOT_SCRIPT = `try{var k=${JSON.stringify(REGION_KEY)};var r=localStorage.getItem(k);if(r!=="CA"&&r!=="ZA"){var m=document.cookie.match(/(?:^|; )${REGION_GEO_COOKIE}=(CA|ZA)/);r=m?m[1]:"CA";localStorage.setItem(k,r)}document.documentElement.dataset.region=r}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Buy Peptides in Toronto · CAD Pricing`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Buy peptide pens in Toronto from DRS Peptide — CAD pricing, ready-to-use pens, and cool-packed local delivery.",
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
    title: `${SITE_NAME} | Buy Peptides in Toronto · CAD Pricing`,
    description:
      "Toronto peptide pens with published CAD prices and cool-packed local shipping.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: `${SITE_NAME} peptide pen`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | Buy Peptides in Toronto`,
    description:
      "Toronto peptide catalogue with CAD prices and cool-packed delivery.",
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
    "geo.region": "CA-ON",
    "geo.placename": "Toronto",
    "geo.position": "43.6532;-79.3832",
    ICBM: "43.6532, -79.3832",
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
        <link rel="stylesheet" href="/styles/pdp-drs.css?v=15" />
        <link rel="stylesheet" href="/styles/web-match.css?v=102" />
        <link rel="stylesheet" href="/styles/region.css?v=11" />
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
      </head>
      <body>
        {children}
        <RegionGate />
        <AgeTermsGate />
        <EmailCaptureModal />
        <FooterEmailSignup />
        <ConsultMount />
        <Analytics />
      </body>
    </html>
  );
}
