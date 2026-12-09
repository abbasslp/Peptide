"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import catalog from "../data/catalog.json";
import { canOrderItems, canOrderProduct, ORDER_UNAVAILABLE } from "../lib/order-availability";
import {
  REGION_EVENT,
  REGION_OPEN_EVENT,
  REGIONS,
  WHATSAPP_DISPLAY,
  WHATSAPP_MAX_URL_LENGTH,
  buildOrderMessage,
  currentRegion,
  formatAmount,
  formatMoney,
  formatPrice,
  localPrice,
  orderTotal,
  whatsappUrl,
} from "../lib/site";
import {
  notifyAddToCart,
  notifyCheckout,
  notifyViewProduct,
  notifyVisit,
} from "../lib/notify";

const CART_KEY = "drspeptide-cart-v1";

type CartItem = {
  slug: string;
  name: string;
  strength: string;
  price: number;
  qty: number;
  image?: string | null;
};

type Offer = { name: string; price: number };
type Product = {
  slug: string;
  name: string;
  href: string;
  image?: string | null;
  offers: Offer[];
  price?: number | null;
  family?: string | null;
};

const products = catalog as Product[];

function readCart(): CartItem[] {
  try {
    const items: CartItem[] = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return items.map((item) => ({
      ...item,
      image: products.find((p) => p.slug === item.slug)?.image ?? item.image,
    }));
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("drspeptide-cart"));
}

/** CAD unit price × qty in the visitor's currency, e.g. "CA$340.00" / "R4,420". */
function money(cad: number, qty = 1) {
  const region = currentRegion();
  return formatMoney(localPrice(cad, region) * qty, region);
}

function buildWhatsAppMessage(items: CartItem[]) {
  return buildOrderMessage(items, currentRegion());
}

/**
 * Rewrites every element carrying a CAD base price (`data-cad`, optional `data-qty`)
 * into the visitor's currency. `data-price-style="code"` renders "CAD 340.00" / "ZAR 4,420";
 * `data-price-prefix` is prepended (e.g. "From ").
 */
function applyRegionPrices(scope: ParentNode = document) {
  const region = currentRegion();
  const { currency, country } = REGIONS[region];
  scope.querySelectorAll<HTMLButtonElement>("button[data-order-product]").forEach((btn) => updateOrderButton(btn, btn.dataset.orderProduct));
  scope.querySelectorAll<HTMLElement>("[data-cad]").forEach((el) => {
    const cad = Number(el.dataset.cad);
    if (!Number.isFinite(cad)) return;
    const amount = localPrice(cad, region) * Math.max(1, Number(el.dataset.qty) || 1);
    const text =
      el.dataset.priceStyle === "code"
        ? `${currency} ${formatAmount(amount, region)}`
        : formatPrice(amount, region);
    el.textContent = (el.dataset.pricePrefix ?? "") + text;
    el.dataset.priceRegion = region;
  });
  scope.querySelectorAll<HTMLElement>("[data-currency-code]").forEach((el) => {
    el.textContent = currency;
    el.dataset.priceRegion = region;
  });
  scope.querySelectorAll<HTMLElement>("[data-region-country]").forEach((el) => {
    el.textContent = country;
  });
  scope.querySelectorAll<HTMLElement>("[data-drs-region-open]").forEach((el) => {
    el.setAttribute("aria-label", `Shipping to ${country}, prices in ${currency}. Change country`);
  });
}

function isCartChrome(el: Element) {
  if (!(el instanceof HTMLElement)) return false;
  if (el.getAttribute("data-header-tool") === "cart") return true;
  if (el.className.toString().includes("floating-cart")) return true;
  const aria = (el.getAttribute("aria-label") || "").toLowerCase();
  if (aria.startsWith("open research cart") || aria.startsWith("cart,")) return true;
  if (aria.includes("add ") && aria.includes(" to cart")) return false;
  return false;
}

function isAddToCartButton(btn: HTMLButtonElement) {
  if (btn.closest("[data-drs-buy], [data-drs-sticky]")) return false;
  if (btn.getAttribute("data-nextgen") === "add-to-cart") return true;
  if (isCartChrome(btn)) return false;
  const aria = (btn.getAttribute("aria-label") || "").trim();
  const text = (btn.textContent || "").replace(/\s+/g, " ").trim();
  if (/^add$/i.test(text) || /^add to basket$/i.test(text)) return true;
  return (
    /^(add( .+)? to (cart|basket))$/i.test(text) ||
    /^(add( .+)? to (cart|basket))$/i.test(aria)
  );
}

function normalizeStrength(s: string) {
  return s.replace(/\s+/g, "").toUpperCase().replace(/MG$/i, "MG");
}

function findOffer(product: Product, strengthLabel: string) {
  const key = normalizeStrength(strengthLabel);
  return (
    product.offers.find((o) => normalizeStrength(o.name) === key) ||
    product.offers.find((o) => key.includes(normalizeStrength(o.name))) ||
    product.offers[0]
  );
}

function openDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  try {
    if (!dialog.open) dialog.showModal();
  } catch {
    dialog.setAttribute("open", "");
  }
}

function closeDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  try {
    dialog.close();
  } catch {
    dialog.removeAttribute("open");
  }
}

