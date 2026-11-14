"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { META_PIXEL_ID, trackPageView, trackViewContent } from "../lib/meta";

/**
 * Meta (Facebook) Pixel — PageView on first load + every client navigation.
 * Product routes also fire ViewContent so Ads Manager can attribute product interest.
 */
export function MetaPixel() {
  const pathname = usePathname();
  const booted = useRef(false);

  useEffect(() => {
    if (!META_PIXEL_ID || !booted.current) return;
    trackPageView();
    if (pathname.startsWith("/product/")) {
      const slug = pathname.split("/")[2] || pathname;
      trackViewContent({ content_name: slug, content_ids: [slug] });
    }
  }, [pathname]);

  if (!META_PIXEL_ID) return null;

  return (
    <>
      <Script
        id="meta-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${META_PIXEL_ID}');
fbq('track','PageView');
`,
        }}
        onLoad={() => {
          booted.current = true;
          if (pathname.startsWith("/product/")) {
            const slug = pathname.split("/")[2] || pathname;
            trackViewContent({ content_name: slug, content_ids: [slug] });
          }
        }}
      />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
