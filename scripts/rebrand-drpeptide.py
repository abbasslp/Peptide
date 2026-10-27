#!/usr/bin/env python3
"""Rebrand mirrored NextGen content for Dr Peptide (CAD + Canada contacts)."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"
USD_TO_CAD = 1.38
LOGO = "/assets/logo/dr-peptide.svg"

REPLACEMENTS = [
    ("NextGen Peptides", "Dr Peptide"),
    ("Nextgen Peptides", "Dr Peptide"),
    ("NextGen Peptide", "Dr Peptide"),
    ("Nextgen Peptide", "Dr Peptide"),
    ("NextGen", "Dr Peptide"),
    ("Nextgen", "Dr Peptide"),
    ("NGPeptide", "Dr Peptide"),
    ("partner.ngpeptide.com", "drpep.fit"),
    # Keep product media host as-is (assets still live on the mirrored CDN).
    # Only rewrite human-facing site mentions, not /wp-content image URLs.
    ("cs@ngpeptide.com", "hello@drpep.fit"),
    ("+1 (424) 666-5926", "+1 (416) 278 9419"),
    ("sms:+14246665926", "https://wa.me/14162789419"),
    ("mailto:cs@ngpeptide.com", "mailto:hello@drpep.fit"),
    ("Enter NextGen Peptides", "Enter Dr Peptide"),
    ("Enter Dr Peptide Peptides", "Enter Dr Peptide"),  # after NextGen→Dr Peptide
    ("Research compounds exclusively for in vitro and laboratory work",
     "research compounds for qualified laboratory use in Canada"),
    ("responsive U.S. order support", "responsive Canadian WhatsApp order support"),
    ("U.S. order support", "Canadian WhatsApp order support"),
    ("Buy Peptides Online USA", "Peptides in Canada"),
    ("Research Peptides For Sale", "Peptides in Canada"),
    ("Mon-Sat, 08:00 - 05:00 CST", "Mon–Sat, 9:00 – 18:00 EST"),
    ("SMS Only", "WhatsApp orders"),
    ("Secure checkout", "WhatsApp checkout"),
    ("secure checkout", "WhatsApp checkout"),
]

LOGO_SRC_RE = re.compile(
    r'src="(/assets/logo/[^"]+|[^"]*NG%20Pep[^"]*|[^"]*8@1\.5x[^"]*|[^"]*8_at_1\.5x[^"]*)"'
)
PRICE_RE = re.compile(r"\$(\d{1,5}(?:,\d{3})*(?:\.\d{1,2})?)")
PDF_HREF_RE = re.compile(r'href="(/wp-content/uploads/[^"]+\.pdf)"', re.I)
CART_HREF_RE = re.compile(r'href="/cart"')


def to_cad(amount: float) -> float:
    return round(amount * USD_TO_CAD, 2)


def money(n: float) -> str:
    return f"${n:,.2f}"


def convert_price_match(m: re.Match[str]) -> str:
    raw = m.group(1).replace(",", "")
    try:
        return money(to_cad(float(raw)))
    except ValueError:
        return m.group(0)


def transform_html(text: str) -> str:
    for old, new in REPLACEMENTS:
        text = text.replace(old, new)
    # Collapse accidental "Dr Peptide Peptides"
    text = text.replace("Dr Peptide Peptides", "Dr Peptide")
    text = LOGO_SRC_RE.sub(f'src="{LOGO}"', text)
    text = PRICE_RE.sub(convert_price_match, text)
    text = PDF_HREF_RE.sub(r'href="https://ngpeptide.com\1"', text)
    # Keep cart links; page will exist
    text = CART_HREF_RE.sub('href="/cart"', text)
    # Hotlinked product images already use /assets or ngpeptide — leave /assets alone
    text = text.replace('https://ngpeptide.com/assets/', '/assets/')
    text = text.replace("alt=\"Dr Peptide Peptides\"", 'alt="Dr Peptide"')
    text = text.replace("alt=\"Nextgen Peptides\"", 'alt="Dr Peptide"')
    return text


def transform_catalog(data: list) -> list:
    out = []
    for item in data:
        row = dict(item)
        if isinstance(row.get("price"), (int, float)):
            row["price"] = to_cad(float(row["price"]))
        offers = []
        for o in row.get("offers") or []:
            oo = dict(o)
            if isinstance(oo.get("price"), (int, float)):
                oo["price"] = to_cad(float(oo["price"]))
            oo["currency"] = "CAD"
            if isinstance(oo.get("url"), str):
                oo["url"] = oo["url"].replace("https://www.ngpeptide.com", "").replace(
                    "https://ngpeptide.com", ""
                )
            offers.append(oo)
        row["offers"] = offers
        if isinstance(row.get("description"), str):
            for old, new in REPLACEMENTS:
                row["description"] = row["description"].replace(old, new)
        out.append(row)
    return out


def main() -> None:
    stamp = ROOT / "scripts" / ".rebrand-stamp"
    if stamp.exists():
        print("Already rebranded (scripts/.rebrand-stamp). Remove stamp to force.")
        return

    html_files = list(CONTENT.rglob("*.html"))
    for path in html_files:
        raw = path.read_text(encoding="utf-8", errors="ignore")
        path.write_text(transform_html(raw), encoding="utf-8")
    print(f"Rebranded {len(html_files)} HTML files")

    for rel in ("src/data/catalog.json", "public/catalog.json", "src/data/products.json"):
        path = ROOT / rel
        if not path.is_file():
            continue
        data = json.loads(path.read_text())
        if isinstance(data, list):
            path.write_text(json.dumps(transform_catalog(data), indent=2) + "\n")
            print(f"Updated prices in {rel}")
    stamp.write_text(f"cad_rate={USD_TO_CAD}\n")
    print("Wrote scripts/.rebrand-stamp")
        elif isinstance(data, dict) and "products" in data:
            data["products"] = transform_catalog(data["products"])
            path.write_text(json.dumps(data, indent=2) + "\n")
            print(f"Updated prices in {rel}")
    stamp.write_text(f"cad_rate={USD_TO_CAD}\n")
    print("Wrote scripts/.rebrand-stamp")


if __name__ == "__main__":
    main()
