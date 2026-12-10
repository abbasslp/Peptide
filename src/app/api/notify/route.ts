import { NextRequest, NextResponse } from "next/server";
import { escapeHtml, sendTelegramMessage, telegramConfigured } from "../../../lib/telegram";
import {
  isNotifyEvent,
  type NotifyCartLine,
  type NotifyEvent,
  type NotifyPayload,
} from "../../../lib/notify-types";
import { recordOpsEvent, touchVisitor } from "../../../lib/ops-store";

export const runtime = "nodejs";

type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();

const LIMITS: Record<NotifyEvent, { max: number; windowMs: number }> = {
  visit: { max: 1, windowMs: 3 * 60_000 },
  view_product: { max: 4, windowMs: 60_000 },
  add_to_cart: { max: 8, windowMs: 60_000 },
  checkout: { max: 6, windowMs: 60_000 },
};

const EVENT_LABEL: Record<NotifyEvent, string> = {
  visit: "👀 New visit",
  view_product: "📦 Product view",
  add_to_cart: "🛒 Added to cart",
  checkout: "💳 Checkout started",
};

const REGION_LABEL: Record<string, string> = {
  CA: "Toronto",
  ZA: "South Africa",
};

function clientIp(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

function decodeHeader(value: string | null) {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseUa(ua: string) {
  const device = /iPad|Tablet/i.test(ua)
    ? "Tablet"
    : /Mobile|Android|iPhone|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)
      ? "Mobile"
      : "Desktop";

  let os = "Unknown OS";
  if (/Windows NT 10/i.test(ua)) os = "Windows 10/11";
  else if (/Windows NT 6\.3/i.test(ua)) os = "Windows 8.1";
  else if (/Windows NT 6\.1/i.test(ua)) os = "Windows 7";
  else if (/Mac OS X (\d+[._]\d+)/i.test(ua)) {
    const m = ua.match(/Mac OS X (\d+[._]\d+(?:[._]\d+)?)/i);
    os = `macOS ${m?.[1]?.replace(/_/g, ".") || ""}`.trim();
  } else if (/Android (\d+(?:\.\d+)?)/i.test(ua)) {
    const m = ua.match(/Android (\d+(?:\.\d+)?)/i);
    os = `Android ${m?.[1] || ""}`.trim();
  } else if (/iPhone OS (\d+[._]\d+)/i.test(ua) || /CPU OS (\d+[._]\d+)/i.test(ua)) {
    const m = ua.match(/(?:iPhone OS|CPU OS) (\d+[._]\d+(?:[._]\d+)?)/i);
    os = `iOS ${m?.[1]?.replace(/_/g, ".") || ""}`.trim();
  } else if (/Linux/i.test(ua)) os = "Linux";
  else if (/CrOS/i.test(ua)) os = "Chrome OS";

  let browser = "Unknown browser";
  if (/Edg\/(\d+)/i.test(ua)) browser = `Edge ${ua.match(/Edg\/(\d+)/i)?.[1]}`;
  else if (/OPR\/(\d+)/i.test(ua) || /Opera\/(\d+)/i.test(ua))
    browser = `Opera ${ua.match(/(?:OPR|Opera)\/(\d+)/i)?.[1]}`;
  else if (/Chrome\/(\d+)/i.test(ua) && !/Edg\//i.test(ua))
    browser = `Chrome ${ua.match(/Chrome\/(\d+)/i)?.[1]}`;
  else if (/Firefox\/(\d+)/i.test(ua)) browser = `Firefox ${ua.match(/Firefox\/(\d+)/i)?.[1]}`;
  else if (/Version\/(\d+).*Safari/i.test(ua))
    browser = `Safari ${ua.match(/Version\/(\d+)/i)?.[1]}`;
  else if (/Safari/i.test(ua)) browser = "Safari";

  return { device, os, browser };
}

function allowRequest(key: string, event: NotifyEvent) {
  const { max, windowMs } = LIMITS[event];
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= max) return false;
  bucket.count += 1;
  return true;
}

function money(amount: number | undefined, currency?: string) {
  if (amount == null || Number.isNaN(amount)) return "—";
  const n = Math.round(amount * 100) / 100;
  const formatted = n.toLocaleString("en-US", {
    minimumFractionDigits: currency === "ZAR" ? 0 : 2,
    maximumFractionDigits: currency === "ZAR" ? 0 : 2,
  });
  return currency ? `${currency} ${formatted}` : String(formatted);
}

function lineLabel(item: NotifyCartLine, currency?: string) {
  const total =
    item.lineTotal != null ? item.lineTotal : item.price * item.qty;
  return `• ${item.qty}× ${item.name} — ${item.strength} — ${money(total, currency)}`;
}

function shortHost(url: string) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url.slice(0, 60);
  }
}

