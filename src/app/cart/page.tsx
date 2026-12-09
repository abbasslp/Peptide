"use client";

import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import catalog from "../../data/catalog.json";
import { getSessionId, notifyCheckout, notifyVisit } from "../../lib/notify";
import {
  EMPTY_DETAILS,
  LIMITS,
  ORDER_FIELD_ORDER,
  PROVINCES,
  normalizePostal,
  provinceName,
  validateDetails,
  validateField,
  type FieldErrors,
  type OrderDetails,
  type OrderField,
  type OrderRequest,
  type OrderResponse,
} from "../../lib/order";
import {
  CONTACT_EMAIL,
  REGION_EVENT,
  REGION_OPEN_EVENT,
  REGIONS,
  type Region,
  buildOrderMessage,
  currentRegion,
  formatMoney,
  localPrice,
  orderMailtoUrl,
  orderTotal,
} from "../../lib/site";
import styles from "./cart.module.css";

type CartItem = {
  slug: string;
  name: string;
  strength: string;
  price: number;
  qty: number;
  image?: string | null;
};

type Placed = {
  orderNumber: string;
  confirmationSent: boolean;
  email: string;
  items: CartItem[];
  region: Region;
};

const CART_KEY = "drspeptide-cart-v1";
const DETAILS_KEY = "drspeptide-checkout-details";
const FALLBACK_IMAGE = "/assets/nextgen/products/glp-3.webp";
type CatalogEntry = { slug: string; image?: string | null; offers: { name: string; price: number }[] };
const products = catalog as CatalogEntry[];
const productImages = new Map(products.map((p) => [p.slug, p.image]));
/** Current CAD price per slug + strength, so a basket saved before a price change shows today's price. */
const offerPrices = new Map(products.flatMap((p) => p.offers.map((o) => [`${p.slug}|${o.name}`, o.price])));

const FIELD_LABELS: Record<OrderField, string> = {
  name: "Full name",
  email: "Email",
  phone: "Phone",
  address1: "Street address",
  city: "City",
  province: "Province",
  postalCode: "Postal code",
};

