"""Export all 55 groups in 小标题合集-55个.psd.

Usage: python scripts/psd/extract_section.py /path/to/小标题合集-55个.psd
Requires psd-tools[composite]==1.27.0, Pillow, numpy and scipy.
"""
import argparse
import json
import logging
import re
from pathlib import Path

import numpy as np
from PIL import Image
from psd_tools import PSDImage
from scipy.ndimage import distance_transform_edt
from extract_framed import font_traits

DEFAULT_OUTPUT = Path(__file__).resolve().parents[2] / "src/assets/psd-titles/section"
NAMES = [
    "斜切双语蓝带", "光环斜纹栏", "阶梯折线栏", "双侧三角导向栏", "蓝光斜角下轨",
    "同心圆细线栏", "切角扫描栏", "三角斜纹渐变栏", "对称折角托架", "双黄灯中置栏",
    "双语分段下划线", "荧蓝矩形舱", "折顶箭簇栏", "金色端点铭牌", "蓝色渐变横幅",
    "三点纹理横栏", "极简蓝面横栏", "菱点发光基线", "斜台阶下轨", "对称箭簇流光线",
    "菱点折线导轨", "双向箭头横栏", "金色侧标渐变栏", "折线斜纹尾轨", "方框双色底线",
    "环点折线底座", "斜杠开放线框", "角标侧翼横栏", "点阵渐变横栏", "菱箭电路横栏",
    "斜纹居中横栏", "双侧六角节点", "环点电路线框", "渐变下沿标题", "弧翼对称标题",
    "双翼下沉导轨", "微型箭头电路栏", "锁定框渐变栏", "菱形黄芯横栏", "双点箭头横栏",
    "端角框线标题", "斜角双色下轨", "图集封面题签", "方形图标数据栏", "双语发光下划线",
    "橙环轨道标题", "扫描栅格标题", "橙蓝折角双语栏", "折翼光点双语栏", "线框三角标题",
    "大字分色数据栏", "图标斜体文字栏", "方格青光标题", "水位监测双语栏", "双轨斜纹数据栏",
]


def crop_model(group, bounds, skip=None):
    def include(layer):
        return layer.is_visible() and layer is not skip
    return np.asarray(group.composite(viewport=bounds, layer_filter=include).convert("RGBA"))


def over_background(rgba, background):
    alpha = rgba[..., 3:4].astype(np.float32) / 255
    return rgba[..., :3] * alpha + background * (1 - alpha)


def unmatte(rgb, coverage, background):
    """Retain layer coverage and recover Photoshop's merged colors, including layer effects.

    Unsupported glow/shadow fringes can extend past psd-tools' coverage. The smallest
    representable alpha for their actual RGB retains that light on a transparent canvas.
    """
    rgb = np.asarray(rgb, dtype=np.float32)
    delta = rgb - background
    required = np.maximum(delta / np.maximum(1, 255 - background), -delta / np.maximum(1, background))
    alpha = np.maximum(coverage, np.ceil(255 * np.max(required, axis=2))).clip(0, 255).astype(np.uint8)
    color = background + delta / np.maximum(1 / 255, alpha[..., None] / 255)
    out = np.dstack((np.rint(color).clip(0, 255).astype(np.uint8), alpha))
    out[alpha == 0] = 0
    return Image.fromarray(out, "RGBA")


