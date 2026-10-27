"""Remove legacy home sections and turn the shelf marquee into customer reviews."""

import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / "src/content/home.html"

REMOVE_LABELS = [
    "nextgen-product-categories",
    "nextgen-compound-index",
    "nextgen-live-order-lookup",
    "nextgen-ships-from-california",
    "nextgen-certificate-wall",
    "nextgen-inside-every-lot",
]

SHELF_LABEL = "nextgen-shelf-in-motion"
M = "shelf-in-motion-module___6L95G__"

# Sample copy: replace with real customer reviews before launch.
REVIEWS = [
    ("Daniel R.", "Toronto, ON", "Retatrutide",
     "Ordered on WhatsApp in the evening and had the total and shipping confirmed by the next morning. Simple."),
    ("Sarah M.", "Vancouver, BC", "GHK-Cu",
     "Discreet packaging, everything sealed and clearly labelled. Exactly what I ordered."),
    ("Amir K.", "Mississauga, ON", "Retatrutide",
     "I wasn't sure which strength to pick. The team answered patiently before I paid anything."),
    ("Jessica L.", "Calgary, AB", "NAD+",
     "CAD pricing with no surprises. The quote in the chat matched the site to the cent."),
    ("Michael T.", "Ottawa, ON", "MOTS-C",
     "Second order now. Reordering is one message with my basket and it shipped within two days."),
    ("Priya S.", "Montréal, QC", "GLOW",
     "Clear labels, a tidy pen case and tracking sent in the chat. Professional start to finish."),
    ("Kevin B.", "Edmonton, AB", "AOD 9604",
     "No account to create. Built my basket, sent it, confirmed payment in the chat. Done."),
    ("Hannah W.", "Halifax, NS", "CJC (DAC) + Ipamorelin",
     "Quick replies, even on a Saturday. Delivery to Halifax was faster than I expected."),
    ("Omar F.", "Winnipeg, MB", "Tesamorelin",
     "The product page told me exactly what was in the pen. No guesswork when ordering."),
    ("Laura C.", "Victoria, BC", "GLOW",
     "Friendly team and a smooth handoff from the site to WhatsApp. I'd order again."),
]

STAR = (
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="currentColor">'
    '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>'
)


def section_bounds(doc: str, label: str) -> tuple[int, int]:
    start = doc.find(f'data-screen-label="{label}"')
    if start == -1:
        raise LookupError(label)
    start = doc.rfind("<section", 0, start)
    depth = 0
    for tag in re.finditer(r"<(/?)section\b[^>]*>", doc[start:]):
        depth += -1 if tag.group(1) else 1
        if depth == 0:
            return start, start + tag.end()
    raise ValueError(f"unbalanced section {label}")


def initials(name: str) -> str:
    return "".join(part[0] for part in name.replace(".", "").split())[:2].upper()


def review_card(review: tuple[str, str, str, str], hidden: bool) -> str:
    name, city, product, quote = (html.escape(v) for v in review)
    aria = ' aria-hidden="true"' if hidden else ""
    return (
        f'<article class="{M}card drs-review"{aria}>'
        f'<span class="drs-review__stars" role="img" aria-label="Rated 5 out of 5">{STAR * 5}</span>'
        f'<blockquote class="drs-review__quote"><p>{quote}</p></blockquote>'
        f'<span class="drs-review__foot">'
        f'<span class="drs-review__avatar" aria-hidden="true">{initials(review[0])}</span>'
        f'<span class="drs-review__who">'
        f'<span class="{M}cardName">{name}</span>'
        f'<span class="{M}cardMeta">{city} · {product}</span>'
        f"</span></span></article>"
    )


def row(reviews: list, reverse: bool) -> str:
    cls = f"{M}row" + (f" {M}rowReverse" if reverse else "")
    visible = "".join(review_card(r, False) for r in reviews)
    clone = "".join(review_card(r, True) for r in reviews)
    return (
        f'<div class="{cls}"><div class="{M}track">'
        f'<div class="{M}group">{visible}</div>'
        f'<div class="{M}group" aria-hidden="true">{clone}</div>'
        f"</div></div>"
    )


def reviews_section() -> str:
    half = len(REVIEWS) // 2
    return (
        f'<section class="{M}section drs-reviews" data-motion-active="true" '
        f'data-screen-label="drs-customer-reviews" id="reviews" aria-labelledby="drs-reviews-title">'
        f'<div class="{M}head"><div class="{M}headingGroup">'
        f'<p class="drs-reviews__eyebrow">Customer reviews</p>'
        f'<h2 class="{M}title" id="drs-reviews-title">What our customers say</h2>'
        f'</div><span class="{M}hint">Hover to pause</span></div>'
        f'<div class="{M}rows" aria-label="Customer reviews">'
        f"{row(REVIEWS[:half], False)}{row(REVIEWS[half:], True)}"
        f"</div></section>"
    )


def main() -> None:
    doc = HOME.read_text()

    for label in REMOVE_LABELS:
        try:
            start, end = section_bounds(doc, label)
        except LookupError:
            continue
        doc = doc[:start] + doc[end:]

    for label in (SHELF_LABEL, "drs-customer-reviews"):
        try:
            start, end = section_bounds(doc, label)
        except LookupError:
            continue
        doc = doc[:start] + reviews_section() + doc[end:]
        break

    HOME.write_text(doc)


if __name__ == "__main__":
    main()
