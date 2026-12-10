#!/usr/bin/env python3
"""Keeps the copies of the digital games that ship inside the app, so they play offline.

Each digital game (feature/digital/.../data/DigitalGameCatalog.kt) has a copy of its web build in
    feature/digital/src/commonMain/composeResources/files/games/<id>/
with an offline.json listing every file and its SHA-256 (format: docs/offline-games.md). The app
opens the live site when it can and falls back to the newest copy on the device: the one bundled
here, or a newer one it downloaded from the game's own <playUrl>offline.json since.

Run:
  python3 scripts/bundle_games.py fetch [ID ...]
      Download each game (all by default) from its live site: <playUrl>offline.json, then every
      file it lists, checked against its SHA-256. Needs the game to publish offline.json.
  python3 scripts/bundle_games.py import ID DIR [--label TEXT] [--updated ISO-8601] [--source TEXT]
      Copy a built site (e.g. a game's dist/) into the bundle and write its offline.json. For a
      game that doesn't publish offline.json yet. --label is the version people know ("1.4.0
      (a1b2c3d)") and --updated when it was published; Settings shows both. --source records
      where the copy came from.
  python3 scripts/bundle_games.py --check
      Fail unless every catalog game has a bundle whose offline.json matches its files exactly.

The copies are the games' own files, unmodified. Never edit them by hand.
"""

from __future__ import annotations

import hashlib
import argparse
import json
import re
import shutil
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "feature" / "digital" / "src" / "commonMain" / "kotlin" / "org" / "neteinstein" / "gamebox" / "feature" / "digital" / "data" / "DigitalGameCatalog.kt"
BUNDLES = ROOT / "feature" / "digital" / "src" / "commonMain" / "composeResources" / "files" / "games"
MANIFEST = "offline.json"

# What a copy never holds. The service worker would take over the app's own origin on the web
# (where the copy is served from the app's site) and delete its caches; the app doesn't need it.
SKIPPED_NAMES = {MANIFEST, "sw.js", "_headers", "_redirects"}
# Same rule as the app (OfflineManifest.kt) and the games' generator (docs/offline-games.md).
SAFE_PATH = re.compile(r"^[A-Za-z0-9._~@+-]+(/[A-Za-z0-9._~@+-]+)*$")
MAX_FILES = 500
# Optional manifest fields, kept as given: what Settings shows ("label", "updated") and provenance.
ABOUT_KEYS = ("label", "updated", "source")


def fail(message: str) -> None:
    print(f"bundle_games: {message}", file=sys.stderr)
    sys.exit(1)


def catalog() -> dict[str, str]:
    """Game id -> play URL, in catalog order."""
    text = CATALOG.read_text(encoding="utf-8")
    ids = re.findall(r'\bid = "([^"]+)"', text)
    urls = re.findall(r'\bplayUrl = "([^"]+)"', text)
    if not ids or len(ids) != len(urls):
        fail(f"couldn't read the games from {CATALOG.relative_to(ROOT)}")
    for url in urls:
        if not url.endswith("/"):
            fail(f"play URL must end with '/': {url}")
    return dict(zip(ids, urls))


def is_safe(path: str) -> bool:
    return bool(SAFE_PATH.match(path)) and all(part not in (".", "..") for part in path.split("/"))


def is_skipped(path: str) -> bool:
    name = path.rsplit("/", 1)[-1]
    return name in SKIPPED_NAMES or name.startswith(".") or name.endswith(".map")


def version_of(files: list[dict]) -> str:
    """The copy's version: a hash of its file list, so the same files always give the same version."""
    lines = "\n".join(f"{f['path']} {f['sha256']}" for f in sorted(files, key=lambda f: f["path"]))
    return hashlib.sha256(lines.encode("utf-8")).hexdigest()[:16]


def manifest_for(root: Path, about: dict) -> dict:
    """offline.json for the files under root. about: the optional label, updated and source."""
    files = []
    for file in sorted(p for p in root.rglob("*") if p.is_file()):
        path = file.relative_to(root).as_posix()
        if is_skipped(path):
            continue
        if not is_safe(path):
            fail(f"unsupported file name in {root}: {path}")
        data = file.read_bytes()
        files.append({"path": path, "size": len(data), "sha256": hashlib.sha256(data).hexdigest()})
    manifest = {"version": version_of(files), "files": files}
    for key in ABOUT_KEYS:
        if about.get(key):
            manifest[key] = about[key]
    return manifest


def write_bundle(game_id: str, staged: Path, manifest: dict) -> None:
    (staged / MANIFEST).write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    target = BUNDLES / game_id
    if target.exists():
        shutil.rmtree(target)
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copytree(staged, target)
    total = sum(f["size"] for f in manifest["files"])
    print(f"{game_id}: {len(manifest['files'])} files, {total / 1024:.0f} KiB, version {manifest['version']}")


