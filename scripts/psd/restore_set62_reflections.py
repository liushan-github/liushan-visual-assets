"""Restore PSD light falloff not retained by individual shape-layer paints.

Run after regenerating the authored set62-032 and set62-039 layers.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / 'src/assets/psd-authored'


def apply_reflections(key, paths):
    if key == 'main-set62-039':
        # Only the mirrored reflection is a wider raster stroke in the PSD.
        # Its low point lies at y=239. The original left curve is 4 px.
        arc = next(p for p in paths if p[0].startswith('M1127.2511 98.423C'))
        arc[4]['stroke']['width'] = 13.6
        arc[3][1] = 252.2
        arc[3][4][:2] = [[0, '#9ec2f2', .995], [.04248, '#9dc2f2', .973]]
    elif key == 'main-set62-032':
        base = next(p for p in paths if p[0].startswith('M0 0H2307') and
                    isinstance(p[3], dict) and p[3].get('cx') == 1124.5)
        if len(paths) != 48:
            return

        def light(x, y, rx, ry, color, stops):
            return [base[0], color, 1, dict(type='radial', cx=x, cy=y, rx=rx, ry=ry,
                    stops=[[t, color, alpha] for t, alpha in stops]), {}]

        # Preserve the existing white core above the much wider PS falloff.
        paths[7:7] = [
            light(1124.5, 98.5, 433, 90, '#032769',
                  [(0, 0), (.24, 0), (.34, .09), (.44, .28), (.56, .24),
                   (.69, .165), (.78, .095), (.87, .025), (1, 0)]),
            light(1124.5, 98.5, 450, 6.9, '#035dfc',
                  [(0, .14), (.43, .15), (.63, .137), (.78, .085), (.92, .014), (1, 0)]),
            light(909.5, 103, 13, 2.9, '#021ded',
                  [(0, .28), (.36, .245), (.67, .106), (.87, .021), (1, 0)]),
        ]


if __name__ == '__main__':
    for ident in ('main-set62-032', 'main-set62-039'):
        dest = ROOT / f'{ident}.json'
        asset = json.loads(dest.read_text())
        apply_reflections(ident, asset['paths'])
        dest.write_text(json.dumps(asset, separators=(',', ':')))
