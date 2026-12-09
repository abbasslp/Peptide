import type { Region } from "./site";

/** Shared by the cart page (client) and /api/order (server) so both validate the same way. */

export const PROVINCES: Record<Region, { code: string; name: string }[]> = {
  CA: [
    { code: "AB", name: "Alberta" },
    { code: "BC", name: "British Columbia" },
    { code: "MB", name: "Manitoba" },
    { code: "NB", name: "New Brunswick" },
    { code: "NL", name: "Newfoundland and Labrador" },
    { code: "NS", name: "Nova Scotia" },
    { code: "NT", name: "Northwest Territories" },
    { code: "NU", name: "Nunavut" },
    { code: "ON", name: "Ontario" },
    { code: "PE", name: "Prince Edward Island" },
    { code: "QC", name: "Quebec" },
    { code: "SK", name: "Saskatchewan" },
    { code: "YT", name: "Yukon" },
  ],
  ZA: [
    { code: "EC", name: "Eastern Cape" },
    { code: "FS", name: "Free State" },
    { code: "GP", name: "Gauteng" },
    { code: "KZN", name: "KwaZulu-Natal" },
    { code: "LP", name: "Limpopo" },
    { code: "MP", name: "Mpumalanga" },
    { code: "NC", name: "Northern Cape" },
    { code: "NW", name: "North West" },
    { code: "WC", name: "Western Cape" },
  ],
};

export function provinceName(region: Region, code: string) {
  return PROVINCES[region].find((p) => p.code === code)?.name ?? code;
}

export type OrderDetails = {
  name: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  province: string;
  postalCode: string;
  note: string;
};

export type OrderField = Exclude<keyof OrderDetails, "note" | "address2">;
export type FieldErrors = Partial<Record<OrderField, string>>;

export const ORDER_FIELD_ORDER: OrderField[] = [
  "name",
  "email",
  "phone",
  "address1",
  "city",
  "province",
  "postalCode",
];

export const EMPTY_DETAILS: OrderDetails = {
  name: "",
  email: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  province: "",
  postalCode: "",
  note: "",
};

export const LIMITS = {
  name: 80,
  email: 254,
  phone: 40,
  address1: 120,
  address2: 120,
  city: 80,
  postalCode: 12,
  note: 600,
  maxLines: 30,
  maxQty: 50,
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CA_POSTAL_RE = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
const ZA_POSTAL_RE = /^\d{4}$/;

/** "m5v2t6" → "M5V 2T6"; South African codes pass through trimmed. */
export function normalizePostal(value: string, region: Region) {
  const v = value.trim().toUpperCase();
  if (region === "CA" && CA_POSTAL_RE.test(v)) {
    const compact = v.replace(/[ -]/g, "");
    return `${compact.slice(0, 3)} ${compact.slice(3)}`;
  }
  return v;
}

export function validateField(
  field: OrderField,
  details: OrderDetails,
  region: Region,
): string | undefined {
  const value = (details[field] ?? "").trim();
  switch (field) {
    case "name":
      return value.length >= 2 ? undefined : "Enter your full name.";
    case "email":
      return EMAIL_RE.test(value) && value.length <= LIMITS.email
        ? undefined
        : "Enter an email address like name@example.com.";
    case "phone":
      return value.replace(/\D/g, "").length >= 7
        ? undefined
        : "Enter a phone number with at least 7 digits, so the courier can reach you.";
    case "address1":
      return value.length >= 3 ? undefined : "Enter your street address.";
    case "city":
      return value.length >= 2 ? undefined : "Enter your city or town.";
    case "province":
      return PROVINCES[region].some((p) => p.code === value)
        ? undefined
        : "Choose your province.";
    case "postalCode":
      if (region === "CA") {
        return CA_POSTAL_RE.test(value) ? undefined : "Enter a postal code like M5V 2T6.";
      }
      return ZA_POSTAL_RE.test(value) ? undefined : "Enter a 4-digit postal code.";
  }
}

export function validateDetails(details: OrderDetails, region: Region): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of ORDER_FIELD_ORDER) {
    const message = validateField(field, details, region);
    if (message) errors[field] = message;
  }
  return errors;
}

/** What the browser sends to /api/order. Prices are looked up again on the server. */
export type OrderRequest = {
  requestId: string;
  region: Region;
  items: { slug: string; strength: string; qty: number }[];
  details: OrderDetails;
  page?: string;
  sessionId?: string;
  /** Honeypot: real visitors never see or fill this. */
  company?: string;
};

export type OrderResponse =
  | { ok: true; orderNumber: string; confirmationSent: boolean }
  | { ok?: false; error: string; fieldErrors?: FieldErrors };