function productFromPath(pathname: string): Product | undefined {
  const m = pathname.match(/\/product\/([^/?#]+)/);
  return m ? products.find((p) => p.slug === m[1]) : undefined;
}

function parseStrengthLabel(label: string): { strength: string; price?: number } {
  const cleaned = label
    .replace(/\s+/g, " ")
    .replace(/CA\$/gi, "$")
    .replace(/CAD\s*/gi, "")
    .trim();
  const m = cleaned.match(/^(.+?)\s*\$\s*(\d+(?:\.\d+)?)\s*$/) || cleaned.match(/^(.+?)\$(\d+(?:\.\d+)?)\s*$/);
  if (m) {
    return {
      strength: m[1].replace(/\$.*$/, "").trim(),
      price: Number(m[2]),
    };
  }
  const bare = cleaned.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s*$/);
  if (bare && /mg|g|ml|mcg|vial|raw/i.test(bare[1])) {
    return { strength: bare[1].trim(), price: Number(bare[2]) };
  }
  return { strength: cleaned.replace(/\$.*$/, "").trim() };
}

function updatePriceDisplays(scope: ParentNode, price: number) {
  scope.querySelectorAll<HTMLElement>("[class*='total'], [class*='price'], [class*='Price']").forEach((el) => {
    if (el.closest("button")) return;
    const text = (el.textContent || "").trim();
    if (/^(CA\$|\$)?\d+(\.\d+)?$/.test(text) && el.children.length <= 1) {
      el.textContent = money(price);
    }
  });
  scope.querySelectorAll<HTMLElement>(".nextgen-buy-panel-module__ZnX3xa__total, [class*='buy'] [class*='__total']").forEach((el) => {
    if (el.closest("button")) return;
    const strong = el.querySelector("strong, b, span");
    const target = (strong as HTMLElement) || el;
    if (/\$|\d/.test(target.textContent || "")) target.textContent = money(price);
  });
}

function syncCartBadges(root: ParentNode) {
  const items = readCart();
  const count = items.reduce((n, i) => n + i.qty, 0);
  const label = count === 1 ? "Cart, 1 item" : `Cart, ${count} items`;

  const triggers = [
    ...root.querySelectorAll<HTMLElement>(
      "a[data-header-tool='cart'], button.floating-cart-button-module__rBd9Va__button, [class*='floating-cart']",
    ),
    ...[...root.querySelectorAll<HTMLElement>("a[href='/cart'], button")].filter(isCartChrome),
  ];

  const seen = new Set<HTMLElement>();
  for (const el of triggers) {
    if (seen.has(el)) continue;
    seen.add(el);
    if (isAddToCartButton(el as HTMLButtonElement)) continue;
    const aria = el.getAttribute("aria-label") || "";
    if (/open research cart/i.test(aria)) {
      el.setAttribute("aria-label", `Open research cart, ${count} item${count === 1 ? "" : "s"}`);
    } else {
      el.setAttribute("aria-label", label);
    }
  }

  document.querySelectorAll<HTMLElement>("[data-ng-cart-count]").forEach((el) => {
    el.textContent = String(count);
    el.setAttribute("data-ng-cart-count", String(count));
  });
  document.querySelectorAll<HTMLElement>(".cart-count, [class*='floating-cart'] [class*='count']").forEach((el) => {
    // Never wipe a nested count node — that was leaving a bare parent and looking broken.
    if (el.querySelector("[data-ng-cart-count]")) return;
    if (el.hasAttribute("data-ng-cart-count")) return;
    el.textContent = String(count);
  });
}

function renderMiniCart(root: ParentNode) {
  const dialog = root.querySelector<HTMLDialogElement>(
    "dialog.mini-cart-module__4Rmnma__panel, dialog[aria-label='Research cart'], dialog[aria-label*='cart' i]",
  );
  if (!dialog) return;
  const items = readCart();
  dialog.setAttribute("data-empty", items.length ? "false" : "true");

  const count = items.reduce((n, i) => n + i.qty, 0);
  const countEl = dialog.querySelector<HTMLElement>("[class*='itemCount']");
  if (countEl) {
    countEl.textContent =
      items.length === 0 ? "No items yet" : `${count} item${count === 1 ? "" : "s"}`;
  }

  dialog.querySelectorAll<HTMLElement>("[class*='empty'], [class*='Empty'], [class*='loading'], [class*='Loading'], [class*='skeleton']").forEach((el) => {
    el.style.display = "none";
  });

  let list = dialog.querySelector<HTMLElement>("[data-ng-cart-list]");
  if (!list) {
    const host =
      dialog.querySelector<HTMLElement>("[class*='emptyState']")?.parentElement ||
      dialog.querySelector<HTMLElement>("[class*='__main']") ||
      dialog.querySelector<HTMLElement>("[class*='surface']") ||
      dialog;
    list = document.createElement("div");
    list.setAttribute("data-ng-cart-list", "1");
    list.style.cssText =
      "padding:16px;display:flex;flex-direction:column;gap:12px;overflow:auto;max-height:min(70vh,560px);position:relative;z-index:2;flex:1";
    host.appendChild(list);
  }

  if (!items.length) {
    list.innerHTML = `<p style="opacity:.7;margin:0">Your basket is empty.</p>
      <a href="/shop" data-ng-search-link style="display:block;text-align:center;margin-top:12px;padding:12px 16px;border-radius:999px;background:#1e4878;color:#fff;font-weight:700;text-decoration:none">Explore products</a>`;
    return;
  }

  const region = currentRegion();
  const total = orderTotal(items, region);
  const orderable = canOrderItems(items, region);
  const message = orderable ? buildWhatsAppMessage(items) : "";
  const checkout = whatsappUrl(message);
  const tooLong = checkout.length > WHATSAPP_MAX_URL_LENGTH;
  list.innerHTML =
    items
      .map(
        (i, idx) => `
      <div style="display:grid;grid-template-columns:56px 1fr auto;gap:12px;align-items:center;border:1px solid #e5eef3;border-radius:12px;padding:10px;background:#fff">
        <img src="${i.image || "/assets/nextgen/products/glp-3.webp"}" alt="" width="56" height="56" style="object-fit:cover;border-radius:8px;background:#f3f2ef"/>
        <div>
          <div style="font-weight:700">${i.name}</div>
          <div style="opacity:.65;font-size:13px">${i.strength}</div>
          <div style="display:flex;align-items:center;gap:8px;margin-top:8px">
            <button type="button" data-ng-qty-dec="${idx}" aria-label="Decrease ${i.name}" style="border:0;background:#f3f6f8;border-radius:999px;width:28px;height:28px;cursor:pointer">−</button>
            <span style="min-width:1.25rem;text-align:center;font-weight:700">${i.qty}</span>
            <button type="button" data-ng-qty-inc="${idx}" aria-label="Increase ${i.name}" style="border:0;background:#f3f6f8;border-radius:999px;width:28px;height:28px;cursor:pointer">+</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
          <div style="font-weight:700">${money(i.price, i.qty)}</div>
          <button type="button" data-ng-remove="${idx}" style="border:0;background:transparent;text-decoration:underline;opacity:.7;cursor:pointer;font-size:13px">Remove</button>
        </div>
      </div>`,
      )
      .join("") +
    `<div style="font-weight:800;font-size:18px;padding-top:8px;display:flex;justify-content:space-between"><span>Subtotal</span><span>${formatMoney(total, region)}</span></div>
     <p style="margin:4px 0 0;opacity:.65;font-size:12px">Shipping to ${REGIONS[region].country} · priced in ${REGIONS[region].currency} · shipping and taxes confirmed before payment with the team (${WHATSAPP_DISPLAY})</p>
     <div style="display:grid;gap:8px;margin-top:10px">
       ${
         !orderable ? `<p role="status">${ORDER_UNAVAILABLE}</p>` : tooLong
           ? `<button type="button" data-ng-copy-order style="border:0;border-radius:999px;padding:12px 16px;background:#1e4878;color:#fff;font-weight:700;cursor:pointer">Copy order message</button>
              <a href="${whatsappUrl()}" target="_blank" rel="noreferrer" style="display:block;text-align:center;padding:12px 16px;border-radius:999px;border:1px solid #1e4878;color:#1e4878;font-weight:700;text-decoration:none">Open WhatsApp</a>`
           : `<a href="${checkout}" target="_blank" rel="noreferrer" data-testid="checkout-whatsapp" style="display:block;text-align:center;padding:12px 16px;border-radius:999px;background:#1e4878;color:#fff;font-weight:700;text-decoration:none">Continue to order</a>`
       }
       <a href="/cart" data-ng-search-link style="display:block;text-align:center;padding:10px 16px;border-radius:999px;border:1px solid #d9e6ee;color:#1e4878;font-weight:700;text-decoration:none">View cart</a>
     </div>`;

  const refresh = () => {
    renderMiniCart(root);
    syncCartBadges(root);
  };
  list.querySelectorAll<HTMLButtonElement>("[data-ng-remove]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const idx = Number(btn.getAttribute("data-ng-remove"));
      writeCart(readCart().filter((_, i) => i !== idx));
      refresh();
    });
  });
  list.querySelectorAll<HTMLButtonElement>("[data-ng-qty-inc]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const idx = Number(btn.getAttribute("data-ng-qty-inc"));
      const next = readCart();
      if (next[idx]) next[idx].qty += 1;
      writeCart(next);
      refresh();
    });
  });
  list.querySelectorAll<HTMLButtonElement>("[data-ng-qty-dec]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const idx = Number(btn.getAttribute("data-ng-qty-dec"));
      const next = readCart();
      if (!next[idx]) return;
      next[idx].qty -= 1;
      writeCart(next.filter((i) => i.qty > 0));
      refresh();
    });
  });
  list.querySelectorAll<HTMLButtonElement>("[data-ng-copy-order]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      notifyCheckout(items);
      await navigator.clipboard.writeText(message);
      alert("Order message copied. Paste it into WhatsApp.");
    });
  });
  list.querySelectorAll<HTMLAnchorElement>('[data-testid="checkout-whatsapp"]').forEach((link) => {
    if (link.dataset.ngNotifyWired) return;
    link.dataset.ngNotifyWired = "1";
    link.addEventListener("click", () => {
      notifyCheckout(items);
    });
  });
  // "Open WhatsApp" fallback after copy — still a checkout intent
  list.querySelectorAll<HTMLAnchorElement>('a[href^="https://wa.me/"]').forEach((link) => {
    if (link.dataset.testid === "checkout-whatsapp" || link.dataset.ngNotifyWired) return;
    link.dataset.ngNotifyWired = "1";
    link.addEventListener("click", () => {
      notifyCheckout(items);
    });
  });
}

