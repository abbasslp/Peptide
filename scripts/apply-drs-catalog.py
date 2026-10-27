#!/usr/bin/env python3
"""Apply DRS Peptide CAD brochure catalog + brand to ngpeptide-next mirrored content."""

from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"
DATA = ROOT / "src" / "data"
PUBLIC = ROOT / "public"

# Canada brochure (CAD) — Tesamorelin price aligned with existing web catalog (320).
PRODUCTS = [
    {
        "slug": "retatrutide",
        "name": "Retatrutide",
        "family": "weight",
        "group": "Weight Management",
        "description": "Appetite control, weight management, fat burning and metabolism support. Medical supervision required.",
        "image": "/assets/products/retatrutide.webp",
        "benefits": [
            "Appetite Control & Weight Management",
            "Fat Burning & Metabolism Support",
            "Improved Insulin Sensitivity",
            "Support for Fatty Liver Health",
        ],
        "offers": [
            {"name": "30MG", "price": 340.0},
            {"name": "40MG", "price": 390.0},
        ],
    },
    {
        "slug": "aod-9604",
        "name": "AOD 9604",
        "family": "weight",
        "group": "Weight Management",
        "description": "Supports fat burning, especially abdominal and love-handle fat. Ideal for cutting phases.",
        "image": "/assets/products/aod-9604.webp",
        "benefits": [
            "Supports Fat Burning, Especially Abdominal & Love-Handle Fat",
            "Ideal for Cutting Phases in Professional Athletes with Body Fat Below 15%",
        ],
        "offers": [{"name": "20MG", "price": 320.0}],
    },
    {
        "slug": "tesamorelin",
        "name": "Tesamorelin",
        "family": "weight",
        "group": "Weight Management",
        "description": "Supports visceral fat reduction, growth hormone release, recovery and sleep quality.",
        "image": "/assets/products/tesamorelin.webp",
        "benefits": [
            "Supports Fat Burning, Especially Visceral Fat Reduction",
            "Supports Growth Hormone Release",
            "Improves Recovery",
            "Improves Sleep Quality",
        ],
        "offers": [{"name": "20MG", "price": 320.0}],
    },
    {
        "slug": "mots-c",
        "name": "MOTS-C",
        "family": "performance",
        "group": "Performance & Longevity",
        "description": "Supports energy, metabolism, insulin sensitivity, endurance and fat burning.",
        "image": "/assets/products/pen.webp",
        "benefits": [
            "Increased Energy",
            "Improved Metabolism & Insulin Sensitivity",
            "Enhanced Endurance",
            "Supports Fat Burning",
        ],
        "offers": [{"name": "30MG", "price": 290.0}],
    },
    {
        "slug": "nad-plus",
        "name": "NAD+",
        "family": "performance",
        "group": "Performance & Longevity",
        "description": "Cellular rejuvenation and energy — supports cell recovery, healthy aging and vitality.",
        "image": "/assets/products/pen.webp",
        "benefits": [
            "Supports Cellular Energy Production",
            "Supports Cell Recovery & Function",
            "Supports Healthy Aging Processes",
            "Promotes Vitality & Rejuvenation",
        ],
        "offers": [{"name": "1000MG", "price": 310.0}],
    },
    {
        "slug": "cjc-ipamorelin",
        "name": "CJC (DAC) + Ipamorelin",
        "family": "recovery",
        "group": "Advanced Recovery & Regeneration",
        "description": "Blend of CJC-1296 (DAC) 10 mg and Ipamorelin 10 mg for recovery, sleep and lean muscle support.",
        "image": "/assets/products/cjc-ipamorelin.webp",
        "benefits": [
            "Supports Growth Hormone Release",
            "Improved Recovery",
            "Improved Sleep Quality",
            "Supports Cutting & Lean Muscle Growth",
        ],
        "offers": [
            {
                "name": "CJC 10MG + IPA 10MG",
                "price": 310.0,
                "label": "CJC (DAC) 10MG + Ipamorelin 10MG",
            }
        ],
    },
    {
        "slug": "glow",
        "name": "GLOW",
        "family": "recovery",
        "group": "Advanced Recovery & Regeneration",
        "description": "BPC-157 10 mg + GHK-Cu 50 mg + TB-500 10 mg for tissue repair, skin, hair and recovery.",
        "image": "/assets/products/glow.webp",
        "benefits": [
            "Tissue Repair & Regeneration",
            "Supports Muscle, Tendon & Ligament Repair",
            "Supports Healthy Skin & Hair",
            "Supports Recovery & Regeneration",
        ],
        "offers": [
            {
                "name": "BPC 10 + GHK 50 + TB 10",
                "price": 310.0,
                "label": "BPC-157 10MG + GHK-Cu 50MG + TB-500 10MG",
            }
        ],
    },
    {
        "slug": "ghk-cu",
        "name": "GHK-Cu",
        "family": "skin",
        "group": "Skin & Aesthetic Support",
        "description": "Supports collagen and elastin production, skin rejuvenation, inflammation and tissue repair.",
        "image": "/assets/products/ghk-cu.webp",
        "benefits": [
            "Supports Collagen & Elastin Production",
            "Promotes Skin Rejuvenation",
            "Helps Reduce Inflammation",
            "Supports Tissue Repair & Regeneration",
        ],
        "offers": [{"name": "100MG", "price": 280.0}],
    },
]

