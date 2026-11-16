import { NextRequest, NextResponse } from "next/server";
import { getDailyStats, opsStoreConfigured } from "../../../../lib/ops-store";
import { escapeHtml, sendTelegramMessage, telegramConfigured } from "../../../../lib/telegram";

export const runtime = "nodejs";

function authorized(req: NextRequest) {
  const cronHeader = req.headers.get("x-vercel-cron");
  if (cronHeader) return true;

  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = req.headers.get("authorization") || "";
  return auth === `Bearer ${secret}`;
}

function formatDaily(stats: NonNullable<Awaited<ReturnType<typeof getDailyStats>>>) {
  const lines = [
    `<b>📊 Daily summary</b>`,
    `<b>${escapeHtml(stats.label)}</b> · America/Toronto`,
    "",
    `👀 Visits: <b>${stats.visits}</b>`,
    `🔁 Returning: <b>${stats.returningVisits}</b>`,
    `👤 Unique IPs: <b>${stats.uniqueIps}</b>`,
    `📦 Product views: <b>${stats.products}</b>`,
    `🛒 Add to cart: <b>${stats.carts}</b>`,
    `💳 Checkouts: <b>${stats.checkouts}</b>`,
  ];

  if (stats.topCountries.length) {
    lines.push("", `<b>Top countries</b>`);
    for (const row of stats.topCountries) {
      lines.push(`• ${escapeHtml(row.country)} — ${row.count}`);
    }
  }

  if (stats.topSources.length) {
    lines.push("", `<b>Top sources</b>`);
    for (const row of stats.topSources) {
      lines.push(`• ${escapeHtml(row.source)} — ${row.count}`);
    }
  }

  return lines.join("\n");
}

async function runDaily() {
  if (!telegramConfigured()) {
    return NextResponse.json({ ok: false, error: "telegram_not_configured" }, { status: 503 });
  }
  if (!opsStoreConfigured()) {
    return NextResponse.json({ ok: false, error: "database_not_configured" }, { status: 503 });
  }

  const stats = await getDailyStats();
  if (!stats) {
    return NextResponse.json({ ok: false, error: "stats_failed" }, { status: 500 });
  }

  const result = await sendTelegramMessage(formatDaily(stats));
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error || "telegram_failed" },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, stats });
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  return runDaily();
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  return runDaily();
}
