#!/usr/bin/env python3
"""Convert ngpeptide.com offline mirror into Next.js content + CSS + catalog JSON."""
from __future__ import annotations

import json
import re
from pathlib import Path

from bs4 import BeautifulSoup, Comment

MIRROR = Path("/Users/abbasslp/Dr Pep/ngpeptide.com")
APP = Path("/Users/abbasslp/Dr Pep/ngpeptide-next")
CONTENT = APP / "src" / "content"
DATA = APP / "src" / "data"
STYLES = APP / "src" / "styles"

CONTENT.mkdir(parents=True, exist_ok=True)
DATA.mkdir(parents=True, exist_ok=True)
STYLES.mkdir(parents=True, exist_ok=True)

SKIP_TAGS = {"script", "noscript"}


def clean_tree(soup: BeautifulSoup) -> None:
    for tag in soup.find_all(SKIP_TAGS):
        tag.decompose()
    for c in soup.find_all(string=lambda t: isinstance(t, Comment)):
        c.extract()
    # Keep [hidden] UI (tabs/accordions/dialogs). Only drop empty RSC payload hosts.
    for tag in list(soup.find_all(attrs={"hidden": True})):
        text = tag.get_text(" ", strip=True)
        if not text and not tag.find(["img", "svg", "input", "button", "a", "dialog"]):
            tag.decompose()
    # DO NOT strip id="_R_*" — those are React useId() hooks on real UI (titles, labels).
    # Drop only empty self-closing RSC marker nodes with no content.
    for tag in list(soup.find_all(id=re.compile(r"^_R_"))):
        if tag.name in {"script", "template"}:
            tag.decompose()
    for tag in soup.find_all("template"):
        # keep dialog templates if they hold UI; drop empty flight templates
        if not tag.get_text(" ", strip=True) and not tag.find(["dialog", "form", "button"]):
            tag.decompose()
    # fix asset URLs: drop dpl query
    for tag in soup.find_all(["img", "source", "link", "a", "use"]):
        for attr in ("src", "href", "srcset", "xlink:href"):
            val = tag.get(attr)
            if not val:
                continue
            if isinstance(val, str) and "dpl=" in val:
                tag[attr] = val.split("?")[0]
            if isinstance(val, str) and val.startswith("https://www.ngpeptide.com"):
                tag[attr] = val.replace("https://www.ngpeptide.com", "")
            if isinstance(val, str) and val.startswith("https://ngpeptide.com"):
                tag[attr] = val.replace("https://ngpeptide.com", "")
    # srcset cleanup
    for tag in soup.find_all(srcset=True):
        parts = []
        for part in tag["srcset"].split(","):
            part = part.strip()
            if not part:
                continue
            bits = part.split()
            url = bits[0].split("?")[0]
            url = url.replace("https://www.ngpeptide.com", "").replace(
                "https://ngpeptide.com", ""
            )
            parts.append(" ".join([url, *bits[1:]]))
        tag["srcset"] = ", ".join(parts)
    # Unpause CSS motion gates so offline port animates without original runtime
    for tag in soup.find_all(attrs={"data-motion": True}):
        tag["data-motion"] = "running"
    for tag in soup.find_all(attrs={"data-motion-active": True}):
        tag["data-motion-active"] = "true"


# Map common mockup filenames / product cues -> local vial renders we do have.
ASSET_FALLBACKS = {
    "glp-3": "/assets/nextgen/products/glp-3.webp",
    "glp3": "/assets/nextgen/products/glp-3.webp",
    "retatrutide": "/assets/nextgen/products/glp-3.webp",
    "trz": "/assets/nextgen/products/trz.webp",
    "tirzepatide": "/assets/nextgen/products/trz.webp",
    "tesamorelin": "/assets/nextgen/products/tesamorelin.webp",
    "tesa": "/assets/nextgen/products/tesamorelin.webp",
    "bpc": "/assets/nextgen/products/bpc-157.webp",
    "bpc-157": "/assets/nextgen/products/bpc-157.webp",
    "bpc-tb": "/assets/nextgen/products/bpc-157.webp",
}


