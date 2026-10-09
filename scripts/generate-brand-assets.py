"""Render native brand PNGs from the leaf path used by BotanicalLeaf.tsx.

Run with Python and Pillow when the brand artwork needs to be regenerated.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
IMAGES = ROOT / "assets" / "images"
SIZE = 1024
SCALE = 3

IVORY = "#F7F5F0"
SAGE = "#5F9270"
DEEP_GREEN = "#4F7E5E"
SOFT_GREEN = "#DDE9DF"
CHARCOAL = "#19212D"
DARK_CANVAS = "#141815"
DARK_SAGE = "#78A986"
DARK_TEXT = "#F4F4EF"


def cubic(start, control1, control2, end, steps=40):
    points = []
    for index in range(1, steps + 1):
        t = index / steps
        inverse = 1 - t
        points.append(
            (
                inverse**3 * start[0]
                + 3 * inverse**2 * t * control1[0]
                + 3 * inverse * t**2 * control2[0]
                + t**3 * end[0],
                inverse**3 * start[1]
                + 3 * inverse**2 * t * control1[1]
                + 3 * inverse * t**2 * control2[1]
                + t**3 * end[1],
            )
        )
    return points


def leaf_outline():
    # Matches the two paths in src/components/BotanicalLeaf.tsx.
    tip = (26.5, 3.5)
    left = (7, 18.4)
    base = (14.8, 26.3)
    return (
        [tip]
        + cubic(tip, (15.5, 4.5), (7, 9.6), left)
        + cubic(left, (7, 23.2), (10.5, 26.3), base)
        + cubic(base, (23.3, 26.3), (26.8, 17), tip)
    )


def create_canvas(background=None):
    color = background if background is not None else (0, 0, 0, 0)
    return Image.new("RGBA", (SIZE * SCALE, SIZE * SCALE), color)


def point(position, unit, center):
    return (
        (center[0] + (position[0] - 16) * unit) * SCALE,
        (center[1] + (position[1] - 16) * unit) * SCALE,
    )


def draw_leaf(canvas, center, unit, fill, vein):
    draw = ImageDraw.Draw(canvas)
    draw.polygon([point(p, unit, center) for p in leaf_outline()], fill=fill)

    start = (5.5, 29)
    end = (24, 7)
    vein_points = [start] + cubic(start, (9.5, 19), (16, 12.2), end)
    draw.line(
        [point(p, unit, center) for p in vein_points],
        fill=vein,
        width=round(1.7 * unit * SCALE),
        joint="curve",
    )
    radius = 0.85 * unit * SCALE
    for endpoint in (start, end):
        x, y = point(endpoint, unit, center)
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=vein)


def save(canvas, name, size=SIZE):
    canvas.resize((size, size), Image.Resampling.LANCZOS).save(IMAGES / name, optimize=True)


def make_icon():
    canvas = create_canvas(IVORY)
    draw = ImageDraw.Draw(canvas)
    radius = 370 * SCALE
    center = 512 * SCALE
    draw.ellipse((center - radius, center - radius, center + radius, center + radius), fill=SOFT_GREEN)
    draw_leaf(canvas, (512, 512), 21.5, SAGE, DEEP_GREEN)
    save(canvas, "icon.png")
    save(canvas, "favicon.png", 128)


def make_android_icon():
    foreground = create_canvas()
    draw_leaf(foreground, (512, 512), 19, SAGE, DEEP_GREEN)
    save(foreground, "android-icon-foreground.png")

    monochrome = create_canvas()
    draw_leaf(monochrome, (512, 512), 19, "#FFFFFF", "#FFFFFF")
    save(monochrome, "android-icon-monochrome.png")


def make_splash(name, leaf_color, vein_color, text_color):
    canvas = create_canvas()
    draw_leaf(canvas, (512, 365), 15, leaf_color, vein_color)

    font_path = Path("C:/Windows/Fonts/seguisb.ttf")
    font = ImageFont.truetype(str(font_path), 122 * SCALE)
    draw = ImageDraw.Draw(canvas)
    draw.text((512 * SCALE, 681 * SCALE), "Pomodoro", font=font, fill=text_color, anchor="mm")
    save(canvas, name)


def make_splash_preview():
    preview = Image.new("RGBA", (390, 844), IVORY)
    splash = Image.open(IMAGES / "splash-icon.png").convert("RGBA")
    preview.alpha_composite(splash.resize((240, 240), Image.Resampling.LANCZOS), (75, 302))
    preview.convert("RGB").save(ROOT / "design" / "Splash Screen Preview.png", optimize=True)


def main():
    IMAGES.mkdir(parents=True, exist_ok=True)
    make_icon()
    make_android_icon()
    make_splash("splash-icon.png", SAGE, DEEP_GREEN, CHARCOAL)
    make_splash("splash-icon-dark.png", DARK_SAGE, SOFT_GREEN, DARK_TEXT)
    make_splash_preview()


if __name__ == "__main__":
    main()
