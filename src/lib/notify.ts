"use client";

import type { NotifyCartLine, NotifyEvent, NotifyPayload } from "./notify-types";
import { currentRegion, localPrice, REGIONS } from "./site";

const SESSION_KEY = "drspeptide-session-id";
const VISIT_KEY = "drspeptide-visit-sent";
const ATTR_KEY = "drspeptide-attribution";

type Attribution = {
  referrer?: string;
  utm?: Record<string, string>;
};

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = uuid();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return uuid();
  }
}

function readUtmFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    for (const key of [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "utm_term",
      "fbclid",
      "gclid",
    ]) {
      const value = params.get(key);
      if (value) utm[key] = value;
    }
    return Object.keys(utm).length ? utm : undefined;
  } catch {
    return undefined;
  }
}

/** Keep first-touch source for the whole tab session (ads → site → checkout). */
function getAttribution(): Attribution {
  try {
    const saved = sessionStorage.getItem(ATTR_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Attribution;
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {
    // ignore
  }

  const currentReferrer = document.referrer || undefined;
  const ownHost = window.location.hostname.replace(/^www\./, "");
  let referrer = currentReferrer;
  if (referrer) {
    try {
      const host = new URL(referrer).hostname.replace(/^www\./, "");
      if (host === ownHost) referrer = undefined;
    } catch {
      // keep
    }
  }

  const attr: Attribution = {
    referrer,
    utm: readUtmFromUrl(),
  };

  try {
    sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr));
  } catch {
    // ignore
  }
  return attr;
}

function baseContext(): Pick<
  NotifyPayload,
  | "path"
  | "title"
  | "referrer"
  | "utm"
  | "region"
  | "currency"
  | "language"
  | "screen"
  | "timezone"
  | "sessionId"
> {
  const region = currentRegion();
  const attr = getAttribution();
  return {
    path: `${window.location.pathname}${window.location.search}`,
    title: document.title || undefined,
    referrer: attr.referrer,
    utm: attr.utm,
    region,
    currency: REGIONS[region].currency,
    language: navigator.language,
    screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    sessionId: getSessionId(),
  };
}

function post(payload: NotifyPayload) {
  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/notify", blob)) return;
    }
  } catch {
    // fall through to fetch
  }

  void fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function notifyEvent(
  event: NotifyEvent,
  extra: Omit<NotifyPayload, "event"> = {},
) {
  if (typeof window === "undefined") return;
  post({
    event,
    ...baseContext(),
    ...extra,
  });
}

/** One visit ping per browser tab session. */
export function notifyVisit() {
  try {
    if (sessionStorage.getItem(VISIT_KEY) === "1") return;
    sessionStorage.setItem(VISIT_KEY, "1");
  } catch {
    // still send once this call
  }
  notifyEvent("visit");
}

export function notifyViewProduct(product: {
  slug: string;
  name: string;
  strength?: string;
  price?: number;
}) {
  const region = currentRegion();
  const value =
    product.price != null ? localPrice(product.price, region) : undefined;
  notifyEvent("view_product", {
    product: {
      slug: product.slug,
      name: product.name,
      strength: product.strength,
      price: product.price,
      value,
    },
  });
}

export function notifyAddToCart(input: {
  slug: string;
  name: string;
  strength: string;
  qty: number;
  price: number;
}) {
  const region = currentRegion();
  const value = localPrice(input.price, region) * input.qty;
  notifyEvent("add_to_cart", {
    product: {
      slug: input.slug,
      name: input.name,
      strength: input.strength,
      qty: input.qty,
      price: input.price,
      value,
    },
  });
}

export function notifyCheckout(items: {
  slug: string;
  name: string;
  strength: string;
  price: number;
  qty: number;
}[]) {
  const region = currentRegion();
  const currency = REGIONS[region].currency;
  const cartItems: NotifyCartLine[] = items.map((item) => ({
    slug: item.slug,
    name: item.name,
    strength: item.strength,
    qty: item.qty,
    price: item.price,
    lineTotal: localPrice(item.price, region) * item.qty,
  }));
  const total = cartItems.reduce((n, i) => n + (i.lineTotal || 0), 0);
  const itemCount = cartItems.reduce((n, i) => n + i.qty, 0);
  notifyEvent("checkout", {
    cart: { items: cartItems, total, currency, itemCount },
  });
}
