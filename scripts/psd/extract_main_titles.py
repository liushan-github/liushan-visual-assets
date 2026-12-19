"""Extract the four title sheets from the supplied PSD collection at their native pixel size.

Usage: python extract_main_titles.py SOURCES OUTPUT [--source key]
Requires NumPy, Pillow with WebP support, SciPy and psd-tools with its composite extras. Reads the layer table and composite
image directly. The source PSDs are opened read-only, one document at a time.
"""
import argparse
import json
import re
import struct
from pathlib import Path
from collections import Counter

import numpy as np
from PIL import Image

SOURCES = {
    "design": "可视化大屏标题栏设计素材.psd",
    "material": "大标题PSD素材.psd",
    "set62": "大标题合集-62个.psd",
    "set64": "大标题合集-64个.psd",
}


def unsigned(file, n):
    return int.from_bytes(file.read(n), "big")


def signed(file, n):
    return int.from_bytes(file.read(n), "big", signed=True)


def layer_table(f):
    header = f.read(26)
    channel_count, height, width, depth, mode = struct.unpack(">HIIHH", header[12:])
    if header[:6] != b"8BPS\x00\x01" or depth != 8 or mode != 3:
        raise ValueError("Expected an 8-bit RGB Photoshop PSD")
    for _ in range(2):
        f.seek(unsigned(f, 4), 1)
    mask_length = unsigned(f, 4)
    merged_offset = f.tell() + mask_length
    unsigned(f, 4)
    layers = []
    for i in range(abs(signed(f, 2))):
        rect = struct.unpack(">4i", f.read(16))  # top, left, bottom, right
        channels = [(signed(f, 2), unsigned(f, 4)) for _ in range(unsigned(f, 2))]
        f.read(4)
        blend = f.read(4)
        opacity, clipping, flags, _ = f.read(4)
        extra = unsigned(f, 4)
        end = f.tell() + extra
        f.seek(unsigned(f, 4), 1)
        f.seek(unsigned(f, 4), 1)
        length = unsigned(f, 1)
        name = f.read(length).decode("macroman")
        f.seek((-(1 + length)) % 4, 1)
        layer = dict(index=i, bounds=rect, channels=channels, opacity=opacity, blend=blend,
                     visible=not flags & 2, clipping=clipping)
        while f.tell() + 12 <= end:
            signature, tag = f.read(4), f.read(4)
            size = unsigned(f, 4)
            start = f.tell()
            if signature not in (b"8BIM", b"8B64") or start + size > end:
                break
            if tag == b"luni":
                name = f.read(unsigned(f, 4) * 2).decode("utf-16-be", "replace")
            elif tag in (b"lsct", b"lsdk"):
                layer["section"] = unsigned(f, 4)
            elif tag == b"TySh":
                descriptor = f.read(size)
                marker = b"EngineDatatdta"
                engine = descriptor.find(marker)
                if engine >= 0:
                    cursor = engine + len(marker)
                    count = int.from_bytes(descriptor[cursor:cursor+4], "big")
                    if cursor + 4 + count <= len(descriptor):
                        layer["engineData"] = (start + cursor + 4, count)
                pos = descriptor.find(b"Txt TEXT")
                if pos >= 0:
                    n = int.from_bytes(descriptor[pos + 8:pos + 12], "big")
                    layer["text"] = descriptor[pos + 12:pos + 12 + n * 2].decode("utf-16-be", "replace").strip("\0\r\n ")
            elif tag in (b"SoLd", b"SoLE", b"PlLd", b"plLd"):
                layer["placed"] = True
            elif tag in (b"lfx2", b"lrFX"):
                layer["fx"] = True
            f.seek(start + size + size % 2)
        f.seek(end)
        layer["name"] = name
        layers.append(layer)
    for layer in layers:
        layer["offset"] = f.tell()
        f.seek(sum(size for _, size in layer["channels"]), 1)
    parents = []
    for layer in reversed(layers):
        layer["parents"] = parents.copy()
        if layer.get("section") in (1, 2):
            parents.append(layer["index"])
        elif layer.get("section") == 3:
            parents.pop()
    return width, height, channel_count, merged_offset, layers


