#!/usr/bin/env python3
"""Tests for scripts/assemble-pages.sh (no network)."""

from __future__ import annotations

import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SCRIPT = REPO / "scripts" / "assemble-pages.sh"


def write(path: Path, text: str = "x") -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


class AssemblePagesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name) / "repo"
        self.dest = Path(self.tmp.name) / "deploy"
        self.root.mkdir()
        # Minimal published site tree.
        write(self.root / "index.html", "ROOT_INDEX")
        write(self.root / "404.html", "ROOT_404")
        write(self.root / ".nojekyll", "")
        write(self.root / "favicon.svg", "<svg />")
        write(self.root / "folded-note.png", "note")
        write(self.root / "fortune-cookie-open.png", "cookie")
        write(self.root / "fortune-index.json", '{"2026-11-30":"abc"}')
        write(self.root / "horoscope-editions.json", "[]")
        write(self.root / "fortunes" / "2026-11-30.jpg", "img")
        write(self.root / "api" / "v1" / "horoscope" / "editions.json", '{"ok":true}')
        write(self.root / "api" / "v1" / "horoscope" / "2026-11-30.json", '{"date":"2026-11-30"}')
        write(self.root / "horoscope" / "index.html", "ROOT_HOROSCOPE")
        write(self.root / "tarot" / "index.html", "ROOT_TAROT")
        write(self.root / "_next" / "static" / "css" / "index.css", "INDEX_CSS")
        write(self.root / "404" / "index.html", "404page")
        write(self.root / "_not-found" / "index.html", "notfound")
        write(self.root / "pins.js", "pins")
        write(self.root / "pins.css", "css")
        write(self.root / "pins" / "pin001.png", "png")
        write(self.root / "tarot-cards" / "00_the_fool.webp", "webp")
        # Sources that must not be published.
        write(self.root / "site" / "package.json", "{}")
        write(self.root / "scripts" / "scrape_daily.py", "print(1)")
        write(self.root / ".github" / "workflows" / "deploy.yml", "name: x")
        write(self.root / "README.md", "docs")

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def run_script(self, *args: str) -> subprocess.CompletedProcess[str]:
        cmd = ["bash", str(SCRIPT), str(self.dest), "--root", str(self.root), *args]
        return subprocess.run(cmd, check=True, text=True, capture_output=True)

    def test_data_only_copy_includes_api_and_excludes_source(self) -> None:
        result = self.run_script()
        self.assertIn("Assembled Pages artifact", result.stdout)
        self.assertEqual((self.dest / "index.html").read_text(encoding="utf-8"), "ROOT_INDEX")
        self.assertEqual((self.dest / "horoscope" / "index.html").read_text(encoding="utf-8"), "ROOT_HOROSCOPE")
        self.assertEqual((self.dest / "tarot" / "index.html").read_text(encoding="utf-8"), "ROOT_TAROT")
        self.assertTrue((self.dest / "api" / "v1" / "horoscope" / "editions.json").is_file())
        self.assertTrue((self.dest / "api" / "v1" / "horoscope" / "2026-11-30.json").is_file())
        self.assertTrue((self.dest / "fortunes" / "2026-11-30.jpg").is_file())
        self.assertTrue((self.dest / "_next" / "static" / "css" / "index.css").is_file())
        self.assertTrue((self.dest / ".nojekyll").is_file())
        self.assertEqual((self.dest / "pins.js").read_text(encoding="utf-8"), "pins")
        self.assertTrue((self.dest / "pins" / "pin001.png").is_file())
        self.assertTrue((self.dest / "tarot-cards" / "00_the_fool.webp").is_file())
        for banned in ("site", "scripts", ".github", ".git", "README.md"):
            self.assertFalse((self.dest / banned).exists(), banned)

    def test_with_site_out_prefers_new_horoscope_keeps_root_index(self) -> None:
        write(self.root / "site" / "out" / "horoscope" / "index.html", "NEW_HOROSCOPE")
        write(self.root / "site" / "out" / "tarot" / "index.html", "NEW_TAROT")
        write(self.root / "site" / "out" / "_next" / "static" / "chunks" / "horoscope.js", "NEW_JS")
        write(self.root / "site" / "out" / "index.html", "NEXT_PLACEHOLDER")
        self.run_script("--with-site-out")
        self.assertEqual((self.dest / "horoscope" / "index.html").read_text(encoding="utf-8"), "NEW_HOROSCOPE")
        self.assertEqual((self.dest / "tarot" / "index.html").read_text(encoding="utf-8"), "NEW_TAROT")
        self.assertEqual((self.dest / "index.html").read_text(encoding="utf-8"), "ROOT_INDEX")
        self.assertTrue((self.dest / "_next" / "static" / "chunks" / "horoscope.js").is_file())
        self.assertTrue((self.dest / "_next" / "static" / "css" / "index.css").is_file())
        self.assertTrue((self.dest / "api" / "v1" / "horoscope" / "editions.json").is_file())
        self.assertFalse((self.dest / "site").exists())

    def test_with_site_out_fails_if_build_missing(self) -> None:
        with self.assertRaises(subprocess.CalledProcessError) as ctx:
            self.run_script("--with-site-out")
        self.assertIn("site/out/horoscope", ctx.exception.stderr)

    def test_fails_if_required_file_missing(self) -> None:
        (self.root / "api" / "v1" / "horoscope" / "editions.json").unlink()
        shutil.rmtree(self.root / "api" / "v1" / "horoscope")
        with self.assertRaises(subprocess.CalledProcessError) as ctx:
            self.run_script()
        self.assertIn("api/v1/horoscope/editions.json", ctx.exception.stderr)

    def test_real_repo_root_assembles(self) -> None:
        dest = Path(self.tmp.name) / "real-deploy"
        subprocess.run(
            ["bash", str(SCRIPT), str(dest), "--root", str(REPO)],
            check=True,
            text=True,
            capture_output=True,
        )
        self.assertTrue((dest / "index.html").is_file())
        self.assertTrue((dest / "api" / "v1" / "horoscope" / "editions.json").is_file())
        self.assertTrue((dest / "horoscope" / "index.html").is_file())
        self.assertTrue((dest / "tarot" / "index.html").is_file())
        self.assertTrue((dest / "fortune-index.json").is_file())
        self.assertTrue((dest / "pins.js").is_file())
        self.assertTrue((dest / "pins" / "pin001.png").is_file())
        self.assertTrue((dest / "pins" / "pin100.png").is_file())
        self.assertTrue((dest / "tarot-cards" / "00_the_fool.webp").is_file())
        self.assertFalse((dest / "site").exists())
        self.assertFalse((dest / "scripts").exists())
        self.assertFalse((dest / ".github").exists())


if __name__ == "__main__":
    unittest.main()
