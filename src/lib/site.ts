export const SITE_NAME = "DRS Peptide";
export const SITE_URL = "https://www.drspeptide.com";

export const WHATSAPP_NUMBER = "14162789419";
export const WHATSAPP_DISPLAY = "+1 (416) 278 9419";

/** Google Workspace inbox: site contact address and where online orders are sent. */
export const CONTACT_EMAIL = "info@drspeptide.com";
export const SUPPORT_HOURS = "24/7";

/** Approximate USD→CAD conversion used when porting mirrored catalogue prices. */
export const USD_TO_CAD = 1.38;

export const INSTAGRAM_HANDLE = "drspeptide";
export const INSTAGRAM_URL = "https://www.instagram.com/drspeptide/";
export const INSTAGRAM_ACCOUNTS = [
  { handle: INSTAGRAM_HANDLE, url: INSTAGRAM_URL },
] as const;

export function formatCad(amount: number) {
  const n = Math.round(amount * 100) / 100;
  return `CA$${n.toLocaleString("en-CA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export type Region = "CA" | "ZA";

export const REGION_KEY = "drspeptide-region";
export const REGION_EVENT = "drspeptide-region";
export const REGION_OPEN_EVENT = "drspeptide-region-open";
/** Set by middleware from IP; used only when the visitor has no saved preference. */
export const REGION_GEO_COOKIE = "drspeptide-region-geo";

/** Fixed CAD→ZAR rate for South African pricing; prices are rounded to the nearest R10. */
export const CAD_TO_ZAR = 13;

export const REGIONS: Record<
  Region,
  { country: string; currency: string; symbol: string; decimals: number }
> = {
  CA: { country: "Toronto", currency: "CAD", symbol: "$", decimals: 2 },
  ZA: { country: "South Africa", currency: "ZAR", symbol: "R", decimals: 0 },
};

export function isRegion(value: unknown): value is Region {
  return value === "CA" || value === "ZA";
}

export function readRegion(): Region | null {
  try {
    const value = localStorage.getItem(REGION_KEY);
    return isRegion(value) ? value : null;
  } catch {
    return null;
  }
}

export function currentRegion(): Region {
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.region;
    if (isRegion(attr)) return attr;
  }
  return readRegion() ?? "CA";
}

export function writeRegion(region: Region) {
  try {
    localStorage.setItem(REGION_KEY, region);
  } catch {}
  document.documentElement.dataset.region = region;
  window.dispatchEvent(new CustomEvent(REGION_EVENT, { detail: region }));
}

/** Unit price in the region's currency. Line totals multiply this, so they always add up. */
export function localPrice(cad: number, region: Region) {
  if (region === "ZA") return Math.round((cad * CAD_TO_ZAR) / 10) * 10;
  return Math.round(cad * 100) / 100;
}

export function formatAmount(amount: number, region: Region) {
  const { decimals } = REGIONS[region];
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** "$340.00" / "R4,420" — shown next to a separate currency label. */
export function formatPrice(amount: number, region: Region) {
  return `${REGIONS[region].symbol}${formatAmount(amount, region)}`;
}

/** "CA$340.00" / "R4,420" — unambiguous, for the cart and order emails. */
export function formatMoney(amount: number, region: Region) {
  return region === "CA" ? `CA$${formatAmount(amount, region)}` : formatPrice(amount, region);
}

export type OrderLine = { name: string; strength: string; price: number; qty: number };

export function orderTotal(items: OrderLine[], region: Region) {
  return items.reduce((n, i) => n + localPrice(i.price, region) * i.qty, 0);
}

export function buildOrderMessage(items: OrderLine[], region: Region) {
  const { country, currency } = REGIONS[region];
  const lines = [`Hi ${SITE_NAME}, I'd like to order:`];
  for (const i of items) {
    lines.push(
      `${i.qty} × ${i.name} — ${i.strength} — ${formatMoney(localPrice(i.price, region) * i.qty, region)}`,
    );
  }
  lines.push(`Total items: ${items.reduce((n, i) => n + i.qty, 0)}`);
  lines.push(`Products subtotal: ${formatMoney(orderTotal(items, region), region)} (${currency})`);
  lines.push(`Ship to: ${country}`);
  lines.push(
    "Please confirm availability, the final total including any shipping and taxes, and delivery details.",
  );
  lines.push("Thank you.");
  return lines.join("\n");
}

/** Fallback when /api/order can't be reached: opens the visitor's mail app with the order filled in. */
export function orderMailtoUrl(body: string) {
  const subject = `Order request from ${SITE_NAME}`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function whatsappUrl(text?: string, number = WHATSAPP_NUMBER) {
  return text
    ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${number}`;
}