def decode(data, width, height, compression):
    if compression == 0:
        return np.frombuffer(data, np.uint8).reshape(height, width)
    if compression == 1:
        img = Image.frombytes("L", (width, height), data, "packbits", "L")
        return np.asarray(img)
    raise ValueError("Unsupported PSD channel compression " + str(compression))


def composite(f, offset, width, height, n):
    f.seek(offset)
    compression = unsigned(f, 2)
    sizes = np.frombuffer(f.read(2 * height * n), dtype=">u2").reshape(n, height).sum(axis=1)
    result = np.empty((height, width, 3), np.uint8)
    for channel in range(3):
        result[:, :, channel] = decode(f.read(int(sizes[channel])), width, height, compression)
    return result


def channel(f, layer, key):
    top, left, bottom, right = layer["bounds"]
    offset = layer["offset"]
    for chan, size in layer["channels"]:
        if chan == key:
            f.seek(offset)
            compression = unsigned(f, 2)
            if compression == 1:
                f.seek(2 * (bottom - top), 1)
            return decode(f.read(offset + size - f.tell()), right - left, bottom - top, compression)
        offset += size
    return None


def inside_layer(f, layer, box, key):
    """Read the requested pixel channel and align it to a common sheet rectangle."""
    x, y, right, bottom = box
    top, left, lower, edge = layer["bounds"]
    x0, y0, x1, y1 = max(x, left), max(y, top), min(right, edge), min(bottom, lower)
    output = np.zeros((bottom - y, right - x), np.uint8)
    if x0 < x1 and y0 < y1:
        raw = channel(f, layer, key)
        if raw is not None:
            output[y0-y:y1-y, x0-x:x1-x] = raw[y0-top:y1-top, x0-left:x1-left]
    return output


def main_text(leaves, width):
    """Identify the primary type run using its content and glyph metrics, excluding telemetry."""
    candidates = []
    for layer in leaves:
        text = layer.get("text", "")
        y, x, b, r = layer["bounds"]
        if not text or r-x < 60 or b-y < 14 or r <= 0 or x >= width:
            continue
        if re.search('年.*月|星期|^\\d|风力|模块切换|功能模块|℃|TIME|一级模块|全流程|全方位|全角度|全领域', text, re.I):
            continue
        score = (b-y) * min(1.3, (r-x)/180) * (.55 + .45*layer['opacity']/255) * (1.0 if re.search(r'[\u3400-\u9fff]', text) else .65)
        candidates.append((score, layer))
    return max(candidates, key=lambda pair: pair[0])[1] if candidates else None


def group_rows(layers, width, height, key):
    out = []
    for group in layers:
        if len(group["parents"]) != (1 if key == "design" else 0) or group.get("section") not in (1, 2):
            continue
        if not re.fullmatch(r"(TOP|样式)?\d+", group["name"]):
            continue
        children = [l for l in layers if group["index"] in l["parents"] and l["visible"]
                    and all(layers[idx]["visible"] for idx in l["parents"])
                    and l["bounds"][0] < l["bounds"][2] and l["bounds"][3] > 0
                    and l["bounds"][1] < width and l["bounds"][0] < height]
        if key == "set62" and group["name"] in ("60", "61"):
            # These two titles are individual smart objects; the visible wording
            # differs from their old layer name and was verified on the source film.
            for child in children:
                if child.get("placed") and child["name"] == "南昌市重点推荐项目信息平台":
                    child["text"] = "某网络科技数据可视化"
        title = main_text(children, width)
        if title:
            y, _, bottom, _ = title["bounds"]
            anchor = (y + bottom) / 2
        else:
            anchor = np.median([(l["bounds"][0] + l["bounds"][2]) / 2 for l in children])
        out.append(dict(name=group["name"], leaves=children, title=title, anchor=anchor))
    return sorted(out, key=lambda r: r["anchor"])