function titleCase(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function prettySourceName(raw: string) {
  const s = raw.toLowerCase();
  if (s.includes("instagram") || s === "ig") return "Instagram";
  if (s.includes("facebook") || s === "fb" || s === "meta") return "Facebook";
  if (s.includes("google")) return "Google";
  if (s.includes("tiktok")) return "TikTok";
  if (s.includes("youtube") || s === "yt") return "YouTube";
  if (s.includes("twitter") || s === "x") return "X / Twitter";
  if (s.includes("whatsapp")) return "WhatsApp";
  if (s.includes("bing")) return "Bing";
  return titleCase(raw);
}

function sourceFromHost(host: string) {
  const h = host.toLowerCase();
  if (h.includes("instagram.")) return "Instagram";
  if (h.includes("facebook.") || h.includes("fb.com") || h.includes("m.facebook"))
    return "Facebook";
  if (h.includes("google.") || h.includes("googleusercontent.") || h.includes("android.google"))
    return "Google";
  if (h.includes("youtube.") || h.includes("youtu.be")) return "YouTube";
  if (h.includes("tiktok.")) return "TikTok";
  if (h.includes("bing.")) return "Bing";
  if (h.includes("twitter.") || h.includes("t.co") || h.includes("x.com")) return "X / Twitter";
  if (h.includes("whatsapp.") || h.includes("wa.me")) return "WhatsApp";
  if (h.includes("drspeptide.") || h.includes("drspepts.") || h.includes("drpep."))
    return "Our site";
  return host;
}

function cleanPagePath(path?: string) {
  if (!path) return "";
  try {
    const raw = path.startsWith("http") ? path : `https://x.local${path.startsWith("/") ? "" : "/"}${path}`;
    const u = new URL(raw);
    const page = u.pathname || "/";
    if (page === "/") return "Home";
    return page;
  } catch {
    return path.split("?")[0] || path;
  }
}

/** Human-readable traffic source, e.g. "Instagram ad", "Google search". */
function sourceLabel(body: NotifyPayload) {
  const utm = body.utm || {};
  const source = (utm.utm_source || "").toLowerCase();
  const medium = (utm.utm_medium || "").toLowerCase();
  const content = (utm.utm_content || "").toLowerCase();
  const campaign = utm.utm_campaign ? titleCase(utm.utm_campaign) : "";
  const pretty = source ? prettySourceName(source) : "";

  // Instagram/Facebook bio links often include fbclid; prefer bio over "Ads".
  if (
    (pretty === "Instagram" || source === "ig" || source.includes("instagram")) &&
    (content.includes("link_in_bio") ||
      content.includes("bio") ||
      medium.includes("bio") ||
      medium === "social")
  ) {
    return "Instagram (profile / bio)";
  }

  const isPaid =
    medium.includes("cpc") ||
    medium.includes("ppc") ||
    medium.includes("paid") ||
    medium.includes("ads") ||
    medium === "ad" ||
    medium.includes("paidsocial") ||
    Boolean(utm.gclid) ||
    (Boolean(utm.fbclid) && !medium.includes("social") && !content.includes("bio"));

  if (utm.gclid || (pretty === "Google" && isPaid)) {
    return campaign ? `Google Ads · ${campaign}` : "Google Ads";
  }
  if (utm.fbclid || ((pretty === "Facebook" || pretty === "Instagram" || pretty === "Meta") && isPaid)) {
    const network =
      pretty === "Instagram" || source.includes("instagram") || source === "ig"
        ? "Instagram"
        : pretty === "Facebook" || source.includes("facebook") || source === "fb"
          ? "Facebook"
          : "Meta";
    return campaign ? `${network} Ads · ${campaign}` : `${network} Ads`;
  }
  if (pretty && isPaid) {
    return campaign ? `${pretty} Ads · ${campaign}` : `${pretty} Ads`;
  }
  if (pretty && (medium.includes("social") || medium.includes("bio") || medium.includes("linktree"))) {
    return campaign ? `${pretty} (profile / bio) · ${campaign}` : `${pretty} (profile / bio)`;
  }
  if (pretty && (medium.includes("email") || medium === "newsletter")) {
    return campaign ? `Email · ${campaign}` : "Email";
  }
  if (pretty && (medium.includes("organic") || medium.includes("seo") || medium === "search")) {
    return `${pretty} search`;
  }
  if (pretty) {
    const extra = [medium && titleCase(medium), campaign].filter(Boolean).join(" · ");
    return extra ? `${pretty} · ${extra}` : pretty;
  }

  if (body.referrer) {
    const host = shortHost(body.referrer);
    const named = sourceFromHost(host);
    if (named === "Google") return "Google search";
    if (named === "Bing") return "Bing search";
    if (named === "Instagram") return "Instagram";
    if (named === "Facebook") return "Facebook";
    if (named === "Our site") return `Internal · ${host}`;
    return named === host ? `Referral · ${host}` : named;
  }

  return "Direct visit";
}

function formatMessage(
  event: NotifyEvent,
  body: NotifyPayload,
  meta: {
    ip: string;
    country: string;
    regionName: string;
    city: string;
    ua: string;
    device: string;
    os: string;
    browser: string;
    returning?: boolean;
    visitCount?: number;
  },
) {
  const now = new Date();
  const time = now.toLocaleString("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const place =
    [meta.city, meta.country].filter(Boolean).join(", ") || meta.country || "Unknown";
  const shop =
    body.region && REGION_LABEL[body.region]
      ? `${REGION_LABEL[body.region]}${body.currency ? ` · ${body.currency}` : ""}`
      : body.region || "";
  const device = [meta.device, meta.os, meta.browser].filter(Boolean).join(" · ");

  const title =
    event === "visit" && meta.returning
      ? "🔁 Returning visit"
      : EVENT_LABEL[event];

  const lines: string[] = [
    `<b>${title}</b>`,
    "",
    `🕐 ${escapeHtml(time)} EST`,
    `📍 ${escapeHtml(place)}`,
    `📱 ${escapeHtml(device)}`,
  ];

  if (event === "visit" && meta.returning && meta.visitCount) {
    lines.push(`♻️ Seen before · visit #${meta.visitCount}`);
  }

  if (shop) lines.push(`🌍 Shipping: ${escapeHtml(shop)}`);
  lines.push(`🔗 Source: ${escapeHtml(sourceLabel(body))}`);

  if (body.path && event === "visit") {
    lines.push(`📄 Page: ${escapeHtml(cleanPagePath(body.path))}`);
  }

  if (body.product) {
    const p = body.product;
    const currency = body.currency || body.cart?.currency;
    const bits = [
      p.name,
      p.strength,
      p.qty != null && p.qty > 0 ? `x${p.qty}` : null,
      p.value != null ? money(p.value, currency) : null,
    ].filter(Boolean);
    lines.push("");
    lines.push(`🛍 ${escapeHtml(bits.join(" · "))}`);
  }

  if (body.cart?.items?.length) {
    const currency = body.cart.currency || body.currency;
    lines.push("");
    lines.push(`🧺 Cart (${body.cart.itemCount ?? body.cart.items.length}):`);
    for (const item of body.cart.items.slice(0, 8)) {
      lines.push(escapeHtml(lineLabel(item, currency)));
    }
    if (body.cart.items.length > 8) {
      lines.push(escapeHtml(`… +${body.cart.items.length - 8} more`));
    }
    if (body.cart.total != null) {
      lines.push(`💰 Total: <b>${escapeHtml(money(body.cart.total, currency))}</b>`);
    }
  }

  lines.push("");
  lines.push(`IP: <code>${escapeHtml(meta.ip)}</code>`);

  return lines.join("\n");
}

function sanitizePayload(raw: unknown): NotifyPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  if (!isNotifyEvent(data.event)) return null;

  const str = (v: unknown, max = 300) =>
    typeof v === "string" ? v.slice(0, max) : undefined;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

  const utm =
    data.utm && typeof data.utm === "object"
      ? Object.fromEntries(
          Object.entries(data.utm as Record<string, unknown>)
            .filter(([, v]) => typeof v === "string")
            .slice(0, 12)
            .map(([k, v]) => [k.slice(0, 40), String(v).slice(0, 120)]),
        )
      : undefined;

  let product: NotifyPayload["product"];
  if (data.product && typeof data.product === "object") {
    const p = data.product as Record<string, unknown>;
    product = {
      slug: str(p.slug, 80),
      name: str(p.name, 120),
      strength: str(p.strength, 80),
      qty: num(p.qty),
      price: num(p.price),
      value: num(p.value),
    };
  }

  let cart: NotifyPayload["cart"];
  if (data.cart && typeof data.cart === "object") {
    const c = data.cart as Record<string, unknown>;
    const itemsRaw = Array.isArray(c.items) ? c.items.slice(0, 20) : [];
    const items: NotifyCartLine[] = [];
    for (const row of itemsRaw) {
      if (!row || typeof row !== "object") continue;
      const item = row as Record<string, unknown>;
      if (typeof item.name !== "string" || typeof item.strength !== "string") continue;
      items.push({
        slug: str(item.slug, 80) || "",
        name: item.name.slice(0, 120),
        strength: item.strength.slice(0, 80),
        qty: typeof item.qty === "number" && item.qty > 0 ? Math.min(99, Math.floor(item.qty)) : 1,
        price: typeof item.price === "number" ? item.price : 0,
        lineTotal: num(item.lineTotal),
      });
    }
    cart = {
      items,
      total: num(c.total),
      currency: str(c.currency, 8),
      itemCount: num(c.itemCount),
    };
  }

  return {
    event: data.event,
    path: str(data.path, 300),
    title: str(data.title, 160),
    referrer: str(data.referrer, 400),
    utm,
    region: str(data.region, 8),
    currency: str(data.currency, 8),
    language: str(data.language, 40),
    screen: str(data.screen, 40),
    timezone: str(data.timezone, 64),
    sessionId: str(data.sessionId, 64),
    product,
    cart,
  };
}

export async function POST(req: NextRequest) {
  if (!telegramConfigured()) {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const body = sanitizePayload(raw);
  if (!body) {
    return NextResponse.json({ ok: false, error: "invalid_payload" }, { status: 400 });
  }

  const ip = clientIp(req);
  const rateKey = `${body.event}:${ip}:${body.sessionId || "nosession"}`;
  if (!allowRequest(rateKey, body.event)) {
    return NextResponse.json({ ok: true, throttled: true });
  }

  const ua = req.headers.get("user-agent") || "unknown";
  const parsed = parseUa(ua);
  const country =
    req.headers.get("x-vercel-ip-country") ||
    req.headers.get("cf-ipcountry") ||
    "";
  const regionName = decodeHeader(req.headers.get("x-vercel-ip-country-region"));
  const city = decodeHeader(req.headers.get("x-vercel-ip-city"));
  const source = sourceLabel(body);

  let returning = false;
  let visitCount = 1;
  if (body.event === "visit") {
    const touch = await touchVisitor(ip, body.sessionId);
    if (touch) {
      returning = touch.returning;
      visitCount = touch.visitCount;
    }
  }

  await recordOpsEvent({
    event: body.event,
    ip,
    country,
    city,
    sessionId: body.sessionId,
    shopRegion: body.region,
    source,
    isReturning: body.event === "visit" ? returning : false,
  });

  const text = formatMessage(body.event, body, {
    ip,
    country,
    regionName,
    city,
    ua,
    ...parsed,
    returning,
    visitCount,
  });

  const result = await sendTelegramMessage(text);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error || "telegram_failed" },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, returning });
}