function readCart(): CartItem[] {
  try {
    const items: CartItem[] = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return items.map((item) => ({
      ...item,
      image: productImages.get(item.slug) ?? item.image,
      price: offerPrices.get(`${item.slug}|${item.strength}`) ?? item.price,
    }));
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {}
  window.dispatchEvent(new Event("drspeptide-cart"));
}

/** Remembers contact + address on this device so a repeat order is quicker. */
function readSavedDetails(): Partial<OrderDetails> {
  try {
    const saved = JSON.parse(localStorage.getItem(DETAILS_KEY) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function saveDetails(d: OrderDetails) {
  const keep: Partial<OrderDetails> = {
    name: d.name,
    email: d.email,
    phone: d.phone,
    address1: d.address1,
    address2: d.address2,
    city: d.city,
    province: d.province,
    postalCode: d.postalCode,
  };
  try {
    localStorage.setItem(DETAILS_KEY, JSON.stringify(keep));
  } catch {}
}

function newRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function fieldId(field: string) {
  return `checkout-${field}`;
}

function mailtoBody(items: CartItem[], region: Region, d: OrderDetails) {
  const lines = [buildOrderMessage(items, region), "", "My details:", d.name, d.email, d.phone, ""];
  lines.push("Ship to:");
  if (d.address1) lines.push(d.address1);
  if (d.address2) lines.push(d.address2);
  if (d.city || d.province || d.postalCode) {
    lines.push(`${d.city}, ${d.province ? provinceName(region, d.province) : ""} ${d.postalCode}`.trim());
  }
  lines.push(REGIONS[region].country);
  if (d.note) lines.push("", d.note);
  return lines.join("\n");
}

const Icon = {
  minus: (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M5 12h14" />
    </svg>
  ),
  plus: (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M5 12h14M12 5v14" />
    </svg>
  ),
  back: (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  ),
  alert: (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4M12 16h.01" />
    </svg>
  ),
  mail: (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  ),
  check: (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  ),
};

function Field({
  field,
  label,
  optional,
  hint,
  error,
  full,
  children,
}: {
  field: string;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`${styles.field} ${full ? styles.full : ""}`}>
      <label className={styles.label} htmlFor={fieldId(field)}>
        {label}
        {optional ? <span className={styles.optional}> (optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p className={styles.fieldError} id={`${fieldId(field)}-error`}>
          {Icon.alert}
          {error}
        </p>
      ) : hint ? (
        <p className={styles.hint} id={`${fieldId(field)}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [region, setRegion] = useState<Region>("CA");
  const [details, setDetails] = useState<OrderDetails>(EMPTY_DETAILS);
  const [touched, setTouched] = useState<Partial<Record<OrderField, boolean>>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showSummary, setShowSummary] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [copied, setCopied] = useState(false);
  const [company, setCompany] = useState("");
  /** Bumped after a failed submit so the matching alert takes focus once it has rendered. */
  const [focusTarget, setFocusTarget] = useState<{ el: "summary" | "server"; n: number }>({ el: "summary", n: 0 });

  const requestId = useRef("");
  const checkoutNotified = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const serverErrorRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    notifyVisit();
    const sync = () => setItems(readCart());
    const syncRegion = () => {
      const next = currentRegion();
      setRegion(next);
      // Province lists and postal formats differ per country.
      setDetails((d) =>
        d.province && !PROVINCES[next].some((p) => p.code === d.province) ? { ...d, province: "" } : d,
      );
      setErrors((prev) => {
        if (!prev.province && !prev.postalCode) return prev;
        const rest = { ...prev };
        delete rest.province;
        delete rest.postalCode;
        return rest;
      });
    };
    const restore = () => {
      setDetails((d) => ({ ...d, ...readSavedDetails(), note: "" }));
      setReady(true);
    };
    sync();
    syncRegion();
    restore();
    // The mini-cart / "Order now" click already reported "checkout started".
    if (window.location.hash === "#checkout") checkoutNotified.current = true;
    window.addEventListener("drspeptide-cart", sync);
    window.addEventListener("storage", sync);
    window.addEventListener(REGION_EVENT, syncRegion);
    return () => {
      window.removeEventListener("drspeptide-cart", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener(REGION_EVENT, syncRegion);
    };
  }, []);

  // Arriving from the mini-cart's Checkout link.
  useEffect(() => {
    if (!ready || !items.length || window.location.hash !== "#checkout") return;
    document.getElementById("checkout")?.scrollIntoView({ block: "start" });
  }, [ready, items.length]);

  useEffect(() => {
    if (placed) successRef.current?.focus();
  }, [placed]);

  useEffect(() => {
    if (!focusTarget.n) return;
    (focusTarget.el === "summary" ? summaryRef : serverErrorRef).current?.focus();
  }, [focusTarget]);

  const focusAlert = (el: "summary" | "server") => setFocusTarget((t) => ({ el, n: t.n + 1 }));

  const total = useMemo(() => orderTotal(items, region), [items, region]);
  const count = useMemo(() => items.reduce((n, i) => n + i.qty, 0), [items]);
  const { country, currency } = REGIONS[region];
  const errorList = ORDER_FIELD_ORDER.filter((f) => errors[f]);

  const setQty = (idx: number, qty: number) => {
    const next = readCart()
      .map((item, i) => (i === idx ? { ...item, qty: Math.min(LIMITS.maxQty, Math.max(1, qty)) } : item))
      .filter((item) => item.qty > 0);
    writeCart(next);
    setItems(next);
  };

  const remove = (idx: number) => {
    const next = readCart().filter((_, i) => i !== idx);
    writeCart(next);
    setItems(next);
  };

  const clear = () => {
    if (!window.confirm("Remove everything from your basket?")) return;
    writeCart([]);
    setItems([]);
  };

  const update = <K extends keyof OrderDetails>(key: K, value: OrderDetails[K]) => {
    const next = { ...details, [key]: value };
    setDetails(next);
    if (serverError) setServerError("");
    if ((ORDER_FIELD_ORDER as string[]).includes(key) && (touched[key as OrderField] || errors[key as OrderField])) {
      const message = validateField(key as OrderField, next, region);
      setErrors((prev) => {
        const copy = { ...prev };
        if (message) copy[key as OrderField] = message;
        else delete copy[key as OrderField];
        return copy;
      });
    }
  };

  const blur = (field: OrderField) => {
    setTouched((t) => ({ ...t, [field]: true }));
    let snapshot = details;
    if (field === "postalCode") {
      snapshot = { ...details, postalCode: normalizePostal(details.postalCode, region) };
      if (snapshot.postalCode !== details.postalCode) setDetails(snapshot);
    }
    const message = validateField(field, snapshot, region);
    setErrors((prev) => {
      const copy = { ...prev };
      if (message) copy[field] = message;
      else delete copy[field];
      return copy;
    });
  };

  const inputProps = (field: OrderField) => {
    const error = errors[field];
    return {
      id: fieldId(field),
      name: field,
      value: details[field],
      onBlur: () => blur(field),
      "aria-invalid": error ? (true as const) : undefined,
      "aria-describedby": error ? `${fieldId(field)}-error` : `${fieldId(field)}-hint`,
      className: styles.input,
      disabled: submitting,
    };
  };

  const onCheckoutFocus = () => {
    if (checkoutNotified.current || !items.length) return;
    checkoutNotified.current = true;
    notifyCheckout(items);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || !items.length) return;

    const prepared = { ...details, postalCode: normalizePostal(details.postalCode, region) };
    setDetails(prepared);
    const found = validateDetails(prepared, region);
    if (Object.keys(found).length) {
      setErrors(found);
      setTouched(Object.fromEntries(ORDER_FIELD_ORDER.map((f) => [f, true])));
      setShowSummary(true);
      focusAlert("summary");
      return;
    }

    setErrors({});
    setShowSummary(false);
    setServerError("");
    setSubmitting(true);
    if (!requestId.current) requestId.current = newRequestId();

    const payload: OrderRequest = {
      requestId: requestId.current,
      region,
      items: items.map(({ slug, strength, qty }) => ({ slug, strength, qty })),
      details: prepared,
      page: window.location.pathname,
      sessionId: getSessionId(),
      company,
    };

    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as OrderResponse;
      if (res.ok && "orderNumber" in data && data.ok) {
        saveDetails(prepared);
        setPlaced({
          orderNumber: data.orderNumber,
          confirmationSent: data.confirmationSent,
          email: prepared.email,
          items,
          region,
        });
        requestId.current = "";
        writeCart([]);
        setItems([]);
        window.scrollTo({ top: 0 });
        return;
      }
      const failure = data as { error?: string; fieldErrors?: FieldErrors };
      if (failure.fieldErrors && Object.keys(failure.fieldErrors).length) {
        setErrors(failure.fieldErrors);
        setTouched(Object.fromEntries(ORDER_FIELD_ORDER.map((f) => [f, true])));
        setShowSummary(true);
        focusAlert("summary");
      } else {
        setServerError(failure.error || "We couldn’t send your order. Try again, or email it to us instead.");
        focusAlert("server");
      }
    } catch {
      setServerError("We couldn’t reach our server. Check your connection and try again, or email your order instead.");
      focusAlert("server");
    } finally {
      setSubmitting(false);
    }
  };

  const copyOrderNumber = async () => {
    if (!placed) return;
    try {
      await navigator.clipboard.writeText(placed.orderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const topbar = (
    <header className={styles.topbar}>
      <Link href="/" className={styles.logo} aria-label="DRS Peptide home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo/drs-logo.svg" alt="" width={1774} height={257} />
      </Link>
      <Link href="/shop" className={styles.backLink}>
        {Icon.back}
        Continue shopping
      </Link>
    </header>
  );

  if (placed) {
    const placedTotal = orderTotal(placed.items, placed.region);
    const placedCount = placed.items.reduce((n, i) => n + i.qty, 0);
    return (
      <main className={styles.page}>
        {topbar}
        <div className={styles.inner}>
          <section className={`${styles.panel} ${styles.success}`} aria-labelledby="order-placed-title">
            <div className={styles.successIcon}>{Icon.check}</div>
            <h1 id="order-placed-title" ref={successRef} tabIndex={-1} className={styles.successTitle}>
              Order request sent
            </h1>
            <p className={styles.successLede}>
              {placed.confirmationSent ? (
                <>
                  Nothing has been charged. A copy is on its way to <strong>{placed.email}</strong>.
                </>
              ) : (
                <>
                  Nothing has been charged. We couldn’t email a copy to <strong>{placed.email}</strong>, so
                  keep your order number handy. We’ll still reply there.
                </>
              )}
            </p>

            <div className={styles.orderNo}>
              <div>
                <span className={styles.orderNoLabel}>Order number</span>
                <span className={styles.orderNoValue}>{placed.orderNumber}</span>
              </div>
              <button type="button" className={styles.secondary} onClick={copyOrderNumber}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className={styles.hint} role="status" aria-live="polite">
              {copied ? "Order number copied." : ""}
            </p>

            <div className={styles.successSection}>
              <h2 className={styles.panelTitle}>What happens next</h2>
              <ol className={styles.steps}>
                <li>We check availability for your items.</li>
                <li>We email you the final total with shipping and taxes, and how to pay.</li>
                <li>Once your order is confirmed, most orders ship within 36 hours.</li>
              </ol>
            </div>

            <div className={styles.successSection}>
              <h2 className={styles.panelTitle}>
                {placedCount} item{placedCount === 1 ? "" : "s"}
              </h2>
              <dl className={styles.summaryList}>
                {placed.items.map((item, idx) => (
                  <div className={styles.row} key={`${item.slug}-${item.strength}-${idx}`}>
                    <dt>
                      {item.qty} × {item.name} · {item.strength}
                    </dt>
                    <dd>{formatMoney(localPrice(item.price, placed.region) * item.qty, placed.region)}</dd>
                  </div>
                ))}
                <div className={`${styles.row} ${styles.totalRow}`}>
                  <dt>Products subtotal</dt>
                  <dd>
                    {formatMoney(placedTotal, placed.region)}
                    <span className={styles.currency}>{REGIONS[placed.region].currency}</span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className={styles.successActions}>
              <Link href="/shop" className={styles.primary}>
                Continue shopping
              </Link>
              <Link href="/faq" className={styles.inlineButton}>
                Read the FAQ
              </Link>
            </div>
            <p className={styles.fine}>
              Can’t find our email? Check your spam or promotions folder, or write to{" "}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with your order number.
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      {topbar}
      <div className={styles.inner}>
        <div className={styles.head}>
          <h1 className={styles.title}>Your cart</h1>
          {ready ? (
            <p className={styles.meta}>
              {count > 0 ? (
                <>
                  <span>
                    {count} item{count === 1 ? "" : "s"} · priced in {currency}
                  </span>
                  <span className={styles.metaDot} aria-hidden="true">
                    ·
                  </span>
                </>
              ) : null}
              <span>Shipping to {country}</span>
              <button
                type="button"
                className={styles.inlineButton}
                onClick={() => window.dispatchEvent(new Event(REGION_OPEN_EVENT))}
                aria-label={`Shipping to ${country}. Change country`}
              >
                Change
              </button>
            </p>
          ) : null}
        </div>

        {!ready ? null : items.length === 0 ? (
          <section className={`${styles.panel} ${styles.empty}`}>
            <h2 className={styles.panelTitle}>Your basket is empty</h2>
            <p className={styles.panelLede}>Browse the catalogue and add the pens you need.</p>
            <Link href="/shop" className={styles.primary}>
              Explore products
            </Link>
          </section>
        ) : (
          <form
            className={styles.layout}
            onSubmit={onSubmit}
            noValidate
            aria-busy={submitting}
            aria-label="Checkout"
          >
            <div className={styles.main}>
              <section className={styles.panel} aria-labelledby="basket-title">
                <h2 id="basket-title" className={styles.panelTitle}>
                  Items
                </h2>
                <ul className={styles.items}>
                  {items.map((item, idx) => (
                    <li key={`${item.slug}-${item.strength}-${idx}`} className={styles.item}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image || FALLBACK_IMAGE}
                        alt=""
                        width={72}
                        height={72}
                        className={styles.thumb}
                      />
                      <div className={styles.itemBody}>
                        <p className={styles.itemName}>{item.name}</p>
                        <p className={styles.itemMeta}>
                          {item.strength} ·{" "}
                          <span className={styles.nowrap}>
                            {formatMoney(localPrice(item.price, region), region)} each
                          </span>
                        </p>
                        <div className={styles.stepper}>
                          <button
                            type="button"
                            className={styles.stepButton}
                            aria-label={`Decrease ${item.name} quantity`}
                            onClick={() => setQty(idx, item.qty - 1)}
                            disabled={item.qty <= 1 || submitting}
                          >
                            {Icon.minus}
                          </button>
                          <span className={styles.qty} aria-live="polite">
                            <span className={styles.srOnly}>Quantity </span>
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            className={styles.stepButton}
                            aria-label={`Increase ${item.name} quantity`}
                            onClick={() => setQty(idx, item.qty + 1)}
                            disabled={item.qty >= LIMITS.maxQty || submitting}
                          >
                            {Icon.plus}
                          </button>
                        </div>
                      </div>
                      <div className={styles.itemEnd}>
                        <span className={styles.lineTotal}>
                          {formatMoney(localPrice(item.price, region) * item.qty, region)}
                        </span>
                        <button
                          type="button"
                          className={styles.textButton}
                          onClick={() => remove(idx)}
                          disabled={submitting}
                          aria-label={`Remove ${item.name} ${item.strength}`}
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section
                id="checkout"
                className={styles.panel}
                aria-labelledby="checkout-title"
                onFocusCapture={onCheckoutFocus}
              >
                <h2 id="checkout-title" className={styles.panelTitle}>
                  Checkout
                </h2>
                <p className={`${styles.panelLede} ${styles.checkoutLede}`}>
                  Send us your details and we’ll confirm the order by email before you pay.
                </p>

                {showSummary && errorList.length ? (
                  <div
                    ref={summaryRef}
                    className={styles.alert}
                    role="alert"
                    tabIndex={-1}
                    aria-labelledby="checkout-errors-title"
                  >
                    <h3 id="checkout-errors-title" className={styles.alertTitle}>
                      Check {errorList.length === 1 ? "this field" : `these ${errorList.length} fields`}
                    </h3>
                    <ul className={styles.alertList}>
                      {errorList.map((f) => (
                        <li key={f}>
                          <a
                            href={`#${fieldId(f)}`}
                            onClick={(e) => {
                              e.preventDefault();
                              document.getElementById(fieldId(f))?.focus();
                            }}
                          >
                            {FIELD_LABELS[f]}: {errors[f]}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <fieldset className={styles.section}>
                  <legend className={styles.sectionTitle}>Contact</legend>
                  <div className={styles.grid}>
                    <Field field="name" label={FIELD_LABELS.name} error={errors.name} full>
                      <input
                        {...inputProps("name")}
                        type="text"
                        autoComplete="name"
                        maxLength={LIMITS.name}
                        onChange={(e) => update("name", e.target.value)}
                      />
                    </Field>
                    <Field
                      field="email"
                      label={FIELD_LABELS.email}
                      error={errors.email}
                      hint="We’ll send your confirmation here."
                    >
                      <input
                        {...inputProps("email")}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="off"
                        spellCheck={false}
                        maxLength={LIMITS.email}
                        onChange={(e) => update("email", e.target.value)}
                      />
                    </Field>
                    <Field
                      field="phone"
                      label={FIELD_LABELS.phone}
                      error={errors.phone}
                      hint="For the courier, and if we need to reach you."
                    >
                      <input
                        {...inputProps("phone")}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        maxLength={LIMITS.phone}
                        placeholder={region === "CA" ? "+1 416 555 0123" : "+27 82 555 0123"}
                        onChange={(e) => update("phone", e.target.value)}
                      />
                    </Field>
                  </div>
                </fieldset>

                <fieldset className={styles.section}>
                  <legend className={styles.sectionTitle}>Shipping address</legend>
                  <div className={styles.grid}>
                    <div className={`${styles.field} ${styles.full}`}>
                      <span className={styles.label} id="checkout-country-label">
                        Country
                      </span>
                      <div className={styles.country}>
                        <span>{country}</span>
                        <button
                          type="button"
                          className={styles.inlineButton}
                          onClick={() => window.dispatchEvent(new Event(REGION_OPEN_EVENT))}
                          aria-label={`Shipping to ${country}. Change country`}
                          disabled={submitting}
                        >
                          Change
                        </button>
                      </div>
                    </div>
                    <Field field="address1" label={FIELD_LABELS.address1} error={errors.address1} full>
                      <input
                        {...inputProps("address1")}
                        type="text"
                        autoComplete="address-line1"
                        maxLength={LIMITS.address1}
                        onChange={(e) => update("address1", e.target.value)}
                      />
                    </Field>
                    <Field field="address2" label="Apartment, suite or unit" optional full>
                      <input
                        id={fieldId("address2")}
                        name="address2"
                        className={styles.input}
                        type="text"
                        autoComplete="address-line2"
                        maxLength={LIMITS.address2}
                        value={details.address2}
                        disabled={submitting}
                        onChange={(e) => update("address2", e.target.value)}
                      />
                    </Field>
                    <Field field="city" label={FIELD_LABELS.city} error={errors.city}>
                      <input
                        {...inputProps("city")}
                        type="text"
                        autoComplete="address-level2"
                        maxLength={LIMITS.city}
                        onChange={(e) => update("city", e.target.value)}
                      />
                    </Field>
                    <Field field="province" label={FIELD_LABELS.province} error={errors.province}>
                      <select
                        {...inputProps("province")}
                        autoComplete="address-level1"
                        onChange={(e) => update("province", e.target.value)}
                      >
                        <option value="">Choose…</option>
                        {PROVINCES[region].map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field field="postalCode" label={FIELD_LABELS.postalCode} error={errors.postalCode}>
                      <input
                        {...inputProps("postalCode")}
                        type="text"
                        autoComplete="postal-code"
                        autoCapitalize="characters"
                        inputMode={region === "ZA" ? "numeric" : "text"}
                        maxLength={LIMITS.postalCode}
                        placeholder={region === "CA" ? "M5V 2T6" : "8001"}
                        onChange={(e) => update("postalCode", e.target.value)}
                      />
                    </Field>
                  </div>
                </fieldset>

                <fieldset className={styles.section}>
                  <legend className={styles.sectionTitle}>Anything else?</legend>
                  <div className={styles.grid}>
                    <Field
                      field="note"
                      label="Note for the team"
                      optional
                      full
                      hint={`Delivery instructions or questions. Up to ${LIMITS.note} characters.`}
                    >
                      <textarea
                        id={fieldId("note")}
                        name="note"
                        className={styles.input}
                        rows={3}
                        maxLength={LIMITS.note}
                        value={details.note}
                        disabled={submitting}
                        aria-describedby={`${fieldId("note")}-hint`}
                        onChange={(e) => update("note", e.target.value)}
                      />
                    </Field>
                  </div>
                </fieldset>

                <div className={styles.honeypot} aria-hidden="true">
                  <label htmlFor="checkout-company">Company</label>
                  <input
                    id="checkout-company"
                    name="company"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                  />
                </div>
              </section>
            </div>

            <aside className={styles.aside} aria-labelledby="summary-title">
              <section className={styles.panel}>
                <h2 id="summary-title" className={styles.panelTitle}>
                  Order summary
                </h2>
                <dl className={styles.summaryList}>
                  <div className={styles.row}>
                    <dt>
                      Products ({count})
                    </dt>
                    <dd>{formatMoney(total, region)}</dd>
                  </div>
                  <div className={`${styles.row} ${styles.rowMuted}`}>
                    <dt>Shipping</dt>
                    <dd>Confirmed by email</dd>
                  </div>
                  <div className={`${styles.row} ${styles.rowMuted}`}>
                    <dt>Taxes</dt>
                    <dd>Confirmed by email</dd>
                  </div>
                  <div className={`${styles.row} ${styles.totalRow}`}>
                    <dt>Subtotal</dt>
                    <dd>
                      {formatMoney(total, region)}
                      <span className={styles.currency}>{currency}</span>
                    </dd>
                  </div>
                </dl>

                {serverError ? (
                  <div
                    ref={serverErrorRef}
                    className={styles.alert}
                    role="alert"
                    tabIndex={-1}
                    style={{ margin: "18px 0 0" }}
                  >
                    <p className={styles.alertTitle}>Order not sent</p>
                    <p className={styles.alertText}>{serverError}</p>
                    <div className={styles.alertActions}>
                      <a className={styles.inlineButton} href={orderMailtoUrl(mailtoBody(items, region, details))}>
                        Email your order instead
                      </a>
                    </div>
                  </div>
                ) : null}

                <button
                  type="submit"
                  className={styles.primary}
                  aria-disabled={submitting || undefined}
                >
                  {submitting ? (
                    <>
                      <span className={styles.spinner} aria-hidden="true" />
                      Sending your order…
                    </>
                  ) : (
                    "Send order request"
                  )}
                </button>
                <p className={styles.reassure}>
                  {Icon.mail}
                  <span>
                    <strong>No payment now.</strong> We’ll email you from {CONTACT_EMAIL} to confirm
                    availability, the final total and how to pay.
                  </span>
                </p>
                <button
                  type="button"
                  className={`${styles.textButton} ${styles.clear}`}
                  onClick={clear}
                  disabled={submitting}
                >
                  Clear basket
                </button>
              </section>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