def layer_document(f):
    """Keep raster caches and styles but skip GB-scale linked smart-object originals."""
    import io
    from psd_tools import PSDImage

    f.seek(26)
    for _ in range(2):
        f.seek(unsigned(f, 4), 1)
    prefix_len = f.tell()
    mask_length = unsigned(f, 4)
    mask_end = f.tell() + mask_length
    layer_info_size = unsigned(f, 4)
    f.seek(layer_info_size, 1)
    f.seek(unsigned(f, 4), 1)
    patterns = bytearray()
    while f.tell() + 12 <= mask_end:
        tag = f.read(8)
        size = unsigned(f, 4)
        padded = size + (-size) % 4
        if tag[:4] not in (b"8BIM", b"8B64"):
            break
        if tag[4:] in (b"Patt", b"Pat2", b"Pat3"):
            patterns.extend(tag + struct.pack(">I", size) + f.read(padded))
        else:
            f.seek(padded, 1)
    f.seek(0)
    stream = io.BytesIO(f.read(prefix_len))
    stream.seek(0, 2)
    stream.write(struct.pack(">II", layer_info_size + 8 + len(patterns), layer_info_size))
    f.seek(prefix_len + 8)
    for _ in range(0, layer_info_size, 1048576):
        stream.write(f.read(min(1048576, layer_info_size - _)))
    stream.write(bytes(4))  # No global mask.
    stream.write(patterns)
    stream.write(bytes(2))  # No flattened image in the layer-only view.
    stream.seek(0)
    try:
        from psd_tools.psd.parse_limits import ParseLimits
    except ImportError:
        return PSDImage.open(stream)
    return PSDImage.open(stream, parse_limits=ParseLimits(max_objects=6000000))


def backdrop(f, layers, image, key):
    if key == "design":
        # This board uses a low-opacity luminosity texture. A local gray reference
        # preserves its source position, including the fine printed grid.
        raw = [channel(f, layers[2], i)[:, :image.shape[1]].astype(np.float32) for i in range(3)]
        gray = np.rint(.3 * (.3*raw[0] + .59*raw[1] + .11*raw[2]) + 1).clip(0, 255).astype(np.uint8)
        # In untouched grayscale areas the composite is the exact backing plate.
        maxdev = np.abs(image.astype(np.int16) - gray[:, :, None]).max(2)
        neutral = (image.max(2) == image.min(2)) & ((maxdev < 10) | (image[:, :, 0] < 54))
        gray[neutral] = image[:, :, 0][neutral]
        return gray[:, :, None]
    base = np.array([3, 14, 33] if key == "set62" else [3, 12, 23], dtype=np.uint8)
    if key != "material":
        return np.broadcast_to(base, image.shape)
    h, w = image.shape[:2]
    back = np.empty_like(image)
    back[:] = base
    for layer in layers:
        if not layer["name"].startswith("GRID") or not layer["visible"]:
            continue
        top, _, lower, _ = layer["bounds"]
        y, end = max(0, top), min(lower, h)
        if end <= y:
            continue
        alpha = inside_layer(f, layer, (0, y, w, end), -1).astype(np.float32)[:, :, None] / 255
        back[y:end] = np.rint(back[y:end] * (1 - alpha) + 255 * alpha)
    return back


def unmatte(rgb, background, threshold):
    """Solve source-over against the actual board. Preserve the composite colors on that board."""
    orig = rgb.astype(np.float32)
    back = background.astype(np.float32)
    delta = orig - back
    minimum = np.maximum(delta / np.maximum(1, 255-back), -delta / np.maximum(1, back)).max(2)
    alpha = np.minimum(1, 1.4 * np.sqrt(minimum.clip(0, 1)))
    alpha[np.abs(delta).max(2) <= threshold] = 0
    byte_alpha = np.rint(alpha * 255).astype(np.uint8)
    colors = np.rint(back + delta / np.maximum(1, byte_alpha[:, :, None]) * 255).clip(0, 255).astype(np.uint8)
    colors[byte_alpha == 0] = 0
    return np.dstack((colors, byte_alpha))