function wireStrengthAndQty(root: ParentNode, pathname: string) {
  const pageProduct = productFromPath(pathname);

  root.querySelectorAll<HTMLElement>("[data-nextgen='product-card'], .nextgen-buy-panel-module__ZnX3xa__panel, [class*='product-page']").forEach((scope) => {
    const strengthBtns = [
      ...scope.querySelectorAll<HTMLButtonElement>('button[data-nextgen="strength"]'),
    ];
    if (!strengthBtns.length) return;

    const apply = (btn: HTMLButtonElement) => {
      strengthBtns.forEach((b) => {
        b.setAttribute("aria-pressed", "false");
        b.removeAttribute("data-invalid");
      });
      btn.setAttribute("aria-pressed", "true");
      const dataPrice = btn.getAttribute("data-price");
      const dataOffer = btn.getAttribute("data-offer") || "";
      const parsed = parseStrengthLabel(btn.textContent || dataOffer);
      let price = dataPrice != null && dataPrice !== "" ? Number(dataPrice) : parsed.price;
      if (price == null && pageProduct) {
        price = findOffer(pageProduct, dataOffer || parsed.strength)?.price;
      }
      // card-level: find matching offer via nearby product link
      if (price == null) {
        const href = scope.querySelector("a[href*='/product/']")?.getAttribute("href") || "";
        const slugAttr = (scope as HTMLElement).getAttribute?.("data-slug");
        const slug = slugAttr || href.split("/product/")[1]?.split(/[?#]/)[0];
        const p = products.find((x) => x.slug === slug);
        if (p) price = findOffer(p, dataOffer || parsed.strength)?.price ?? p.price ?? undefined;
      }
      if (price != null) {
        updatePriceDisplays(scope, price);
        const cardPrice = scope.querySelector<HTMLElement>("[data-card-price]");
        if (cardPrice) {
          const cadEl = cardPrice.matches("[data-cad]")
            ? cardPrice
            : cardPrice.querySelector<HTMLElement>("[data-cad]");
          if (cadEl) {
            cadEl.dataset.cad = String(price);
            delete cadEl.dataset.pricePrefix;
          } else {
            cardPrice.dataset.cad = String(price);
            cardPrice.dataset.pricePrefix = "";
          }
          const fromEl = cardPrice.querySelector<HTMLElement>(".drs-web-card__from");
          if (fromEl) fromEl.hidden = true;
          applyRegionPrices(scope);
        }
        const err = scope.querySelector<HTMLElement>(".drs-web-card__error");
        if (err) err.hidden = true;
      }
    };

    strengthBtns.forEach((btn) => {
      if (btn.dataset.ngWired) return;
      btn.dataset.ngWired = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        apply(btn);
      });
    });
  });

  // quantity steppers
  root.querySelectorAll<HTMLElement>(".nextgen-buy-panel-module__ZnX3xa__panel, [class*='buy-panel']").forEach((panel) => {
    const buttons = [...panel.querySelectorAll<HTMLButtonElement>("button")];
    const dec = buttons.find((b) => (b.textContent || "").trim() === "−" || (b.textContent || "").trim() === "-");
    const inc = buttons.find((b) => (b.textContent || "").trim() === "+");
    const qtyEl = [...panel.querySelectorAll<HTMLElement>("span, div, input")].find((el) => {
      const t = (el.textContent || "").trim();
      return el.tagName === "INPUT" || /^[0-9]+$/.test(t);
    });
    if (!dec || !inc || !qtyEl || dec.dataset.ngWired) return;
    dec.dataset.ngWired = "1";
    inc.dataset.ngWired = "1";
    const getQty = () => {
      if (qtyEl instanceof HTMLInputElement) return Math.max(1, Number(qtyEl.value) || 1);
      return Math.max(1, Number((qtyEl.textContent || "1").trim()) || 1);
    };
    const setQty = (n: number) => {
      if (qtyEl instanceof HTMLInputElement) qtyEl.value = String(n);
      else qtyEl.textContent = String(n);
    };
    dec.addEventListener("click", (e) => {
      e.preventDefault();
      setQty(Math.max(1, getQty() - 1));
    });
    inc.addEventListener("click", (e) => {
      e.preventDefault();
      setQty(getQty() + 1);
    });
  });

  // bundle / bottle options
  root.querySelectorAll<HTMLElement>(".nextgen-buy-panel-module__ZnX3xa__panel").forEach((panel) => {
    const opts = [...panel.querySelectorAll<HTMLButtonElement>("button")].filter((b) =>
      /bottle/i.test(b.textContent || ""),
    );
    opts.forEach((btn) => {
      if (btn.dataset.ngWired) return;
      btn.dataset.ngWired = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        opts.forEach((o) => {
          o.setAttribute("aria-pressed", "false");
          o.removeAttribute("data-active");
        });
        btn.setAttribute("aria-pressed", "true");
        btn.setAttribute("data-active", "true");
      });
    });
  });
}

