"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import { hasAccessOk, markAccessOk } from "../lib/leads-ui";

/**
 * Soft entrance gate: confirm 19+ and agree to Terms / Privacy.
 * Blocks browsing until accepted; stored once in localStorage.
 */
export function AgeTermsGate() {
  const [declined, setDeclined] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [ageOk, setAgeOk] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [error, setError] = useState("");
  const titleId = useId();
  const pathname = usePathname();
  const policyPage = pathname === "/legal/terms-conditions" || pathname === "/legal/privacy-policy";

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-access-policy", policyPage);
  }, [policyPage]);

  useEffect(() => {
    if (hasAccessOk()) {
      document.documentElement.setAttribute("data-access-confirmed", "");
      return;
    }
    if (!policyPage) dialogRef.current?.focus();
  }, [policyPage]);

  useEffect(() => {
    if (declined) dialogRef.current?.focus();
  }, [declined]);

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && !declined) {
      event.preventDefault();
      setDeclined(true);
      return;
    }
    if (event.key !== "Tab") return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>("input, button, a[href]")];
    const first = controls[0];
    const last = controls.at(-1);
    const active = document.activeElement;
    if (controls.length && (active === event.currentTarget || (event.shiftKey ? active === first : active === last))) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  const enter = () => {
    if (!ageOk || !termsOk) {
      setError("Please confirm both boxes to continue.");
      return;
    }
    document.documentElement.setAttribute("data-access-confirmed", "");
    markAccessOk();
    requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>("main");
      if (target) {
        if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
        target.focus();
      }
    });
    setError("");
  };

  return (
    <div
      className="drs-access-gate"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      ref={dialogRef}
      onKeyDown={handleKeys}
    >
      <div className="drs-access-gate__shade" aria-hidden="true" />
      <div className="drs-access-gate__panel">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="drs-access-gate__logo"
          src="/assets/logo/drs-logo-white.svg"
          alt="DRS Peptide"
        />
        {declined ? <>
          <h2 id={titleId} className="drs-access-gate__title">Site access declined</h2>
          <p className="drs-access-gate__lede">You haven’t accepted the terms. You can close this tab or return to the access options.</p>
          <button type="button" className="drs-access-gate__enter" onClick={() => {
            setDeclined(false);
            requestAnimationFrame(() => dialogRef.current?.focus());
          }}>Back to access options</button>
        </> : <>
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

        {error ? <p role="alert" className="drs-access-gate__error">{error}</p> : null}

        <button type="button" className="drs-access-gate__enter" onClick={enter}>
          Enter site
        </button>
        <button type="button" className="drs-access-gate__decline" onClick={() => {
          setAgeOk(false);
          setTermsOk(false);
          setError("");
          setDeclined(true);
        }}>Decline and leave</button>
        </>}
      </div>
    </div>
  );
}