def trimmed_bounds(alpha):
    """Ignore isolated single-pixel board noise but retain soft highlights and fine lines."""
    ys, xs = np.nonzero(alpha > 7)
    if not len(xs):
        return (0, 0, alpha.shape[1], alpha.shape[0])
    return (max(0, xs.min()-1), max(0, ys.min()-1),
            min(alpha.shape[1], xs.max()+2), min(alpha.shape[0], ys.max()+2))


def row_limits(image, back, groups, key):
    height = len(image)
    profile = np.empty(height)
    for y in range(0, height, 200):
        delta = np.abs(image[y:y+200].astype(np.int16) - back[y:y+200].astype(np.int16)).max(2)
        profile[y:y+200] = np.maximum(0, delta - (6 if key == "design" else 1)).mean(1)
    anchors = [g["anchor"] for g in groups]
    limits = [max(0, int(anchors[0] - .56*(anchors[1]-anchors[0])))]
    for first, second in zip(anchors, anchors[1:]):
        span = second - first
        start, end = round(first + .18*span), round(second-.18*span)
        choices = np.arange(start, end)
        # A quiet valley midway between neighboring titles avoids cutting the lower contour.
        penalty = abs(choices - (first + second) / 2) / span
        limits.append(int(choices[np.argmin(profile[start:end] + .8 * penalty)]))
    limits.append(min(height, round(anchors[-1] + .7*(anchors[-1]-anchors[-2]))))
    return limits


def type_runs(row):
    title = row["title"]
    if not title:
        return []
    ty, tx, tb, tr = title["bounds"]
    def stem(name):
        return re.sub(r"\s*(?:拷贝|副本)(?:\s*\d+)?$", "", name).strip()
    # Bevels and reflections can be raster copies of the same lettering.
    # Match a named copy only when it coincides with that title's geometry.
    stems = {stem(title["name"]), stem(title["text"])}
    return [l for l in row["leaves"] if (l.get("text") == title["text"] or stem(l["name"]) in stems) and
            abs(l["bounds"][0]-ty) < (tb-ty)*.8 and
            abs((l["bounds"][1]+l["bounds"][3])/2-(tx+tr)/2) < max(28, (tr-tx)*.11)]


def image_name(source, group):
    # Preserve the authored group number in names even when its y-order is different.
    return f"{source.removesuffix('.psd')} · {group}"


def text_typography(f, layer):
    """Read the dominant character style of the first printed line of this type layer."""
    if not layer or "engineData" not in layer:
        return {}
    from psd_tools.psd.engine_data import EngineData
    from psd_tools.api.typesetting import TypeSetting

    offset, size = layer["engineData"]
    f.seek(offset)
    engine = EngineData.frombytes(f.read(size))
    data = engine["EngineDict"]
    text = data["Editor"]["Text"].value
    settings = TypeSetting(text, data, engine["ResourceDict"])
    styles = Counter()
    for run in settings.runs:
        first_line = re.split(r"[\r\n]", run.text, maxsplit=1)[0]
        weight = len(first_line.strip())
        style = run.style
        font = style.font
        if weight and font and font.postscript_name and font.postscript_name != "AdobeInvisFont":
            name = font.postscript_name
            styles[(name, font.style, style.faux_bold, style.faux_italic)] += weight
        if len(first_line) < len(run.text):
            break
    if not styles:
        return {}
    (name, face, faux_bold, faux_italic), _ = styles.most_common(1)[0]
    description = (name + " " + face).lower().replace(" ", "")
    weights = (("extrablack", 900), ("ultrablack", 900), ("black", 900), ("heavy", 900),
               ("extrabold", 800), ("ultrabold", 800), ("semibold", 600), ("demibold", 600),
               ("bold", 700), ("medium", 500), ("extralight", 200), ("ultralight", 200),
               ("thin", 100), ("light", 300))
    native_weight = next((value for label, value in weights if label in description), 400)
    return {"fontFamily": name, "fontWeight": max(700, native_weight) if faux_bold else native_weight,
            "italic": bool(faux_italic or "italic" in description or "oblique" in description)}


