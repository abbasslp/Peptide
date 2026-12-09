"use client";

import { FormEvent, useMemo, useState } from "react";
import { REGION_KEY, type Region } from "../lib/site";

const GOALS = [
  { id: "catalogue", label: "Catalogue question" },
  { id: "existing-order", label: "Existing order" },
  { id: "shipping", label: "Shipping or returns" },
  { id: "other", label: "Other support" },
] as const;

type Status = "idle" | "loading" | "success" | "error";

function readRegion(): Region | "" {
  try {
    const r = localStorage.getItem(REGION_KEY);
    return r === "CA" || r === "ZA" ? r : "";
  } catch {
    return "";
  }
}

export function ConsultForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [goal, setGoal] = useState<(typeof GOALS)[number]["id"] | "">("");
  const [contact, setContact] = useState<"whatsapp" | "email">("whatsapp");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const noteLeft = useMemo(() => 280 - note.length, [note]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!goal) {
      setStatus("error");
      setError("Choose a support topic.");
      return;
    }
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          goal,
          contact,
          note: note.trim(),
          region: readRegion(),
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
      setName("");
      setEmail("");
      setPhone("");
      setGoal("");
      setNote("");
      setContact("whatsapp");
    } catch {
      setStatus("error");
      setError("Network error. Try again.");
    }
  };

  if (status === "success") {
    return (
      <div className="drs-consult__success" role="status">
        <p className="drs-consult__success-title">Request sent</p>
        <p className="drs-consult__success-lede">
          Thanks — our team will follow up on WhatsApp or email shortly.
        </p>
        <button
          type="button"
          className="drs-consult__again"
          onClick={() => setStatus("idle")}
        >
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form className="drs-consult__form" onSubmit={onSubmit} noValidate>
      <div className="drs-consult__grid">
        <label className="drs-consult__field">
          <span>Name</span>
          <input
            type="text"
            name="name"
            autoComplete="name"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={status === "loading"}
          />
        </label>
        <label className="drs-consult__field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={status === "loading"}
          />
        </label>
        <label className="drs-consult__field drs-consult__field--full">
          <span>WhatsApp / phone</span>
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder="+1 …"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            disabled={status === "loading"}
          />
        </label>
      </div>

      <fieldset className="drs-consult__fieldset">
        <legend>What can we help with?</legend>
        <div className="drs-consult__chips" role="group">
          {GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              className="drs-consult__chip"
              data-active={goal === g.id ? "true" : "false"}
              aria-pressed={goal === g.id}
              onClick={() => {
                setGoal(g.id);
                if (status === "error") {
                  setStatus("idle");
                  setError("");
                }
              }}
              disabled={status === "loading"}
            >
              {g.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="drs-consult__fieldset">
        <legend>Prefer to hear back on</legend>
        <div className="drs-consult__chips" role="group">
          <button
            type="button"
            className="drs-consult__chip"
            data-active={contact === "whatsapp" ? "true" : "false"}
            aria-pressed={contact === "whatsapp"}
            onClick={() => setContact("whatsapp")}
            disabled={status === "loading"}
          >
            WhatsApp
          </button>
          <button
            type="button"
            className="drs-consult__chip"
            data-active={contact === "email" ? "true" : "false"}
            aria-pressed={contact === "email"}
            onClick={() => setContact("email")}
            disabled={status === "loading"}
          >
            Email
          </button>
        </div>
      </fieldset>

      <label className="drs-consult__field">
        <span>
          Anything we should know? <em>(optional)</em>
        </span>
        <textarea
          name="note"
          rows={3}
          maxLength={280}
          placeholder="Strength questions, shipping city, timing…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={status === "loading"}
        />
        <span className="drs-consult__hint">Please do not include medical or payment details. {noteLeft} characters left</span>
      </label>

      {error ? <p className="drs-consult__error">{error}</p> : null}

      <button
        type="submit"
        className="drs-consult__submit"
        disabled={status === "loading"}
      >
        {status === "loading" ? "Sending…" : "Request a callback"}
      </button>
      <p className="drs-consult__legal">
        This is for catalogue and ordering help — not medical advice. Suitability
        stays with your own licensed clinician.
      </p>
    </form>
  );
}
