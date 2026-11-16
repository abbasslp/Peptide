export const NOTIFY_EVENTS = ["visit", "view_product", "add_to_cart", "checkout"] as const;

export type NotifyEvent = (typeof NOTIFY_EVENTS)[number];

export type NotifyCartLine = {
  slug: string;
  name: string;
  strength: string;
  qty: number;
  /** CAD catalogue unit price */
  price: number;
  /** Line total already converted to visitor currency when known */
  lineTotal?: number;
};

export type NotifyPayload = {
  event: NotifyEvent;
  path?: string;
  title?: string;
  referrer?: string;
  utm?: Record<string, string>;
  region?: string;
  currency?: string;
  language?: string;
  screen?: string;
  timezone?: string;
  sessionId?: string;
  product?: {
    slug?: string;
    name?: string;
    strength?: string;
    qty?: number;
    price?: number;
    value?: number;
  };
  cart?: {
    items: NotifyCartLine[];
    total?: number;
    currency?: string;
    itemCount?: number;
  };
};

export function isNotifyEvent(value: unknown): value is NotifyEvent {
  return typeof value === "string" && (NOTIFY_EVENTS as readonly string[]).includes(value);
}