def restore_under_type(f, row, psd_group, crop, original, background):
    """Composite the authored layers below the text, retaining navigation and secondary type.

    The editable image uses the original film outside the glyphs. Within the glyphs,
    use the render with just the matching type layers hidden. Normalize the render's
    color against nearby original pixels to account for blend-engine differences.
    """
    from scipy.ndimage import distance_transform_edt, gaussian_filter

    runs = type_runs(row)
    if not runs:
        return None
    t = row["title"]
    top, left, bottom, right = t["bounds"]
    if left < crop[0] or right > crop[2] or top < crop[1] or bottom > crop[3]:
        return None
    pad = max(20, min(40, int((bottom-top)*.75)))
    x0 = max(crop[0], min(l["bounds"][1] for l in runs)-pad)
    x1 = min(crop[2], max(l["bounds"][3] for l in runs)+pad)
    y0 = max(crop[1], min(l["bounds"][0] for l in runs)-pad)
    y1 = min(crop[3], max(l["bounds"][2] for l in runs)+pad)
    box = (x0, y0, x1, y1)
    region = original[y0:y1, x0:x1]
    board = background[y0:y1, x0:x1]
    board = np.broadcast_to(board, region.shape).astype(np.float32) / 255
    exclude = {(l["name"], (l["bounds"][1], l["bounds"][0], l["bounds"][3], l["bounds"][2])) for l in runs}

    def paint(hide):
        def keep(layer):
            return layer.is_visible() and not (hide and (layer.name, tuple(layer.bbox)) in exclude)
        result = psd_group.composite(viewport=box, color=board, alpha=1, apply_icc=False, layer_filter=keep)
        return np.asarray(result.convert("RGB"), dtype=np.float32)

    with_type, without_type = paint(False), paint(True)
    mask = np.maximum.reduce([inside_layer(f, l, box, -1) for l in runs])
    caption = t["text"].splitlines()[0]
    if len(t["text"].splitlines()) > 1:
        # Chinese and English may share one Photoshop type object. Keep the
        # secondary line on the original film and clear only the first glyph run.
        occupied = (mask > 12).any(1)
        local_top, local_bottom = top-y0, bottom-y0
        lo, hi = local_top+(bottom-top)//4, local_top+3*(bottom-top)//4
        gaps = np.flatnonzero(~occupied[lo:hi]) + lo
        if not len(gaps):
            return None
        split = int(gaps[np.argmin(abs(gaps-(local_top+local_bottom)/2))])
        mask[split:] = 0
        glyph_y, glyph_x = np.nonzero(mask > 12)
        if not len(glyph_x):
            return None
        left, right = int(min(glyph_x))+x0, int(max(glyph_x))+x0+1
        top, bottom = int(min(glyph_y))+y0, int(max(glyph_y))+y0+1
    if not np.any(mask > 16):
        return None
    # Some authored text has coincident highlights/shadows. Include their measured
    # difference, rather than wiping an entire rectangular portion of the design.
    delta = abs(with_type - without_type).max(2)
    if np.count_nonzero(delta > 5) < np.count_nonzero(mask > 20) / 6:
        return None
    glyph_distance = distance_transform_edt(mask < 2)
    affected = (mask > 1) | ((delta > 1) & (glyph_distance <= min(6, (bottom-top)*.18)))
    if len(runs) > 1 and any("text" not in layer or layer["opacity"] < 128 for layer in runs):
        # Offset/rasterized duplicate type can leave an embossed silhouette
        # beyond a glyph's opacity. Use the full authored underlay in its bounds.
        for layer in runs:
            ry, rx, rb, rr = layer["bounds"]
            affected[max(0, ry-y0-3):rb-y0+3, max(0, rx-x0-3):rr-x0+3] = True
    distance = distance_transform_edt(~affected)
    weight = np.clip((4-distance)/2, 0, 1).astype(np.float32)
    clean = (distance > 4).astype(np.float32)
    src = region.astype(np.float32)
    # In some originals an adjustment layer attenuates a bright blue substrate.
    # Match both its local color and its contrast on the actual film. This avoids
    # patch-shaped seams when an underlying blend mode behaves differently.
    error = np.abs(src - without_type).mean(2)
    reference = np.dstack((src, without_type, error)) * clean[:, :, None]
    fill = np.zeros_like(src)
    resolved = np.zeros_like(clean, dtype=bool)
    for sigma in [(1.1, 7), (2.8, 12), (6, 18), (12, 35), (22, 65)]:
        support = gaussian_filter(clean, sigma)
        means = gaussian_filter(reference, (*sigma, 0)) / np.maximum(support[:, :, None], 1e-6)
        guide_weight = np.exp(-means[:, :, 6:7] / 22)
        estimate = means[:, :, :3] + guide_weight * (without_type - means[:, :, 3:6])
        fill = np.where(resolved[:, :, None], fill, estimate)
        resolved |= support > .11
        if np.all(resolved):
            break
    patched = src * (1-weight[:, :, None]) + fill * weight[:, :, None]
    ink = region[mask > max(18, mask.max()*.65)]
    if not len(ink):
        return None
    luminance = ink.astype(np.float32).mean(1)
    color = np.median(ink[luminance >= np.percentile(luminance, 68)], axis=0).astype(int)
    alignment = "center" if abs((left + right)/2 - original.shape[1]/2) < original.shape[1]*.18 else ("left" if left < original.shape[1]/2 else "right")
    return box, np.clip(np.rint(patched), 0, 255).astype(np.uint8), {
        "x": left-crop[0], "y": top-crop[1], "width": right-left, "height": bottom-top,
        "fontSize": bottom-top, "color": "#%02X%02X%02X" % tuple(color),
        "align": alignment, "text": caption, **text_typography(f, t),
    }


