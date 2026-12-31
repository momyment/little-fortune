#!/usr/bin/env python3
"""Extract tarot card PNGs from zip archives and convert to WebP under tarot-cards/."""

from __future__ import annotations

import argparse
import os
import subprocess
import tempfile
import zipfile
from pathlib import Path


def convert_zip(zip_path: str, out_dir: Path, width: int = 624, height: int = 936, quality: int = 86) -> list[str]:
    converted: list[str] = []
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmpdir, zipfile.ZipFile(zip_path) as zf:
        for member in sorted(zf.namelist()):
            if not member.lower().endswith(".png") or member.startswith("__MACOSX/"):
                continue
            stem = Path(member).stem
            tmp_png = Path(tmpdir) / f"{stem}.png"
            tmp_png.write_bytes(zf.read(member))
            dest_webp = out_dir / f"{stem}.webp"
            subprocess.run(
                [
                    "cwebp",
                    "-quiet",
                    "-q",
                    str(quality),
                    "-resize",
                    str(width),
                    str(height),
                    str(tmp_png),
                    "-o",
                    str(dest_webp),
                ],
                check=True,
            )
            converted.append(stem)
    return converted


def main() -> int:
    parser = argparse.ArgumentParser(description="Import tarot PNG zips into tarot-cards/*.webp")
    parser.add_argument("zips", nargs="+", help="Paths to zip files containing card PNGs")
    parser.add_argument("--out", default="tarot-cards", help="Output directory (default: tarot-cards)")
    args = parser.parse_args()

    out_dir = Path(args.out)
    total: list[str] = []
    for z in args.zips:
        items = convert_zip(z, out_dir)
        print(f"converted {len(items)} card(s) from {os.path.basename(z)}")
        total.extend(items)
    print(f"total converted: {len(total)} -> {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
