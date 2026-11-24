"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import {
  ACCESS_OK_EVENT,
  hasAccessOk,
  isValidEmail,
  markEmailCapture,
  readEmailCaptureState,
} from "../lib/leads-ui";

/** Browse time after age gate before offering email (unless catalogue scrolled sooner). */
const BROWSE_DELAY_MS = 38_000;

const CATALOGUE_SELECTORS = [
  '[data-screen-label="nextgen-product-catalogue"]',
  '[data-screen-label="nextgen-shop"]',
  "#homepage-catalogue-title",
  ".product-catalogue-module__-GEO3G__section",
  "#categories",
].join(", ");

type Status = "idle" | "loading" | "success" | "error";

export function EmailCaptureModal() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openedRef = useRef(false);

  useEffect(() => {
    if (readEmailCaptureState()) return;

    let timer: number | undefined;
    let observer: IntersectionObserver | undefined;
    let cancelled = false;

    const tryOpen = () => {
      if (cancelled || openedRef.current) return;
      if (readEmailCaptureState()) return;
      if (!hasAccessOk()) return;
      if (document.documentElement.hasAttribute("data-access-open")) return;
      if (document.documentElement.hasAttribute("data-region-open")) return;
      openedRef.current = true;
      setOpen(true);
      if (timer) window.clearTimeout(timer);
      observer?.disconnect();
    };

    const armTriggers = () => {
      if (cancelled || openedRef.current) return;
      timer = window.setTimeout(tryOpen, BROWSE_DELAY_MS);

      const target = document.querySelector(CATALOGUE_SELECTORS);
      if (target && "IntersectionObserver" in window) {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.18)) {
              tryOpen();
            }
          },
          { threshold: [0.18, 0.35] },
        );
        observer.observe(target);
      }
    };

    const onAccess = () => armTriggers();

    if (hasAccessOk()) {
      armTriggers();
    } else {
      window.addEventListener(ACCESS_OK_EVENT, onAccess);
    }

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      observer?.disconnect();
      window.removeEventListener(ACCESS_OK_EVENT, onAccess);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      try {
        if (!dialog.open) dialog.showModal();
      } catch {
        dialog.setAttribute("open", "");
      }
      window.setTimeout(() => inputRef.current?.focus(), 40);
      document.documentElement.style.overflow = "hidden";
    } else if (dialog.open) {
      try {
        dialog.close();
      } catch {
        dialog.removeAttribute("open");
      }
      document.documentElement.style.overflow = "";
    }
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const dismiss = () => {
    markEmailCapture("dismissed");
    setOpen(false);
  };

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
          source: "entrance-modal",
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
      window.setTimeout(() => setOpen(false), 1400);
    } catch {
      setStatus("error");
      setError("Network error. Try again.");
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="drs-email-modal"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) dismiss();
      }}
    >
      <div className="drs-email-modal__card">
        <button
          type="button"
          className="drs-email-modal__close"
          aria-label="Close"
          onClick={dismiss}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        {status === "success" ? (
          <div className="drs-email-modal__success">
            <p className="drs-email-modal__eyebrow">You’re in</p>
            <h2 id={titleId} className="drs-email-modal__title">
              Thanks — we’ll be in touch.
            </h2>
            <p className="drs-email-modal__lede">
              Watch your inbox for catalogue updates and offers from DRS Peptide.
            </p>
          </div>
        ) : (
          <>
            <p className="drs-email-modal__eyebrow">DRS Peptide</p>
            <h2 id={titleId} className="drs-email-modal__title">
              Get early access to drops &amp; offers
            </h2>
            <p className="drs-email-modal__lede">
              Leave your email for new pens, restocks and clear pricing updates.
            </p>

            <form className="drs-email-modal__form" onSubmit={onSubmit} noValidate>
              <label className="drs-email-modal__label" htmlFor="drs-email-capture-input">
                Email
              </label>
              <input
                ref={inputRef}
                id="drs-email-capture-input"
                className="drs-email-modal__input"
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
              {error ? <p className="drs-email-modal__error">{error}</p> : null}
              <button
                type="submit"
                className="drs-email-modal__submit"
                disabled={status === "loading"}
              >
                {status === "loading" ? "Saving…" : "Continue"}
              </button>
            </form>

            <button type="button" className="drs-email-modal__skip" onClick={dismiss}>
              Maybe later
            </button>
            <p className="drs-email-modal__legal">
              By continuing you agree we may email you about DRS Peptide. See our{" "}
              <a href="/legal/privacy-policy">Privacy Policy</a>.
            </p>
          </>
        )}
      </div>
    </dialog>
  );
}