def extract_file(source_dir, out, key, group_filter=None):
    import gc
    import logging
    logging.getLogger("psd_tools").setLevel(logging.ERROR)

    source = SOURCES[key]
    catalog = []
    with (source_dir / source).open("rb") as f:
        width, height, num_channels, offset, layers = layer_table(f)
        original = composite(f, offset, width, height, num_channels)
        back = backdrop(f, layers, original, key)
        rows = group_rows(layers, width, height, key)
        cuts = row_limits(original, back, rows, key)
        doc = layer_document(f)
        groups = {group.name: group for group in (doc[0] if key == "design" else doc) if group.is_group()}
        for i, row in enumerate(rows):
            if group_filter and row["name"] not in group_filter:
                continue
            ident = f"main-{key}-{i+1:03}"
            a, b = cuts[i:i+2]
            raw = original[a:b].copy()
            board = back[a:b]
            threshold = 2 if key == "design" else 1
            if key == "design":
                # Style captions and the sheet masthead are separate from every design group.
                for layer in layers:
                    if not re.fullmatch("样式\\d+", layer.get("text", "")):
                        continue
                    y0, x0, y1, x1 = layer["bounds"]
                    if y1+4 <= a or y0-4 >= b:
                        continue
                    ys, ye = max(y0-4, a)-a, min(y1+4, b)-a
                    xs, xe = max(0, x0-4), min(width, x1+4)
                    raw[ys:ye, xs:xe] = board[ys:ye, xs:xe]
            rgba = unmatte(raw, board, threshold)
            _, trim_top, _, trim_end = trimmed_bounds(rgba[:, :, 3])
            if key == "design":
                active = (raw.max(2) - raw.min(2) > 3).sum(1) >= 4
                ys = np.flatnonzero(active)
                if len(ys):
                    trim_top, trim_end = max(trim_top, ys[0]-4), min(trim_end, ys[-1]+5)
            trim_top, trim_end = int(trim_top), int(trim_end)
            cropped = rgba[trim_top:trim_end]
            crop = [0, a+trim_top, width, a+trim_end]
            image_file = ident + ".webp"
            Image.fromarray(cropped).save(out/image_file, lossless=True, method=3)
            entry = {"id": ident, "name": image_name(source, row["name"]), "source": source,
                     "sourceIndex": i+1, "sourceGroup": row["name"], "width": width, "height": trim_end-trim_top,
                     "image": image_file, "sourceBounds": crop}
            # The source sheet's second blue-wing design is intentionally typeset blank.
            if key == "design" and row["name"] == "样式2":
                entry.update(artwork=image_file, textBox={"x": 620, "y": int(entry["height"]*.29), "width": 680,
                             "height": 45, "fontSize": 40, "color": "#EBFBFF", "align": "center", "text": ""})
            else:
                try:
                    restored = restore_under_type(f, row, groups[row["name"]], crop, original, back)
                except (ValueError, NotImplementedError, KeyError, TypeError, IndexError) as exc:
                    print(ident, "original only:", type(exc).__name__, str(exc)[:120], flush=True)
                    restored = None
                if restored:
                    (x0,y0,x1,y1), patch, label = restored
                    cleared = cropped.copy()
                    cleared[y0-crop[1]:y1-crop[1], x0:x1] = unmatte(patch, back[y0:y1,x0:x1], threshold)
                    artwork_file = ident + "-art.webp"
                    Image.fromarray(cleared).save(out/artwork_file, lossless=True, method=3)
                    entry.update(artwork=artwork_file, textBox=label)
            catalog.append(entry)
            if (i+1) % 10 == 0:
                print(source, i+1, "/", len(rows), flush=True)
    gc.collect()
    return catalog


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--source", choices=SOURCES)
    parser.add_argument("--typography-only", action="store_true", help="Refresh the existing catalog without rendering images")
    parser.add_argument("--group", nargs="+", help="Regenerate named source groups only")
    args = parser.parse_args()
    if args.group and not args.source:
        parser.error("--group requires --source")
    args.output.mkdir(parents=True, exist_ok=True)
    path = args.output / "catalog.json"
    entries = json.loads(path.read_text()) if path.exists() else []
    for key in ([args.source] if args.source else SOURCES):
        if args.typography_only:
            result = [entry for entry in entries if entry["source"] == SOURCES[key]
                      and (not args.group or entry["sourceGroup"] in args.group)]
            if not result:
                parser.error("No matching catalog entries to update")
            with (args.sources / SOURCES[key]).open("rb") as f:
                width, height, _, _, layers = layer_table(f)
                rows = {r["name"]: r for r in group_rows(layers, width, height, key)}
                for entry in result:
                    if "textBox" in entry:
                        entry["textBox"].update(text_typography(f, rows[entry["sourceGroup"]]["title"]))
        else:
            result = extract_file(args.sources, args.output, key, args.group)
        if args.group:
            replaced = {entry["id"] for entry in result}
            entries = [r for r in entries if r["id"] not in replaced] + result
        else:
            entries = [r for r in entries if r["source"] != SOURCES[key]] + result
        entries.sort(key=lambda r: (list(SOURCES.values()).index(r["source"]), r["sourceIndex"]))
        pending = path.with_suffix(".json.tmp")
        pending.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        pending.replace(path)
        print(key, "exported", len(result), "editable", sum("artwork" in r for r in result), flush=True)


if __name__ == "__main__":
    run()
