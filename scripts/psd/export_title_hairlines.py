"""Extract the original thin lines used by the SVG preview at small sizes.

The selected source-coordinate runs passed dark and light comparisons against
the equivalent Photoshop PNG at several scales and pixel phases. A change to
the source coordinates needs another optical check before it can replace them.

Requires Pillow, NumPy and opencv-python-headless.
"""

import argparse
import json
from pathlib import Path
from tempfile import NamedTemporaryFile

import cv2
import numpy as np
from PIL import Image


PROJECT = Path(__file__).resolve().parents[2]
SOURCE = PROJECT / 'Photoshop无字切图'
OUTPUT = PROJECT / 'src/assets/psd-hairlines'
# Match coordinates rather than OpenCV's connected-component labels.
APPROVED_RUNS = {
    'framed-001': ((0.5, 75.454, 64.5, 75.454), (0.5, 596.943, 860.5, 596.943)),
    'framed-002': ((0.5, 1.414, 842.5, 1.414),),
    'framed-006': ((1.5, 526.5, 869.5, 526.5),),
    'framed-007': ((859.479, 0.5, 859.479, 68.5),),
    'framed-013': ((19.5, 17.0, 289.5, 17.0),),
    'framed-014': ((1.5, 109.072, 877.5, 109.072),),
    'framed-021': ((12.5, 1.398, 859.5, 1.398), (10.5, 694.0, 51.5, 694.0)),
    'framed-024': ((978.505, 94.5, 978.505, 319.5),),
    'framed-026': ((209.5, 79.022, 671.5, 79.022),),
    'framed-027': (
        (256.5, 1.546, 600.5, 1.546),
        (613.5, 32.991, 845.5, 32.991),
        (256.5, 64.495, 600.5, 64.495),
        (859.925, 54.5, 859.925, 477.5),
    ),
    'framed-030': ((871.058, 3.5, 871.058, 445.5),),
    'framed-034': ((230.5, 3.271, 646.5, 3.271), (857.0, 1.5, 857.0, 54.5)),
    'framed-scene-003': ((99.5, 47.4, 515.5, 47.4), (42.0, 87.5, 42.0, 338.5)),
    'main-design-001': ((0.5, 104.897, 595.5, 104.897),),
    'main-design-002': ((900.5, 87.5, 1013.5, 87.5),),
    'main-design-004': ((549.5, 98.017, 880.5, 98.017), (1037.5, 98.015, 1368.5, 98.015)),
    'main-design-006': (
        (679.5, 141.565, 826.5, 141.565),
        (1098.5, 141.559, 1244.5, 141.559),
        (424.5, 86.5, 424.5, 107.5),
        (439.5, 86.5, 439.5, 107.5),
        (538.5, 86.5, 538.5, 107.5),
    ),
    'main-design-008': ((1817.5, 110.544, 1919.5, 110.544),),
    'main-design-009': (
        (1509.5, 128.5, 1614.5, 128.5),
        (816.5, 139.3, 954.5, 139.3),
        (967.5, 139.306, 1105.5, 139.306),
    ),
    'main-design-010': ((755.5, 142.099, 952.5, 142.099), (967.5, 142.094, 1164.5, 142.094)),
    'main-material-003': ((673.5, 139.204, 1243.5, 139.204),),
    'main-material-009': ((731.5, 80.5, 1180.5, 80.5),),
    'main-material-011': ((32.5, 47.5, 540.5, 47.5),),
    'main-material-017': ((1107.5, 53.686, 1915.5, 53.686),),
    'main-material-021': ((308.5, 121.361, 429.5, 121.361), (320.5, 150.471, 441.5, 150.471)),
    'main-material-024': ((1016.5, 167.967, 1120.5, 167.967),),
    'main-material-025': ((351.5, 81.786, 729.5, 81.786),),
    'main-material-036': ((73.5, 29.098, 195.5, 29.098), (1708.5, 29.098, 1830.5, 29.098)),
    'main-material-037': ((44.5, 52.887, 682.5, 52.887),),
    'main-material-038': (
        (346.5, 68.613, 489.5, 68.613),
        (506.5, 68.613, 649.5, 68.613),
        (1247.5, 68.613, 1390.5, 68.613),
        (1407.5, 68.613, 1550.5, 68.613),
    ),
    'main-material-039': ((743.5, 84.0, 1167.5, 84.0),),
    'main-material-040': ((769.5, 66.5, 881.5, 66.5), (1027.5, 66.5, 1142.5, 66.5)),
    'main-material-041': ((706.5, 74.5, 838.5, 74.5),),
    'main-material-043': ((752.5, 72.483, 965.5, 72.483), (997.5, 72.483, 1210.5, 72.483)),
    'main-material-047': ((832.5, 214.995, 1037.5, 214.995),),
    'main-scene-004': ((104.5, 71.0, 168.5, 71.0),),
    'main-scene-005': ((190.5, 76.606, 425.5, 76.606), (455.5, 76.605, 687.5, 76.605)),
    'main-set62-006': ((1077.5, 95.631, 1217.5, 95.631), (1232.5, 80.5, 1232.5, 101.5)),
    'main-set62-007': ((799.5, 120.976, 933.5, 120.976), (790.5, 136.5, 1521.5, 136.5)),
    'main-set62-009': ((1083.5, 171.974, 1261.5, 171.974),),
    'main-set62-017': (
        (1156.5, 232.602, 1489.5, 232.602),
        (276.5, 134.5, 276.5, 157.5),
        (372.5, 148.5, 372.5, 187.5),
        (509.5, 134.5, 509.5, 157.5),
        (605.5, 148.5, 605.5, 187.5),
        (1699.5, 148.5, 1699.5, 187.5),
        (1795.5, 134.5, 1795.5, 157.5),
        (1930.5, 148.5, 1930.5, 187.5),
        (2026.5, 134.5, 2026.5, 157.5),
    ),
    'main-set62-020': ((706.5, 172.5, 841.5, 172.5), (1466.5, 172.501, 1601.5, 172.501)),
    'main-set62-037': ((1029.5, 63.922, 1131.5, 63.922), (1162.5, 63.915, 1264.5, 63.915)),
    'main-set62-040': ((979.5, 68.5, 1146.5, 68.5), (1174.5, 68.5, 1338.5, 68.5)),
    'main-set62-049': ((754.5, 138.079, 919.5, 138.079), (942.5, 138.084, 1245.5, 138.084)),
    'main-set64-003': ((810.5, 62.78, 1809.5, 62.78),),
    'main-set64-009': ((740.5, 80.5, 1147.5, 80.5),),
    'main-set64-011': ((108.5, 47.5, 568.5, 47.5),),
    'main-set64-021': ((308.5, 121.361, 429.5, 121.361), (320.5, 150.471, 441.5, 150.471)),
    'main-set64-025': ((351.5, 81.786, 729.5, 81.786),),
    'main-set64-036': ((73.5, 29.098, 195.5, 29.098), (1708.5, 29.098, 1830.5, 29.098)),
    'main-set64-037': ((126.5, 52.887, 714.5, 52.887),),
    'main-set64-038': (
        (346.5, 68.613, 489.5, 68.613),
        (506.5, 68.613, 649.5, 68.613),
        (1247.5, 68.613, 1390.5, 68.613),
        (1407.5, 68.613, 1550.5, 68.613),
    ),
    'main-set64-039': ((743.5, 84.0, 1167.5, 84.0),),
    'main-set64-040': ((769.5, 66.5, 881.5, 66.5), (1027.5, 66.5, 1142.5, 66.5)),
    'main-set64-041': ((706.5, 74.5, 838.5, 74.5),),
    'main-set64-043': ((752.5, 72.483, 965.5, 72.483), (997.5, 72.483, 1210.5, 72.483)),
    'main-set64-047': ((832.5, 214.995, 1037.5, 214.995),),
    'main-set64-053': ((120.5, 95.567, 652.5, 95.567),),
    'main-set64-055': ((339.5, 111.5, 428.5, 111.5),),
    'main-set64-058': (
        (727.5, 125.565, 857.5, 125.565),
        (1098.5, 125.562, 1229.5, 125.562),
        (125.5, 57.5, 125.5, 113.5),
    ),
    'main-set64-061': (
        (397.5, 124.5, 492.5, 124.5),
        (1463.5, 124.5, 1557.5, 124.5),
        (848.5, 133.985, 971.5, 133.985),
        (983.5, 133.989, 1105.5, 133.989),
    ),
    'section-005': ((69.5, 5.371, 788.5, 5.371),),
    'section-012': ((7.5, 85.514, 753.5, 85.514), (10.719, 13.5, 10.719, 85.5), (748.232, 13.5, 748.232, 85.5)),
    'section-013': ((293.5, 12.462, 531.5, 12.462),),
    'section-019': ((4.5, 69.119, 742.5, 69.119),),
    'section-022': ((795.0, 11.5, 795.0, 58.5),),
    'section-050': ((10.5, 10.5, 10.5, 54.5),),
    'section-052': ((73.02, 34.5, 73.02, 69.5),),
    'section-scene-005': ((24.5, 60.0, 59.5, 60.0),),
}