BRAND = "DRS Peptide"
TAGLINE = "Precision Peptide Science"
HERO_TITLE = "Discover the DRS Peptide collection."
HERO_COPY = (
    "Advanced peptide formulations for recovery, performance, weight management "
    "and overall well-being — priced in CAD. Build your basket and continue on WhatsApp."
)

EYE_SVG = (
    '<svg aria-hidden="true" class="lucide lucide-eye" fill="none" height="18" '
    'stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" '
    'viewbox="0 0 24 24" width="18" xmlns="http://www.w3.org/2000/svg">'
    '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 '
    '10.75 10.75 0 0 1-19.876 0"></path><circle cx="12" cy="12" r="3"></circle></svg>'
)
BAG_SVG = (
    '<svg aria-hidden="true" class="lucide lucide-shopping-bag product-card-module__zKeMrW__actionIcon" '
    'fill="none" height="24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" '
    'stroke-width="2" viewbox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg">'
    '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>'
    '<path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>'
)
X_SVG = (
    '<svg aria-hidden="true" class="lucide lucide-x" fill="none" height="20" stroke="currentColor" '
    'stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewbox="0 0 24 24" width="20" '
    'xmlns="http://www.w3.org/2000/svg"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>'
)
CHECK_SVG = (
    '<svg aria-hidden="true" class="lucide lucide-check" fill="none" height="12" stroke="currentColor" '
    'stroke-linecap="round" stroke-linejoin="round" stroke-width="3" viewbox="0 0 24 24" width="12" '
    'xmlns="http://www.w3.org/2000/svg"><path d="M20 6 9 17l-5-5"></path></svg>'
)


def money(n: float) -> str:
    return f"${n:.2f}"


def offer_label(o: dict) -> str:
    return o.get("label") or o["name"]


def size_buttons(product: dict, selected: str) -> str:
    parts = []
    for o in product["offers"]:
        name = o["name"]
        selected_cls = (
            " product-card-module__zKeMrW__sizeSelected" if name == selected else ""
        )
        pressed = "true" if name == selected else "false"
        title = offer_label(o)
        parts.append(
            f'<button aria-pressed="{pressed}" class="product-card-module__zKeMrW__size{selected_cls}" '
            f'title="{title}" type="button">{name}</button>'
        )
    return "".join(parts)


