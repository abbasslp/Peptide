"use client";

import { FormEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import {
  EMAIL_SUBMITTED_EVENT,
  isValidEmail,
  markEmailCapture,
  readEmailCaptureState,
} from "../lib/leads-ui";

type Status = "idle" | "loading" | "success" | "error";

function FooterEmailForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (readEmailCaptureState() === "submitted") setHidden(true);
    const onSubmitted = () => setHidden(true);
    window.addEventListener(EMAIL_SUBMITTED_EVENT, onSubmitted);
    return () => window.removeEventListener(EMAIL_SUBMITTED_EVENT, onSubmitted);
  }, []);

  if (hidden) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!isValidEmail(value)) {
      setStatus("error");
      setError("Enter a valid email address.");
      return;
    }
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: value,
          source: "footer",
          page: typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus("error");
        setError(data.error || "Something went wrong. Try again.");
        return;
      }
      setStatus("success");
      markEmailCapture("submitted");
    } catch {
      setStatus("error");
      setError("Network error. Try again.");
    }
  };

  if (status === "success") {
    return (
      <div className="drs-footer-signup" id="email-updates">
        <p className="drs-footer-signup__eyebrow">You’re on the list</p>
        <p className="drs-footer-signup__thanks">Thanks — we’ll share drops and offers by email.</p>
      </div>
    );
  }

  return (
    <div className="drs-footer-signup" id="email-updates">
      <div className="drs-footer-signup__copy">
        <p className="drs-footer-signup__eyebrow">Email updates</p>
        <h2 className="drs-footer-signup__title">Get restocks &amp; offers</h2>
        <p className="drs-footer-signup__lede">
          Missed the popup? Join here for catalogue updates and offers.
        </p>
      </div>
      <form className="drs-footer-signup__form" onSubmit={onSubmit} noValidate>
        <label className="drs-footer-signup__label" htmlFor="drs-footer-email">
          Email
        </label>
        <input
          id="drs-footer-email"
          className="drs-footer-signup__input"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@email.com"
          value={email}
          onChange={(ev) => {
            setEmail(ev.target.value);
            if (status === "error") {
              setStatus("idle");
              setError("");
            }
          }}
          required
          disabled={status === "loading"}
        />
        <button
          type="submit"
          className="drs-footer-signup__submit"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Saving…" : "Subscribe"}
        </button>
        {error ? <p className="drs-footer-signup__error">{error}</p> : null}
      </form>
    </div>
  );
}

/**
 * Injects email signup into `#site-footer` so visitors who dismissed the modal
 * still have a clear place to join.
 */
export function FooterEmailSignup() {
  const pathname = usePathname();
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const footer = document.getElementById("site-footer");
    if (!footer) {
      setTarget(null);
      return;
    }

    let host = document.getElementById("drs-footer-signup") as HTMLElement | null;
    if (!host) {
      const shell = footer.querySelector<HTMLElement>(".max-w-ng-shell");
      host = document.createElement("div");
      host.id = "drs-footer-signup";
      const bottom = footer.querySelector(".nextgen-footer-module__lGxVHq__bottomBar");
      if (bottom?.parentElement) {
        bottom.parentElement.insertBefore(host, bottom);
      } else if (shell) {
        shell.appendChild(host);
      } else {
        footer.appendChild(host);
      }
    }
    setTarget(host);
  }, [pathname]);

  if (!target) return null;
  return createPortal(<FooterEmailForm />, target);
}