def rewrite_product_images(soup: BeautifulSoup, slug_hint: str | None = None) -> None:
    """Keep mockups offline when present; otherwise point at live host (hotlink) or vial fallback."""
    public = APP / "public"
    for img in soup.find_all(["img", "source"]):
        for attr in ("src", "href"):
            src = img.get(attr)
            if not isinstance(src, str) or not src:
                continue
            # normalize host → relative
            src = src.replace("https://www.ngpeptide.com", "").replace("https://ngpeptide.com", "")
            if src.startswith("/wp-content/"):
                local = public / src.lstrip("/")
                if local.exists() and local.stat().st_size > 1000:
                    img[attr] = src
                else:
                    # Live host still serves many mockups; keep site looking correct while offline mirror fills in
                    img[attr] = f"https://ngpeptide.com{src}"
            else:
                img[attr] = src
        if img.name == "img" and img.get("srcset"):
            del img["srcset"]


def extract_root_html(path: Path, slug_hint: str | None = None) -> str | None:
    raw = path.read_text(errors="ignore")
    soup = BeautifulSoup(raw, "lxml")
    root = soup.select_one(".nextgen-root")
    if not root:
        root = soup.body
    if not root:
        return None
    clean_tree(root)
    rewrite_product_images(root, slug_hint=slug_hint)
    # keep inner of nextgen-root for layout wrapper
    if "nextgen-root" in (root.get("class") or []):
        return "".join(str(c) for c in root.children)
    return str(root)


CSS_PREAMBLE = """/* Fixed cascade order: components must NOT precede base */
@layer theme, base, components, utilities, properties;

/* Offline port: play entrance motions without the original React runtime */
.hero-module__gAG-Ya__motionGate[data-motion=paused] .hero-module__gAG-Ya__eyebrow,
.hero-module__gAG-Ya__motionGate[data-motion=paused] .hero-module__gAG-Ya__lineInk,
.hero-module__gAG-Ya__motionGate[data-motion=paused] .hero-module__gAG-Ya__lede,
.hero-module__gAG-Ya__motionGate[data-motion=paused] .hero-module__gAG-Ya__actions,
.hero-module__gAG-Ya__motionGate[data-motion=paused] .testing-spotlight-module__Suw1kW__spotlight,
[data-motion=paused] .specimen-cluster-module__LWaDXq__seat,
[data-motion=paused] .specimen-cluster-module__LWaDXq__drift {
  animation-play-state: running !important;
}

h1, h2, h3, h4, h5, h6 {
  color: inherit;
}
"""


def build_css() -> None:
    chunks = sorted((MIRROR / "_next/static/immutable/chunks").glob("*.css"))
    parts: list[str] = [CSS_PREAMBLE]
    for p in chunks:
        css = p.read_text(errors="ignore")
        # rewrite font urls ../media/X -> /fonts/X
        css = re.sub(r"url\(\.\./media/([^)]+)\)", r"url(/fonts/\1)", css)
        # rewrite any absolute ngpeptide asset refs
        css = css.replace("https://www.ngpeptide.com", "")
        css = css.replace("https://ngpeptide.com", "")
        parts.append(f"/* === {p.name} === */\n{css}\n")
    css_text = "\n".join(parts)
    out = STYLES / "ngpeptide.css"
    out.write_text(css_text)
    public = APP / "public" / "styles"
    public.mkdir(parents=True, exist_ok=True)
    (public / "ngpeptide.css").write_text(css_text)
    print(f"CSS -> {out} + public ({out.stat().st_size} bytes)")


ROUTE_MAP = {
    "index.html": "home",
    "shop.html": "shop",
    "about.html": "about",
    "contact.html": "contact",
    "faq.html": "faq",
    "coa.html": "coa",
    "partner-program.html": "partner-program",
    "account.html": "account",
}


