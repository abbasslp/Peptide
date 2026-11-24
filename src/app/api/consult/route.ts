import { NextRequest, NextResponse } from "next/server";
import { escapeHtml, sendTelegramMessage, telegramConfigured } from "../../../lib/telegram";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GOALS = new Set([
  "weight",
  "energy",
  "recovery",
  "skin",
  "unsure",
]);
const CONTACT_PREFS = new Set(["whatsapp", "email"]);

type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();

const GOAL_LABEL: Record<string, string> = {
  weight: "Weight & body",
  energy: "Energy & drive",
  recovery: "Recovery blends",
  skin: "Skin support",
  unsure: "Not sure yet",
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

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function allow(ip: string) {
  const now = Date.now();
  const key = `consult:${ip}`;
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + 10 * 60_000 });
    return true;
  }
  if (bucket.count >= 4) return false;
  bucket.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  if (!telegramConfigured()) {
    return NextResponse.json(
      { error: "Consultation requests are not available right now." },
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

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!raw || typeof raw !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const data = raw as Record<string, unknown>;
  const name = clean(data.name, 80);
  const email = clean(data.email, 254).toLowerCase();
  const phone = clean(data.phone, 40);
  const goal = clean(data.goal, 32).toLowerCase();
  const contact = clean(data.contact, 20).toLowerCase() || "whatsapp";
  const note = clean(data.note, 600);
  const region = clean(data.region, 8).toUpperCase();
  const page = clean(data.page, 200) || "/";

  if (name.length < 2) {
    return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }
  if (phone.length < 7) {
    return NextResponse.json(
      { error: "Enter a phone or WhatsApp number." },
      { status: 400 },
    );
  }
  if (!GOALS.has(goal)) {
    return NextResponse.json({ error: "Choose a goal." }, { status: 400 });
  }
  if (!CONTACT_PREFS.has(contact)) {
    return NextResponse.json({ error: "Choose a contact preference." }, { status: 400 });
  }

  const time = new Date().toLocaleString("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const lines = [
    `<b>🩺 Consultation request</b>`,
    "",
    `🕐 ${escapeHtml(time)} EST`,
    `👤 ${escapeHtml(name)}`,
    `✉️ ${escapeHtml(email)}`,
    `📞 ${escapeHtml(phone)}`,
    `🎯 Goal: ${escapeHtml(GOAL_LABEL[goal] || goal)}`,
    `💬 Prefer: ${escapeHtml(contact === "email" ? "Email" : "WhatsApp")}`,
  ];
  if (region) lines.push(`🌍 Shop region: ${escapeHtml(region)}`);
  if (note) {
    lines.push("");
    lines.push(`📝 Note:`);
    lines.push(escapeHtml(note));
  }
  lines.push("");
  lines.push(`📄 Page: ${escapeHtml(page)}`);
  lines.push(`IP: <code>${escapeHtml(ip)}</code>`);

  const result = await sendTelegramMessage(lines.join("\n"));
  if (!result.ok) {
    return NextResponse.json(
      { error: "Could not send your request. Try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
