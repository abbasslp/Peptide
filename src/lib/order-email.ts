/** Server-only: renders order emails (team + customer) and the Telegram alert. */

import { provinceName, type OrderDetails } from "./order";
import { CONTACT_EMAIL, REGIONS, SITE_NAME, SITE_URL, formatMoney, type Region } from "./site";
import { escapeHtml as esc } from "./telegram";

export type PricedLine = { name: string; strength: string; qty: number; unit: number; total: number };

export type PricedOrder = {
  orderNumber: string;
  placedAt: string;
  region: Region;
  lines: PricedLine[];
  itemCount: number;
  subtotal: number;
  details: OrderDetails;
  ip: string;
  page: string;
};

const C = {
  ink: "#0f2a47",
  navy: "#1e4878",
  soft: "#4a6178",
  rule: "#d0dce8",
  ground: "#f3f7fb",
};

const FONT = "Manrope, 'Segoe UI', Helvetica, Arial, sans-serif";

function addressLines(order: PricedOrder) {
  const d = order.details;
  return [
    d.name,
    d.address1,
    d.address2,
    `${d.city}, ${provinceName(order.region, d.province)} ${d.postalCode}`,
    REGIONS[order.region].country,
  ].filter(Boolean);
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

function itemsTableHtml(order: PricedOrder) {
  const rows = order.lines
    .map(
      (l) => `<tr>
  <td style="padding:12px 0;border-bottom:1px solid ${C.rule};font:600 15px/1.4 ${FONT};color:${C.ink}">${esc(l.name)}<br><span style="font-weight:500;font-size:13px;color:${C.soft}">${esc(l.strength)} · ${l.qty} × ${esc(formatMoney(l.unit, order.region))}</span></td>
  <td align="right" style="padding:12px 0;border-bottom:1px solid ${C.rule};font:700 15px/1.4 ${FONT};color:${C.ink};white-space:nowrap">${esc(formatMoney(l.total, order.region))}</td>
</tr>`,
    )
    .join("");
  const { currency } = REGIONS[order.region];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
${rows}
<tr>
  <td style="padding:14px 0 4px;font:700 16px/1.4 ${FONT};color:${C.ink}">Products subtotal</td>
  <td align="right" style="padding:14px 0 4px;font:800 16px/1.4 ${FONT};color:${C.ink};white-space:nowrap">${esc(formatMoney(order.subtotal, order.region))} <span style="font-weight:600;font-size:12px;color:${C.soft}">${currency}</span></td>
</tr>
<tr>
  <td colspan="2" style="padding:0 0 4px;font:500 13px/1.5 ${FONT};color:${C.soft}">Shipping and taxes are confirmed by email before you pay.</td>
</tr>
</table>`;
}

function itemsText(order: PricedOrder) {
  const lines = order.lines.map(
    (l) => `${l.qty} × ${l.name} (${l.strength}): ${formatMoney(l.total, order.region)}`,
  );
  lines.push(
    `Products subtotal: ${formatMoney(order.subtotal, order.region)} (${REGIONS[order.region].currency})`,
  );
  lines.push("Shipping and taxes are confirmed by email before you pay.");
  return lines.join("\n");
}

function shell(inner: string, preheader: string) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(SITE_NAME)}</title></head>
<body style="margin:0;padding:0;background:${C.ground}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ground}">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid ${C.rule};border-radius:16px">
<tr><td style="padding:28px 28px 8px;font:800 18px/1.2 ${FONT};color:${C.ink};letter-spacing:-0.02em">${esc(SITE_NAME)}</td></tr>
<tr><td style="padding:8px 28px 28px">${inner}</td></tr>
</table>
<p style="margin:16px 0 0;font:500 12px/1.5 ${FONT};color:${C.soft}">${esc(SITE_NAME)} · <a href="${SITE_URL}" style="color:${C.soft}">${SITE_URL.replace(/^https?:\/\//, "")}</a> · <a href="mailto:${CONTACT_EMAIL}" style="color:${C.soft}">${CONTACT_EMAIL}</a></p>
</td></tr></table>
</body></html>`;
}

function block(label: string, bodyHtml: string) {
  return `<p style="margin:22px 0 6px;font:700 12px/1.4 ${FONT};color:${C.soft};letter-spacing:0.06em;text-transform:uppercase">${esc(label)}</p>
<div style="font:500 15px/1.55 ${FONT};color:${C.ink}">${bodyHtml}</div>`;
}

export function customerEmail(order: PricedOrder) {
  const d = order.details;
  const subject = `We received your order request · ${order.orderNumber}`;
  const intro = `Thanks for your order request. Nothing has been charged. We’ll reply to this email to confirm availability, your final total including shipping and taxes, and how to pay.`;

  const html = shell(
    `<h1 style="margin:8px 0 12px;font:800 24px/1.25 ${FONT};color:${C.ink};letter-spacing:-0.02em">Hi ${esc(firstName(d.name))}, we’ve got your order request.</h1>
<p style="margin:0 0 8px;font:500 15px/1.6 ${FONT};color:${C.ink}">${esc(intro)}</p>
<p style="margin:18px 0 4px;font:600 13px/1.4 ${FONT};color:${C.soft}">Order number</p>
<p style="margin:0 0 6px;font:800 20px/1.3 ${FONT};color:${C.navy};letter-spacing:0.02em">${esc(order.orderNumber)}</p>
${itemsTableHtml(order)}
${block("Ship to", `${addressLines(order).map(esc).join("<br>")}<br>${esc(d.phone)}`)}
${d.note ? block("Your note", esc(d.note).replace(/\n/g, "<br>")) : ""}
<p style="margin:26px 0 0;font:500 15px/1.6 ${FONT};color:${C.ink}">Need to change something? Reply to this email before we confirm your order.</p>`,
    `Order ${order.orderNumber}: nothing has been charged. We’ll confirm availability and your final total by email.`,
  );

  const text = [
    `Hi ${firstName(d.name)},`,
    "",
    intro,
    "",
    `Order number: ${order.orderNumber}`,
    "",
    itemsText(order),
    "",
    "Ship to:",
    ...addressLines(order),
    d.phone,
    ...(d.note ? ["", "Your note:", d.note] : []),
    "",
    "Need to change something? Reply to this email before we confirm your order.",
    "",
    `${SITE_NAME} · ${SITE_URL} · ${CONTACT_EMAIL}`,
  ].join("\n");

  return { subject, html, text };
}

export function teamEmail(order: PricedOrder) {
  const d = order.details;
  const money = formatMoney(order.subtotal, order.region);
  const subject = `New order ${order.orderNumber} · ${d.name} · ${money}`;

  const html = shell(
    `<h1 style="margin:8px 0 6px;font:800 22px/1.25 ${FONT};color:${C.ink};letter-spacing:-0.02em">New order request ${esc(order.orderNumber)}</h1>
<p style="margin:0 0 12px;font:500 14px/1.55 ${FONT};color:${C.soft}">${esc(order.placedAt)} Toronto time · ${order.itemCount} item${order.itemCount === 1 ? "" : "s"} · ships to ${esc(REGIONS[order.region].country)}. Hit Reply to answer ${esc(firstName(d.name))} directly.</p>
${block(
  "Customer",
  `${esc(d.name)}<br><a href="mailto:${esc(d.email)}" style="color:${C.navy}">${esc(d.email)}</a><br><a href="tel:${esc(d.phone.replace(/[^\d+]/g, ""))}" style="color:${C.navy}">${esc(d.phone)}</a>`,
)}
${block("Ship to", addressLines(order).map(esc).join("<br>"))}
${block("Items", itemsTableHtml(order))}
${d.note ? block("Customer note", esc(d.note).replace(/\n/g, "<br>")) : ""}
${block("Source", `Page ${esc(order.page)} · IP ${esc(order.ip)}`)}`,
    `${d.name} · ${money} · ${order.itemCount} item${order.itemCount === 1 ? "" : "s"}`,
  );

  const text = [
    `New order request ${order.orderNumber}`,
    `${order.placedAt} Toronto time`,
    "",
    "Customer:",
    d.name,
    d.email,
    d.phone,
    "",
    "Ship to:",
    ...addressLines(order),
    "",
    "Items:",
    itemsText(order),
    "",
    ...(d.note ? ["", "Customer note:", d.note] : []),
    "",
    `Page ${order.page} · IP ${order.ip}`,
  ].join("\n");

  return { subject, html, text };
}

export function telegramOrderMessage(order: PricedOrder, delivery: { team: boolean; customer: boolean }) {
  const d = order.details;
  const lines = [
    `<b>🧾 New order ${esc(order.orderNumber)}</b>`,
    "",
    `🕐 ${esc(order.placedAt)} EST`,
    `👤 ${esc(d.name)}`,
    `✉️ ${esc(d.email)}`,
    `📞 ${esc(d.phone)}`,
    `📦 ${addressLines(order).slice(1).map(esc).join(", ")}`,
    "",
    ...order.lines.map(
      (l) => `• ${l.qty} × ${esc(l.name)} (${esc(l.strength)}): ${esc(formatMoney(l.total, order.region))}`,
    ),
    `<b>Subtotal: ${esc(formatMoney(order.subtotal, order.region))}</b>`,
  ];
  if (d.note) lines.push("", `📝 ${esc(d.note.slice(0, 500))}`);
  lines.push("");
  lines.push(delivery.team ? "📥 Emailed to the order inbox" : "⚠️ Order email FAILED: reply to the customer manually");
  if (!delivery.customer) lines.push("⚠️ Customer confirmation email not sent");
  lines.push(`IP: <code>${esc(order.ip)}</code>`);
  return lines.join("\n");
}
