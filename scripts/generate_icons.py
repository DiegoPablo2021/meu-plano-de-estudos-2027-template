"""Generate the PWA icons from simple shapes. Requires Pillow."""

from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]


def make_icon(size: int) -> None:
    scale = size / 512
    image = Image.new("RGB", (size, size), "#081a33")
    draw = ImageDraw.Draw(image)

    def box(coords):
        return tuple(round(value * scale) for value in coords)

    draw.rounded_rectangle(box((56, 56, 456, 456)), radius=round(88 * scale), fill="#16345d")
    draw.line([box((130, 140))[:2], box((130, 355))[:2], box((256, 381))[:2]], fill="#f4f8ff", width=round(22 * scale), joint="curve")
    draw.line([box((382, 140))[:2], box((382, 355))[:2], box((256, 381))[:2]], fill="#f4f8ff", width=round(22 * scale), joint="curve")
    draw.line([box((130, 140))[:2], box((256, 164))[:2], box((382, 140))[:2]], fill="#f4f8ff", width=round(22 * scale), joint="curve")
    draw.line([box((256, 164))[:2], box((256, 381))[:2]], fill="#78a7ff", width=round(18 * scale))
    for y in (205, 265):
        draw.line([box((157, y))[:2], box((220, y + 9))[:2]], fill="#78a7ff", width=round(12 * scale))
        draw.line([box((292, y + 9))[:2], box((355, y))[:2]], fill="#78a7ff", width=round(12 * scale))
    image.save(ROOT / f"icon-{size}.png")


for dimension in (192, 512):
    make_icon(dimension)
