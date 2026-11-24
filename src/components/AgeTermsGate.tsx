"use client";

import { useEffect, useId, useState } from "react";
import { hasAccessOk, markAccessOk } from "../lib/leads-ui";

/**
 * Soft entrance gate: confirm 19+ and agree to Terms / Privacy.
 * Blocks browsing until accepted; stored once in localStorage.
 */
export function AgeTermsGate() {
  const [open, setOpen] = useState(false);
  const [ageOk, setAgeOk] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [error, setError] = useState("");
  const titleId = useId();

  useEffect(() => {
    if (hasAccessOk()) return;
    setOpen(true);
  }, []);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-access-open", open);
    const page = document.querySelector<HTMLElement>(".nextgen-root");
    page?.toggleAttribute("inert", open);
    return () => {
      document.documentElement.removeAttribute("data-access-open");
      page?.removeAttribute("inert");
    };
  }, [open]);

  const enter = () => {
    if (!ageOk || !termsOk) {
      setError("Please confirm both boxes to continue.");
      return;
    }
    markAccessOk();
    setOpen(false);
    setError("");
  };

  if (!open) return null;

  return (
    <div
      className="drs-access-gate"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="drs-access-gate__shade" aria-hidden="true" />
      <div className="drs-access-gate__panel">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="drs-access-gate__logo"
          src="/assets/logo/drs-logo-white.svg"
          alt="DRS Peptide"
        />
        <p className="drs-access-gate__eyebrow">Before you browse</p>
        <h2 id={titleId} className="drs-access-gate__title">
          Confirm you’re 19+ and okay with our terms
        </h2>
        <p className="drs-access-gate__lede">
          Catalogue information is for adults. Ordering guidance isn’t personal medical advice —
          speak with a clinician when you need clinical decisions.
        </p>

        <label className="drs-access-gate__check">
          <input
            type="checkbox"
            checked={ageOk}
            onChange={(e) => {
              setAgeOk(e.target.checked);
              if (error) setError("");
            }}
          />
          <span>I am 19 years of age or older.</span>
        </label>

        <label className="drs-access-gate__check">
          <input
            type="checkbox"
            checked={termsOk}
            onChange={(e) => {
              setTermsOk(e.target.checked);
              if (error) setError("");
            }}
          />
          <span>
            I agree to the{" "}
            <a href="/legal/terms-conditions" target="_blank" rel="noopener noreferrer">
              Terms
            </a>{" "}
            and{" "}
            <a href="/legal/privacy-policy" target="_blank" rel="noopener noreferrer">
              Privacy Policy
            </a>
            .
          </span>
        </label>

        {error ? <p className="drs-access-gate__error">{error}</p> : null}

        <button type="button" className="drs-access-gate__enter" onClick={enter}>
          Enter site
        </button>
      </div>
    </div>
  );
}