function resolveQty(scope: ParentNode) {
  const qtyNode = [...scope.querySelectorAll<HTMLElement>("span, div, input")].find((el) => {
    if (el.closest("[data-ng-cart-list]")) return false;
    const t = (el.textContent || "").trim();
    return el.tagName === "INPUT" || (el.children.length === 0 && /^[0-9]+$/.test(t));
  });
  if (qtyNode instanceof HTMLInputElement) return Math.max(1, Number(qtyNode.value) || 1);
  if (qtyNode) return Math.max(1, Number(qtyNode.textContent) || 1);
  const pack = scope.querySelector<HTMLInputElement>('input[type="radio"]:checked');
  const packText = (pack?.closest("label")?.textContent || pack?.getAttribute("aria-label") || "").toLowerCase();
  const m = packText.match(/(\d+)\s*bottle/);
  return m ? Math.max(1, Number(m[1])) : 1;
}

function addProductToCart(
  root: ParentNode,
  pathname: string,
  btn: HTMLButtonElement,
): CartItem[] | null {
  const scope =
    btn.closest(".nextgen-buy-panel-module__ZnX3xa__panel") ||
    btn.closest("[data-nextgen='product-card']") ||
    btn.closest("article") ||
    btn.closest("li") ||
    btn.closest("main") ||
    root;
  const card = btn.closest<HTMLElement>("[data-nextgen='product-card']");
  const multi = card?.getAttribute("data-multi") === "true";
  const strengthBtn =
    scope.querySelector<HTMLButtonElement>('button[data-nextgen="strength"][aria-pressed="true"]') ||
    (!multi
      ? scope.querySelector<HTMLButtonElement>('button[data-nextgen="strength"]')
      : null);
  if (multi && !strengthBtn) {
    const err = card?.querySelector<HTMLElement>(".drs-web-card__error");
    if (err) err.hidden = false;
    card?.querySelectorAll<HTMLButtonElement>(".drs-web-card__size").forEach((b) => {
      b.setAttribute("data-invalid", "true");
    });
    return null;
  }
  const offerName = strengthBtn?.getAttribute("data-offer") || "";
  const offerPrice = strengthBtn?.getAttribute("data-price");
  const parsed = parseStrengthLabel(strengthBtn?.textContent || offerName);
  let product = productFromPath(pathname);
  if (!product) {
    const slug =
      card?.getAttribute("data-slug") ||
      (scope.querySelector("a[href*='/product/']")?.getAttribute("href") || "")
        .split("/product/")[1]
        ?.split(/[?#]/)[0];
    product = products.find((p) => p.slug === slug);
  }
  // aria like "Add TRZ 20MG to cart"
  if (!product) {
    const aria = btn.getAttribute("aria-label") || "";
    const m = aria.match(/add\s+(.+?)\s+to cart/i);
    if (m) {
      const name = m[1].replace(/\s+\d+\s*mg.*/i, "").trim();
      product = products.find(
        (p) => p.name.toLowerCase() === name.toLowerCase() || p.slug === name.toLowerCase().replace(/\s+/g, "-"),
      );
    }
  }
  if (!product || !canOrderProduct(product.slug, currentRegion())) return null;
  const offer =
    (offerName && findOffer(product, offerName)) ||
    findOffer(product, parsed.strength) ||
    product.offers[0];
  const strength = offer?.name || parsed.strength || product.offers[0]?.name || "Default";
  const price =
    (offerPrice != null && offerPrice !== "" ? Number(offerPrice) : undefined) ??
    parsed.price ??
    offer?.price ??
    product.price ??
    0;
  const qty = resolveQty(scope);
  const cart = readCart();
  const existing = cart.find((i) => i.slug === product!.slug && i.strength === strength);
  if (existing) existing.qty += qty;
  else
    cart.push({
      slug: product.slug,
      name: product.name,
      strength,
      price,
      qty,
      image: product.image,
    });
  writeCart(cart);
  notifyAddToCart({
    slug: product.slug,
    name: product.name,
    strength,
    qty,
    price,
  });
  const err = card?.querySelector<HTMLElement>(".drs-web-card__error");
  if (err) err.hidden = true;
  return cart;
}

function updateOrderButton(btn: HTMLButtonElement, slug?: string) {
  if (slug) btn.dataset.orderProduct = slug;
  const refresh = () => {
    const available = !!slug && canOrderProduct(slug, currentRegion());
    btn.disabled = !available;
    btn.classList.toggle("drs-order-unavailable", !available);
    if (!available) btn.setAttribute("aria-label", ORDER_UNAVAILABLE);
    else if (btn.getAttribute("aria-label") === ORDER_UNAVAILABLE) btn.removeAttribute("aria-label");
    let notice = btn.nextElementSibling;
    if (!notice?.matches("[data-order-notice]")) {
      notice = document.createElement("small");
      notice.setAttribute("data-order-notice", "");
      notice.textContent = ORDER_UNAVAILABLE;
      btn.after(notice);
    }
    (notice as HTMLElement).hidden = available;
  };
  refresh();
}

function wireAddToCart(root: ParentNode, pathname: string) {
  root.querySelectorAll<HTMLButtonElement>("button").forEach((btn) => {
    if (!isAddToCartButton(btn) || btn.dataset.ngCartWired) return;
    btn.dataset.ngCartWired = "1";
    const slug = btn.closest<HTMLElement>("[data-slug]")?.dataset.slug ?? productFromPath(pathname)?.slug;
    updateOrderButton(btn, slug);
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const cart = addProductToCart(root, pathname, btn);
      if (!cart) return;
      syncCartBadges(root);
      renderMiniCart(root);
      const cartDialog = root.querySelector<HTMLDialogElement>(
        "dialog.mini-cart-module__4Rmnma__panel, dialog[aria-label='Research cart'], dialog[aria-label*='cart' i]",
      );
      openDialog(cartDialog);
    });
  });
}

