"""Export reusable title and panel groups from the supplied cockpit PSDs.

Usage: python scripts/psd/extract_scene_titles.py /path/to/驾驶舱大屏合集
Requires psd-tools[composite]>=1.27 and Pillow. Indices refer to the original
layer order and identify decorative groups separately from charts and labels.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from psd_tools import PSDImage

from extract_framed import font_info, font_traits, remove_title


OUTPUT = Path(__file__).resolve().parents[2] / "src/assets/psd-titles"
SOURCES = {
    "申城智慧经济和数据化驾驶舱/驾驶舱 (2).psd": [
        ("main", 1, "申城智慧经济和数据化驾驶舱", ["7", "9", "10"], "7.12", (0, 0, 3840, 177)),
        ("section", 1, "申城驾驶舱 · 数据统计", ["13.0.0"], "13.0.0.4", None),
    ],
    "可视化智慧园区/1.psd": [
        ("main", 2, "智慧园区可视化大屏", ["2.1", "2.5", "2.6", "2.7", "2.8"], "2.8", (0, 0, 515, 92)),
    ],
    "可视化智慧园区/控件.psd": [
        ("section", 2, "智慧园区 · 数据统计", ["5"], "5.3", None),
        ("section", 3, "智慧园区 · 二级数据项", ["4"], "4.1", None),
        ("framed", 1, "智慧园区 · 楼宇信息窗", ["7.0.0", "7.0.11.3"], "7.0.11.3", None),
    ],
    "园区综合管理平台/1园区管理平台.psd": [
        ("main", 3, "园区综合管理平台", ["2"], "2.6", (640, 0, 3200, 197)),
        ("section", 4, "园区综合管理 · 园区概况", ["5.3.1"], "5.3.1.2", None),
        ("framed", 2, "园区综合管理 · 园区概况面板", ["5.3"], "5.3.1.2", None),
    ],
    "能源工厂数据/2-总体态势.psd": [
        ("main", 4, "能源工厂数据大屏", ["1.0.13", "1.1"], "1.1", None),
    ],
    "能源工厂数据/3-设备监测.psd": [
        ("section", 5, "能源工厂 · 储能系统标注", ["3.1.0", "3.1.2", "3.1.4", "3.1.5", "3.1.6"], "3.1.5", None),
        ("framed", 3, "能源工厂 · 储能设备信息窗", ["3.0", "3.1"], "3.1.5", None),
    ],
    "可视化指挥中心/1.psd": [
        ("main", 5, "B城可视化指挥中心", ["5"], "5.7", (0, 0, 1920, 105)),
        ("section", 6, "指挥中心 · 数据调用和使用", ["15.0.0"], "15.0.0.9", None),
    ],
}


def at(psd, path):
    layer = psd
    for k in path.split("."):
        layer = layer[int(k)]
    return layer


def all_descendants(layer):
    return [layer, *layer.descendants()] if layer.is_group() else [layer]


def layer_set(psd, selected):
    permitted = set()
    for root in selected:
        for layer in all_descendants(root):
            if layer.is_visible():
                permitted.add(layer)
        layer = root
        while layer is not psd:
            layer = layer.parent
            permitted.add(layer)
    return permitted


def scene_image(psd, rect, layers):
    # Solve the straight alpha against two flat mattes to retain additive
    # highlights without black rectangles around screen-blended textures.
    def render(background):
        return np.asarray(psd.composite(viewport=rect, color=background, alpha=1,
                          layer_filter=lambda layer: layer in layers).convert("RGB"), dtype=np.float32)
    black, white = render(0), render(1)
    alpha = np.maximum(black.max(axis=2), 255 - np.min(white - black, axis=2)).clip(0,255)
    rgb = np.rint(black * 255 / np.maximum(alpha[...,None], 1)).clip(0,255)
    return Image.fromarray(np.dstack((rgb, alpha)).astype('uint8'))


BACKDROPS = {
    "申城智慧经济和数据化驾驶舱": ["0", "1", "2", "15"],
    "可视化智慧园区": ["0", "1"],
    "园区综合管理平台": ["0", "1"],
    "能源工厂数据": ["0"],
    "可视化指挥中心": ["0", "1", "2", "4", "7"],
}


def paint_reference(observed, background, matte):
    """Remove the original local backdrop using the isolated group coverage."""
    a = np.asarray(matte.getchannel("A"), dtype=np.float32)/255
    delta = observed - background
    minimum = np.maximum(delta/np.maximum(255-background,1), -delta/np.maximum(background,1)).max(axis=2)
    valid = a > 0
    alpha = np.rint(np.where(valid, np.maximum(a,minimum.clip(0,1)), 0)*255)
    rgb = np.rint(background + delta * 255 / np.maximum(alpha[...,None], 1)).clip(0,255)
    rgba = np.dstack((rgb,alpha)).astype("uint8")
    rgba[alpha == 0,:3] = 0
    return Image.fromarray(rgba)


def reference_pair(psd, merged, source, spec, rect, original, editable, title, parent):
    cat, i = spec[:2]
    l,t,r,b = rect
    family, filename = source.split("/")
    bg_paths = BACKDROPS[family]
    if filename == "控件.psd":
        bg_paths = ["0"]
    if family == "园区综合管理平台" and cat != "main":
        bg_paths = ["0", "5.0"]
    layer_ids = layer_set(psd, [at(psd, p) for p in bg_paths])
    bg_im = psd.composite(viewport=rect, color=0, alpha=1, layer_filter=lambda obj: obj in layer_ids).convert("RGB")
    background = np.asarray(bg_im, dtype=np.float32)
    observed = np.asarray(merged.crop(rect).convert("RGB"),dtype=np.float32).copy()
    # Charts occupy separate layers above these three frames. Restore their
    # interiors from the isolated PSD fill. The panel's clean outer gutters
    # calibrate the fill against the saved Photoshop composite.
    if cat == "framed":
        interior = {1: (1018, 343, 1392, 682), 2: (53, 301, 831, 751),
                    3: (3008, 542, 3454, 771)}[i]
        x1,y1,x2,y2 = interior[0]-l, interior[1]-t, interior[2]-l, interior[3]-t
        anchor = np.zeros((b-t,r-l),dtype=bool)
        anchor[y1+8:y2-8,x1+5:x1+16] = True
        anchor[y1+8:y2-8,x2-16:x2-5] = True
        native = Image.fromarray(background.astype("uint8"))
        native.paste(original,mask=original.getchannel("A"))
        signal = np.asarray(native,dtype=np.float32) - background
        ref_signal = observed-background
        rgba = np.asarray(original, dtype=np.float32)
        alpha = rgba[...,3] / 255
        neutral = np.median(background[anchor],axis=0)
        for ch in range(3):
            eligible = anchor & (np.abs(signal[...,ch])>3)
            gain = np.clip(np.median(ref_signal[...,ch][eligible]/signal[...,ch][eligible]),0,1.4) if eligible.any() else 1
            color = (neutral[ch] + gain * (rgba[...,ch] - neutral[ch])).clip(0,255)
            clean_fill = color * alpha + background[...,ch] * (1-alpha)
            observed[y1:y2,x1:x2,ch] = clean_fill[y1:y2,x1:x2]
    # Preserve the complete original type. For the editable view, only the
    # principal title is removed; sibling control labels stay in place.
    tx1,ty1,tx2,ty2 = title.bbox
    area = max(l,tx1-25),max(t,ty1-24),min(r,tx2+25),min(b,ty2+24)
    xx,yy,rr,bb = area
    ys,xs=slice(yy-t,bb-t),slice(xx-l,rr-l)
    clean = observed.copy()
    under = Image.fromarray(background.astype('uint8'))
    under.paste(editable,mask=editable.getchannel('A'))
    clean[ys,xs] = remove_title(observed[ys,xs],np.asarray(under,dtype=np.float32)[ys,xs],area,title,parent,0)
    return paint_reference(observed,background,original), paint_reference(clean,background,editable)


def source_group_name(spec):
    category, index = spec[:2]
    return {
        ("main", 1): "top、top-left、top-right",
        ("main", 2): "top/5快、图层 566、图层 767、图层 1080、智慧园区可视化大屏",
        ("main", 3): "标题",
        ("main", 4): "标题/边框/装饰、标题/能源工厂数据大屏",
        ("main", 5): "top-center",
        ("section", 1): "内容-左/组 4/大标题",
        ("section", 2): "标题1",
        ("section", 3): "标题 2",
        ("section", 4): "左/园区概况/标题",
        ("section", 5): "储能系统/指线",
        ("section", 6): "left/left1/标题 拷贝 3",
        ("framed", 1): "弹框/bg/组 1541、弹框/bg/1 拷贝 5/清华园小区6号楼",
        ("framed", 2): "左/园区概况/框、左/园区概况/标题",
        ("framed", 3): "储能系统/框、储能系统/指线",
    }[(category,index)]


def extract(psd, merged, source, spec, dest):
    category, index, label, paths, primary, rect = spec
    selected = [at(psd, path) for path in paths]
    primary = at(psd, primary)
    title = next(l for l in all_descendants(primary) if l.kind == "type" and l.is_visible())
    if not rect:
        boxes = [l.effects_bbox for l in selected]
        rect = (max(0,min(b[0] for b in boxes)-12), max(0,min(b[1] for b in boxes)-12),
                min(psd.width,max(b[2] for b in boxes)+12), min(psd.height,max(b[3] for b in boxes)+12))
    layers = layer_set(psd, selected)
    original = scene_image(psd, rect, layers)
    editable = scene_image(psd, rect, layers - set(all_descendants(primary)))
    original, editable = reference_pair(psd, merged, source, spec, rect, original, editable, title, psd)
    box = original.getchannel("A").getbbox()
    if not box or original.tobytes() == editable.tobytes():
        raise ValueError("Missing title or printable layers in " + label)
    original, editable = original.crop(box), editable.crop(box)
    x, y = rect[0] + box[0], rect[1] + box[1]
    key = f"{category}-scene-{index:03}"
    out = dest/category
    out.mkdir(parents=True,exist_ok=True)
    for im,file in [(original,key),(editable,key+'-art')]:
        im.save(out/(file+'.webp'),lossless=True,method=4)
    size,color,align=font_info(title)
    return dict(id=key,name=label,source=source.replace("/", "/源文件/", 1),sourceIndex=index,sourceGroup=source_group_name(spec),
                width=original.width,height=original.height,image=key+'.webp',
                artwork=key+'-art.webp',textBox=dict(x=title.left-x,y=title.top-y,
                width=title.width,height=title.height,fontSize=size,color=color,align=align,text=title.text.strip(),**font_traits(title)),
                sourceBounds=[x,y,x+original.width,y+original.height])


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("--output",type=Path,default=OUTPUT)
    args=parser.parse_args()
    groups={cat:[] for cat in ("main","section","framed")}
    for source,specs in SOURCES.items():
        family,filename=source.split("/")
        psd=PSDImage.open(args.source/family/'源文件'/filename)
        merged=psd.topil().convert("RGB")
        for spec in specs:
            # The saved controls sheet has the publisher QR layer above this
            # popup. Its supplied, same-size clean preview provides the colors.
            reference = merged
            if filename == "控件.psd" and spec[0] == "framed":
                reference = Image.open(args.source/family/'预览图'/'控件.jpg')
                assert reference.size == merged.size
            result=extract(psd,reference,source,spec,args.output)
            groups[spec[0]].append(result)
            print(result['id'],result['sourceBounds'],flush=True)
        del psd
    for cat,entries in groups.items():
        (args.output/cat/'scene-catalog.json').write_text(json.dumps(entries,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')


if __name__ == '__main__':
    main()
