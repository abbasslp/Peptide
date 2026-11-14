/** Public browser Pixel ID — safe to ship in client bundles. */
export const META_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID || "2321049428733386";

type FbqArgs = [string, string?, Record<string, unknown>?];

declare global {
  interface Window {
    fbq?: ((...args: FbqArgs) => void) & {
      callMethod?: (...args: FbqArgs) => void;
      queue: FbqArgs[];
      loaded: boolean;
      version: string;
      push: (...args: FbqArgs) => void;
    };
    _fbq?: Window["fbq"];
  }
}

function fbq(...args: FbqArgs) {
  if (typeof window === "undefined" || !META_PIXEL_ID) return;
  window.fbq?.(...args);
}

export function trackPageView() {
  fbq("track", "PageView");
}

export function trackViewContent(params: {
  content_name: string;
  content_ids?: string[];
  content_type?: string;
  value?: number;
  currency?: string;
}) {
  fbq("track", "ViewContent", {
    content_type: "product",
    ...params,
  });
}

export function trackAddToCart(params: {
  content_name: string;
  content_ids?: string[];
  value?: number;
  currency?: string;
}) {
  fbq("track", "AddToCart", {
    content_type: "product",
    ...params,
  });
}

export function trackInitiateCheckout(params?: {
  value?: number;
  currency?: string;
  num_items?: number;
}) {
  fbq("track", "InitiateCheckout", params);
}