def import_dir(game_id: str, src: Path, about: dict) -> None:
    if game_id not in catalog():
        fail(f"unknown game id {game_id!r}; known: {', '.join(catalog())}")
    if not (src / "index.html").is_file():
        fail(f"{src} has no index.html: pass the game's built site (e.g. its dist/)")
    with tempfile.TemporaryDirectory() as tmp:
        staged = Path(tmp) / game_id
        shutil.copytree(src, staged, ignore=lambda d, names: [n for n in names if is_skipped(n) and (Path(d) / n).is_file()])
        write_bundle(game_id, staged, manifest_for(staged, about))


def download(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "GameBox bundle_games.py"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read()


def fetch(game_ids: list[str]) -> None:
    games = catalog()
    for game_id in game_ids or list(games):
        if game_id not in games:
            fail(f"unknown game id {game_id!r}; known: {', '.join(games)}")
        base = games[game_id]
        try:
            remote = json.loads(download(base + MANIFEST))
        except Exception as e:  # noqa: BLE001 - report any network or JSON error the same way
            fail(f"{game_id}: couldn't read {base}{MANIFEST} ({e}). If the game doesn't publish it yet, use 'import'.")
        files = remote.get("files") or []
        if not files or len(files) > MAX_FILES:
            fail(f"{game_id}: {MANIFEST} lists {len(files)} files")
        with tempfile.TemporaryDirectory() as tmp:
            staged = Path(tmp) / game_id
            for entry in files:
                path = entry["path"]
                if not is_safe(path):
                    fail(f"{game_id}: unsafe path in {MANIFEST}: {path!r}")
                if is_skipped(path):
                    continue
                data = download(base + path)
                if hashlib.sha256(data).hexdigest() != entry["sha256"] or len(data) != entry["size"]:
                    fail(f"{game_id}: {path} doesn't match {MANIFEST} (the site may be mid-deploy; try again)")
                (staged / path).parent.mkdir(parents=True, exist_ok=True)
                (staged / path).write_bytes(data)
            if not (staged / "index.html").is_file():
                fail(f"{game_id}: {MANIFEST} lists no index.html")
            about = {"label": remote.get("label"), "updated": remote.get("updated"), "source": f"{base}{MANIFEST}"}
            write_bundle(game_id, staged, manifest_for(staged, about))


def check() -> None:
    problems = []
    games = catalog()
    for game_id in games:
        root = BUNDLES / game_id
        manifest_file = root / MANIFEST
        if not manifest_file.is_file():
            problems.append(f"{game_id}: no bundle (run: python3 scripts/bundle_games.py fetch {game_id})")
            continue
        manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
        expected = manifest_for(root, {key: manifest.get(key) for key in ABOUT_KEYS})
        if manifest != expected:
            problems.append(f"{game_id}: {MANIFEST} doesn't match the files in {root.relative_to(ROOT)} (re-run fetch or import)")
        paths = {f["path"] for f in expected["files"]}
        if "index.html" not in paths:
            problems.append(f"{game_id}: no index.html")
        for file in root.rglob("*"):
            rel = file.relative_to(root).as_posix()
            if file.is_file() and rel != MANIFEST and is_skipped(rel):
                problems.append(f"{game_id}: must not bundle {rel}")
        if len(paths) > MAX_FILES:
            problems.append(f"{game_id}: more than {MAX_FILES} files")
    for extra in sorted(p.name for p in BUNDLES.iterdir() if p.is_dir() and p.name not in games) if BUNDLES.is_dir() else []:
        problems.append(f"{extra}: bundled but not in the catalog")
    if problems:
        fail("bundled games are out of date:\n  " + "\n  ".join(problems))
    print(f"bundle_games: {len(games)} bundled games OK")


def main(argv: list[str]) -> None:
    if argv in (["--check"], ["check"]):
        check()
        return
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    fetch_parser = commands.add_parser("fetch", help="download games from their live sites")
    fetch_parser.add_argument("ids", nargs="*")
    import_parser = commands.add_parser("import", help="copy a built site into the bundle")
    import_parser.add_argument("id")
    import_parser.add_argument("dir", type=Path)
    for key in ABOUT_KEYS:
        import_parser.add_argument(f"--{key}")
    args = parser.parse_args(argv)
    if args.command == "fetch":
        fetch(args.ids)
    else:
        import_dir(args.id, args.dir, {key: getattr(args, key) for key in ABOUT_KEYS})


if __name__ == "__main__":
    main(sys.argv[1:])
