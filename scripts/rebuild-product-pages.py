#!/usr/bin/env python3
"""Rebuild PDP HTML from DRS Peptide brochure data — no NextGen leftovers."""

from __future__ import annotations

import html
import json
import re
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"
PRODUCTS_DIR = CONTENT / "products"
CATALOG = json.loads((ROOT / "src" / "data" / "catalog.json").read_text())

# Brochure CAD details
DETAILS = {
    "retatrutide": {
        "group": "Weight Management",
        "family": "weight",
        "summary": "Appetite control, weight management, fat burning and metabolism support.",
        "benefits": [
            "Appetite Control & Weight Management",
            "Fat Burning & Metabolism Support",
            "Improved Insulin Sensitivity",
            "Support for Fatty Liver Health",
            "Cholesterol & Triglyceride Support",
            "Helps Reduce Inflammation",
        ],
        "dosage": [
            "Medical supervision required.",
            "RETA 30MG: 10 clicks of the pen = 1 mg",
            "RETA 40MG: 10 clicks of the pen = 1.33 mg",
        ],
        "notice": "Do not use or adjust dosage without medical supervision.",
    },
    "aod-9604": {
        "group": "Weight Management",
        "family": "weight",
        "summary": "Supports fat burning, especially abdominal and love-handle fat.",
        "benefits": [
            "Supports Fat Burning, Especially Abdominal & Love-Handle Fat",
            "Ideal for Cutting Phases in Professional Athletes with Body Fat Below 15%",
        ],
        "dosage": ["10 clicks of the pen = 0.7 mg"],
        "notice": "Information is for general guidance. Medical supervision is advised.",
    },
    "tesamorelin": {
        "group": "Weight Management",
        "family": "weight",
        "summary": "Supports visceral fat reduction, growth hormone release, recovery and sleep quality.",
        "benefits": [
            "Supports Fat Burning, Especially Visceral Fat Reduction",
            "Supports Growth Hormone Release",
            "Improves Recovery",
            "Improves Sleep Quality",
        ],
        "dosage": ["15 clicks of the pen = 1 mg"],
        "notice": "Information is for general guidance. Medical supervision is advised.",
    },
    "mots-c": {
        "group": "Performance & Longevity",
        "family": "performance",
        "summary": "Supports energy, metabolism, insulin sensitivity, endurance and fat burning.",
        "benefits": [
            "Increased Energy",
            "Improved Metabolism & Insulin Sensitivity",
            "Enhanced Endurance",
            "Supports Fat Burning",
        ],
        "dosage": ["10 clicks of the pen = 1 mg"],
        "notice": "Information is for general guidance. Medical supervision is advised.",
    },
    "nad-plus": {
        "group": "Performance & Longevity",
        "family": "performance",
        "summary": "Cellular rejuvenation and energy — supports cell recovery, healthy aging and vitality.",
        "benefits": [
            "Supports Cellular Energy Production",
            "Supports Cell Recovery & Function",
            "Supports Healthy Aging Processes",
            "Promotes Vitality & Rejuvenation",
        ],
        "dosage": ["15 clicks of the pen = 50 mg"],
        "notice": "Information is for general guidance. Medical supervision is advised.",
    },
    "cjc-ipamorelin": {
        "group": "Advanced Recovery & Regeneration",
        "family": "recovery",
        "summary": "CJC-1296 (DAC) 10 mg + Ipamorelin 10 mg for recovery, sleep and lean muscle support.",
        "benefits": [
            "Supports Growth Hormone Release",
            "Improved Recovery",
            "Improved Sleep Quality",
            "Supports Cutting & Lean Muscle Growth",
            "Supports Lean Muscle Development",
        ],
        "dosage": ["9 clicks of the pen = 300 mcg CJC + 300 mcg IPA"],
        "notice": "Information is for general guidance. Medical supervision is advised.",
    },
    "glow": {
        "group": "Advanced Recovery & Regeneration",
        "family": "recovery",
        "summary": "BPC-157 10 mg + GHK-Cu 50 mg + TB-500 10 mg for tissue repair, skin, hair and recovery.",
        "benefits": [
            "Tissue Repair & Regeneration",
            "Supports Muscle, Tendon & Ligament Repair",
            "Supports Healthy Skin & Hair",
            "Supports Recovery & Regeneration",
        ],
        "dosage": ["Regular dosage: 10 pen clicks, 5 days per week"],
        "notice": "Do not use or adjust dosage without medical supervision.",
    },
    "ghk-cu": {
        "group": "Skin & Aesthetic Support",
        "family": "skin",
        "summary": "Supports collagen and elastin production, skin rejuvenation and tissue repair.",
        "benefits": [
            "Supports Collagen & Elastin Production",
            "Promotes Skin Rejuvenation",
            "Helps Reduce Inflammation",
            "Supports Tissue Repair & Regeneration",
        ],
        "dosage": ["6 clicks of the pen = 2 mg"],
        "notice": "Information is for general guidance. Medical supervision is advised.",
    },
}

