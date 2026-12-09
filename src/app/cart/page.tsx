"use client";

import { canOrderItems, ORDER_UNAVAILABLE } from "../../lib/order-availability";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  REGION_EVENT,
  REGION_OPEN_EVENT,
  REGIONS,
  type Region,
  WHATSAPP_DISPLAY,
  WHATSAPP_MAX_URL_LENGTH,
  buildOrderMessage,
  currentRegion,
  formatMoney,
  localPrice,
  orderTotal,
  whatsappUrl,
} from "../../lib/site";
import { notifyCheckout, notifyVisit } from "../../lib/notify";
import catalog from "../../data/catalog.json";

type CartItem = {
  slug: string;
  name: string;
  strength: string;
  price: number;
  qty: number;
  image?: string | null;
};

const CART_KEY = "drspeptide-cart-v1";
const productImages = new Map(
  (catalog as { slug: string; image?: string | null }[]).map((p) => [p.slug, p.image]),
);

function readCart(): CartItem[] {
  try {
    const items: CartItem[] = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return items.map((item) => ({ ...item, image: productImages.get(item.slug) ?? item.image }));
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("drspeptide-cart"));
}

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [region, setRegion] = useState<Region>("CA");

  useEffect(() => {
    notifyVisit();
    const sync = () => setItems(readCart());
    const syncRegion = () => setRegion(currentRegion());
    sync();
    syncRegion();
    window.addEventListener("drspeptide-cart", sync);
    window.addEventListener("storage", sync);
    window.addEventListener(REGION_EVENT, syncRegion);
    return () => {
      window.removeEventListener("drspeptide-cart", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener(REGION_EVENT, syncRegion);
    };
  }, []);

  const orderable = canOrderItems(items, region);
  const startCheckout = () => {
    if (!orderable) return;
    notifyCheckout(items);
  };

  const total = useMemo(() => orderTotal(items, region), [items, region]);
  const count = useMemo(() => items.reduce((n, i) => n + i.qty, 0), [items]);
  const message = useMemo(() => orderable ? buildOrderMessage(items, region) : "", [items, region, orderable]);
  const checkout = whatsappUrl(message);
  const tooLong = checkout.length > WHATSAPP_MAX_URL_LENGTH;

  const setQty = (idx: number, qty: number) => {
    const next = readCart()
      .map((item, i) => (i === idx ? { ...item, qty: Math.max(1, qty) } : item))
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
    writeCart([]);
    setItems([]);
  };

  const copyMessage = async () => {
    if (!orderable) return;
    await navigator.clipboard.writeText(message);
    alert("Order message copied. Paste it into WhatsApp.");
  };

  return (
    <main
      className="nextgen-root mx-auto min-h-screen max-w-3xl bg-ng-ground px-4 py-10 font-ng-body text-ng-navy"
      style={{ fontFamily: "inherit" }}
    >
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="m-0 text-sm uppercase tracking-[0.14em] opacity-60">
            Basket
          </p>
          <h1 className="m-0 mt-1 text-3xl font-bold">Your cart</h1>
          <p className="m-0 mt-2 opacity-70">
            {count === 0
              ? "No items yet. Browse the catalogue and add what you need."
              : `${count} item${count === 1 ? "" : "s"} · priced in ${REGIONS[region].currency}`}
          </p>
          <button
            type="button"
            className="mt-2 border-0 bg-transparent p-0 text-sm underline opacity-70"
            onClick={() => window.dispatchEvent(new Event(REGION_OPEN_EVENT))}
          >
            Shipping to {REGIONS[region].country} · Change
          </button>
        </div>
        <Link
          href="/shop"
          className="rounded-full border border-current px-4 py-2 text-sm font-semibold no-underline"
        >
          Continue shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[#d9e6ee] bg-white p-8 text-center">
          <p className="m-0 text-lg font-semibold">Your basket is empty.</p>
          <Link
            href="/shop"
            className="mt-6 inline-flex rounded-full bg-[#0b2a3d] px-5 py-3 font-bold text-white no-underline"
          >
            Explore products
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item, idx) => (
            <div
              key={`${item.slug}-${item.strength}-${idx}`}
              className="grid grid-cols-[72px_1fr_auto] gap-4 rounded-2xl border border-[#d9e6ee] bg-white p-4"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image || "/assets/nextgen/products/glp-3.webp"}
                alt=""
                width={72}
                height={72}
                className="rounded-xl object-cover"
                style={{ background: "#f3f2ef" }}
              />
              <div>
                <div className="font-bold">{item.name}</div>
                <div className="mt-1 text-sm opacity-65">{item.strength}</div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease ${item.name}`}
                    className="h-8 w-8 rounded-full border-0 bg-[#f3f6f8]"
                    onClick={() => setQty(idx, item.qty - 1)}
                  >
                    −
                  </button>
                  <span className="min-w-6 text-center font-semibold">
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${item.name}`}
                    className="h-8 w-8 rounded-full border-0 bg-[#f3f6f8]"
                    onClick={() => setQty(idx, item.qty + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="flex flex-col items-end gap-3">
                <div className="font-bold">
                  {formatMoney(localPrice(item.price, region) * item.qty, region)}
                </div>
                <button
                  type="button"
                  className="border-0 bg-transparent text-sm underline opacity-70"
                  onClick={() => remove(idx)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-[#d9e6ee] bg-white p-5">
            <div className="flex items-center justify-between text-lg font-bold">
              <span>Subtotal</span>
              <span>{formatMoney(total, region)}</span>
            </div>
            <p className="mt-2 text-sm opacity-65">
              Listed subtotal does not include shipping or taxes. Where ordering is available, the team confirms all charges before payment (
              {WHATSAPP_DISPLAY}).
            </p>
            <p className="text-sm">
              Shipment protection is optional. Lost or damaged parcels may not be eligible for reimbursement or replacement without it. Report warm parcels within 48 hours for review.
              {" "}<Link href="/legal/shipping-policy">Shipping and protection policy</Link>
            </p>
            {!orderable ? <p role="status">{ORDER_UNAVAILABLE} Remove unavailable items to continue.</p> : tooLong ? (
              <div className="mt-4 flex flex-col gap-3">
                <p className="m-0 text-sm">
                  Message is long. Copy it, open WhatsApp, then paste.
                </p>
                <button
                  type="button"
                  className="rounded-full bg-[#0b2a3d] px-5 py-3 font-bold text-white"
                  onClick={() => {
                    startCheckout();
                    void copyMessage();
                  }}
                >
                  Copy order message
                </button>
                <a
                  href={whatsappUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-current px-5 py-3 text-center font-bold no-underline"
                  onClick={startCheckout}
                >
                  Open WhatsApp
                </a>
              </div>
            ) : (
              <a
                href={checkout}
                target="_blank"
                rel="noreferrer"
                data-testid="checkout-whatsapp"
                className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-[#0b2a3d] px-5 py-3 font-bold text-white no-underline"
                onClick={startCheckout}
              >
                Continue to order
              </a>
            )}
            <button
              type="button"
              className="mt-3 w-full border-0 bg-transparent py-2 text-sm underline opacity-70"
              onClick={clear}
            >
              Clear cart
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