def extract_pages() -> dict:
    pages = {}
    # top-level
    for file, key in ROUTE_MAP.items():
        src = MIRROR / file
        if not src.exists():
            continue
        html = extract_root_html(src)
        if html:
            dest = CONTENT / f"{key}.html"
            dest.write_text(html)
            pages[key] = f"{key}.html"
            print(f"page {key}: {len(html)} chars")

    # legal
    legal_dir = CONTENT / "legal"
    legal_dir.mkdir(exist_ok=True)
    for src in sorted((MIRROR / "legal").glob("*.html")):
        html = extract_root_html(src)
        if not html:
            continue
        dest = legal_dir / src.name
        dest.write_text(html)
        pages[f"legal/{src.stem}"] = f"legal/{src.name}"
        print(f"page legal/{src.stem}")

    # products (base slug only, skip size variants)
    products_dir = CONTENT / "products"
    products_dir.mkdir(exist_ok=True)
    catalog = []
    for src in sorted((MIRROR / "product").glob("*.html")):
        if "__size_" in src.name or "__" in src.stem:
            continue
        slug = src.stem
        html = extract_root_html(src, slug_hint=slug)
        if not html:
            continue
        (products_dir / f"{slug}.html").write_text(html)

        # parse meta for catalog
        soup = BeautifulSoup((MIRROR / "product" / src.name).read_text(errors="ignore"), "lxml")
        title = (soup.title.string or slug).strip() if soup.title else slug
        title = re.sub(r"\s*\|.*$", "", title)
        h1 = soup.select_one("h1")
        name = h1.get_text(" ", strip=True) if h1 else title
        # primary image from assets if present
        img = None
        for im in soup.select("img"):
            s = im.get("src") or ""
            if "/assets/nextgen/products/" in s:
                img = s.split("?")[0]
                break
        if not img:
            for im in soup.select("img"):
                s = im.get("src") or ""
                if "wp-content" in s or "/assets/" in s:
                    img = s.split("?")[0].replace("https://www.ngpeptide.com", "").replace(
                        "https://ngpeptide.com", ""
                    )
                    break
        # price from first $xx.xx
        text = soup.get_text(" ", strip=True)
        prices = re.findall(r"\$(\d+(?:\.\d{2})?)", text)
        price = float(prices[0]) if prices else None
        catalog.append(
            {
                "slug": slug,
                "name": name,
                "title": title,
                "image": img,
                "price": price,
                "href": f"/product/{slug}",
            }
        )
        pages[f"product/{slug}"] = f"products/{slug}.html"

    DATA.joinpath("products.json").write_text(json.dumps(catalog, indent=2))
    DATA.joinpath("pages.json").write_text(json.dumps(pages, indent=2))
    print(f"products: {len(catalog)}")
    return pages


def extract_homepage_products() -> None:
    """Best-seller cards from home for React shop sections."""
    home = MIRROR / "index.html"
    soup = BeautifulSoup(home.read_text(errors="ignore"), "lxml")
    cards = []
    for a in soup.select('a[href*="/product/"]'):
        href = a.get("href", "")
        m = re.search(r"/product/([a-z0-9-]+)", href)
        if not m:
            continue
        slug = m.group(1)
        name = a.get_text(" ", strip=True)
        if len(name) < 2 or len(name) > 80:
            continue
        cards.append({"slug": slug, "label": name, "href": f"/product/{slug}"})
    # unique by slug
    seen = set()
    uniq = []
    for c in cards:
        if c["slug"] in seen:
            continue
        seen.add(c["slug"])
        uniq.append(c)
    DATA.joinpath("home-links.json").write_text(json.dumps(uniq[:60], indent=2))


if __name__ == "__main__":
    build_css()
    extract_pages()
    extract_homepage_products()
    print("done")
