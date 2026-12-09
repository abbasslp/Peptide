/** Server-only SMTP sender. Defaults to Google Workspace (smtp.gmail.com) with an App Password. */

import nodemailer from "nodemailer";
import { CONTACT_EMAIL, SITE_NAME } from "./site";

type Transporter = ReturnType<typeof nodemailer.createTransport>;

let transporter: Transporter | null = null;

export function mailConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

/** Where new orders land. */
export function orderInbox() {
  return process.env.ORDER_INBOX || CONTACT_EMAIL;
}

function getTransporter() {
  if (transporter) return transporter;
  // 587 + STARTTLS works on networks that block 465; TLS is still required.
  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: {
      user: process.env.SMTP_USER,
      // Google shows App Passwords in groups of four ("abcd efgh ijkl mnop").
      pass: (process.env.SMTP_PASSWORD || "").replace(/\s+/g, ""),
    },
    // Identify as our domain in EHLO instead of the server's machine name.
    name: CONTACT_EMAIL.split("@")[1],
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transporter;
}

export async function sendMail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}) {
  if (!mailConfigured()) {
    return { ok: false as const, error: "SMTP not configured" };
  }
  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || CONTACT_EMAIL;
  try {
    await getTransporter().sendMail({
      from: { name: SITE_NAME, address: fromAddress },
      to: message.to,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return { ok: true as const };
  } catch (error) {
    console.error("sendMail failed", error);
    return { ok: false as const, error: error instanceof Error ? error.message : String(error) };
  }
}