def strength_options(product: dict, selected: str) -> str:
    parts = []
    for o in product["offers"]:
        name = o["name"]
        active = name == selected
        cls = (
            "nextgen-buy-panel-module__ZnX3xa__optionActive"
            if active
            else "nextgen-buy-panel-module__ZnX3xa__option"
        )
        pressed = "true" if active else "false"
        parts.append(
            f'<button aria-pressed="{pressed}" class="{cls}" data-nextgen="strength" type="button">'
            f"<strong>{name}</strong><span>{money(o['price'])}</span></button>"
        )
    return "".join(parts)


def build_card(product: dict, qid: int) -> str:
    first = product["offers"][0]
    selected = first["name"]
    price = first["price"]
    slug = product["slug"]
    name = product["name"]
    href = f"/product/{slug}"
    img = product["image"]
    family = product["family"]
    blurb = product["description"]

    sizes = size_buttons(product, selected)
    options = strength_options(product, selected)

    return f'''<article class="product-card-module__zKeMrW__card" data-family="{family}" data-nextgen="product-card"><a aria-label="{name} {selected} — open product page" class="product-card-module__zKeMrW__shot" data-art="scene" data-family="{family}" data-presentation="pen" href="{href}"><span class="product-card-module__zKeMrW__art"><img alt="{name}" data-nimg="fill" decoding="async" loading="lazy" src="{img}" style="position:absolute;height:100%;width:100%;left:0;top:0;right:0;bottom:0;color:transparent;object-fit:contain"/></span></a><div class="product-card-module__zKeMrW__body"><h3 class="product-card-module__zKeMrW__name"><a href="{href}">{name}</a></h3><div aria-label="Choose a strength for {name}" class="product-card-module__zKeMrW__sizes" role="group">{sizes}</div><div class="product-card-module__zKeMrW__purchaseRow"><div class="product-card-module__zKeMrW__priceBlock"><span class="product-card-module__zKeMrW__price">{money(price)}</span></div><button aria-busy="false" aria-controls="quick-view-{qid}" aria-expanded="false" aria-label="Quick view {name}" class="product-card-module__zKeMrW__view" title="Quick view {name}" type="button">{EYE_SVG}</button><button aria-busy="false" aria-label="Add {name} {selected} to cart" class="product-card-module__zKeMrW__add" type="button">{BAG_SVG}<span>Add to cart</span></button></div><dialog aria-labelledby="quick-view-title-{qid}" class="product-card-module__zKeMrW__quickViewDialog" id="quick-view-{qid}"><header class="product-card-module__zKeMrW__quickViewHeader"><span>Quick view</span><button aria-label="Close quick view" class="product-card-module__zKeMrW__quickViewClose" type="button">{X_SVG}</button></header><div class="product-card-module__zKeMrW__quickViewGrid"><div class="product-card-module__zKeMrW__quickViewMedia" data-art="scene"><img alt="{name}" data-nimg="fill" decoding="async" loading="lazy" src="{img}" style="position:absolute;height:100%;width:100%;left:0;top:0;right:0;bottom:0;color:transparent;object-fit:contain"/></div><div class="product-card-module__zKeMrW__quickViewContent"><div class="product-card-module__zKeMrW__quickViewHeading"><span>{product["group"]}</span><h4 id="quick-view-title-{qid}">{name}</h4><p>{blurb}</p></div><div class="product-card-module__zKeMrW__quickViewBadges"><span>{CHECK_SVG}CAD pricing</span><span>{CHECK_SVG}WhatsApp checkout</span><span>{CHECK_SVG}Medical supervision advised</span></div><div class="nextgen-buy-panel-module__ZnX3xa__panel" data-compact="" data-nextgen="buy-panel"><div class="nextgen-buy-panel-module__ZnX3xa__controlGroup"><div class="nextgen-buy-panel-module__ZnX3xa__controlHeading"><span>Choose strength</span><small>{money(price)}</small></div><div aria-label="Choose strength" class="nextgen-buy-panel-module__ZnX3xa__optionGrid" role="group">{options}</div></div><div class="nextgen-buy-panel-module__ZnX3xa__totalRow"><div class="nextgen-buy-panel-module__ZnX3xa__quantity"><button aria-label="Decrease quantity" disabled="" type="button">−</button><span aria-label="Quantity">1</span><button aria-label="Increase quantity" type="button">+</button></div><div class="nextgen-buy-panel-module__ZnX3xa__total"><strong>{money(price)}</strong></div></div><div class="nextgen-buy-panel-module__ZnX3xa__actions"><button data-nextgen="add-to-cart" type="button">Add to cart</button><button type="button">Buy now</button></div><p aria-live="polite" class="nextgen-buy-panel-module__ZnX3xa__note" role="status"></p></div></div></div></dialog></div></article>'''


