import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { REGION_KEY, SITE_NAME } from "../lib/site";
import { RegionGate } from "../components/RegionGate";
import { MetaPixel } from "../components/MetaPixel";

const REGION_BOOT_SCRIPT = `try{var r=localStorage.getItem(${JSON.stringify(REGION_KEY)});if(r==="CA"||r==="ZA")document.documentElement.dataset.region=r}catch(e){}`;

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} | Precision Peptide Science · Canada & South Africa`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Discover the DRS Peptide collection. Retatrutide, Tesamorelin, GHK-Cu and more, priced in CAD or ZAR. Build your basket and continue on WhatsApp.",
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
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: REGION_BOOT_SCRIPT }} />
        <link rel="stylesheet" href="/styles/ngpeptide.css?v=4" />
        <link rel="stylesheet" href="/styles/dispatch-whatsapp.css?v=2" />
        <link rel="stylesheet" href="/styles/pdp-drs.css?v=6" />
        <link rel="stylesheet" href="/styles/web-match.css?v=67" />
        <link rel="stylesheet" href="/styles/region.css?v=10" />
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
