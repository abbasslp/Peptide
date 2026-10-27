"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  REGION_OPEN_EVENT,
  REGIONS,
  type Region,
  readRegion,
  writeRegion,
} from "../lib/site";
import { pickVideoSrc, type VideoSources } from "../lib/video";

const OPTIONS: { region: Region; flag: string; note: string }[] = [
  { region: "CA", flag: "/media/flags/ca.svg", note: "Prices in CAD" },
  { region: "ZA", flag: "/media/flags/za.svg", note: "Prices in ZAR (rand)" },
];

const DESKTOP_MQ = "(min-width: 760px)";
const MOBILE_SRC: VideoSources = {
  av1: "/media/gate-mobile-v2.av1.mp4",
  h264: "/media/gate-mobile-v2.mp4",
};
const DESKTOP_SRC: VideoSources = {
  av1: "/media/gate-desktop-v2.av1.mp4",
  h264: "/media/gate-desktop-v2.mp4",
};

/**
 * Full-screen country picker. Shown on first visit (no saved region) and whenever
 * something dispatches REGION_OPEN_EVENT. Visibility before hydration is handled by
 * CSS on html[data-region], which an inline head script sets for returning visitors.
 */
export function RegionGate() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<Region | null>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);
  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const firstOptionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const region = readRegion();
    setSaved(region);
    if (!region) setOpen(true);
    const reopen = () => {
      setSaved(readRegion());
      setOpen(true);
    };
    window.addEventListener(REGION_OPEN_EVENT, reopen);
    return () => window.removeEventListener(REGION_OPEN_EVENT, reopen);
  }, []);

  useEffect(() => {
    const page = document.querySelector<HTMLElement>(".nextgen-root");
    page?.toggleAttribute("inert", open);
    document.documentElement.toggleAttribute("data-region-open", open);
    if (!open) return;

    firstOptionRef.current?.focus({ preventScroll: true });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktopMq = window.matchMedia(DESKTOP_MQ);

    const syncVideo = () => {
      const mobile = mobileVideoRef.current;
      const desktop = desktopVideoRef.current;
      if (!mobile || !desktop) return;

      const useDesktop = desktopMq.matches;
      const active = useDesktop ? desktop : mobile;
      const idle = useDesktop ? mobile : desktop;
      idle.pause();
      if (reduced) return;

      if (!active.getAttribute("src")) {
        active.src = pickVideoSrc(active, useDesktop ? DESKTOP_SRC : MOBILE_SRC);
      }
      void active.play().catch(() => {});
    };

    syncVideo();
    desktopMq.addEventListener("change", syncVideo);
    return () => {
      desktopMq.removeEventListener("change", syncVideo);
      mobileVideoRef.current?.pause();
      desktopVideoRef.current?.pause();
    };
  }, [open]);

  const close = useCallback(() => {
    if (readRegion()) setOpen(false);
  }, []);

  useEffect(() => {
    if (!open || !saved) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saved, close]);

  const choose = (region: Region) => {
    writeRegion(region);
    setSaved(region);
    setOpen(false);
  };

  return (
    <div
      className="drs-region-gate"
      data-open={open ? "true" : "false"}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drs-region-title"
      aria-hidden={open ? undefined : true}
    >
      <video
        ref={mobileVideoRef}
        className="drs-region-gate__video drs-region-gate__video--mobile"
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        suppressHydrationWarning
      />
      <video
        ref={desktopVideoRef}
        className="drs-region-gate__video drs-region-gate__video--desktop"
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        suppressHydrationWarning
      />
      <div className="drs-region-gate__shade" aria-hidden="true" />

      {saved ? (
        <button type="button" className="drs-region-gate__close" onClick={close} aria-label="Close">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      ) : null}

      <div className="drs-region-gate__panel">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="drs-region-gate__logo" src="/assets/logo/drs-logo-white.svg" alt="DRS Peptide" />
        <p className="drs-region-gate__eyebrow">Precision Peptide Science</p>
        <h2 id="drs-region-title" className="drs-region-gate__title">
          Where are you ordering from?
        </h2>
        <p className="drs-region-gate__lede">
          We deliver in Canada and South Africa. Prices and your WhatsApp order are shown in your
          local currency.
        </p>

        <div className="drs-region-gate__options">
          {OPTIONS.map(({ region, flag, note }, i) => (
            <button
              key={region}
              ref={i === 0 ? firstOptionRef : undefined}
              type="button"
              className="drs-region-gate__option"
              data-current={saved === region ? "true" : undefined}
              onClick={() => choose(region)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="drs-region-gate__flag" src={flag} alt="" width={44} height={30} />
              <span className="drs-region-gate__label">
                <strong>{REGIONS[region].country}</strong>
                <small>{note}</small>
              </span>
              <svg className="drs-region-gate__arrow" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>

        <p className="drs-region-gate__fine">You can change this anytime from the top of the page.</p>
      </div>
    </div>
  );
}