def write_catalog() -> None:
    catalog = []
    products_meta = []
    for p in PRODUCTS:
        offers = [
            {
                "name": o["name"],
                "price": o["price"],
                "currency": "CAD",
                "url": f"/product/{p['slug']}"
                + (f"?size={o['name']}" if len(p["offers"]) > 1 else ""),
            }
            for o in p["offers"]
        ]
        catalog.append(
            {
                "slug": p["slug"],
                "name": p["name"],
                "description": p["description"],
                "family": p["family"],
                "image": p["image"],
                "href": f"/product/{p['slug']}",
                "offers": offers,
                "price": p["offers"][0]["price"],
            }
        )
        products_meta.append(
            {
                "slug": p["slug"],
                "name": p["name"],
                "title": f"{p['name']} | {BRAND}",
                "image": p["image"],
                "price": p["offers"][0]["price"],
                "href": f"/product/{p['slug']}",
                "offers": [
                    {"name": o["name"], "price": o["price"]} for o in p["offers"]
                ],
            }
        )

    (DATA / "catalog.json").write_text(json.dumps(catalog, indent=2) + "\n")
    (DATA / "products.json").write_text(json.dumps(products_meta, indent=2) + "\n")
    (PUBLIC / "catalog.json").write_text(json.dumps(catalog, indent=2) + "\n")
    print(f"wrote catalog ({len(catalog)} products)")


def replace_home_grid(html: str) -> str:
    cards = "".join(build_card(p, 900 + i) for i, p in enumerate(PRODUCTS))
    pattern = (
        r'(<div class="product-catalogue-module__-GEO3G__grid">)'
        r".*?"
        r"(</div>\s*(?:<div class=\"product-catalogue-module__-GEO3G__|/footer|</section>))"
    )

    def repl(m: re.Match) -> str:
        return m.group(1) + cards + m.group(2)

    new, n = re.subn(pattern, repl, html, count=1, flags=re.S)
    if n != 1:
        # fallback: between grid open and next sibling closing before section end
        start = html.find('class="product-catalogue-module__-GEO3G__grid"')
        if start < 0:
            raise SystemExit("catalogue grid not found")
        open_end = html.find(">", start) + 1
        # find matching close of this div: first </div> that closes the grid —
        # use article count: from open_end find last </article> before </section>
        sec_end = html.find("</section>", open_end)
        chunk = html[open_end:sec_end]
        last_art = chunk.rfind("</article>")
        if last_art < 0:
            raise SystemExit("no articles in catalogue")
        close_at = open_end + last_art + len("</article>")
        # skip whitespace
        while close_at < len(html) and html[close_at] in " \n\t":
            close_at += 1
        new = html[:open_end] + cards + html[close_at:]
        print("used fallback grid replace")
    else:
        print("replaced home catalogue grid via regex")
    return new