INTRO = {
    "retatrutide": "Appetite control, weight management, fat burning and metabolism support. Medical supervision required.",
    "aod-9604": "Supports fat burning, especially abdominal and love-handle fat. Ideal for cutting phases.",
    "tesamorelin": "Supports visceral fat reduction, growth hormone release, recovery and sleep quality.",
    "mots-c": "Supports energy, metabolism, insulin sensitivity, endurance and fat burning.",
    "nad-plus": "Cellular rejuvenation and energy — supports cell recovery, healthy aging and vitality.",
    "cjc-ipamorelin": "Blend of CJC-1296 (DAC) 10 mg and Ipamorelin 10 mg for recovery, sleep and lean muscle support.",
    "glow": "BPC-157 10 mg + GHK-Cu 50 mg + TB-500 10 mg for tissue repair, skin, hair and recovery.",
    "ghk-cu": "Supports collagen and elastin production, skin rejuvenation, inflammation and tissue repair.",
}

COMPOSITION = {
    "glow": ["BPC-157 10 mg", "GHK-Cu 50 mg", "TB-500 10 mg"],
    "cjc-ipamorelin": ["CJC-1296 (DAC) 10 mg", "Ipamorelin 10 mg"],
}

RELATED = {
    "retatrutide": ["aod-9604", "tesamorelin", "mots-c", "nad-plus"],
    "aod-9604": ["retatrutide", "tesamorelin", "mots-c", "nad-plus"],
    "tesamorelin": ["retatrutide", "aod-9604", "mots-c", "nad-plus"],
    "mots-c": ["nad-plus", "cjc-ipamorelin", "retatrutide", "aod-9604"],
    "nad-plus": ["mots-c", "cjc-ipamorelin", "retatrutide", "aod-9604"],
    "cjc-ipamorelin": ["mots-c", "nad-plus", "retatrutide", "aod-9604"],
    "glow": ["ghk-cu", "retatrutide", "aod-9604", "tesamorelin"],
    "ghk-cu": ["glow", "retatrutide", "aod-9604", "tesamorelin"],
}

WHATSAPP = "14162789419"


def icon(paths: str, size: int = 18, stroke: float = 1.8) -> str:
    return (
        f'<svg aria-hidden="true" fill="none" height="{size}" stroke="currentColor" stroke-linecap="round" '
        f'stroke-linejoin="round" stroke-width="{stroke}" viewBox="0 0 24 24" width="{size}" '
        f'xmlns="http://www.w3.org/2000/svg">{paths}</svg>'
    )


