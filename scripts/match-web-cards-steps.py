#!/usr/bin/env python3
"""Build product cards + WhatsApp steps to match live https://drpep.fit/."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"
CATALOG_PATH = ROOT / "src" / "data" / "catalog.json"
PEN = "/assets/products/pen.webp"

# Same as live/web catalogue copy + gallery flags
WEB_META = {
    "retatrutide": {
        "group": "Single compounds",
        "description": "Available in 30 mg and 40 mg presentations.",
        "generic": True,
        "box": True,
    },
    "aod-9604": {
        "group": "Single compounds",
        "description": "AOD 9604 in a 20 mg presentation.",
        "generic": False,
        "box": True,
    },
    "tesamorelin": {
        "group": "Single compounds",
        "description": "Tesamorelin in a 20 mg presentation.",
        "generic": True,
        "box": False,
    },
    "mots-c": {
        "group": "Single compounds",
        "description": "MOTS-C in a 30 mg presentation.",
        "generic": True,
        "box": False,
    },
    "nad-plus": {
        "group": "Single compounds",
        "description": "NAD+ in a 1000 mg presentation.",
        "generic": True,
        "box": False,
    },
    "cjc-ipamorelin": {
        "group": "Blends",
        "description": "A blend listing CJC (DAC) 10 mg and Ipamorelin 10 mg.",
        "generic": False,
        "box": True,
        "single_label": "CJC (DAC) 10 mg + Ipamorelin 10 mg",
    },
    "glow": {
        "group": "Blends",
        "description": "A three-component blend of BPC-157, GHK-Cu and TB-500.",
        "generic": False,
        "box": True,
        "single_label": "BPC-157 10 mg + GHK-Cu 50 mg + TB-500 10 mg",
    },
    "ghk-cu": {
        "group": "Single compounds",
        "description": "GHK-Cu in a 100 mg presentation.",
        "generic": True,
        "box": True,
    },
}

ORDER_STEPS = [
    ("01", "Explore products", "Browse the collection and choose a strength where options are offered."),
    ("02", "Build your basket", "Add items, adjust quantities or remove anything before you continue."),
    ("03", "Continue on WhatsApp", "Your basket opens as a prefilled message. Review it and tap Send."),
    ("04", "Confirm with the team", "Availability, final total, shipping, taxes and payment are confirmed in the chat."),
]

CHEV_L = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" '
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<path d="m15 18-6-6 6-6"></path></svg>'
)
CHEV_R = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" '
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<path d="m9 18 6-6-6-6"></path></svg>'
)


def money(n: float) -> str:
    return f"CAD {n:,.2f}"


def offer_label(name: str) -> str:
    m = re.fullmatch(r"(\d+)\s*MG", name, re.I)
    if m:
        return f"{m.group(1)} mg"
    return name.replace("MG", " mg").replace("  ", " ")


def display_price(product: dict, selected: dict | None, multi: bool) -> str:
    if selected:
        return money(selected["price"])
    if multi:
        return f"From {money(min(o['price'] for o in product['offers']))}"
    return money(product["offers"][0]["price"])


def gallery(product: dict, meta: dict) -> str:
    slides = [
        (PEN, f"DRS Peptide pen and travel case — {product['name']}"),
    ]
    if meta.get("box") and product.get("image"):
        slides.append((product["image"], product["name"]))

    slides_html = "".join(
        f'<div class="drs-web-card__slide">'
        f'<img alt="{alt}" src="{src}" loading="lazy" decoding="async"/>'
        f"</div>"
        for src, alt in slides
    )

    if len(slides) == 1:
        return f'<div class="drs-web-card__gallery"><div class="drs-web-card__track">{slides_html}</div></div>'

    dots = "".join(
        f'<span class="drs-web-card__dot" data-active="{"true" if i == 0 else "false"}"></span>'
        for i in range(len(slides))
    )
    return f'''<div class="drs-web-card__gallery" data-drs-gallery>
<div class="drs-web-card__track">{slides_html}</div>
<button type="button" class="drs-web-card__nav" data-dir="prev" aria-label="Previous photo" aria-disabled="true">{CHEV_L}</button>
<button type="button" class="drs-web-card__nav" data-dir="next" aria-label="Next photo">{CHEV_R}</button>
<div class="drs-web-card__dots">{dots}</div>
</div>'''


def build_card(product: dict) -> str:
    meta = WEB_META[product["slug"]]
    offers = product["offers"]
    multi = len(offers) > 1
    href = product["href"]
    name = product["name"]
    selected = None if multi else offers[0]
    price_text = display_price(product, selected, multi)
    base_price = selected["price"] if selected else min(o["price"] for o in offers)
    prefix = "From " if multi else ""
    price_attrs = f'data-cad="{base_price:g}" data-price-style="code" data-price-prefix="{prefix}"'

    if multi:
        sizes = "".join(
            f'<button type="button" class="drs-web-card__size" data-nextgen="strength" '
            f'aria-pressed="false" data-offer="{o["name"]}" data-price="{o["price"]}">'
            f'{offer_label(o["name"])}</button>'
            for o in offers
        )
        strength = (
            f'<div class="drs-web-card__strength">'
            f'<p class="drs-web-card__strength-label">Choose strength</p>'
            f'<div class="drs-web-card__sizes" role="group">{sizes}</div></div>'
        )
    else:
        o = offers[0]
        label = meta.get("single_label") or offer_label(o["name"])
        strength = (
            f'<p class="drs-web-card__single">{label}</p>'
            f'<button type="button" class="drs-web-card__size" data-nextgen="strength" '
            f'aria-pressed="true" data-offer="{o["name"]}" data-price="{o["price"]}" hidden>'
            f"{label}</button>"
        )

    note = (
        '<p class="drs-web-card__note">Packaging image for illustration</p>'
        if meta["generic"]
        else ""
    )

    return f'''<article class="drs-web-card" data-nextgen="product-card" data-family="{product.get("family") or ""}" data-slug="{product["slug"]}" data-multi="{str(multi).lower()}">
<a class="drs-web-card__shot" href="{href}" aria-label="Open {name} product page">
{gallery(product, meta)}
</a>
<div class="drs-web-card__body">
<div>
<p class="drs-web-card__group">{meta["group"]}</p>
<h3 class="drs-web-card__name"><a href="{href}">{name}</a></h3>
</div>
{strength}
<p class="drs-web-card__price" data-card-price {price_attrs}>{price_text}</p>
<div class="drs-web-card__actions">
<a class="drs-web-card__details" href="{href}">View details</a>
<button type="button" class="drs-web-card__add" data-nextgen="add-to-cart" aria-label="Add {name} to basket">Add to basket</button>
</div>
<p class="drs-web-card__error" hidden role="alert">Select a strength first.</p>
</div>
</article>'''


def build_steps() -> str:
    items = "".join(
        f'<li class="drs-web-steps__item">'
        f'<p class="drs-web-steps__n">{n}</p>'
        f"<h3>{title}</h3>"
        f"<p>{body}</p>"
        f"</li>"
        for n, title, body in ORDER_STEPS
    )
    return f'''<section class="drs-web-steps" id="dispatch" data-screen-label="drs-whatsapp-steps" aria-labelledby="how-whatsapp-title">
<div class="drs-web-steps__shell">
<div class="drs-web-steps__intro">
<h2 id="how-whatsapp-title">Shopping through WhatsApp</h2>
<p>No account or payment online. Your basket becomes a message you review and send.</p>
</div>
<ol class="drs-web-steps__list">{items}</ol>
<a class="drs-web-steps__faq" href="/faq">Read the FAQ</a>
</div>
</section>'''


def replace_grid(html: str, cards: str) -> str:
    for marker in (
        'class="product-catalogue-module__-GEO3G__grid"',
        'class="drs-web-catalog-grid"',
        'class="product-catalogue-module__-GEO3G__grid drs-web-catalog-grid"',
    ):
        i = html.find(marker)
        if i >= 0:
            break
    else:
        raise SystemExit("catalogue grid not found")
    open_end = html.find(">", i) + 1
    depth = 1
    pos = open_end
    while pos < len(html) and depth:
        next_open = html.find("<div", pos)
        next_close = html.find("</div>", pos)
        if next_close < 0:
            break
        if next_open != -1 and next_open < next_close:
            depth += 1
            pos = next_open + 4
        else:
            depth -= 1
            if depth == 0:
                return html[:open_end] + cards + html[next_close:]
            pos = next_close + 6
    raise SystemExit("failed to close catalogue grid")


def replace_dispatch(html: str, steps: str) -> str:
    m = re.search(r'<section[^>]*id="dispatch"[^>]*>.*?</section>', html, flags=re.S)
    if m:
        return html[: m.start()] + steps + html[m.end() :]
    return html


def main() -> None:
    catalog = json.loads(CATALOG_PATH.read_text())
    for p in catalog:
        meta = WEB_META.get(p["slug"])
        if meta:
            p["description"] = meta["description"]
            p["group"] = meta["group"]
    CATALOG_PATH.write_text(json.dumps(catalog, indent=2) + "\n")
    (ROOT / "public" / "catalog.json").write_text(json.dumps(catalog, indent=2) + "\n")

    cards = "".join(build_card(p) for p in catalog)
    steps = build_steps()

    home = CONTENT / "home.html"
    h = home.read_text()
    h = replace_grid(h, cards)
    h = replace_dispatch(h, steps)
    h = re.sub(r'(id="homepage-catalogue-title">)[^<]+', r"\1All products", h, count=1)
    home.write_text(h)
    print("updated home.html")

    shop = CONTENT / "shop.html"
    s = shop.read_text()
    if "product-catalogue-module__-GEO3G__grid" in s or "drs-web-catalog-grid" in s:
        s = replace_grid(s, cards)
    else:
        section = (
            '<section aria-labelledby="shop-catalogue-title" class="product-catalogue-module__-GEO3G__section" style="padding-block:48px">'
            '<div class="product-catalogue-module__-GEO3G__shell max-w-ng-shell mx-auto">'
            '<header class="product-catalogue-module__-GEO3G__heading">'
            '<h2 id="shop-catalogue-title">All products</h2>'
            '<p style="max-width:36rem;margin:12px auto 0;opacity:.75">Compare listed strengths and prices.</p>'
            "</header>"
            f'<div class="product-catalogue-module__-GEO3G__grid drs-web-catalog-grid">{cards}</div>'
            "</div></section>"
        )
        s = re.sub(r"(<main[^>]*>).*?(</main>)", rf"\1{section}\2", s, count=1, flags=re.S)
    shop.write_text(s)
    print("updated shop.html")
    print("done")


if __name__ == "__main__":
    main()
