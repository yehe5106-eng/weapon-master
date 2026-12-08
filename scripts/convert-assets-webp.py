"""Convert the workshop's PNG artwork in place. Requires Pillow with WebP support."""

from io import BytesIO
from pathlib import Path
from struct import pack, unpack_from
from tempfile import TemporaryDirectory

from PIL import Image


ASSETS = Path(__file__).resolve().parents[1] / "src" / "assets"
# Match the large 2× folio preview while keeping room for both reveal films.
WEAPON_PREVIEW_WIDTH = 960
# Repack the alpha plane where it saves the most space in the release bundle.
REPACK_ALPHA = {
    "02-bailu-tianzhu", "05-queling", "06-xianyue-tianzhu",
    "07-yangui", "07-yangui-tianzhu", "09-bingya-mingqi",
}


def repack_alpha(path):
    data = path.read_bytes()
    # Pillow writes VP8X, ALPH and VP8 in this order for a transparent lossy WebP.
    offset = 12 + 8 + 10
    if data[12:16] != b"VP8X" or data[offset:offset + 4] != b"ALPH":
        return
    size = unpack_from("<I", data, offset + 4)[0]
    flags = data[offset + 8]
    if flags & 0x0f != 1:  # This pass handles compressed alpha without a predictive filter.
        return
    with Image.open(path) as original:
        pixels = original.convert("RGBA")
    zero = Image.new("L", pixels.size)
    green = Image.merge("RGB", (zero, pixels.getchannel("A"), zero))
    encoded = BytesIO()
    green.save(encoded, format="WEBP", lossless=True, method=6, quality=100)
    lossless = encoded.getvalue()
    if lossless[12:16] != b"VP8L":
        return
    # ALPH stores VP8L's green channel without its five-byte image header.
    length = unpack_from("<I", lossless, 16)[0]
    payload = bytes([flags]) + lossless[25:20 + length]
    if len(payload) >= size:
        return
    alpha = b"ALPH" + pack("<I", len(payload)) + payload + b"\x00" * (len(payload) % 2)
    body = data[8:offset] + alpha + data[offset + 8 + size + size % 2:]
    candidate = b"RIFF" + pack("<I", len(body)) + body
    with Image.open(BytesIO(candidate)) as decoded:
        if decoded.convert("RGBA").tobytes() != pixels.tobytes():
            raise ValueError(f"Alpha optimization changed pixels: {path.name}")
    path.write_bytes(candidate)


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
                if path.parent == ASSETS / "weapons":
                    image.thumbnail((WEAPON_PREVIEW_WIDTH, WEAPON_PREVIEW_WIDTH), Image.Resampling.LANCZOS)
                image.save(target, quality=90 if background else 92, alpha_quality=95, method=6)
                if path.stem in REPACK_ALPHA:
                    repack_alpha(target)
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