ICON_CHECK = '<path d="M20 6 9 17l-5-5"></path>'
ICON_MINUS = '<path d="M5 12h14"></path>'
ICON_PLUS = '<path d="M5 12h14"></path><path d="M12 5v14"></path>'
ICON_LEFT = '<path d="m15 18-6-6 6-6"></path>'
ICON_RIGHT = '<path d="m9 18 6-6-6-6"></path>'
ICON_ARROW = '<path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path>'
ICON_SHIELD = (
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1'
    'c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>'
    '<path d="m9 12 2 2 4-4"></path>'
)
ICON_SNOW = (
    '<path d="M2 12h20"></path><path d="M12 2v20"></path><path d="m20 16-4-4 4-4"></path>'
    '<path d="m4 8 4 4-4 4"></path><path d="m16 4-4 4-4-4"></path><path d="m8 20 4-4 4 4"></path>'
)
ICON_CHAT = '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>'
ICON_TRUCK = (
    '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"></path><path d="M15 18H9"></path>'
    '<path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"></path>'
    '<circle cx="17" cy="18" r="2"></circle><circle cx="7" cy="18" r="2"></circle>'
)
WA_LOGO = (
    '<svg aria-hidden="true" height="18" viewBox="0 0 24 24" width="18" xmlns="http://www.w3.org/2000/svg">'
    '<path fill="currentColor" d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16'
    '-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52'
    '.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37'
    '-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12'
    '.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31'
    'l-.34-.2-3.57.93.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.98 6.67 2.77'
    'a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.44 9.43m8.03-17.47A11.3 11.3 0 0 0 12.05.7C5.79.7.7 5.79.7 12.04'
    'c0 2 .52 3.95 1.52 5.67L.6 23.3l5.72-1.5a11.3 11.3 0 0 0 5.72 1.46h.01c6.25 0 11.34-5.09 11.34-11.34 0-3.03-1.18-5.88-3.32-8.02"/>'
    "</svg>"
)


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def money(n: float) -> str:
    return f"${n:.2f}"


def cad_attr(n: float) -> str:
    """Base CAD price; NgRuntime rewrites the text into the visitor's currency."""
    return f'data-cad="{n:g}"'


def strength_label(name: str) -> str:
    return re.sub(r"(\d)\s*MG\b", r"\1 mg", name, flags=re.I)


KIT_PHOTOS = [
    ("/assets/products/kit/kit-closed.webp", "pen beside its closed travel case"),
    ("/assets/products/kit/kit-on-case.webp", "pen resting on the closed case"),
    ("/assets/products/kit/kit-open.webp", "open case with pen and needles"),
    ("/assets/products/kit/kit-components.webp", "case, needles and pen laid out"),
]


def gallery_photos(product: dict) -> list[tuple[str, str]]:
    name = product["name"]
    photos = [(src, f"DRS Peptide {name} — {desc}") for src, desc in KIT_PHOTOS]
    label = product.get("labelImage")
    if label:
        photos.append((label, f"{name} case label with storage instructions"))
    return photos


def thumb_src(src: str) -> str:
    return src.replace(".webp", "-600.webp") if "/kit/" in src else src


def gallery_html(product: dict) -> str:
    photos = gallery_photos(product)
    main_src, main_alt = photos[0]
    total = len(photos)
    thumbs = "".join(
        f'<button type="button" class="drs-pdp-thumb" data-drs-thumb="{src}" data-alt="{esc(alt)}" '
        f'aria-label="Show photo {i} of {total}" aria-pressed="{str(i == 1).lower()}">'
        f'<img alt="" loading="lazy" decoding="async" src="{thumb_src(src)}"/></button>'
        for i, (src, alt) in enumerate(photos, 1)
    )
    return f'''<div class="drs-pdp-media">
        <div class="drs-pdp-stage">
          <img alt="{esc(main_alt)}" data-drs-stage-img decoding="async" fetchpriority="high" loading="eager" src="{main_src}"/>
          <button type="button" class="drs-pdp-stage__nav" data-drs-stage-step="-1" aria-label="Previous photo">{icon(ICON_LEFT, 20, 2)}</button>
          <button type="button" class="drs-pdp-stage__nav" data-drs-stage-step="1" aria-label="Next photo">{icon(ICON_RIGHT, 20, 2)}</button>
          <span class="drs-pdp-stage__count" aria-hidden="true"><span data-drs-stage-index>1</span> / {total}</span>
        </div>
        <div class="drs-pdp-thumbs" role="group" aria-label="{esc(product["name"])} photos">{thumbs}</div>
      </div>'''


