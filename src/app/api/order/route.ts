import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import catalog from "../../../data/catalog.json";
import { mailConfigured, orderInbox, sendMail } from "../../../lib/mailer";
import {
  LIMITS,
  normalizePostal,
  validateDetails,
  type OrderDetails,
  type OrderResponse,
} from "../../../lib/order";
import {
  customerEmail,
  teamEmail,
  telegramOrderMessage,
  type PricedLine,
  type PricedOrder,
} from "../../../lib/order-email";
import { isRegion, localPrice, type Region } from "../../../lib/site";
import { sendTelegramMessage, telegramConfigured } from "../../../lib/telegram";

export const runtime = "nodejs";
export const maxDuration = 30;

type CatalogProduct = { slug: string; name: string; offers: { name: string; price: number }[] };
const products = catalog as CatalogProduct[];

type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();
/** Best-effort dedupe of retried submissions (per server instance). */
const recentRequests = new Map<string, { orderNumber: string; confirmationSent: boolean; at: number }>();

const ORDER_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function json(body: OrderResponse, status = 200) {
  return NextResponse.json(body, { status });
}

function clientIp(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || req.headers.get("cf-connecting-ip") || "unknown";
}

function allow(ip: string) {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 10 * 60_000 });
    return true;
  }
  if (bucket.count >= 5) return false;
  bucket.count += 1;
  return true;
}

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
}

function makeOrderNumber() {
  const now = new Date();
  const ymd = now
    .toLocaleDateString("en-CA", { timeZone: "America/Toronto", year: "2-digit", month: "2-digit", day: "2-digit" })
    .replace(/-/g, "");
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += ORDER_ALPHABET[randomInt(ORDER_ALPHABET.length)];
  return `DRS-${ymd}-${suffix}`;
}

function priceLines(rawItems: unknown, region: Region): PricedLine[] | string {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return "Your basket is empty.";
  if (rawItems.length > LIMITS.maxLines) return "Your basket has too many lines. Split it into two orders.";
  const lines: PricedLine[] = [];
  for (const raw of rawItems) {
    const item = (raw ?? {}) as Record<string, unknown>;
    const slug = clean(item.slug, 80);
    const strength = clean(item.strength, 40);
    const product = products.find((p) => p.slug === slug);
    const offer = product?.offers.find((o) => o.name === strength);
    const qty = Number(item.qty);
    if (!product || !offer) {
      const label = [product?.name ?? slug, strength].filter(Boolean).join(" ");
      return `${label || "An item in your basket"} is no longer available. Remove it from your basket and try again.`;
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > LIMITS.maxQty) {
      return `Quantities must be between 1 and ${LIMITS.maxQty}.`;
    }
    const unit = localPrice(offer.price, region);
    const existing = lines.find((l) => l.name === product.name && l.strength === offer.name);
    if (existing) {
      existing.qty += qty;
      existing.total = existing.unit * existing.qty;
    } else {
      lines.push({ name: product.name, strength: offer.name, qty, unit, total: unit * qty });
    }
  }
  return lines;
}

export async function POST(req: NextRequest) {
  if (!mailConfigured() && !telegramConfigured()) {
    return json({ error: "Online ordering is unavailable right now. Email us your basket instead." }, 503);
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: "We couldn’t read that request. Refresh the page and try again." }, 400);
  }
  if (!raw || typeof raw !== "object") {
    return json({ error: "We couldn’t read that request. Refresh the page and try again." }, 400);
  }
  const data = raw as Record<string, unknown>;

  const requestId = clean(data.requestId, 64);
  const seen = requestId ? recentRequests.get(requestId) : undefined;
  if (seen) {
    return json({ ok: true, orderNumber: seen.orderNumber, confirmationSent: seen.confirmationSent });
  }

  const ip = clientIp(req);
  if (!allow(ip)) {
    return json({ error: "Too many orders from this connection. Wait a few minutes, or email us your basket." }, 429);
  }

  // Bots fill every field; pretend it worked and drop it.
  if (clean(data.company, 120)) {
    return json({ ok: true, orderNumber: makeOrderNumber(), confirmationSent: true });
  }

  const region: Region = isRegion(data.region) ? data.region : "CA";
  const rawDetails = (data.details ?? {}) as Record<string, unknown>;
  const details: OrderDetails = {
    name: clean(rawDetails.name, LIMITS.name),
    email: clean(rawDetails.email, LIMITS.email).toLowerCase(),
    phone: clean(rawDetails.phone, LIMITS.phone),
    address1: clean(rawDetails.address1, LIMITS.address1),
    address2: clean(rawDetails.address2, LIMITS.address2),
    city: clean(rawDetails.city, LIMITS.city),
    province: clean(rawDetails.province, 8).toUpperCase(),
    postalCode: clean(rawDetails.postalCode, LIMITS.postalCode),
    note: clean(rawDetails.note, LIMITS.note),
  };
  details.postalCode = normalizePostal(details.postalCode, region);

  const fieldErrors = validateDetails(details, region);
  if (Object.keys(fieldErrors).length) {
    return json({ error: "Some details need fixing before we can send your order.", fieldErrors }, 400);
  }

  const lines = priceLines(data.items, region);
  if (typeof lines === "string") return json({ error: lines }, 400);

  const order: PricedOrder = {
    orderNumber: makeOrderNumber(),
    placedAt: new Date().toLocaleString("en-CA", {
      timeZone: "America/Toronto",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    region,
    lines,
    itemCount: lines.reduce((n, l) => n + l.qty, 0),
    subtotal: lines.reduce((n, l) => n + l.total, 0),
    details,
    ip,
    page: clean(data.page, 200) || "/cart",
  };

  const team = teamEmail(order);
  const teamResult = await sendMail({
    to: orderInbox(),
    replyTo: details.email,
    subject: team.subject,
    text: team.text,
    html: team.html,
  });

  // Only confirm to the customer once the team actually has the order.
  let customerSent = false;
  if (teamResult.ok) {
    const mine = customerEmail(order);
    const customerResult = await sendMail({
      to: details.email,
      replyTo: orderInbox(),
      subject: mine.subject,
      text: mine.text,
      html: mine.html,
    });
    customerSent = customerResult.ok;
  }

  const telegram = telegramConfigured()
    ? await sendTelegramMessage(telegramOrderMessage(order, { team: teamResult.ok, customer: customerSent }))
    : { ok: false as const };

  if (!teamResult.ok && !telegram.ok) {
    return json({ error: "We couldn’t send your order. Email it to us instead and we’ll pick it up from there." }, 502);
  }

  if (requestId) {
    recentRequests.set(requestId, { orderNumber: order.orderNumber, confirmationSent: customerSent, at: Date.now() });
    if (recentRequests.size > 500) {
      const cutoff = Date.now() - 60 * 60_000;
      for (const [key, value] of recentRequests) if (value.at < cutoff) recentRequests.delete(key);
    }
  }

  return json({ ok: true, orderNumber: order.orderNumber, confirmationSent: customerSent });
}
