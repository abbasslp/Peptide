"""Remove COA, Partner Program, and View certificates across mirrored pages."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"

A_TAG = re.compile(
    r'<a\b[^>]*href="/(?:coa|partner-program)(?:/[^"]*)?"[^>]*>.*?</a>',
    re.I | re.S,
)

HOME_COA_DETAILS = re.compile(
    r'<details\b[^>]*>[^<]*?(?:What does a COA tell me|COA library)[\s\S]*?</details>',
    re.I,
)

FAQ_COA_DETAILS = re.compile(
    r'<details\b[^>]*(?:id="(?:find-coa|what-coa|coa)[^"]*"|[^>]*)>[\s\S]*?'
    r'(?:Certificate of Analysis|What does a COA tell me|find the Certificate)[\s\S]*?</details>',
    re.I,
)


def strip_anchor_links(doc: str) -> str:
    return A_TAG.sub("", doc)


def remove_details_containing(doc: str, needles: list[str]) -> str:
    out = []
    i = 0
    while True:
        start = doc.find("<details", i)
        if start < 0:
            out.append(doc[i:])
            break
        end = doc.find("</details>", start)
        if end < 0:
            out.append(doc[i:])
            break
        end += len("</details>")
        block = doc[start:end]
        if any(n in block for n in needles):
            out.append(doc[i:start])
        else:
            out.append(doc[i:end])
        i = end
    return "".join(out)


def remove_section_by_label(doc: str, label: str) -> str:
    marker = f'data-screen-label="{label}"'
    idx = doc.find(marker)
    if idx < 0:
        return doc
    start = doc.rfind("<section", 0, idx)
    if start < 0:
        return doc
    depth = 0
    for m in re.finditer(r"<(/?)section\b[^>]*>", doc[start:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return doc[:start] + doc[start + m.end() :]
    return doc


def remove_toc_li(doc: str, href: str) -> str:
    return re.sub(
        rf'<li\b[^>]*>\s*<a\b[^>]*href="{re.escape(href)}"[^>]*>[\s\S]*?</li>',
        "",
        doc,
        flags=re.I,
    )


def patch_home(doc: str) -> str:
    doc = remove_details_containing(
        doc,
        ["What does a COA tell me", "COA library, filed by lot"],
    )
    doc = doc.replace(
        "Compare available strengths, review product details, and check available certificates before ordering.",
        "Compare available strengths and review product details before ordering.",
    )
    # renumber remaining home FAQ rows 01..n
    n = 0

    def renum(m: re.Match[str]) -> str:
        nonlocal n
        n += 1
        return f'{m.group(1)}{n:02d}{m.group(2)}'

    doc = re.sub(
        r'(common-questions-module__lgdHPW__index[^>]*>)(\d{2})(</span>)',
        renum,
        doc,
    )
    # also the visible number spans in summary
    return doc


def patch_about(doc: str) -> str:
    # Remove View certificates primary; promote shop button to primary if needed
    doc = re.sub(
        r'<a class="about-page-module__gJHRhq__primaryButton" href="/coa">[\s\S]*?</a>',
        "",
        doc,
    )
    doc = doc.replace(
        'class="about-page-module__gJHRhq__secondaryButton" href="/shop"',
        'class="about-page-module__gJHRhq__primaryButton" href="/shop"',
    )
    return doc


def patch_faq(doc: str) -> str:
    doc = remove_section_by_label(doc, "faq-partner")
    doc = remove_toc_li(doc, "#partner")
    doc = remove_details_containing(
        doc,
        [
            "Where can I find the Certificate of Analysis?",
            "What does a COA tell me — and what doesn’t it?",
            "What does a COA tell me",
            "Certificate of Analysis",
        ],
    )
    doc = doc.replace("Products, testing, and COAs", "Products and testing")
    # update products count badge in TOC (was 04, now 2 questions left)
    doc = re.sub(
        r'(href="#products">[\s\S]*?tabular-nums">)\d+(</span>)',
        r"\g<1>02\2",
        doc,
        count=1,
    )
    return doc


def main() -> None:
    for path in sorted(CONTENT.rglob("*.html")):
        if path.name in {"coa.html", "partner-program.html"}:
            continue
        raw = path.read_text()
        new = strip_anchor_links(raw)
        rel = path.relative_to(CONTENT)
        if path.name == "home.html":
            new = patch_home(new)
        elif path.name == "about.html":
            new = patch_about(new)
        elif path.name == "faq.html":
            new = patch_faq(new)
        if new != raw:
            path.write_text(new)
            print("updated", rel)

    for name in ("coa.html", "partner-program.html"):
        p = CONTENT / name
        if p.exists():
            p.unlink()
            print("deleted", name)


if __name__ == "__main__":
    main()