def brand_replace(text: str) -> str:
    reps = [
        ("Dr Peptide", BRAND),
        ("Dr peptide", BRAND),
        ("dr peptide", "drs peptide"),
        ("Enter Dr Peptide", f"Enter {BRAND}"),
        ("Enter NextGen", f"Enter {BRAND}"),
        ("NextGen", BRAND),
        ("NG Peptide", BRAND),
        ("Research use only", "Precision peptide science"),
        ("Research Use Only", "Precision Peptide Science"),
        ("Purity &gt; 99% · Research Use Only", f"{TAGLINE}"),
        ("Purity > 99% · Research Use Only", TAGLINE),
        (
            "Dr Peptide supplies research compounds exclusively for in vitro and laboratory work. Confirm both statements to continue.",
            f"{BRAND} supplies advanced peptide formulations. Confirm both statements to continue.",
        ),
        (
            "I am a qualified researcher purchasing for in vitro or laboratory research only — not for human or veterinary use.",
            "I understand dosages require medical supervision and products are for personal use as advised by a qualified clinician.",
        ),
        (
            "By proceeding, you affirm the statements above are true. Products are not for human or veterinary use and are not intended for diagnostic procedures.",
            "By proceeding, you affirm the statements above are true. Always follow medical advice for dosing and use.",
        ),
        ("Not a researcher?", "Prefer not to continue?"),
        ("Preparing your lab", "Preparing your catalogue"),
        ("Research compounds supported by clear records, WhatsApp checkout, and responsive Canadian WhatsApp order support.",
         "Peptide pens with CAD pricing, WhatsApp checkout, and Canadian order support."),
        ("Products are for in-vitro laboratory research only.",
         "Information is for general guidance. Medical supervision is advised."),
        ("Discover the Dr Peptide collection.", HERO_TITLE),
        ("Discover the DRS Peptide collection.", HERO_TITLE),
        (
            "Retatrutide, Tesamorelin, GHK-Cu and more, priced in CAD. Build your basket and continue on WhatsApp.",
            HERO_COPY,
        ),
        ("Best sellers", "Product catalogue"),
        ("Browse all compounds", "Browse the catalogue"),
        ("Search the catalogue", "Search products"),
        ("Compound or catalogue reference", "Product name"),
        ("Open research cart", "Open cart"),
        ("Research cart", "Your basket"),
        ("Research compound", "Peptide product"),
        ("Research family", "Category"),
        ("Live stock status", "Availability"),
        ("for your next order.", "before you order."),
        ("Move straight to the catalogue format your research requires.",
         "Browse formats and strengths available in the DRS Peptide catalogue."),
        ("Find the right format", "Find the right product"),
        ("Compare available strengths, current pricing, and live stock status across the catalogue before you add to cart.",
         "Compare strengths and CAD pricing across the catalogue before you add to cart."),
        ("Out of California, into your bench", "From our catalogue to your door"),
        ("The peptide index,", "The DRS catalogue,"),
        ("made measurable.", "made clear."),
        ("Compound records", "Product records"),
        ("catalogue linked", "products linked"),
    ]
    for a, b in reps:
        text = text.replace(a, b)
    return text


def patch_home_copy(html: str) -> str:
    html = brand_replace(html)
    # force hero strings if still old
    html = re.sub(
        r"(Discover the )[^<]*(collection\.)",
        HERO_TITLE,
        html,
        count=1,
    )
    return html


