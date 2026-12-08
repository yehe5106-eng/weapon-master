"""Convert the workshop's PNG artwork in place. Requires Pillow with WebP support."""

from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image


ASSETS = Path(__file__).resolve().parents[1] / "src" / "assets"
# Match the large 2× folio preview while keeping room for both reveal films.
WEAPON_PREVIEW_WIDTH = 960
# Preserve translucent edges while removing nearly invisible noise from solid areas.
ALPHA_TABLE = [0 if value <= 4 else 255 if value >= 249 else value for value in range(256)]


def main():
    backgrounds = [ASSETS / f"forge-{name}.png" for name in ("background", "mingqi", "tianzhu")]
    sources = [*backgrounds, ASSETS / "forge-hammer.png", *sorted((ASSETS / "weapons").glob("*.png"))]
    sources = [path for path in sources if path.is_file()]
    original_bytes = sum(path.stat().st_size for path in sources)
    converted_bytes = 0
    with TemporaryDirectory(dir=ASSETS) as staging:
        for path in sources:
            background = path in backgrounds
            mode = "RGB" if background else "RGBA"
            target = Path(staging) / path.with_suffix(".webp").name
            with Image.open(path) as original:
                image = original.convert(mode)
                weapon = path.parent == ASSETS / "weapons"
                quality = 76 if background else 89
                if weapon:
                    quality = 83
                    image.thumbnail((WEAPON_PREVIEW_WIDTH, WEAPON_PREVIEW_WIDTH), Image.Resampling.LANCZOS)
                if mode == "RGBA":
                    image.putalpha(image.getchannel("A").point(ALPHA_TABLE))
                image.save(target, quality=quality, alpha_quality=96 if weapon else 95, method=6)
                with Image.open(target) as decoded:
                    decoded.load()
                    if decoded.format != "WEBP" or decoded.size != image.size or decoded.mode != mode:
                        raise ValueError(f"Unexpected WebP dimensions or channels: {path.name}")
            converted_bytes += target.stat().st_size

        # Verify the whole batch before replacing sources. Interrupted runs can resume.
        for path in sources:
            target = path.with_suffix(".webp")
            (Path(staging) / target.name).replace(target)
            path.unlink()

    print(f"Converted {len(sources)} PNGs: {original_bytes:,} → {converted_bytes:,} bytes")


if __name__ == "__main__":
    main()
