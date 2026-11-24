import { NextRequest, NextResponse } from "next/server";
import { escapeHtml, sendTelegramMessage, telegramConfigured } from "../../../lib/telegram";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY = 4_096;

type LeadBody = {
  email?: unknown;
  source?: unknown;
  page?: unknown;
};

type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();

function clean(value: unknown, max = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function clientIp(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

function allow(ip: string) {
  const now = Date.now();
  const key = `lead:${ip}`;
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + 10 * 60_000 });
    return true;
  }
  if (bucket.count >= 6) return false;
  bucket.count += 1;
  return true;
}

async function forwardToSheets(payload: Record<string, string>) {
  const webhook = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  if (!webhook) return;
  try {
    const upstream = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    if (!upstream.ok) {
      const text = await upstream.text().catch(() => "");
      console.error("[leads] sheets webhook failed", upstream.status, text.slice(0, 300));
    }
  } catch (err) {
    console.error("[leads] sheets webhook error", err);
  }
}

export async function POST(req: NextRequest) {
  if (!telegramConfigured()) {
    return NextResponse.json(
      { error: "Email capture is not configured yet." },
      { status: 503 },
    );
  }

  const ip = clientIp(req);
  if (!allow(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (raw.length > MAX_BODY) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  let body: LeadBody;
  try {
    body = JSON.parse(raw) as LeadBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const email = clean(body.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const source = clean(body.source, 64) || "entrance-modal";
  const page = clean(body.page, 200) || "/";
  const userAgent = clean(req.headers.get("user-agent"), 300);
  const receivedAt = new Date().toISOString();

  const time = new Date().toLocaleString("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const text = [
    `<b>✉️ New email signup</b>`,
    "",
    `🕐 ${escapeHtml(time)} EST`,
    `📧 ${escapeHtml(email)}`,
    `🔗 Source: ${escapeHtml(source)}`,
    `📄 Page: ${escapeHtml(page)}`,
    `IP: <code>${escapeHtml(ip)}</code>`,
  ].join("\n");

  const result = await sendTelegramMessage(text);
  if (!result.ok) {
    return NextResponse.json(
      { error: "Could not save your email. Try again." },
      { status: 502 },
    );
  }

  // Optional: also append to Google Sheet when webhook is configured.
  void forwardToSheets({
    email,
    source,
    page,
    userAgent,
    receivedAt,
  });

  return NextResponse.json({ ok: true });
}