function wireDrawers(root: ParentNode) {
  const navDialog = root.querySelector<HTMLDialogElement>(
    "dialog.nextgen-mobile-menu-module__IkMwlW__panel, dialog[aria-label='Navigation']",
  );
  const cartDialog = root.querySelector<HTMLDialogElement>(
    "dialog.mini-cart-module__4Rmnma__panel, dialog[aria-label='Research cart']",
  );
  const menuBtn = root.querySelector<HTMLButtonElement>(
    "button.nextgen-header-module__TnC32G__menuTrigger, button[aria-label='Open navigation']",
  );

  if (menuBtn && !menuBtn.dataset.ngWired) {
    menuBtn.dataset.ngWired = "1";
    menuBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openDialog(navDialog);
      menuBtn.setAttribute("aria-expanded", "true");
    });
  }

  if (navDialog && !navDialog.dataset.ngNavLinksWired) {
    navDialog.dataset.ngNavLinksWired = "1";
    navDialog.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        closeDialog(navDialog);
        menuBtn?.setAttribute("aria-expanded", "false");
      });
    });
  }

  root
    .querySelectorAll<HTMLElement>(
      "a[data-header-tool='cart'], button.floating-cart-button-module__rBd9Va__button, [class*='floating-cart']",
    )
    .forEach((el) => {
      if (el.dataset.ngWired) return;
      el.dataset.ngWired = "1";
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        renderMiniCart(root);
        openDialog(cartDialog);
      });
    });

  root.querySelectorAll<HTMLElement>("a, button").forEach((el) => {
    const label = (el.textContent || "").trim().toLowerCase();
    if (label !== "checkout" && label !== "buy now") return;
    if (el.dataset.ngWaWired) return;
    if (el.closest("[data-ng-cart-list]")) return;
    el.dataset.ngWaWired = "1";
    el.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      let items = readCart();
      if (label === "buy now" && el instanceof HTMLButtonElement) {
        addProductToCart(root, window.location.pathname, el);
        items = readCart();
        syncCartBadges(root);
        renderMiniCart(root);
      }
      if (!canOrderItems(items, currentRegion())) {
        renderMiniCart(root);
        openDialog(cartDialog);
        return;
      }
      notifyCheckout(items);
      const message = buildWhatsAppMessage(items);
      const url = whatsappUrl(message);
      if (url.length > WHATSAPP_MAX_URL_LENGTH) {
        void navigator.clipboard.writeText(message).then(() => {
          alert("Order message copied. Opening WhatsApp — paste the message there.");
          window.open(whatsappUrl(), "_blank", "noopener,noreferrer");
        });
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
    });
  });

  root.querySelectorAll<HTMLButtonElement>("button[aria-label*='Quick view' i], button[aria-controls^='quick-view']").forEach((btn) => {
    if (btn.dataset.ngQuickWired) return;
    btn.dataset.ngQuickWired = "1";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const controlled = btn.getAttribute("aria-controls");
      const byId = controlled ? document.getElementById(controlled) : null;
      const card =
        btn.closest<HTMLElement>("[data-nextgen='product-card']") ||
        btn.closest<HTMLElement>("[class*='product-card-module'][class*='card']") ||
        btn.closest<HTMLElement>("article, li, [class*='__card']");
      const dialog = (
        byId instanceof HTMLDialogElement
          ? byId
          : card?.querySelector("dialog") || btn.parentElement?.querySelector("dialog")
      ) as HTMLDialogElement | null;
      if (!dialog) return;
      btn.setAttribute("aria-expanded", "true");
      openDialog(dialog);
      // Move focus into the dialog for accessibility
      dialog.querySelector<HTMLElement>("button, a, [tabindex]")?.focus?.();
    });
  });

  root.querySelectorAll<HTMLDialogElement>("dialog").forEach((dialog) => {
    dialog.querySelectorAll<HTMLButtonElement>("button").forEach((btn) => {
      const label = (btn.getAttribute("aria-label") || btn.textContent || "").toLowerCase();
      if (!label.includes("close") && !btn.className.toLowerCase().includes("close")) return;
      if (btn.dataset.ngCloseWired) return;
      btn.dataset.ngCloseWired = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeDialog(dialog);
        menuBtn?.setAttribute("aria-expanded", "false");
        const opener = document.querySelector<HTMLButtonElement>(
          `button[aria-controls="${dialog.id}"]`,
        );
        opener?.setAttribute("aria-expanded", "false");
      });
    });
    if (!dialog.dataset.ngBackdrop) {
      dialog.dataset.ngBackdrop = "1";
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) {
          closeDialog(dialog);
          const opener = document.querySelector<HTMLButtonElement>(
            `button[aria-controls="${dialog.id}"]`,
          );
          opener?.setAttribute("aria-expanded", "false");
        }
      });
    }
  });
}

function wireAccordions(root: ParentNode) {
  root.querySelectorAll<HTMLButtonElement>("button[aria-expanded]").forEach((btn) => {
    if (btn.dataset.ngWired || btn.dataset.ngQuickWired) return;
    if (btn.className.includes("menuTrigger")) return;
    const aria = (btn.getAttribute("aria-label") || "").toLowerCase();
    if (aria.includes("quick view") || (btn.getAttribute("aria-controls") || "").startsWith("quick-view")) {
      return;
    }
    const label = (btn.textContent || "").trim();
    if (label.length <= 12 && /\d/.test(label) && /mg/i.test(label)) return;
    btn.dataset.ngWired = "1";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      const controlled = btn.getAttribute("aria-controls");
      if (controlled) {
        const panel = document.getElementById(controlled);
        if (panel) panel.hidden = open;
      }
      const region = btn.parentElement?.nextElementSibling as HTMLElement | null;
      if (region?.getAttribute("role") === "region") region.hidden = open;
      // FAQ style: toggle adjacent content block
      const faq = btn.closest("[class*='faq'], details, [class*='accordion']");
      if (faq) faq.setAttribute("data-open", open ? "false" : "true");
    });
  });
}

function wireProductTabs(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    if (!tabs.length || tabs[0].dataset.ngTabWired) return;
    const panelId = tabs[0].getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;
    const original = panel.innerHTML;
    const storageRow = [...panel.querySelectorAll("dt, th, span, div")].find((el) =>
      /^storage$/i.test((el.textContent || "").trim()),
    );
    const storageVal = storageRow?.nextElementSibling?.textContent?.trim() ||
      "Refrigerate at 2–8°C. Do not freeze.";
    const docsHtml = `
      <h2>Documentation</h2>
      <p>For questions about a specific lot, contact the team with the lot number from the label.</p>`;
    const storageHtml = `
      <h2>Storage &amp; handling</h2>
      <dl style="display:grid;gap:12px">
        <div><dt style="opacity:.65;font-size:12px;letter-spacing:.08em;text-transform:uppercase">Storage</dt>
        <dd style="margin:4px 0 0;font-weight:600">${storageVal}</dd></div>
        <div><dt style="opacity:.65;font-size:12px;letter-spacing:.08em;text-transform:uppercase">Handling</dt>
        <dd style="margin:4px 0 0">Ready-to-use pen. Keep capped, in its case and away from light between uses.</dd></div>
        <div><dt style="opacity:.65;font-size:12px;letter-spacing:.08em;text-transform:uppercase">Use</dt>
        <dd style="margin:4px 0 0">Use under the supervision of a licensed healthcare provider.</dd></div>
      </dl>`;

    tabs.forEach((tab) => {
      tab.dataset.ngTabWired = "1";
      tab.addEventListener("click", (e) => {
        e.preventDefault();
        tabs.forEach((t) => t.setAttribute("aria-selected", "false"));
        tab.setAttribute("aria-selected", "true");
        const label = (tab.textContent || "").toLowerCase();
        if (label.includes("storage")) panel.innerHTML = storageHtml;
        else if (label.includes("documentation")) panel.innerHTML = docsHtml;
        else panel.innerHTML = original;
      });
    });
  });
}