def strength_field(product: dict) -> str:
    offers = product["offers"]
    first = offers[0]
    if product["slug"] in COMPOSITION:
        return ""
    if len(offers) == 1:
        return f'''<div class="drs-buy__field">
            <div class="drs-buy__label"><span>Strength</span></div>
            <div class="drs-buy__single"><strong>{esc(strength_label(first["name"]))}</strong><span>Ready-to-use pen</span></div>
          </div>'''
    options = "".join(
        f'<button type="button" role="radio" class="drs-buy__option" data-drs-offer="{esc(o["name"])}" '
        f'data-label="{esc(strength_label(o["name"]))}" data-price="{o["price"]:g}" '
        f'aria-checked="{str(i == 0).lower()}" tabindex="{0 if i == 0 else -1}">'
        f'<strong>{esc(strength_label(o["name"]))}</strong><span {cad_attr(o["price"])}>{money(o["price"])}</span></button>'
        for i, o in enumerate(offers)
    )
    return f'''<div class="drs-buy__field">
            <div class="drs-buy__label" id="drs-strength-label"><span>Strength</span><span class="drs-buy__chosen" data-drs-selected-strength>{esc(strength_label(first["name"]))}</span></div>
            <div class="drs-buy__options" role="radiogroup" aria-labelledby="drs-strength-label" style="--drs-cols:{len(offers)}">{options}</div>
          </div>'''


def composition_html(slug: str) -> str:
    parts = COMPOSITION.get(slug)
    if not parts:
        return ""
    items = "".join(f"<li>{esc(p)}</li>" for p in parts)
    return f'<div class="drs-pdp-composition"><span>In each pen</span><ul>{items}</ul></div>'


def related_card(p: dict) -> str:
    first = p["offers"][0]
    from_label = '<span class="drs-pdp-related-card__from">From</span>' if len(p["offers"]) > 1 else ""
    if p["slug"] in COMPOSITION:
        meta = f'{len(COMPOSITION[p["slug"]])}-peptide blend'
    else:
        meta = " · ".join(esc(strength_label(o["name"])) for o in p["offers"])
    return (
        f'<a class="drs-pdp-related-card" href="{p["href"]}">'
        f'<div class="drs-pdp-related-card__media"><img alt="" loading="lazy" decoding="async" src="{p["image"]}"/></div>'
        f'<div class="drs-pdp-related-card__body">'
        f'<span class="drs-pdp-related-card__group">{esc(DETAILS[p["slug"]]["group"])}</span>'
        f"<h3>{esc(p['name'])}</h3>"
        f'<p class="drs-pdp-related-card__meta">{meta}</p>'
        f'<p class="drs-pdp-related-card__price">{from_label}<span {cad_attr(first["price"])}>{money(first["price"])}</span> <small data-currency-code>CAD</small></p>'
        f"</div></a>"
    )


def faq_html(product: dict) -> str:
    name = esc(product["name"])
    items = [
        (
            "How do I order?",
            f"Add {name} to your basket and tap <strong>Checkout on WhatsApp</strong>. Your basket opens as a "
            "prefilled message, and our team confirms availability, the final total including shipping and taxes, "
            "and payment in the chat. No account needed.",
        ),
        (
            "How should I store the pen?",
            "Keep it in the fridge at 2–8 °C and don’t freeze it. Between uses, keep the pen capped, in its case "
            "and away from light. Refrigerate it as soon as your package arrives.",
        ),
        (
            "Do I need medical supervision?",
            "Yes. Whether this product suits you, and at what dose, should be decided with a licensed healthcare "
            "provider. The dosage notes on this page are general guidance, not medical advice.",
        ),
        (
            "Where do you ship?",
            "We deliver in Canada and South Africa. Orders are packed to stay cool in transit, and tracking is "
            'sent in your WhatsApp chat. See the <a href="/faq#shipping">shipping FAQ</a> for timing.',
        ),
    ]
    rows = "".join(
        f'<details class="drs-pdp-faq__item"><summary><span>{q}</span>'
        f'<span class="drs-pdp-faq__icon" aria-hidden="true">{icon(ICON_PLUS, 16, 2)}</span></summary>'
        f"<p>{a}</p></details>"
        for q, a in items
    )
    return rows


