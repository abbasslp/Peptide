"""Remove the header search button and its dropdown sheet from mirrored pages."""

import re
from pathlib import Path

CONTENT = Path(__file__).resolve().parents[1] / "src" / "content"
MARKER = 'data-header-tool="search"'


def remove_search_block(doc: str) -> str:
    while MARKER in doc:
        marker = doc.index(MARKER)
        start = doc.rfind("<div", 0, marker)
        depth = 0
        for tag in re.finditer(r"<(/?)div\b[^>]*>", doc[start:]):
            depth += -1 if tag.group(1) else 1
            if depth == 0:
                doc = doc[:start] + doc[start + tag.end():]
                break
        else:
            raise ValueError("unbalanced search block")
    return doc


def main() -> None:
    for path in sorted(CONTENT.rglob("*.html")):
        raw = path.read_text()
        new = remove_search_block(raw)
        if new != raw:
            path.write_text(new)
            print("removed search", path.relative_to(CONTENT))


if __name__ == "__main__":
    main()
