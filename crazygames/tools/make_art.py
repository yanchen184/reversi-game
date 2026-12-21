"""Builds the Glimmer Flip game art (WebP) and the three store covers from the Codex-generated sources.

Usage (repo root): python crazygames/tools/make_art.py
Sources: crazygames/glimmer-flip/art-src/{keyart-wide,keyart-tall,avatars-a,avatars-b,board}.png
Outputs: src/crazygames/assets/*.webp (bundled by Vite) and crazygames/glimmer-flip/covers/cover-*.png
"""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

SRC = Path("crazygames/glimmer-flip/art-src")
ASSETS = Path("src/crazygames/assets")
COVERS = Path("crazygames/glimmer-flip/covers")
FONT = Path("C:/Windows/Fonts/seguibl.ttf")
TITLE = "Glimmer Flip"

# Sheet order matches src/crazygames/content/opponents.js.
SHEETS = {
    "avatars-a.png": ["pip", "bramble", "nutmeg", "moss", "fennel", "hoot"],
    "avatars-b.png": ["badger", "willow", "ember", "oak", "raven", "warden"],
}
AVATAR_PX = 256
BACKGROUND_TOLERANCE = 28


def save_webp(img: Image.Image, path: Path) -> None:
    img.save(path, "WEBP", quality=82, method=6)
    print(path, img.size, f"{path.stat().st_size // 1024} KB")


def medallion(cell: Image.Image) -> Image.Image:
    """Crops the round portrait out of one sheet cell and masks the corners transparent."""
    rgb = cell.convert("RGB")
    bg = Image.new("RGB", rgb.size, rgb.getpixel((4, 4)))
    diff = ImageChops.difference(rgb, bg).convert("L").point(lambda v: 255 if v > BACKGROUND_TOLERANCE else 0)
    left, top, right, bottom = diff.getbbox()
    side = max(right - left, bottom - top)
    cx, cy = (left + right) // 2, (top + bottom) // 2
    box = (cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)
    disc = rgb.crop(box).resize((AVATAR_PX, AVATAR_PX), Image.LANCZOS).convert("RGBA")
    scale = 4
    mask = Image.new("L", (AVATAR_PX * scale, AVATAR_PX * scale), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, AVATAR_PX * scale - 1, AVATAR_PX * scale - 1), fill=255)
    disc.putalpha(mask.resize((AVATAR_PX, AVATAR_PX), Image.LANCZOS))
    return disc


def build_avatars() -> None:
    out = ASSETS / "avatars"
    out.mkdir(parents=True, exist_ok=True)
    for sheet, ids in SHEETS.items():
        img = Image.open(SRC / sheet)
        cw, ch = img.width // 3, img.height // 2
        for i, oid in enumerate(ids):
            x, y = (i % 3) * cw, (i // 3) * ch
            save_webp(medallion(img.crop((x, y, x + cw, y + ch))), out / f"{oid}.webp")


def build_backgrounds() -> None:
    wide = Image.open(SRC / "keyart-wide.png").convert("RGB")
    save_webp(wide.resize((1440, round(1440 * wide.height / wide.width)), Image.LANCZOS), ASSETS / "keyart-wide.webp")
    tall = Image.open(SRC / "keyart-tall.png").convert("RGB")
    save_webp(tall.resize((720, 1080), Image.LANCZOS), ASSETS / "keyart-tall.webp")
    board = Image.open(SRC / "board.png").convert("RGB")
    save_webp(board.resize((900, 900), Image.LANCZOS), ASSETS / "board.webp")


def fit_font(draw: ImageDraw.ImageDraw, text: str, max_w: int, size: int) -> ImageFont.FreeTypeFont:
    while True:
        font = ImageFont.truetype(str(FONT), size)
        box = draw.textbbox((0, 0), text, font=font)
        if box[2] - box[0] <= max_w:
            return font
        size = int(size * 0.94)


def title_overlay(img: Image.Image, top_frac: float, width_frac: float) -> Image.Image:
    """Gold title with a dark outline and glow, centred horizontally at top_frac of the height."""
    w, h = img.size
    base = img.convert("RGBA")
    draw = ImageDraw.Draw(base)
    font = fit_font(draw, TITLE, int(w * width_frac), int(h * 0.2))
    box = draw.textbbox((0, 0), TITLE, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    x = (w - tw) // 2 - box[0]
    y = int(h * top_frac) - box[1]
    stroke = max(4, font.size // 14)

    glow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).text((x, y), TITLE, font=font, fill=(255, 200, 80, 200), stroke_width=stroke * 2)
    base = Image.alpha_composite(base, glow.filter(ImageFilter.GaussianBlur(font.size // 6)))

    mask = Image.new("L", base.size, 0)
    ImageDraw.Draw(mask).text((x, y), TITLE, font=font, fill=255)
    gradient = Image.new("RGBA", base.size)
    gdraw = ImageDraw.Draw(gradient)
    for row in range(y + box[1], y + box[1] + th + 1):
        t = (row - y - box[1]) / max(th, 1)
        top, bottom = (255, 248, 210), (255, 176, 40)
        gdraw.line([(0, row), (w, row)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,))
    outline = Image.new("RGBA", base.size, (0, 0, 0, 0))
    ImageDraw.Draw(outline).text((x, y), TITLE, font=font, fill=(40, 20, 0, 255),
                                 stroke_width=stroke, stroke_fill=(40, 20, 0, 255))
    base = Image.alpha_composite(base, outline)
    base.paste(gradient, (0, 0), mask)
    return base.convert("RGB")


def build_covers() -> None:
    COVERS.mkdir(parents=True, exist_ok=True)
    wide = Image.open(SRC / "keyart-wide.png").convert("RGB")
    tall = Image.open(SRC / "keyart-tall.png").convert("RGB")
    side = wide.height
    left = (wide.width - side) // 2
    jobs = {
        "1920x1080": (wide.resize((1920, 1080), Image.LANCZOS), 0.09, 0.62),
        "800x1200": (tall.resize((800, 1200), Image.LANCZOS), 0.1, 0.86),
        "800x800": (wide.crop((left, 0, left + side, side)).resize((800, 800), Image.LANCZOS), 0.07, 0.86),
    }
    for name, (frame, top, width) in jobs.items():
        path = COVERS / f"cover-{name}.png"
        title_overlay(frame, top, width).save(path, optimize=True)
        print(path, Image.open(path).size, f"{path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    ASSETS.mkdir(parents=True, exist_ok=True)
    build_avatars()
    build_backgrounds()
    build_covers()