def build_product_page(product: dict, template: str) -> str:
    """Clone a mirrored product page and rewrite key fields."""
    first = product["offers"][0]
    html = template
    # strip other product cards in related if any — keep structure
    html = brand_replace(html)

    # Replace primary H1 (second h1 is product name usually)
    h1s = list(re.finditer(r"<h1([^>]*)>(.*?)</h1>", html))
    if len(h1s) >= 2:
        m = h1s[1]
        html = html[: m.start()] + f"<h1{m.group(1)}>{product['name']}</h1>" + html[m.end() :]
    elif h1s:
        # only gate title — insert after is hard; skip
        pass

    # Replace first main product price displays near buy panel — broad
    # Set title in any obvious product name anchors
    html = re.sub(
        r'(<h1[^>]*>)Tesamorelin(</h1>)',
        rf"\g<1>{product['name']}\g<2>",
        html,
        count=1,
    )

    # Image sources for product hero — replace first few product images
    html = re.sub(
        r'src="https://ngpeptide\.com/wp-content/uploads/[^"]+"',
        f'src="{product["image"]}"',
        html,
        count=6,
    )
    html = re.sub(
        r'src="/assets/nextgen/products/[^"]+"',
        f'src="{product["image"]}"',
        html,
        count=6,
    )

    # Strength options in buy panel: rebuild first option grid
    options = strength_options(product, first["name"])
    html = re.sub(
        r'(<div aria-label="Choose strength" class="nextgen-buy-panel-module__ZnX3xa__optionGrid"[^>]*>)'
        r".*?"
        r"(</div>)",
        rf"\1{options}\2",
        html,
        count=1,
        flags=re.S,
    )

    # Price small + totals near first buy panel
    html = re.sub(
        r'(nextgen-buy-panel-module__ZnX3xa__controlHeading"><span>Choose strength</span><small>)[^<]+',
        rf"\g<1>{money(first['price'])}",
        html,
        count=1,
    )
    html = re.sub(
        r'(nextgen-buy-panel-module__ZnX3xa__total"><strong>)[^<]+',
        rf"\g<1>{money(first['price'])}",
        html,
        count=1,
    )

    # Description paragraph under product if present
    html = re.sub(
        r"(product record and purchase options\.)",
        product["description"],
        html,
        count=2,
    )

    return html


def generate_product_pages() -> None:
    products_dir = CONTENT / "products"
    # Prefer an existing page as visual template
    template_path = products_dir / "tesamorelin.html"
    if not template_path.exists():
        template_path = next(products_dir.glob("*.html"))
    template = template_path.read_text()

    keep = {p["slug"] for p in PRODUCTS}
    for old in products_dir.glob("*.html"):
        if old.stem not in keep:
            old.unlink()

    for p in PRODUCTS:
        page = build_product_page(p, template)
        # Ensure product name appears as page heading
        if f">{p['name']}</h1>" not in page and "<h1" in page:
            page = re.sub(
                r"(<h1[^>]*>)([^<]+)(</h1>)",
                rf"\g<1>{p['name']}\g<3>",
                page,
                count=1,
            )
        (products_dir / f"{p['slug']}.html").write_text(page)
        print("product page", p["slug"])


def rebuild_shop() -> None:
    """Replace empty shop body with catalogue grid of DRS products."""
    shop_path = CONTENT / "shop.html"
    home = (CONTENT / "home.html").read_text()
    # pull shell: gate + header from shop or home
    shop = shop_path.read_text() if shop_path.exists() else home

    cards = "".join(build_card(p, 800 + i) for i, p in enumerate(PRODUCTS))
    section = f'''<section aria-labelledby="shop-catalogue-title" class="product-catalogue-module__-GEO3G__section" data-screen-label="drs-shop-catalogue" style="padding-block:48px"><div class="product-catalogue-module__-GEO3G__shell max-w-ng-shell mx-auto"><header class="product-catalogue-module__-GEO3G__heading"><h2 id="shop-catalogue-title">Product catalogue</h2><p style="max-width:40rem;margin:12px auto 0;opacity:.75">Weight management, energy, recovery and skin — CAD pricing. Build your basket and continue on WhatsApp.</p></header><div class="product-catalogue-module__-GEO3G__grid">{cards}</div></div></section>'''

    # Insert before footer if possible
    if 'id="nextgen-main"' in shop:
        # replace main inner after loader
        shop = re.sub(
            r'(<main[^>]*>).*?(</main>)',
            rf"\1{section}\2",
            shop,
            count=1,
            flags=re.S,
        )
    else:
        shop = section

    shop = brand_replace(shop)
    shop_path.write_text(shop)
    print("rebuilt shop.html")


