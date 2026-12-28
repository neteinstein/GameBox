#!/usr/bin/env python3
"""Extracts the in-person game catalog from the committed pedrovicente.pt snapshots.

Input (canonical, committed):  docs/source/games.en.html, docs/source/games.pt.html
Output (generated, committed): feature/inperson/src/commonMain/composeResources/files/games.<lang>.json

Run:  python3 scripts/extract_games.py            (writes the JSON)
      python3 scripts/extract_games.py --check    (fails if the committed JSON is stale)

The text is copied verbatim from the page. Nothing is rewritten, translated or invented here:
the only derived fields are the filter facets under "facets", computed from the verbatim text.
See AGENTS.md ("Source content") and .claude/skills/refresh-game-catalog/SKILL.md.
"""

from __future__ import annotations

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "docs" / "source"
OUT = ROOT / "feature" / "inperson" / "src" / "commonMain" / "composeResources" / "files"
LANGS = ("en", "pt")
IMAGE_BASE = "https://www.pedrovicente.pt"
VOID = {"img", "br", "hr", "meta", "link", "input", "source", "area", "base", "col", "embed", "wbr", "track", "param"}

# Section headings (h4) in each language -> stable keys.
SECTION_KEYS = {
    "Materials": "materials",
    "Setup": "setup",
    "Rules, step by step": "rules",
    "Variations and tips": "variations",
    "Materiais": "materials",
    "Preparação": "setup",
    "Regras, passo a passo": "rules",
    "Variações e dicas": "variations",
}
GOAL_HEADINGS = {"Goal", "Objetivo"}
FACT_KEYS = {
    "Group": "group",
    "Age": "age",
    "Duration": "duration",
    "Where": "where",
    "Grupo": "group",
    "Idade": "age",
    "Duração": "duration",
    "Local": "where",
}


class Node:
    __slots__ = ("tag", "attrs", "children", "parent")

    def __init__(self, tag: str, attrs: dict, parent: "Node | None"):
        self.tag = tag
        self.attrs = attrs
        self.children: list = []
        self.parent = parent

    def text(self) -> str:
        out = []
        for c in self.children:
            out.append(c if isinstance(c, str) else c.text())
        return "".join(out)

    def clean_text(self) -> str:
        return re.sub(r"\s+", " ", self.text()).strip()

    def iter(self):
        for c in self.children:
            if isinstance(c, Node):
                yield c
                yield from c.iter()

    def find_all(self, tag: str):
        return [n for n in self.iter() if n.tag == tag]

    def find(self, tag: str):
        return next((n for n in self.iter() if n.tag == tag), None)

    def kids(self, tag: str | None = None):
        return [c for c in self.children if isinstance(c, Node) and (tag is None or c.tag == tag)]