function wireProductGallery(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(".drs-pdp-media").forEach((media) => {
    if (media.dataset.ngGalleryWired) return;
    media.dataset.ngGalleryWired = "1";
    const stage = media.querySelector<HTMLImageElement>("[data-drs-stage-img]");
    const thumbs = [...media.querySelectorAll<HTMLButtonElement>("[data-drs-thumb]")];
    const indexEl = media.querySelector<HTMLElement>("[data-drs-stage-index]");
    if (!stage || !thumbs.length) return;
    let current = Math.max(0, thumbs.findIndex((t) => t.getAttribute("aria-pressed") === "true"));

    const show = (i: number) => {
      current = (i + thumbs.length) % thumbs.length;
      const thumb = thumbs[current];
      const src = thumb.dataset.drsThumb;
      if (!src) return;
      stage.src = src;
      stage.alt = thumb.dataset.alt || stage.alt;
      thumbs.forEach((t) => t.setAttribute("aria-pressed", String(t === thumb)));
      if (indexEl) indexEl.textContent = String(current + 1);
    };

    thumbs.forEach((thumb, i) => thumb.addEventListener("click", () => show(i)));
    media.querySelectorAll<HTMLButtonElement>("[data-drs-stage-step]").forEach((btn) => {
      btn.addEventListener("click", () => show(current + Number(btn.dataset.drsStageStep || 1)));
    });

    let startX = 0;
    let startY = 0;
    stage.parentElement?.addEventListener(
      "touchstart",
      (e) => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      },
      { passive: true },
    );
    stage.parentElement?.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
      },
      { passive: true },
    );
  });
}

const PDP_MAX_QTY = 20;

function wireProductPurchase(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-drs-buy]").forEach((buy) => {
    if (buy.dataset.ngBuyWired) return;
    buy.dataset.ngBuyWired = "1";
    const product = products.find((p) => p.slug === buy.dataset.slug);
    if (!product?.offers.length) return;

    const options = [...buy.querySelectorAll<HTMLButtonElement>("[data-drs-offer]")];
    const qtyEl = buy.querySelector<HTMLElement>("[data-drs-qty]");
    const stepBtns = [...buy.querySelectorAll<HTMLButtonElement>("[data-drs-qty-step]")];
    const addBtn = buy.querySelector<HTMLButtonElement>("[data-drs-add]");
    const orderBtn = buy.querySelector<HTMLButtonElement>("[data-drs-order]");
    const sticky = document.querySelector<HTMLElement>("[data-drs-sticky]");
    const proxy = sticky?.querySelector<HTMLButtonElement>("[data-drs-add-proxy]");
    [addBtn, orderBtn, proxy].forEach((btn) => { if (btn) updateOrderButton(btn, product.slug); });

    const checked = options.find((b) => b.getAttribute("aria-checked") === "true");
    let offer = product.offers.find((o) => o.name === checked?.dataset.drsOffer) ?? product.offers[0];
    let qty = 1;

    const render = () => {
      options.forEach((b) => {
        const on = b.dataset.drsOffer === offer.name;
        b.setAttribute("aria-checked", String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (qtyEl) qtyEl.textContent = String(qty);
      stepBtns.forEach((b) => {
        b.disabled = Number(b.dataset.drsQtyStep) < 0 ? qty <= 1 : qty >= PDP_MAX_QTY;
      });
      const label = options.find((b) => b.dataset.drsOffer === offer.name)?.dataset.label;
      document.querySelectorAll<HTMLElement>("[data-drs-unit-price]").forEach((el) => {
        el.dataset.cad = String(offer.price);
      });
      document.querySelectorAll<HTMLElement>("[data-drs-line-total]").forEach((el) => {
        el.dataset.cad = String(offer.price);
        el.dataset.qty = String(qty);
      });
      applyRegionPrices(document);
      if (label) {
        document.querySelectorAll<HTMLElement>("[data-drs-selected-strength]").forEach((el) => {
          el.textContent = label;
        });
      }
    };

    options.forEach((btn, i) => {
      btn.addEventListener("click", () => {
        offer = product.offers.find((o) => o.name === btn.dataset.drsOffer) ?? offer;
        render();
      });
      btn.addEventListener("keydown", (e) => {
        const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!delta) return;
        e.preventDefault();
        const next = options[(i + delta + options.length) % options.length];
        next.focus();
        next.click();
      });
    });

    stepBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        qty = Math.min(PDP_MAX_QTY, Math.max(1, qty + Number(btn.dataset.drsQtyStep)));
        render();
      });
    });

    const add = () => {
      if (!canOrderProduct(product.slug, currentRegion())) return;
      const cart = readCart();
      const existing = cart.find((i) => i.slug === product.slug && i.strength === offer.name);
      if (existing) existing.qty += qty;
      else cart.push({ slug: product.slug, name: product.name, strength: offer.name, price: offer.price, qty, image: product.image });
      writeCart(cart);
      notifyAddToCart({
        slug: product.slug,
        name: product.name,
        strength: offer.name,
        qty,
        price: offer.price,
      });
      openDialog(
        root.querySelector<HTMLDialogElement>("dialog.mini-cart-module__4Rmnma__panel, dialog[aria-label*='basket' i]"),
      );
    };

    addBtn?.addEventListener("click", add);
    sticky?.querySelector<HTMLButtonElement>("[data-drs-add-proxy]")?.addEventListener("click", add);
    orderBtn?.addEventListener("click", () => {
      if (!canOrderProduct(product.slug, currentRegion())) return;
      const checkoutItem = {
        slug: product.slug,
        name: product.name,
        strength: offer.name,
        price: offer.price,
        qty,
      };
      notifyCheckout([checkoutItem]);
      const message = buildWhatsAppMessage([checkoutItem]);
      window.open(whatsappUrl(message), "_blank", "noopener,noreferrer");
    });

    if (sticky && addBtn && "IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        sticky.dataset.show = String(show);
        sticky.setAttribute("aria-hidden", String(!show));
        sticky.toggleAttribute("inert", !show);
      }).observe(addBtn);
    }

    render();
  });
}

function wireBundleRadios(root: ParentNode) {
  root.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((radio) => {
    if (radio.dataset.ngWired) return;
    const label = radio.closest("label") || radio.parentElement;
    const text = (label?.textContent || radio.getAttribute("aria-label") || "").toLowerCase();
    if (!/bottle|vial|pack|save|free/.test(text)) return;
    radio.dataset.ngWired = "1";
    radio.addEventListener("change", () => {
      const panel =
        radio.closest(".nextgen-buy-panel-module__ZnX3xa__panel") ||
        radio.closest("main") ||
        root;
      const name = radio.name;
      if (name) {
        panel.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(name)}"]`).forEach((r) => {
          r.checked = r === radio;
        });
      }
      // sync qty for multi-bottle packs
      const m = text.match(/(\d+)\s*bottle/);
      if (m) {
        const qtyEl = [...panel.querySelectorAll<HTMLElement>("span, div, input")].find((el) => {
          const t = (el.textContent || "").trim();
          return el.tagName === "INPUT" || (el.children.length === 0 && /^[0-9]+$/.test(t));
        });
        if (qtyEl instanceof HTMLInputElement) qtyEl.value = m[1];
        else if (qtyEl) qtyEl.textContent = m[1];
      }
    });
  });
}