def update_logo_svg() -> None:
    """Refresh logo SVGs from repo-root drspeptidelogo.svg when present."""
    import re
    from pathlib import Path as P

    candidates = [
        ROOT.parent / "drspeptidelogo.svg",
        PUBLIC / "assets" / "logo" / "drspeptidelogo.svg",
    ]
    source = next((c for c in candidates if c.exists()), None)
    if not source:
        print("skip logo svg (no drspeptidelogo.svg)")
        return

    raw = source.read_text()
    raw = re.sub(r"<\?xml[^?]*\?>\s*", "", raw)
    raw = raw.replace(
        '<svg id="Layer_1" data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1773.8 256.56">',
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1773.8 256.56" role="img" aria-label="DRS Peptide" fill="COLOR">',
        1,
    )

    def make(color: str) -> str:
        html = raw.replace('fill="COLOR"', f'fill="{color}"')

        def fix_tag(m: re.Match[str]) -> str:
            tag = re.sub(r'\sfill="[^"]*"', "", m.group(0))
            if tag.endswith("/>"):
                return tag[:-2] + f' fill="{color}"/>'
            if tag.endswith(">"):
                return tag[:-1] + f' fill="{color}">'
            return tag

        return re.sub(r"<(path|polygon)\b[^>]*/?>", fix_tag, html)

    logo_dir = PUBLIC / "assets" / "logo"
    logo_dir.mkdir(parents=True, exist_ok=True)
    black = make("#0B0B0B")
    white = make("#FFFFFF")
    (logo_dir / "drs-logo.svg").write_text(black)
    (logo_dir / "drs-logo-white.svg").write_text(white)
    (logo_dir / "dr-peptide.svg").write_text(black)
    (logo_dir / "drs-peptide.svg").write_text(black)
    print("updated logo svgs from", source.name)


def update_site_ts() -> None:
    path = ROOT / "src" / "lib" / "site.ts"
    text = path.read_text()
    text = re.sub(
        r'export const SITE_NAME = "[^"]+";',
        f'export const SITE_NAME = "{BRAND}";',
        text,
    )
    path.write_text(text)
    print("updated site.ts")


def brand_all_content() -> None:
    for path in CONTENT.rglob("*.html"):
        if path.name.endswith(".html"):
            raw = path.read_text()
            new = brand_replace(raw)
            if new != raw:
                path.write_text(new)
                print("branded", path.relative_to(CONTENT))


def main() -> None:
    write_catalog()
    update_logo_svg()
    update_site_ts()

    home_path = CONTENT / "home.html"
    home = home_path.read_text()
    home = replace_home_grid(home)
    home = patch_home_copy(home)
    # catalogue heading
    home = home.replace(">Best sellers<", ">Product catalogue<")
    home_path.write_text(home)
    print("updated home.html")

    generate_product_pages()
    rebuild_shop()
    brand_all_content()  # catch remaining pages

    # NgRuntime enter label
    runtime = ROOT / "src" / "components" / "NgRuntime.tsx"
    rt = runtime.read_text()
    rt2 = rt.replace("enter dr peptide", "enter drs peptide")
    rt2 = rt2.replace('CART_KEY = "drpeptide-cart-v1"', 'CART_KEY = "drspeptide-cart-v1"')
    # keep listening to old cart event name too? just update
    rt2 = rt2.replace("drpeptide-cart", "drspeptide-cart")
    if rt2 != rt:
        runtime.write_text(rt2)
        print("updated NgRuntime")

    layout = ROOT / "src" / "app" / "layout.tsx"
    lay = layout.read_text()
    lay = lay.replace("Peptides in Canada", f"{TAGLINE} · Canada")
    lay = lay.replace("Discover the Dr Peptide collection", f"Discover the {BRAND} collection")
    lay = lay.replace("Discover the DRS Peptide collection", f"Discover the {BRAND} collection")
    layout.write_text(lay)

    print("done")


if __name__ == "__main__":
    main()
