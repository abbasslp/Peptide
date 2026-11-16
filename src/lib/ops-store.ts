import { neon } from "@neondatabase/serverless";
import type { NotifyEvent } from "./notify-types";

export type VisitorTouch = {
  returning: boolean;
  visitCount: number;
};

export type DailyStats = {
  label: string;
  visits: number;
  returningVisits: number;
  products: number;
  carts: number;
  checkouts: number;
  uniqueIps: number;
  topCountries: { country: string; count: number }[];
  topSources: { source: string; count: number }[];
};

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

export function opsStoreConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export async function recordOpsEvent(input: {
  event: NotifyEvent;
  ip?: string;
  country?: string;
  city?: string;
  sessionId?: string;
  shopRegion?: string;
  source?: string;
  isReturning?: boolean;
}) {
  const sql = db();
  if (!sql) return;
  try {
    await sql`
      INSERT INTO ops_events (event, ip, country, city, session_id, shop_region, source, is_returning)
      VALUES (
        ${input.event},
        ${input.ip || null},
        ${input.country || null},
        ${input.city || null},
        ${input.sessionId || null},
        ${input.shopRegion || null},
        ${input.source || null},
        ${Boolean(input.isReturning)}
      )
    `;
  } catch (error) {
    console.error("ops_events insert failed", error);
  }
}

/** Upsert visitor by IP (preferred) or session. visit_count only grows on visits. */
export async function touchVisitor(ip?: string, sessionId?: string): Promise<VisitorTouch | null> {
  const sql = db();
  if (!sql) return null;

  const key =
    ip && ip !== "unknown"
      ? `ip:${ip}`
      : sessionId
        ? `s:${sessionId}`
        : null;
  if (!key) return null;

  try {
    const rows = await sql`
      INSERT INTO ops_visitors (visitor_key, first_seen, last_seen, visit_count)
      VALUES (${key}, NOW(), NOW(), 1)
      ON CONFLICT (visitor_key) DO UPDATE
      SET
        last_seen = NOW(),
        visit_count = ops_visitors.visit_count + 1
      RETURNING visit_count
    `;
    const visitCount = Number(rows[0]?.visit_count || 1);
    return { returning: visitCount > 1, visitCount };
  } catch (error) {
    console.error("ops_visitors upsert failed", error);
    return null;
  }
}

export async function getDailyStats(): Promise<DailyStats | null> {
  const sql = db();
  if (!sql) return null;

  try {
    const dayRows = await sql`
      SELECT
        to_char(
          (date_trunc('day', NOW() AT TIME ZONE 'America/Toronto') - interval '1 day'),
          'Mon DD, YYYY'
        ) AS label,
        (date_trunc('day', NOW() AT TIME ZONE 'America/Toronto') - interval '1 day')
          AT TIME ZONE 'America/Toronto' AS start_at,
        date_trunc('day', NOW() AT TIME ZONE 'America/Toronto')
          AT TIME ZONE 'America/Toronto' AS end_at
    `;
    const startAt = dayRows[0]?.start_at as string;
    const endAt = dayRows[0]?.end_at as string;
    const label = String(dayRows[0]?.label || "Yesterday");

    const counts = await sql`
      SELECT
        COUNT(*) FILTER (WHERE event = 'visit')::int AS visits,
        COUNT(*) FILTER (WHERE event = 'view_product')::int AS products,
        COUNT(*) FILTER (WHERE event = 'add_to_cart')::int AS carts,
        COUNT(*) FILTER (WHERE event = 'checkout')::int AS checkouts,
        COUNT(DISTINCT ip) FILTER (WHERE ip IS NOT NULL AND ip <> 'unknown')::int AS unique_ips
      FROM ops_events
      WHERE created_at >= ${startAt} AND created_at < ${endAt}
    `;

    const returning = await sql`
      SELECT COUNT(*)::int AS returning_visits
      FROM ops_events
      WHERE event = 'visit'
        AND created_at >= ${startAt}
        AND created_at < ${endAt}
        AND is_returning = TRUE
    `;

    const countries = await sql`
      SELECT COALESCE(NULLIF(country, ''), 'Unknown') AS country, COUNT(*)::int AS count
      FROM ops_events
      WHERE event = 'visit'
        AND created_at >= ${startAt}
        AND created_at < ${endAt}
      GROUP BY 1
      ORDER BY count DESC
      LIMIT 5
    `;

    const sources = await sql`
      SELECT COALESCE(NULLIF(source, ''), 'Direct visit') AS source, COUNT(*)::int AS count
      FROM ops_events
      WHERE event = 'visit'
        AND created_at >= ${startAt}
        AND created_at < ${endAt}
      GROUP BY 1
      ORDER BY count DESC
      LIMIT 5
    `;

    return {
      label,
      visits: Number(counts[0]?.visits || 0),
      returningVisits: Number(returning[0]?.returning_visits || 0),
      products: Number(counts[0]?.products || 0),
      carts: Number(counts[0]?.carts || 0),
      checkouts: Number(counts[0]?.checkouts || 0),
      uniqueIps: Number(counts[0]?.unique_ips || 0),
      topCountries: countries.map((r) => ({
        country: String(r.country),
        count: Number(r.count),
      })),
      topSources: sources.map((r) => ({
        source: String(r.source),
        count: Number(r.count),
      })),
    };
  } catch (error) {
    console.error("getDailyStats failed", error);
    return null;
  }
}