def build_main(product: dict) -> str:
    slug = product["slug"]
    meta = DETAILS[slug]
    name = esc(product["name"])
    first = product["offers"][0]
    price = first["price"]
    benefits = "".join(f"<li>{icon(ICON_CHECK, 16, 2.4)}<span>{esc(b)}</span></li>" for b in meta["benefits"])
    dosage_rows = "".join(f"<li>{esc(d)}</li>" for d in meta["dosage"])
    by_slug = {p["slug"]: p for p in CATALOG}
    related_html = "".join(related_card(by_slug[s]) for s in RELATED[slug])
    sticky_strength = (
        ""
        if slug in COMPOSITION
        else f'<span data-drs-selected-strength>{esc(strength_label(first["name"]))}</span> · '
    )
    ask = f"https://wa.me/{WHATSAPP}?text=" + urllib.parse.quote(
        f"Hi DRS Peptide, I have a question about {product['name']}."
    )

    return f'''<main data-page-ground="product" id="nextgen-main" class="product-page-module__s_TXDW__page drs-pdp">
<section class="drs-pdp-hero" data-screen-label="drs-pdp-hero">
  <div class="product-page-module__s_TXDW__shell">
    <nav class="drs-pdp-crumb" aria-label="Breadcrumb">
      <a href="/shop">Shop</a>
      <span aria-hidden="true">/</span>
      <a href="/shop?family={meta["family"]}">{esc(meta["group"])}</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{name}</span>
    </nav>
    <div class="drs-pdp-grid">
      {gallery_html(product)}
      <div class="drs-pdp-info" id="purchase">
        <a class="drs-pdp-eyebrow" href="/shop?family={meta["family"]}">{esc(meta["group"])}</a>
        <h1 class="drs-pdp-title">{name}</h1>
        <p class="drs-pdp-summary">{esc(meta["summary"])}</p>
        {composition_html(slug)}
        <div class="drs-buy" data-drs-buy data-slug="{slug}">
          <div class="drs-buy__price">
            <strong data-drs-unit-price {cad_attr(price)}>{money(price)}</strong><span class="drs-buy__currency" data-currency-code>CAD</span>
            <span class="drs-buy__stock"><span aria-hidden="true"></span>Available</span>
          </div>
          {strength_field(product)}
          <div class="drs-buy__qtyrow">
            <span class="drs-buy__label" id="drs-qty-label">Quantity</span>
            <div class="drs-buy__qty" role="group" aria-labelledby="drs-qty-label">
              <button type="button" data-drs-qty-step="-1" aria-label="Decrease quantity" disabled>{icon(ICON_MINUS, 16, 2.2)}</button>
              <output data-drs-qty aria-live="polite">1</output>
              <button type="button" data-drs-qty-step="1" aria-label="Increase quantity">{icon(ICON_PLUS, 16, 2.2)}</button>
            </div>
          </div>
          <div class="drs-buy__actions">
            <button type="button" class="drs-buy__add" data-drs-add><span>Add to basket</span><span class="drs-buy__total" data-drs-line-total {cad_attr(price)}>{money(price)}</span></button>
            <button type="button" class="drs-buy__order" data-drs-order>{WA_LOGO}<span>Order now on WhatsApp</span></button>
          </div>
          <p class="drs-buy__note">Shipping, taxes and payment are confirmed with you in the WhatsApp chat.</p>
        </div>
        <ul class="drs-pdp-assure">
          <li>{icon(ICON_SNOW)}<span><strong>Ships cool, keep refrigerated</strong>Store at 2–8 °C. Do not freeze.</span></li>
          <li>{icon(ICON_TRUCK)}<span><strong>Delivery in Canada &amp; South Africa</strong>Tracking sent in your WhatsApp chat.</span></li>
          <li>{icon(ICON_SHIELD)}<span><strong>Use under medical supervision</strong>Dosing set with a licensed provider.</span></li>
        </ul>
        <a class="drs-pdp-ask" href="{ask}" target="_blank" rel="noopener noreferrer">{icon(ICON_CHAT, 16)}<span>Have a question? Ask us on WhatsApp</span></a>
      </div>
    </div>
  </div>
</section>

<section class="drs-pdp-details" aria-labelledby="product-details-title">
  <div class="product-page-module__s_TXDW__shell">
    <header class="drs-pdp-section-head">
      <span class="drs-pdp-kicker">Product details</span>
      <h2 id="product-details-title">About {name}</h2>
      <p>{esc(INTRO[slug])}</p>
    </header>
    <div class="drs-pdp-cards">
      <article class="drs-pdp-card drs-pdp-card--benefits">
        <h3>Key benefits</h3>
        <ul class="drs-pdp-benefits">{benefits}</ul>
      </article>
      <article class="drs-pdp-card">
        <h3>Dosage guidance</h3>
        <ol class="drs-pdp-dose">{dosage_rows}</ol>
        <p class="drs-pdp-card__note">{esc(meta["notice"])}</p>
      </article>
      <article class="drs-pdp-card">
        <h3>Storage &amp; handling</h3>
        <dl class="drs-pdp-specs">
          <div><dt>Storage</dt><dd>Refrigerate at 2–8 °C. Do not freeze.</dd></div>
          <div><dt>Between uses</dt><dd>Keep capped, in its case and away from light.</dd></div>
          <div><dt>Before use</dt><dd>Check the label and expiry. The solution should be clear.</dd></div>
        </dl>
      </article>
    </div>
    <div class="drs-pdp-kit">
      <div class="drs-pdp-kit__media"><img alt="DRS Peptide travel case, pen needles and pen laid out" loading="lazy" decoding="async" src="/assets/products/kit/kit-components.webp"/></div>
      <div class="drs-pdp-kit__copy">
        <span class="drs-pdp-kicker">In the case</span>
        <h2>Everything you need, in one travel case</h2>
        <ul>
          <li>{icon(ICON_CHECK, 16, 2.4)}<span><strong>{name} pen</strong>Ready to use, with a click dial for measured doses.</span></li>
          <li>{icon(ICON_CHECK, 16, 2.4)}<span><strong>Pen needles</strong>Single-use needles that screw onto the pen.</span></li>
          <li>{icon(ICON_CHECK, 16, 2.4)}<span><strong>Hard travel case</strong>Keeps the pen protected and out of the light.</span></li>
        </ul>
      </div>
    </div>
  </div>
</section>

<section class="drs-pdp-faq" aria-labelledby="pdp-faq-title">
  <div class="product-page-module__s_TXDW__shell drs-pdp-faq__grid">
    <header class="drs-pdp-section-head">
      <span class="drs-pdp-kicker">Good to know</span>
      <h2 id="pdp-faq-title">Ordering questions</h2>
      <p>More answers on the <a href="/faq">FAQ page</a>.</p>
    </header>
    <div class="drs-pdp-faq__list">{faq_html(product)}</div>
  </div>
</section>

<section class="drs-pdp-related" aria-labelledby="related-title">
  <div class="product-page-module__s_TXDW__shell">
    <header class="drs-pdp-related__head">
      <div>
        <span class="drs-pdp-kicker">Keep browsing</span>
        <h2 id="related-title">You may also like</h2>
      </div>
      <a class="drs-pdp-related__all" href="/shop">View all products{icon(ICON_ARROW, 16)}</a>
    </header>
    <div class="drs-pdp-related__grid">{related_html}</div>
  </div>
</section>

<div class="drs-pdp-sticky" data-drs-sticky aria-hidden="true" inert>
  <div class="drs-pdp-sticky__info">
    <strong>{name}</strong>
    <span>{sticky_strength}<span data-drs-line-total {cad_attr(price)}>{money(price)}</span></span>
  </div>
  <button type="button" data-drs-add-proxy>Add to basket</button>
</div>
</main>'''


def extract_shell(html_text: str) -> tuple[str, str]:
    main_start = html_text.find("<main")
    main_end = html_text.find("</main>")
    if main_start < 0 or main_end < 0:
        raise SystemExit("shell template missing <main>")
    return html_text[:main_start], html_text[main_end + len("</main>"):]


def main() -> None:
    by_slug = {p["slug"]: p for p in CATALOG}
    for slug in DETAILS:
        path = PRODUCTS_DIR / f"{slug}.html"
        prefix, suffix = extract_shell(path.read_text())
        main_html = build_main(by_slug[slug])
        for bad in ["GLP-3", "TRZ", "KLOW Blend", "Hospira", "Epithalon", "5-Amino"]:
            if bad in main_html:
                raise SystemExit(f"leftover {bad} in {slug} main")
        path.write_text(prefix + main_html + suffix)
        print("rebuilt", slug)


if __name__ == "__main__":
    main()