class TreeBuilder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("#root", {}, None)
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        node = Node(tag, dict(attrs), self.cur)
        self.cur.children.append(node)
        if tag not in VOID:
            self.cur = node

    def handle_startendtag(self, tag, attrs):
        self.cur.children.append(Node(tag, dict(attrs), self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not None and n.tag != tag:
            n = n.parent
        if n is not None and n.parent is not None:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.children.append(data)


def parse(path: Path) -> Node:
    b = TreeBuilder()
    b.feed(path.read_text(encoding="utf-8"))
    return b.root


def item_text(li: Node) -> str:
    # Each <li> is [bullet/number span, text span]; the last span holds the text.
    spans = li.kids("span")
    return (spans[-1] if spans else li).clean_text()


def parse_article(art: Node) -> dict:
    h3 = art.find("h3")
    img = art.find("img")
    number_span = None
    for s in art.find_all("span"):
        if s.attrs.get("aria-hidden") == "true" and re.fullmatch(r"\d+", s.clean_text() or ""):
            number_span = s
            break
    original = None
    for p in art.find_all("p"):
        t = p.clean_text()
        m = re.match(r"^(Original title|Nome original):\s*(.*)$", t)
        if m:
            original = m.group(2).strip()
            break
    facts = {}
    dl = art.find("dl")
    if dl:
        for div in dl.kids("div"):
            dt, dd = div.find("dt"), div.find("dd")
            if not dt or not dd:
                continue
            label = dt.kids("span")[-1].clean_text()
            facts[FACT_KEYS[label]] = dd.clean_text()
    sections = {"materials": [], "setup": [], "rules": [], "variations": []}
    goal = None
    extra = []
    for h4 in art.find_all("h4"):
        heading = h4.clean_text()
        container = h4.parent
        lst = container.find("ul") or container.find("ol")
        items = [item_text(li) for li in lst.kids("li")] if lst else [p.clean_text() for p in container.find_all("p")]
        if heading in GOAL_HEADINGS:
            goal = " ".join(items)
        elif heading in SECTION_KEYS:
            sections[SECTION_KEYS[heading]] = items
        else:
            # Rare game-specific blocks (e.g. quiz rounds), kept verbatim with their own heading.
            extra.append({"title": heading, "items": items})
    videos = []
    seen = set()
    for p in art.find_all("p"):
        if "🎬" not in p.text():
            continue
        for a in p.find_all("a"):
            href = a.attrs.get("href", "")
            if href and href not in seen:
                seen.add(href)
                videos.append({"url": href, "label": a.clean_text()})
    src = img.attrs.get("src", "") if img else ""
    return {
        "id": art.attrs["id"],
        "number": int(number_span.clean_text()) if number_span else 0,
        "title": h3.clean_text() if h3 else "",
        "originalTitle": original,
        "group": facts.get("group", ""),
        "age": facts.get("age", ""),
        "duration": facts.get("duration", ""),
        "where": facts.get("where", ""),
        "goal": goal,
        **sections,
        "extraSections": extra,
        "videos": videos,
        "imageUrl": IMAGE_BASE + src if src.startswith("/") else src,
    }


def parse_category(section: Node) -> dict:
    sid = section.attrs["id"]
    header = section.kids("header")[0] if section.kids("header") else section
    h2 = header.find("h2")
    emoji = ""
    for s in header.find_all("span"):
        t = s.clean_text().replace("·", "").strip()
        if s.attrs.get("aria-hidden") == "true" and t and not t.isdigit():
            emoji = t
            break
    paragraphs = [p.clean_text() for p in header.find_all("p")]
    description = paragraphs[-1] if paragraphs else ""
    games = [parse_article(a) for a in section.find_all("article") if a.attrs.get("data-spotlight")]
    return {
        "id": sid,
        "emoji": emoji,
        "title": h2.clean_text() if h2 else sid,
        "description": description,
        "games": games,
    }


def parse_chapters(root: Node) -> dict:
    """Short category names from the "Pick a kind of game" chapter list."""
    names = {}
    chapters = next((n for n in root.iter() if n.tag == "section" and n.attrs.get("id") == "chapters"), None)
    if not chapters:
        return names
    for a in chapters.find_all("a"):
        href = a.attrs.get("href", "")
        if href.startswith("#"):
            spans = a.kids("span")
            emoji = spans[0].clean_text() if spans else ""
            names[href[1:]] = a.clean_text().replace(emoji, "", 1).strip()
    return names


# Source categories GameBox leaves out of the app (still in docs/source, so --check stays honest).
# Empty since the site split its guide in two (2026-12): the adult/drinking games that used to be
# the "bachelor-olympics" section of /games now live on their own page, /adult-games, which this
# script does not read. They stay out of the app as they always have — by not being a source at
# all, rather than by being filtered out here. Keep the mechanism: a future all-ages page could
# again carry a category the app should skip.
EXCLUDED_CATEGORIES: set[str] = set()
SOURCE_GAMES = 346  # games on the source page, before exclusions
EXCLUDED_GAMES = 0  # games in EXCLUDED_CATEGORIES
APP_GAMES = SOURCE_GAMES - EXCLUDED_GAMES


def extract(lang: str) -> dict:
    root = parse(SOURCE / f"games.{lang}.html")
    short = parse_chapters(root)
    categories = []
    for sec in root.iter():
        if sec.tag == "section" and sec.attrs.get("aria-labelledby") == f"{sec.attrs.get('id')}-title":
            cat = parse_category(sec)
            cat["shortTitle"] = short.get(cat["id"], cat["title"])
            categories.append(cat)
    excluded = [c for c in categories if c["id"] in EXCLUDED_CATEGORIES]
    assert {c["id"] for c in excluded} == EXCLUDED_CATEGORIES, f"{lang}: excluded category missing from source"
    n_source = sum(len(c["games"]) for c in categories)
    n_excluded = sum(len(c["games"]) for c in excluded)
    assert n_source == SOURCE_GAMES, f"{lang}: expected {SOURCE_GAMES} games in source, found {n_source}"
    assert n_excluded == EXCLUDED_GAMES, f"{lang}: expected {EXCLUDED_GAMES} excluded games, found {n_excluded}"
    categories = [c for c in categories if c["id"] not in EXCLUDED_CATEGORIES]
    return {"language": lang, "source": f"{IMAGE_BASE}{'/pt' if lang == 'pt' else ''}/games", "categories": categories}


def facets(en_game: dict) -> dict:
    """Language-neutral filter facets, derived from the English card's verbatim text."""
    where = en_game["where"].lower()
    age = en_game["age"]
    m = re.match(r"(\d+)\+", age)
    min_age = int(m.group(1)) if m else (18 if age.lower().startswith("adult") else 0)
    numbers = [int(n) for n in re.findall(r"\d+", en_game["group"])]
    return {
        "indoor": "indoor" in where,
        "outdoor": "outdoor" in where,
        "minAge": min_age,
        "maxPlayers": max(numbers) if numbers else 0,
        "pairs": "pair" in en_game["group"].lower(),
        "needsMaterials": bool(en_game["materials"]),
    }


def add_facets(catalogs: dict) -> None:
    en = {g["id"]: g for c in catalogs["en"]["categories"] for g in c["games"]}
    for catalog in catalogs.values():
        for c in catalog["categories"]:
            for g in c["games"]:
                g["facets"] = facets(en[g["id"]])


def validate(catalogs: dict) -> None:
    ids = {}
    for lang, cat in catalogs.items():
        games = [g for c in cat["categories"] for g in c["games"]]
        assert len(games) == APP_GAMES, f"{lang}: expected {APP_GAMES} games, found {len(games)}"
        for g in games:
            for k in ("title", "group", "age", "duration", "where"):
                assert g[k], f"{lang}: game {g['id']} has empty {k}"
            assert g["rules"], f"{lang}: game {g['id']} has no rules"
            assert g["imageUrl"].startswith("https://"), f"{lang}: game {g['id']} has no image"
        ids[lang] = [(c["id"], g["id"]) for c in cat["categories"] for g in c["games"]]
    assert ids["en"] == ids["pt"], "EN and PT catalogs list different games or orders"
    # Optional fields must be present in both languages or neither (catches a renamed label).
    for field in ("originalTitle", "goal", "videos", "materials", "setup", "variations"):
        counts = {lang: sum(1 for c in cat["categories"] for g in c["games"] if g[field]) for lang, cat in catalogs.items()}
        assert counts["en"] == counts["pt"], f"{field} present in a different number of games per language: {counts}"


def render(catalog: dict) -> str:
    return json.dumps(catalog, ensure_ascii=False, indent=1) + "\n"


def main() -> int:
    check = "--check" in sys.argv
    catalogs = {lang: extract(lang) for lang in LANGS}
    validate(catalogs)
    add_facets(catalogs)
    OUT.mkdir(parents=True, exist_ok=True)
    stale = []
    for lang, catalog in catalogs.items():
        target = OUT / f"games.{lang}.json"
        content = render(catalog)
        if check:
            if not target.exists() or target.read_text(encoding="utf-8") != content:
                stale.append(str(target.relative_to(ROOT)))
        else:
            target.write_text(content, encoding="utf-8")
        n = sum(len(c["games"]) for c in catalog["categories"])
        print(f"{lang}: {len(catalog['categories'])} categories, {n} games")
    if stale:
        print("Stale generated catalog(s): " + ", ".join(stale) + ". Run python3 scripts/extract_games.py")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
