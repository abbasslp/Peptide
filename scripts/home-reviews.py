"""Remove legacy home sections and sample reviews."""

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
    "nextgen-shelf-in-motion",
    "drs-customer-reviews",
]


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


def main() -> None:
    doc = HOME.read_text()

    for label in REMOVE_LABELS:
        try:
            start, end = section_bounds(doc, label)
        except LookupError:
            continue
        doc = doc[:start] + doc[end:]

    HOME.write_text(doc)


if __name__ == "__main__":
    main()
