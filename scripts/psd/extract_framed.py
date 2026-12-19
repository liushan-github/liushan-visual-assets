"""Extract the numbered 小标题边框 groups from 小标题加框合集-35个.psd.

Run with Python, psd-tools[composite]>=1.27, Pillow, NumPy, and SciPy.
The saved Photoshop composite supplies the source colors. Black/white
composites of the isolated group recover transparency, including screen glows.
"""

import argparse
import json
import math
import re
from pathlib import Path

import numpy as np
from PIL import Image
from psd_tools import PSDImage
from scipy.ndimage import distance_transform_edt, gaussian_filter


SOURCE = "小标题加框合集-35个.psd"
BASE = Path(__file__).resolve().parents[2]
DEST = BASE / "src/assets/psd-titles/framed"


def visible(layer):
    return layer.is_visible()


def render_on(group, rect, color, keep):
    return np.asarray(group.composite(viewport=rect, color=color, alpha=1,
                                      layer_filter=keep).convert("RGB"), dtype=np.float32)


def opacity(black, white):
    return np.clip(255 - np.min(white - black, axis=2), 0, 255)


def unmatte(observed, alpha, bg):
    """Choose a valid straight-alpha color which reproduces the saved source."""
    delta = observed - bg
    minimum = np.maximum(delta / (255 - bg), -delta / bg).max(axis=2)
    a = np.rint(np.maximum(alpha, minimum * 255)).clip(0, 255)
    rgb = bg + delta * 255 / np.maximum(a[..., None], 1)
    out = np.dstack((np.rint(rgb).clip(0, 255), a)).astype("uint8")
    out[a == 0, :3] = 0
    return Image.fromarray(out)


def editable_text(group):
    candidates = [layer for layer in group.descendants()
                  if layer.kind == "type" and layer.is_visible()]
    return next(layer for layer in candidates if re.search(r"[\u3400-\u9fff]", layer.text))


def dominant_style(layer):
    engine = layer.engine_dict
    styles = engine["StyleRun"]["RunArray"]
    lengths = engine["StyleRun"]["RunLengthArray"]
    run = styles[max(range(len(styles)), key=lambda i: int(lengths[i]))]
    sheet = run["StyleSheet"]
    resources = layer.resource_dict
    normal = int(sheet.get("DefaultStyleSheet", resources.get("TheNormalStyleSheet", 0)))
    style = dict(resources["StyleSheetSet"][normal]["StyleSheetData"])
    style.update(engine["StyleRun"].get("DefaultRunData", {}).get("StyleSheet", {}).get("StyleSheetData", {}))
    style.update(sheet["StyleSheetData"])
    return style


def font_traits(layer):
    """CSS traits for the predominant text run, preserving the PostScript face name.

    The PSD FontSet stores the face name. Resolve conventional weight suffixes
    and Photoshop's explicit faux-bold/italic flags without loading font files.
    """
    style = dominant_style(layer)
    font = layer.resource_dict["FontSet"][int(style["Font"])]["Name"].value
    face = font.lower()
    weights = [
        (r"thin|hairline", 100), (r"extralight|ultralight", 200), (r"light", 300),
        (r"extrabold|ultrabold", 800), (r"semibold|demibold", 600),
        (r"black|heavy", 900), (r"bold|[-_]bd(?:[-_]|$)|^alibaba-puhuiti-b$", 700),
        (r"medium", 500),
    ]
    weight_code = re.search(r"w([1-9])(?:[-_]|$)", face)
    weight = next((n for pattern, n in weights if re.search(pattern, face)),
                  int(weight_code.group(1)) * 100 if weight_code else 400)
    if bool(style.get("FauxBold", False)):
        weight = min(900, max(700, weight + 200))
    italic = bool(style.get("FauxItalic", False)) or bool(re.search(r"italic|oblique|[-_]it$", face))
    return {"fontFamily": font, "fontWeight": weight, "italic": italic}


