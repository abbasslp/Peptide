"""Remove age-gate dialog and account/login UI from mirrored HTML pages."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"

GATE_RE = re.compile(
    r"<dialog\b[^>]*\bdata-ruo-gate\b[^>]*>.*?</dialog>",
    re.I | re.S,
)

# Header login / account CTA
LOGIN_RE = re.compile(
    r'<a\b[^>]*(?:aria-label="My account"|href="/account")[^>]*>.*?</a>',
    re.I | re.S,
)

# Mobile nav "Account" item (keep other /account mentions out of scope by requiring navLink)
MOBILE_ACCOUNT_RE = re.compile(
    r'<a\b[^>]*class="[^"]*navLink[^"]*"[^>]*href="/account"[^>]*>.*?</a>',
    re.I | re.S,
)

# Any leftover bare account nav entries
ACCOUNT_NAV_RE = re.compile(
    r'<a\b[^>]*href="/account"[^>]*>\s*Account\s*(?:<svg[\s\S]*?</svg>)?\s*</a>',
    re.I,
)


def clean(html: str) -> str:
    html = GATE_RE.sub("", html)
    html = LOGIN_RE.sub("", html)
    html = MOBILE_ACCOUNT_RE.sub("", html)
    html = ACCOUNT_NAV_RE.sub("", html)
    # Drop nextgen-ruo markers if present on wrappers
    html = re.sub(r'\s*data-nextgen-ruo="[^"]*"', "", html)
    return html


def main() -> None:
    changed = 0
    for path in sorted(CONTENT.rglob("*.html")):
        raw = path.read_text()
        new = clean(raw)
        if new != raw:
            path.write_text(new)
            changed += 1
            print("cleaned", path.relative_to(CONTENT))
    print("files changed", changed)


if __name__ == "__main__":
    main()