function wireEmailModals(root: ParentNode) {
  root.querySelectorAll<HTMLDialogElement>("dialog").forEach((dialog) => {
    const text = dialog.textContent || "";
    if (!/unlock|15%|email|subscribe|notify/i.test(text)) return;
    // auto-show restock/discount once per session after gate
    if (dialog.dataset.ngPromo) return;
    if (!/unlock 15%/i.test(text)) return;
    dialog.dataset.ngPromo = "1";
    if (sessionStorage.getItem("ngpeptide-promo-seen") === "1") return;
    setTimeout(() => {
      openDialog(dialog);
      sessionStorage.setItem("ngpeptide-promo-seen", "1");
    }, 1800);
  });

  root.querySelectorAll("form").forEach((form) => {
    if (form.dataset.ngWired) return;
    form.dataset.ngWired = "1";
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = form.querySelector<HTMLInputElement>("input[type='email'], input[name*='email' i]");
      if (email && !email.value.includes("@")) {
        email.focus();
        return;
      }
      const dialog = form.closest("dialog");
      closeDialog(dialog);
      alert("Thanks — you’re on the list.");
    });
  });
}

function activateMotions(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-motion]").forEach((el) => {
    el.setAttribute("data-motion", "running");
  });
  root.querySelectorAll<HTMLElement>("[data-motion-active]").forEach((el) => {
    el.setAttribute("data-motion-active", "true");
  });
}

/**
 * Hero videos are preload="none": nothing downloads until the region gate is gone,
 * the video is on screen and the tab is visible, so the gate video and LCP poster
 * never compete with it for bandwidth.
 */
function wireHeroVideos(root: ParentNode): () => void {
  const videos = Array.from(root.querySelectorAll<HTMLVideoElement>(".drs-hero-pen__video"));
  if (!videos.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }

  const html = document.documentElement;
  const visible = new Set<HTMLVideoElement>();
  const gateBlocking = () => !html.dataset.region || html.hasAttribute("data-region-open");

  const sync = () => {
    const canPlay = !gateBlocking() && document.visibilityState === "visible";
    videos.forEach((video) => {
      if (canPlay && visible.has(video)) {
        video.muted = true;
        video.playsInline = true;
        void video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
      }
    });
  };

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) visible.add(video);
        else visible.delete(video);
      });
      sync();
    },
    { rootMargin: "120px 0px" },
  );
  videos.forEach((video) => io.observe(video));

  const mo = new MutationObserver(sync);
  mo.observe(html, { attributes: true, attributeFilter: ["data-region", "data-region-open"] });
  document.addEventListener("visibilitychange", sync);

  return () => {
    io.disconnect();
    mo.disconnect();
    document.removeEventListener("visibilitychange", sync);
    videos.forEach((video) => video.pause());
  };
}

function wireShopCatalog(root: ParentNode) {
  const shop = root.querySelector<HTMLElement>(".drs-shop");
  if (!shop || shop.dataset.ngShopWired) return;
  shop.dataset.ngShopWired = "1";

  const input = shop.querySelector<HTMLInputElement>("#drs-shop-search");
  const clearBtn = shop.querySelector<HTMLButtonElement>("[data-drs-shop-clear]");
  const countEl = shop.querySelector<HTMLElement>("[data-drs-shop-count]");
  const empty = shop.querySelector<HTMLElement>("[data-drs-shop-empty]");
  const reset = shop.querySelector<HTMLButtonElement>("[data-drs-shop-reset]");
  const filters = [...shop.querySelectorAll<HTMLButtonElement>("[data-drs-filter]")];
  const cards = [...shop.querySelectorAll<HTMLElement>("[data-drs-shop-grid] [data-nextgen='product-card']")];
  const groups = [...shop.querySelectorAll<HTMLElement>("[data-drs-shop-group]")];
  if (!cards.length) return;

  let group = "all";
  let query = "";

  const apply = () => {
    const q = query.trim().toLowerCase().replace(/[\s-]/g, "");
    let visible = 0;
    cards.forEach((card) => {
      const cardGroup = card.getAttribute("data-group") || "";
      const cardFamily = card.getAttribute("data-family") || "";
      const hay = [
        card.getAttribute("data-slug") || "",
        card.querySelector(".drs-web-card__name")?.textContent || "",
        card.querySelector(".drs-web-card__desc")?.textContent || "",
        cardGroup,
        cardFamily,
      ]
        .join(" ")
        .toLowerCase()
        .replace(/[\s-]/g, "");
      const groupOk =
        group === "all" || cardFamily === group || cardGroup === group;
      const queryOk = !q || hay.includes(q);
      const show = groupOk && queryOk;
      card.style.display = show ? "" : "none";
      if (show) visible += 1;
    });
    groups.forEach((g) => {
      const n = [...g.querySelectorAll<HTMLElement>("[data-nextgen='product-card']")].filter(
        (c) => c.style.display !== "none",
      ).length;
      g.hidden = n === 0;
      const nEl = g.querySelector<HTMLElement>("[data-drs-shop-group-count]");
      if (nEl) nEl.textContent = `${n} product${n === 1 ? "" : "s"}`;
    });
    if (countEl) {
      countEl.textContent = `${visible} product${visible === 1 ? "" : "s"}`;
    }
    if (empty) empty.hidden = visible !== 0;
    if (clearBtn) clearBtn.hidden = !query;
  };

  input?.addEventListener("input", () => {
    query = input.value;
    apply();
  });
  clearBtn?.addEventListener("click", () => {
    query = "";
    if (input) input.value = "";
    apply();
  });
  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      group = btn.getAttribute("data-drs-filter") || "all";
      filters.forEach((f) =>
        f.setAttribute("aria-pressed", f === btn ? "true" : "false"),
      );
      const url = new URL(window.location.href);
      if (!group || group === "all") url.searchParams.delete("family");
      else url.searchParams.set("family", group);
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
      apply();
    });
  });
  reset?.addEventListener("click", () => {
    query = "";
    group = "all";
    if (input) input.value = "";
    filters.forEach((f) =>
      f.setAttribute(
        "aria-pressed",
        (f.getAttribute("data-drs-filter") || "") === "all" ? "true" : "false",
      ),
    );
    const url = new URL(window.location.href);
    url.searchParams.delete("family");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    apply();
  });

  const initialFamily = new URLSearchParams(window.location.search).get("family");
  if (initialFamily) {
    group = initialFamily;
    filters.forEach((f) =>
      f.setAttribute(
        "aria-pressed",
        (f.getAttribute("data-drs-filter") || "") === initialFamily ? "true" : "false",
      ),
    );
  }
  apply();
  // Filtering shortens the page; without a reset, the old home scroll Y lands on the footer.
  window.scrollTo(0, 0);
}

