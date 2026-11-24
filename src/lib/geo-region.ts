import type { Region } from "./site";

/**
 * Southern Africa (and close neighbours in that trading zone).
 * Visitors from these countries get ZA / ZAR; everyone else defaults to CA / CAD.
 */
export const SOUTHERN_AFRICA_COUNTRY_CODES = [
  "ZA", // South Africa
  "NA", // Namibia
  "BW", // Botswana
  "ZW", // Zimbabwe
  "MZ", // Mozambique
  "SZ", // Eswatini
  "LS", // Lesotho
  "ZM", // Zambia
  "MW", // Malawi
  "AO", // Angola
] as const;

const SOUTHERN_AFRICA = new Set<string>(SOUTHERN_AFRICA_COUNTRY_CODES);

export function regionFromCountryCode(country: string | null | undefined): Region {
  const code = (country || "").trim().toUpperCase();
  if (code && SOUTHERN_AFRICA.has(code)) return "ZA";
  return "CA";
}

/** Prefer Vercel / Cloudflare edge country headers. */
export function countryFromRequestHeaders(headers: Headers): string | null {
  const candidates = [
    headers.get("x-vercel-ip-country"),
    headers.get("cf-ipcountry"),
    headers.get("x-country-code"),
    headers.get("x-geo-country"),
  ];
  for (const value of candidates) {
    const code = (value || "").trim().toUpperCase();
    if (code && code !== "XX" && code !== "T1") return code;
  }
  return null;
}
