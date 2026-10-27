#!/usr/bin/env python3
"""Canada / South Africa support for the mirrored HTML (idempotent).

- Header pill (flag + currency) and a "Shipping to … · Change" link in the mobile menu.
- data-cad / data-price-style / data-price-prefix on product-card prices so NgRuntime
  can render them in CAD or ZAR.
- Country-neutral copy (Canada & South Africa).
"""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"

TOOLS_OPEN = '<div class="nextgen-header-module__TnC32G__tools">'
PILL = (
    '<button type="button" class="drs-region-pill" data-drs-region-open '
    'aria-label="Change country">'
    '<img class="drs-region-pill__flag drs-region-pill__flag--ca" src="/media/flags/ca.svg" alt="" width="20" height="14"/>'
    '<img class="drs-region-pill__flag drs-region-pill__flag--za" src="/media/flags/za.svg" alt="" width="20" height="14"/>'
    "<span data-currency-code>CAD</span></button>"
)

MENU_FOOT_OPEN = '<div class="nextgen-mobile-menu-module__IkMwlW__foot">'
MENU_REGION = (
    '<button type="button" class="drs-region-menu" data-drs-region-open>'
    'Shipping to <span data-region-country>Canada</span> · <span class="drs-region-menu__change">Change</span>'
    "</button>"
)

FOOTER_BLURB_OLD = "Peptide pens with CAD pricing, WhatsApp checkout, and Canadian order support."
FOOTER_BLURB_NEW = (
    "Peptide pens with local pricing, WhatsApp checkout, and order support in Canada and South Africa."
)

COPY = [
    # home
    ("Peptides in Canada</span>", "Peptides in Canada &amp; South Africa</span>"),
    (
        "overall well-being — priced in CAD. Build your basket",
        "overall well-being — priced in your local currency. Build your basket",
    ),
    ("the final total in CAD, shipping and payment", "the final total, shipping and payment"),
    (
        "CAD pricing with no surprises. The quote in the chat matched the site to the cent.",
        "Clear pricing with no surprises. The quote in the chat matched the site to the cent.",
    ),
    (
        "with strengths, CAD prices and product details in one place.",
        "with strengths, prices and product details in one place.",
    ),
    (
        "Every pen and strength shows its price in CAD, so you know the cost before you open WhatsApp.",
        "Every pen and strength shows its price in your currency (CAD or ZAR), so you know the cost before you open WhatsApp.",
    ),
    (
        "then travel with FedEx and usually arrive within 2 business days anywhere in Canada.",
        "then usually arrive within 2 business days anywhere in Canada with FedEx. For South Africa, the courier and delivery estimate are confirmed in your WhatsApp chat.",
    ),
    # shop
    (
        "Eight peptide pens across four goals, priced in CAD.",
        "Eight peptide pens across four goals, priced in your local currency.",
    ),
    # about
    ("<dt>CAD</dt><dd>Canadian pricing</dd>", "<dt>2</dt><dd>Countries served</dd>"),
    ("Compare strengths and CAD pricing, then continue on WhatsApp.", "Compare strengths and prices, then continue on WhatsApp."),
    (
        "priced in CAD and ordered through WhatsApp.",
        "priced in CAD or ZAR and ordered through WhatsApp.",
    ),
    # faq
    ("Are prices in Canadian dollars?", "Which currency are prices in?"),
    (
        "Yes. All prices are in CAD. Shipping and any applicable taxes are confirmed in the chat before you pay.",
        "Prices are shown in Canadian dollars (CAD) for Canada and South African rand (ZAR) for South Africa, "
        "based on the country you choose when you arrive. You can change it anytime from the top of the page. "
        "Shipping and any applicable taxes are confirmed in the chat before you pay.",
    ),
    ("Do you ship outside Canada?", "Which countries do you ship to?"),
    ("No. We currently ship within Canada only.", "We currently ship within Canada and South Africa."),
    (
        "how they travel within Canada, and what can change",
        "how they travel to you, and what can change",
    ),
    (
        "Orders ship within Canada with FedEx and usually arrive within 2 business days of dispatch.",
        "In Canada, orders ship with FedEx and usually arrive within 2 business days of dispatch. "
        "For South Africa, the courier and delivery estimate are confirmed in your WhatsApp chat.",
    ),
    # legal
    (
        "All orders within Canada are shipped with FedEx and usually arrive within 2 business days of dispatch.",
        "We ship to Canada and South Africa. Orders within Canada are shipped with FedEx and usually arrive "
        "within 2 business days of dispatch; for South Africa, the courier and delivery estimate are confirmed "
        "in your WhatsApp chat.",
    ),
    ("We do not ship outside Canada.", "We do not currently ship outside Canada and South Africa."),
    ("may process data outside Canada,", "may process data outside your country,"),
    ("applicable Canadian privacy law.", "applicable privacy laws in Canada and South Africa."),
    # product pages (until regenerated)
    ("<strong>Canada-wide delivery</strong>", "<strong>Delivery in Canada &amp; South Africa</strong>"),
    (
        "Within Canada only. Orders are packed to stay cool in transit, and tracking is sent in your WhatsApp chat.",
        "We deliver in Canada and South Africa. Orders are packed to stay cool in transit, and tracking is sent in your WhatsApp chat.",
    ),
]

CARD_PRICE = re.compile(
    r'<p class="drs-web-card__price" data-card-price>(From )?CAD ([0-9,]+(?:\.[0-9]+)?)</p>'
)


def card_price(m: re.Match) -> str:
    prefix = m.group(1) or ""
    amount = float(m.group(2).replace(",", ""))
    return (
        f'<p class="drs-web-card__price" data-card-price data-cad="{amount:g}" '
        f'data-price-style="code" data-price-prefix="{prefix}">{m.group(0)[m.group(0).index(">") + 1:-4]}</p>'
    )


def patch(text: str) -> str:
    if TOOLS_OPEN in text and "drs-region-pill" not in text:
        text = text.replace(TOOLS_OPEN, TOOLS_OPEN + PILL, 1)
    if MENU_FOOT_OPEN in text and "drs-region-menu" not in text:
        text = text.replace(MENU_FOOT_OPEN, MENU_FOOT_OPEN + MENU_REGION, 1)
    text = text.replace(FOOTER_BLURB_OLD, FOOTER_BLURB_NEW)
    for old, new in COPY:
        text = text.replace(old, new)
    text = CARD_PRICE.sub(card_price, text)
    return text


def main() -> None:
    changed = 0
    for path in sorted(CONTENT.rglob("*.html")):
        before = path.read_text(encoding="utf-8")
        after = patch(before)
        if after != before:
            path.write_text(after, encoding="utf-8")
            changed += 1
            print(f"patched {path.relative_to(ROOT)}")
    print(f"{changed} file(s) changed")


if __name__ == "__main__":
    main()