function wireCatsRail(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-drs-cats-rail]").forEach((rail) => {
    if (rail.dataset.ngCatsWired) return;
    rail.dataset.ngCatsWired = "1";
    const wrap = rail.closest<HTMLElement>(".drs-cats__rail-wrap");
    const dots = [
      ...(wrap?.querySelectorAll<HTMLElement>("[data-drs-cats-dots] .drs-cats__dot") || []),
    ];
    const tiles = [...rail.querySelectorAll<HTMLElement>(".drs-cats__tile")];
    if (!tiles.length) return;

    const sync = () => {
      if (!dots.length) return;
      const railRect = rail.getBoundingClientRect();
      let best = 0;
      let bestScore = Number.POSITIVE_INFINITY;
      tiles.forEach((tile, i) => {
        const r = tile.getBoundingClientRect();
        const score = Math.abs(r.left - railRect.left - 8);
        if (score < bestScore) {
          bestScore = score;
          best = i;
        }
      });
      dots.forEach((d, i) => d.setAttribute("data-active", i === best ? "true" : "false"));
    };

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startLeft = 0;

    rail.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType === "touch") return;
        if (window.matchMedia("(min-width: 981px)").matches) return;
        dragging = true;
        moved = false;
        startX = e.clientX;
        startLeft = rail.scrollLeft;
        rail.classList.add("is-dragging");
        rail.setPointerCapture(e.pointerId);
      },
      { passive: true },
    );
    rail.addEventListener(
      "pointermove",
      (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 4) moved = true;
        rail.scrollLeft = startLeft - dx;
      },
      { passive: true },
    );
    const endDrag = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      rail.classList.remove("is-dragging");
      try {
        rail.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      sync();
    };
    rail.addEventListener("pointerup", endDrag);
    rail.addEventListener("pointercancel", endDrag);
    rail.addEventListener(
      "click",
      (e) => {
        if (!moved) return;
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      },
      true,
    );
    rail.addEventListener("scroll", () => sync(), { passive: true });
    window.addEventListener("resize", () => sync(), { passive: true });
    sync();
  });
}

function wireCardGalleries(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-drs-gallery]").forEach((gallery) => {
    if (gallery.dataset.ngGalleryWired) return;
    gallery.dataset.ngGalleryWired = "1";
    const track = gallery.querySelector<HTMLElement>(".drs-web-card__track");
    const slides = [...gallery.querySelectorAll<HTMLElement>(".drs-web-card__slide")];
    const dots = [...gallery.querySelectorAll<HTMLElement>(".drs-web-card__dot")];
    const prev = gallery.querySelector<HTMLButtonElement>('.drs-web-card__nav[data-dir="prev"]');
    const next = gallery.querySelector<HTMLButtonElement>('.drs-web-card__nav[data-dir="next"]');
    if (!track || slides.length < 2) return;

    const sync = () => {
      const i = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
      const idx = Math.max(0, Math.min(slides.length - 1, i));
      dots.forEach((d, di) => d.setAttribute("data-active", di === idx ? "true" : "false"));
      prev?.setAttribute("aria-disabled", idx <= 0 ? "true" : "false");
      next?.setAttribute("aria-disabled", idx >= slides.length - 1 ? "true" : "false");
    };

    const go = (dir: number) => {
      const i = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
      const nextIdx = Math.max(0, Math.min(slides.length - 1, i + dir));
      track.scrollTo({ left: nextIdx * track.clientWidth, behavior: "smooth" });
    };

    prev?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      go(-1);
    });
    next?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      go(1);
    });
    track.addEventListener("scroll", () => sync(), { passive: true });
    sync();
  });
}

function wireShopFilters(root: ParentNode) {
  const cards = [
    ...root.querySelectorAll<HTMLElement>("[data-nextgen='product-card'][data-family]"),
  ];
  if (!cards.length) return;
  const filters = [
    ...root.querySelectorAll<HTMLElement>(
      "a[href*='family'], a[href*='category'], button[data-family], a[data-family]",
    ),
  ];
  const apply = (family: string | null) => {
    cards.forEach((card) => {
      const fam = card.getAttribute("data-family");
      const show = !family || family === "all" || fam === family;
      card.style.display = show ? "" : "none";
    });
  };
  filters.forEach((el) => {
    if (el.dataset.ngFilterWired) return;
    el.dataset.ngFilterWired = "1";
    el.addEventListener("click", (e) => {
      const href = el.getAttribute("href") || "";
      const family =
        el.getAttribute("data-family") ||
        new URL(href || window.location.href, window.location.origin).searchParams.get(
          "family",
        ) ||
        new URL(href || window.location.href, window.location.origin).searchParams.get(
          "category",
        );
      if (!el.getAttribute("data-family") && !href.includes("family=")) return;
      // Home category cards should navigate to shop with the selected goal.
      if (href.includes("/shop")) return;
      e.preventDefault();
      apply(family);
    });
  });

  const initialFamily = new URLSearchParams(window.location.search).get("family");
  if (initialFamily && !root.querySelector(".drs-shop")) apply(initialFamily);
}

export function NgRuntime({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  // Sync cart badges before paint so the "…" / pending placeholder never flashes.
  useLayoutEffect(() => {
    const root = document.querySelector(".nextgen-root");
    if (!root) return;
    syncCartBadges(root);
    applyRegionPrices(root);
  }, [pathname]);

  useEffect(() => {
    notifyVisit();
    const product = productFromPath(pathname);
    if (product) {
      notifyViewProduct({
        slug: product.slug,
        name: product.name,
        strength: product.offers[0]?.name,
        price: product.offers[0]?.price ?? product.price ?? undefined,
      });
    }

    const root = document.querySelector(".nextgen-root");
    if (!root) return;

    activateMotions(root);
    const unwireHeroVideos = wireHeroVideos(root);
    wireDrawers(root);
    wireStrengthAndQty(root, pathname);
    wireAddToCart(root, pathname);
    wireAccordions(root);
    wireProductTabs(root);
    wireProductGallery(root);
    wireProductPurchase(root);
    wireBundleRadios(root);
    wireEmailModals(root);
    wireShopFilters(root);
    wireShopCatalog(root);
    wireCardGalleries(root);
    wireCatsRail(root);
    syncCartBadges(root);
    renderMiniCart(root);

    const onCart = () => {
      syncCartBadges(root);
      renderMiniCart(root);
    };
    window.addEventListener("drspeptide-cart", onCart);

    const onRegion = () => {
      applyRegionPrices(root);
      renderMiniCart(root);
    };
    window.addEventListener(REGION_EVENT, onRegion);

    const onClick = (event: MouseEvent) => {
      const regionBtn = (event.target as HTMLElement | null)?.closest("[data-drs-region-open]");
      if (regionBtn) {
        event.preventDefault();
        regionBtn.closest("dialog")?.close();
        window.dispatchEvent(new Event(REGION_OPEN_EVENT));
        return;
      }
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href) return;
      if (
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("sms:") ||
        href.startsWith("#") ||
        href.startsWith("javascript:")
      ) {
        return;
      }
      if (anchor.target === "_blank" || event.metaKey || event.ctrlKey) return;
      // let search panel handler manage its links
      if (anchor.hasAttribute("data-ng-search-link")) return;
      event.preventDefault();
      // Drop orphan hashes (e.g. #catalogue). Let Next scroll the destination
      // page — do not scroll the current page on click (that jump feels wrong).
      const path = href.split("#")[0] || href;
      router.push(path);
    };
    document.addEventListener("click", onClick);

    return () => {
      unwireHeroVideos();
      window.removeEventListener("drspeptide-cart", onCart);
      window.removeEventListener(REGION_EVENT, onRegion);
      document.removeEventListener("click", onClick);
    };
  }, [pathname, router]);

  return <>{children}</>;
}