def estimate_lines(rgba):
    alpha = rgba[:, :, 3:4].astype(np.float32) / 255
    strength = (rgba[:, :, :3].astype(np.float32) * alpha).max(axis=2)
    lines = []
    for vertical in (False, True):
        signal = strength.T if vertical else strength
        pixels = rgba.transpose(1, 0, 2) if vertical else rgba
        height, width = signal.shape
        if width < 20 or height < 7:
            continue

        # Measure contrast perpendicular to the source line so fills, wide
        # glows, and thin diagonal details are left with the original artwork.
        surroundings = cv2.blur(signal, (1, 9), borderType=cv2.BORDER_CONSTANT)
        mask = ((signal > 63) & (signal - surroundings > 25)).astype(np.uint8)
        run_length = max(22, min(90, round(width * .047)))
        opening = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((1, run_length), np.uint8))
        _, _, stats, _ = cv2.connectedComponentsWithStats(opening)

        for x, y, breadth, thickness, area in stats[1:]:
            if thickness > 4 or breadth < max(run_length, thickness * 17) or area / (breadth * thickness) < .86:
                continue
            left = x + breadth // 9
            right = x + breadth - breadth // 9
            first = max(0, y - 1)
            last = min(height, y + thickness + 1)
            core = signal[first:last, left:right]
            profile = np.median(core, axis=1)
            background = np.median(np.concatenate((
                profile[:y - first], profile[y + thickness - first:]
            ))) if first < y and y + thickness < last else 0
            profile = (profile - background).clip(0)
            profile[:y - first] = 0
            profile[y + thickness - first:] = 0
            peak = float(profile.max())
            if peak < 43:
                continue

            center = float(np.arange(first + .5, last) @ profile / profile.sum())
            pixel_samples = pixels[first + profile.argmax(), left:right, :]
            color = np.median(pixel_samples, axis=0)
            if color[3] < 76 or color[:3].max() < 85:
                continue
            color_range = np.median(np.ptp(pixel_samples[:, :3].astype(float), axis=0))
            line_range = np.ptp(core[thickness // 2])
            if color_range > 82 or line_range > 95:
                continue
            hex_color = '#' + ''.join(f'{int(round(channel)):02x}' for channel in color[:3])
            leading, trailing = float(x + .5), float(x + breadth - .5)
            positions = (center, leading, center, trailing) if vertical else (leading, center, trailing, center)
            lines.append([
                *(round(position, 3) for position in positions),
                hex_color,
                round(float(profile.sum() / peak), 3),
                round(float(color[3]) / 255, 3),
            ])
    return lines


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ids', nargs='*', help='Regenerate only these approved styles')
    parser.add_argument('--check', action='store_true', help='Compare outputs without writing')
    args = parser.parse_args()
    chosen = sorted(set(args.ids) if args.ids else APPROVED_RUNS)
    unknown = set(chosen) - APPROVED_RUNS.keys()
    if unknown:
        parser.error(f'No approved thin lines for: {", ".join(sorted(unknown))}')

    files = {path.stem.rsplit('__', 1)[1]: path for path in SOURCE.glob('*/*/*__*.png')}
    for key in chosen:
        with Image.open(files[key]) as image:
            lines = estimate_lines(np.array(image.convert('RGBA')))
        indexed = {tuple(line[:4]): line for line in lines}
        try:
            approved = [indexed[coords] for coords in APPROVED_RUNS[key]]
        except KeyError as error:
            raise ValueError(f'{key}: the approved PSD line moved; review it against the source again') from error
        data = json.dumps(approved, separators=(',', ':')) + '\n'
        path = OUTPUT / (key + '.json')
        if args.check:
            if path.read_text() != data:
                raise ValueError(f'{key}: metadata differs from the approved native geometry')
        else:
            OUTPUT.mkdir(parents=True, exist_ok=True)
            with NamedTemporaryFile(mode='w', dir=OUTPUT, suffix='.part', delete=False) as file:
                file.write(data)
            Path(file.name).replace(path)
    print(f'{len(chosen)} styles verified' if args.check else f'{len(chosen)} styles exported')


if __name__ == '__main__':
    main()