def font_info(layer):
    engine = layer.engine_dict
    style = dominant_style(layer)
    rgba = style.get("FillColor", {}).get("Values", [1, 1, 1, 1])
    rgb = "".join(f"{round(255 * float(c)):02x}" for c in rgba[1:4])
    paragraph = engine["ParagraphRun"]["RunArray"][0]["ParagraphSheet"]["Properties"]
    align = {0: "left", 1: "right", 2: "center"}.get(int(paragraph.get("Justification", 0)), "left")
    a, b, c, d, _, _ = layer.transform
    return round(float(style["FontSize"]) * math.hypot(c, d), 2), "#" + rgb, align


def core_bounds(group, i):
    if i == 14:
        # Its oversized hatch texture extends into neighboring styles. The
        # visible frame is bounded by its vector layers.
        shapes = [l.effects_bbox for l in group.descendants() if l.kind == "shape" and l.is_visible()]
        return (min(b[0] for b in shapes), min(b[1] for b in shapes),
                max(b[2] for b in shapes), max(b[3] for b in shapes))
    return group.effects_bbox


def distance_to_box(xx, yy, bounds):
    x1, y1, x2, y2 = bounds
    return np.maximum(0, np.maximum(x1 - xx, xx - x2 + 1)) ** 2 + np.maximum(0, np.maximum(y1 - yy, yy - y2 + 1)) ** 2


