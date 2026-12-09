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
import { ACCESS_STORAGE_KEY } from "../lib/leads-ui";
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
    default: `${SITE_NAME} | Buy Peptides in Canada · CAD Pricing`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Browse the DRS Peptide catalogue, with listed strengths, CAD pricing and ordering information.",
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
      "Peptide pens for Canada with published CAD prices and cool shipping.",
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
      "Browse DRS Peptide listings, CAD prices and ordering information.",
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
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem(${JSON.stringify(ACCESS_STORAGE_KEY)})==="1")document.documentElement.setAttribute("data-access-confirmed","")}catch{};if(["/legal/terms-conditions","/legal/privacy-policy"].includes(location.pathname.replace(/\\/$/,"")))document.documentElement.setAttribute("data-access-policy","")` }} />
        <link rel="stylesheet" href="/styles/ngpeptide.css?v=4" />
        <link rel="stylesheet" href="/styles/dispatch-whatsapp.css?v=2" />
        <link rel="stylesheet" href="/styles/pdp-drs.css?v=14" />
        <link rel="stylesheet" href="/styles/web-match.css?v=101" />
        <link rel="stylesheet" href="/styles/region.css?v=11" />
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
      </head>
      <body>
        <AgeTermsGate />
        <div className="drs-age-gated-content">
          {children}
          <RegionGate />
          <EmailCaptureModal />
          <FooterEmailSignup />
          <ConsultMount />
        </div>
        <Analytics />
      </body>
    </html>
  );
}