def cell_bounds(titles, occupancy):
    height, width = occupancy.shape
    mid = width // 2
    centers = {number: (title.top + title.bottom) // 2 for number, title in titles.items()}
    footer = (centers[43] + min(y for n, y in centers.items() if n != 43)) // 2
    assert not occupancy[footer, :].any()
    assert not occupancy[footer:, mid].any()
    bounds = {43: (0, 0, width, footer)}
    for left, right in ((0, mid), (mid, width)):
        column = sorted((n for n in centers if n != 43 and left <= titles[n].left < right), key=centers.get)
        breaks = [footer]
        rows = np.any(occupancy[:, left:right], axis=1)
        for a, b in zip(column, column[1:]):
            # Choose a plain horizontal gutter between the two source titles.
            ys = np.flatnonzero(~rows[centers[a]:centers[b]]) + centers[a]
            runs = np.split(ys, np.flatnonzero(np.diff(ys) > 1) + 1)
            gutter = max(runs, key=len)
            assert len(gutter) > 1, f"Missing gutter between groups {a} and {b}"
            breaks.append(int(gutter[len(gutter) // 2]))
        breaks.append(height)
        for n, top, bottom in zip(column, breaks, breaks[1:]):
            bounds[n] = (left, top, right, bottom)
    return bounds


def main_type(group):
    visible = (l for l in group.descendants() if l.kind == "type" and l.is_visible())
    return max(visible, key=lambda l: (l.height, l.width))


def remove_title(source_rgb, full, clean, background, title, bounds):
    """Keep original effects outside the headline, including any secondary text.

    Inside its glyphs and outer effects use the PSD group composited without that one
    layer. Interpolate the merged-vs-rendered color correction along each scanline
    across the affected region to retain underlying panel gradients and hairlines.
    """
    left, top, right, bottom = bounds
    stamp = Image.new("L", (right - left, bottom - top))
    stamp.paste(title.topil().getchannel("A"), (title.left - left, title.top - top))
    glyph = np.asarray(stamp) > 0
    radius = 0
    for effect in title.effects:
        if effect.enabled and effect.name in ("OuterGlow", "DropShadow", "Stroke"):
            radius = max(radius, np.ceil(float(effect.size) * 1.55 + float(getattr(effect, "distance", 0))))
    affected = distance_transform_edt(~glyph) <= radius
    src = source_rgb.astype(np.float32)
    clean_base = over_background(clean, background)
    residual = src - over_background(full, background)
    restored = src.copy()
    for y in np.flatnonzero(affected.any(axis=1)):
        xs = np.flatnonzero(affected[y])
        kept = np.flatnonzero(~affected[y])
        for channel in range(3):
            correction = np.interp(xs, kept, residual[y, kept, channel]) if len(kept) else 0
            # A transparent underlying pixel has no panel gradient to correct.
            # In particular, do not extend a neighbouring subtitle into empty space.
            coverage = np.minimum(1, clean[y, xs, 3].astype(np.float32) / 32)
            restored[y, xs, channel] = clean_base[y, xs, channel] + correction * coverage
    restored = np.rint(restored).clip(0, 255).astype(np.uint8)
    return unmatte(restored, clean[..., 3], background), glyph


def run(source, dest):
    logging.getLogger("psd_tools").setLevel(logging.ERROR)
    psd = PSDImage.open(source)
    groups = {int(re.search(r"(\d+)$", l.name).group(1)): l for l in psd if l.is_group()}
    assert set(groups) == set(range(1, 56)), "Expected the original 55 numbered groups"
    base = next(l for l in psd if not l.is_group())
    extrema = base.topil().getextrema()
    assert all(low == high for low, high in extrema), "This source should have a uniform backing layer"
    bg = np.array([v[0] for v in extrema[:3]], dtype=np.float32)
    merged = np.asarray(psd.topil().convert("RGB"))
    used = np.any(merged != bg, axis=2)
    titles = {n: main_type(group) for n, group in groups.items()}
    cells = cell_bounds(titles, used)
    dest.mkdir(parents=True, exist_ok=True)
    items = []
    for n in sorted(groups):
        group = groups[n]
        title = titles[n]
        x0, y0, x1, y1 = cells[n]
        cell_model = crop_model(group, cells[n])
        # Pixels matching the backing color can be real panel geometry. Retain
        # their solid area without centring an asset around invisible layer noise.
        # Even a one-level *visible* glow is included regardless of its opacity.
        yy, xx = np.nonzero(used[y0:y1, x0:x1] | (cell_model[..., 3] >= 32))
        assert xx.size
        # Three clear pixels protect antialiasing at the original asset edge.
        bounds = (max(x0, x0 + int(xx.min()) - 3), max(y0, y0 + int(yy.min()) - 3),
                  min(x1, x0 + int(xx.max()) + 4), min(y1, y0 + int(yy.max()) + 4))
        l, t, r, b = bounds
        original = merged[t:b, l:r]
        full = cell_model[t-y0:b-y0, l-x0:r-x0]
        clean = crop_model(group, bounds, skip=title)
        image = unmatte(original, full[..., 3], bg)
        artwork, glyph = remove_title(original, full, clean, bg, title, bounds)
        key = f"section-{n:03d}"
        filename = key + ".webp"
        artname = key + "-art.webp"
        image.save(dest / filename, lossless=True, method=5, exact=True)
        artwork.save(dest / artname, lossless=True, method=5, exact=True)
        # Round-trip over the source matte. WebP stays lossless on transparent edges.
        actual = over_background(np.asarray(Image.open(dest / filename)), bg)
        assert np.abs(np.rint(actual) - original).max() <= 1, key
        style = title.engine_dict["StyleRun"]["RunArray"][0]["StyleSheet"]["StyleSheetData"]
        solid = np.asarray(title.topil().getchannel("A")) >= 220
        ink = merged[title.top:title.bottom, title.left:title.right][solid]
        color = np.median(ink, axis=0) if len(ink) else (236, 248, 255)
        # The orbit logo (46) and square file icon (52) anchor a left-aligned caption.
        centered = n not in (46, 52) and abs((title.left + title.right) / 2 - (l + r) / 2) < (r - l) * .1
        text = title.text.strip()
        if int(style.get("FontCaps", 0)) == 2:
            text = text.upper()
        box = {"x": title.left - l, "y": title.top - t, "width": title.width, "height": title.height,
               "fontSize": round(float(style.get("FontSize", title.height)) * title.transform[3], 2),
               "color": "#" + "".join(f"{round(float(v)):02X}" for v in color),
               "align": "center" if centered else "left", "text": text, **font_traits(title)}
        assert np.any(glyph) and np.any(np.asarray(image) != np.asarray(artwork)), key
        items.append({"id": key, "name": f"小标题 {n:02d} · {NAMES[n-1]}", "source": source.name,
                      "sourceIndex": n, "sourceGroup": group.name, "width": image.width, "height": image.height,
                      "image": filename, "artwork": artname, "textBox": box, "sourceBounds": list(bounds),
                      **({"role": "cover"} if n == 43 else {})})
        print(f"{key}: {image.width} × {image.height}", flush=True)
    (dest / "catalog.json").write_text(json.dumps(items, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path, nargs="?", default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    run(args.source, args.destination)