def remove_title(source, under, text_rect, title, group, index):
    """Keep source pixels outside the main glyphs and their Photoshop glow.

    Reconstruct the matte using undisturbed samples from the same horizontal
    rail. For patterned skins, the underlying PSD layers supply texture and
    pattern phase; calibrate their contrast against the saved source.
    """
    ax, ay, bx, by = text_rect
    x1, y1, x2, y2 = title.bbox
    l, r = max(ax, x1 - 11), min(bx - 1, x2 + 11)
    for sibling in group.descendants():
        if sibling.kind == "type" and sibling is not title and sibling.is_visible():
            sx1, sy1, sx2, sy2 = sibling.bbox
            if x2 < sx1 and sy1 < y2 + 12 and sy2 > y1 - 12:
                r = min(r, (sx1 + x2) // 2)
    l, r = l - ax, r - ax
    v, b = max(ay, y1 - 13) - ay, min(by, y2 + 13) - ay
    mix = np.linspace(0, 1, r-l+1)[None, :, None]

    def interpolate_rows(image):
        lhs = np.median(image[v:b, max(0,l-1):l+1], axis=1)[:, None, :]
        rhs = np.median(image[v:b, r:min(image.shape[1],r+2)], axis=1)[:, None, :]
        return (1-mix) * lhs + mix * rhs

    patch = interpolate_rows(source)
    if index in (10, 29):
        outside = np.ones(source.shape[:2], dtype=bool)
        outside[v:b, l:r+1] = False
        raw_texture = under - gaussian_filter(under, (2.5, 2.5, 0))
        actual_texture = source - gaussian_filter(source, (2.5, 2.5, 0))
        denom = np.sum(raw_texture[outside] ** 2, axis=0)
        gain = np.clip(np.sum(raw_texture[outside] * actual_texture[outside], axis=0) / np.maximum(denom, 1), 0, 1.5)
        patch += (under[v:b, l:r+1] - interpolate_rows(under)) * gain
    matte = np.zeros(source.shape[:2], dtype=bool)
    matte[v:b, l:r+1] = True
    weight = np.minimum(1, distance_transform_edt(matte)[v:b, l:r+1] / 4)[...,None]
    cleaned = source.copy()
    cleaned[v:b, l:r+1] = (1-weight) * source[v:b,l:r+1] + weight * patch.clip(0,255)
    return cleaned

def export_group(group, index, merged, bg, out, all_bounds):
    title = editable_text(group)
    x1, y1, x2, y2 = all_bounds[index]
    rect = max(0,x1-128), max(0,y1-128), min(merged.width,x2+128), min(merged.height,y2+128)
    left, top, right, bottom = rect
    def without_title(layer):
        return visible(layer) and layer is not title

    black = render_on(group, rect, 0, without_title)
    white = render_on(group, rect, 1, without_title)
    base_alpha = opacity(black, white)
    alpha = base_alpha.copy()
    source = np.asarray(merged.crop(rect), dtype=np.float32)
    clean = source.copy()

    tx1, ty1, tx2, ty2 = title.effects_bbox
    text_rect = max(left, tx1 - 28), max(top, ty1 - 28), min(right, tx2 + 28), min(bottom, ty2 + 28)
    ax, ay, bx, by = text_rect
    area = np.s_[ay-top:by-top, ax-left:bx-left]
    alpha[area] = opacity(render_on(group, text_rect, 0, visible), render_on(group, text_rect, 1, visible))

    backdrop = tuple(bg / 255)
    with_type = render_on(group, text_rect, backdrop, visible)
    no_type = render_on(group, text_rect, backdrop, without_title)
    changed = np.abs(with_type - no_type).max(axis=2) > 0
    if not changed.any():
        raise ValueError(f"No editable glyphs at {index}: {title.text}")
    clean[area] = remove_title(source[area], no_type, text_rect, title, group, index)

    # Assign faint outer shadows from the saved composite to the nearest
    # numbered frame. This preserves Photoshop-only effects beyond vector and
    # layer bounds and keeps neighboring styles off the transparent canvas.
    yy, xx = np.ogrid[top:bottom, left:right]
    own = distance_to_box(xx, yy, all_bounds[index])
    safe = np.ones(own.shape, dtype=bool)
    for other, bounds in all_bounds.items():
        if other == index or bounds[2] < left - 128 or bounds[0] > right + 128 or bounds[3] < top - 128 or bounds[1] > bottom + 128:
            continue
        competing = distance_to_box(xx, yy, bounds)
        safe &= (own <= competing) if index < other else (own < competing)
    predicted = black + (white-black) * bg / 255
    disagreement = np.abs(predicted-bg).max(axis=2)
    for image, matte in [(clean, base_alpha), (source, alpha)]:
        actual = np.abs(image-bg).max(axis=2)
        scale = np.where(disagreement > 10, np.minimum(1,(actual+1) / np.maximum(disagreement, 1)), 1)
        matte *= scale
        matte[(actual == 0) | ~safe] = 0
        image[~safe] = bg
    original = unmatte(source, alpha, bg)
    artwork = unmatte(clean, base_alpha, bg)
    crop = original.getchannel("A").getbbox()
    if not crop:
        raise ValueError(f"Empty group {index}")
    # Exactly the same viewport serves original and editable modes.
    original = original.crop(crop)
    artwork = artwork.crop(crop)
    name = f"framed-{index:03}"
    original.save(out / f"{name}.webp", lossless=True, method=4)
    artwork.save(out / f"{name}-art.webp", lossless=True, method=4)
    x1, y1, x2, y2 = title.bbox
    origin_x, origin_y = left + crop[0], top + crop[1]
    size, color, align = font_info(title)
    text_box = dict(x=x1-origin_x, y=y1-origin_y, width=x2-x1, height=y2-y1,
                    fontSize=size, color=color, align=align, text=title.text.strip(), **font_traits(title))
    if index == 24:
        text_box["vertical"] = True
    item = dict(id=name, name=f"小标题边框 {index:02}", source=SOURCE, sourceIndex=index, sourceGroup=group.name,
                width=original.width, height=original.height, image=f"{name}.webp",
                artwork=f"{name}-art.webp", textBox=text_box,
                sourceBounds=[origin_x, origin_y, left + crop[2], top + crop[3]])
    if index == 9:
        item.update(name="小标题带边框样式 · 图集题签", role="cover")
    return item


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--output", type=Path, default=DEST)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    psd = PSDImage.open(args.source)
    merged = psd.topil().convert("RGB")
    bg = np.array(merged.getpixel((0, 0)), dtype=np.float32)
    groups = sorted((int(g.name.rsplit("_", 1)[1]), g) for g in psd
                    if g.is_group() and re.fullmatch(r"小标题边框_\d+", g.name))
    if [n for n, _ in groups] != list(range(1, 36)):
        raise ValueError("Expected all 35 numbered top-level style groups")
    all_bounds = {n: core_bounds(group, n) for n, group in groups}
    entries = []
    for n, group in groups:
        entries.append(export_group(group, n, merged, bg, args.output, all_bounds))
        print(f"{n:02} {entries[-1]['sourceBounds']}", flush=True)
    (args.output / "catalog.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
