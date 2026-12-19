"""Index the actual Photoshop layer trees and plan transparent group exports.

The style library's composed preview stays separate from its reusable groups.
Only selected branches are printed, in the stacking order shown in Photoshop.
"""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
from tempfile import NamedTemporaryFile

from split_native_group import catalog


PROJECT = Path(__file__).resolve().parents[2]
OUTPUT = PROJECT / 'Photoshop按层级切图'
MANIFEST = PROJECT / 'src/assets/psd-title-hierarchy.json'


def clean_name(name, layer_id):
    safe = re.sub(r'[/\\:\x00-\x1f]', '·', name).strip(' .') or '图层'
    while len(safe.encode('utf-8')) > 110:
        safe = safe[:-1]
    return f'{safe} [{layer_id}]'


def atomic_json(path, data, indent=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, delete=False) as staged:
        json.dump(data, staged, ensure_ascii=False, indent=indent,
                  separators=(',', ':') if indent is None else None)
        staged.write('\n')
    Path(staged.name).replace(path)


def reuse_cutout(source, target):
    if target.exists():
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent) as staged, source.open('rb') as original:
        shutil.copyfileobj(original, staged)
        staged.flush()
        try:
            os.link(staged.name, target)
        except FileExistsError:
            pass


def read_layers(path):
    with path.open('rb') as source:
        _, height, width, _, _, rows, _, _ = catalog(source)
        for row in rows:
            source.seek(row['record'][0] + 28 + 6 * len(row['channels']))
            row['visible'] = not bool(source.read(1)[0] & 2)
    base_by_parent = {}
    for row in rows:
        if row['section'] == 3:
            continue
        if row['clip']:
            row['clipBase'] = base_by_parent.get(row['parents'])
        else:
            base_by_parent[row['parents']] = row['i']
    return width, height, rows


def union(rects):
    return [min(r[0] for r in rects), min(r[1] for r in rects),
            max(r[2] for r in rects), max(r[3] for r in rects)]


def leaf_bounds(row, width, height):
    top, left, bottom, right = row['box']
    if left >= right or top >= bottom or left >= width or top >= height or right <= 0 or bottom <= 0:
        return
    return [max(0, left), max(0, top), min(width, right), min(height, bottom)]


def plan_style(item, source, source_path, width, height, rows, by_id, recorded_bounds):
    style_key = item['id']
    roots = {by_id[layer_id]['i'] for layer_id in item['groups']}
    explicit_show = set(item['show'])
    explicit_hide = set(item['hide'])
    eligible = set()
    for index in roots:
        row = rows[index]
        eligible.update(range(row['end'] + 1, index + 1) if 'end' in row else [index])

    active = set()
    for index in eligible:
        row = rows[index]
        if row['section'] == 3:
            continue
        lineage = [*row['parents'], index]
        if any(rows[ancestor]['id'] in explicit_hide or (
            ancestor in eligible and not rows[ancestor]['visible'] and rows[ancestor]['id'] not in explicit_show
        ) for ancestor in lineage):
            continue
        if b'TySh' not in row['tags'] and b'tySh' not in row['tags']:
            active.add(index)

    included = set(active)
    for index in active:
        included.update(rows[index]['parents'])
    children = {}
    for index in sorted(included, reverse=True):
        row = rows[index]
        parent = row['parents'][-1] if row['parents'] else None
        children.setdefault(parent, []).append(index)

    jobs = []
    source_folder = Path(source).with_suffix('')

    def visit(index):
        row = rows[index]
        group = 'end' in row
        branches = [branch for child in children.get(index, []) if (branch := visit(child))]
        bounds = union([box for _, box, _ in branches]) if branches else leaf_bounds(row, width, height)
        if bounds is None:
            return
        node = {'id': row['id'], 'name': row['name'], 'kind': 'group' if group else 'artwork', 'bounds': bounds}
        clip_base = row.get('clipBase')
        blocked_by_mask = clip_base in eligible and clip_base not in active
        standalone = not blocked_by_mask and (any(visible for _, _, visible in branches) if group else True)
        if branches:
            node['children'] = [branch for branch, _, _ in branches]
        if blocked_by_mask or (group and not standalone):
            node['note'] = '依赖已隐藏的剪贴蒙版'
        if index in active and standalone and (group or index in roots):
            path_parts = [clean_name(rows[parent]['name'], rows[parent]['id']) for parent in row['parents']]
            name = clean_name(row['name'], row['id'])
            suffix = Path(name) / '_本组.png' if group else Path(name + '.png')
            relative = source_folder.joinpath(*path_parts) / suffix
            target = OUTPUT / relative
            if roots == {index} and not item.get('extraLayers'):
                box = item['rect']
                reuse_cutout(PROJECT / 'Photoshop无字切图' / item['file'], target)
            else:
                # Keep edge effects inside the style's source area when the
                # child is contained there. A separate branch may extend past it.
                style_rect = item['rect']
                within = (bounds[0] >= style_rect[0] and bounds[1] >= style_rect[1] and
                          bounds[2] <= style_rect[2] and bounds[3] <= style_rect[3])
                outer = style_rect if within else [0, 0, width, height]
                box = [max(outer[0], bounds[0] - 24), max(outer[1], bounds[1] - 24),
                       min(outer[2], bounds[2] + 24), min(outer[3], bounds[3] + 24)]
                selected = set(range(row['end'] + 1, index + 1)) if group else {index}
                retained = selected | set(row['parents'])
                hidden = sorted(
                    rows[i]['id'] for i in selected
                    if rows[i]['section'] != 3 and rows[i]['id'] is not None and i not in active
                )
                shown = sorted({row['id'], *(rows[i]['id'] for i in row['parents']),
                                *(rows[i]['id'] for i in retained if rows[i]['id'] in explicit_show)})
                jobs.append({
                    'id': f'{style_key}-layer-{row["id"]}', 'style': style_key, 'source': str(source_path),
                    'file': str(target), 'groups': [row['id']], 'show': shown,
                    'hide': hidden, 'rect': box, 'topLevel': index in roots,
                })
            if target.is_file():
                node['file'] = relative.as_posix()
                node['bounds'] = recorded_bounds.setdefault(relative, box)
        return node, bounds, standalone

    eligible_roots = [branch for index in children.get(None, []) if (branch := visit(index))]
    tree = [node for node, _, _ in eligible_roots]
    return tree, jobs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', type=Path, default=PROJECT.parent)
    parser.add_argument('--jobs', type=Path, help='Write pending native Photoshop jobs to this JSON file.')
    args = parser.parse_args()
    raw = (PROJECT / 'scripts/psd/photoshop-title-plan.jsxinc').read_text(encoding='utf-8')
    sources = json.loads(raw[raw.index('['):raw.rindex(']') + 1])
    manifest = {}
    sources_by_style = {}
    jobs = {}
    for batch in sources:
        source = batch['source']
        source_path = (args.source_dir / source).resolve()
        width, height, rows = read_layers(source_path)
        by_id = {row['id']: row for row in rows if row['section'] != 3}
        recorded_bounds = {}
        for item in sorted(batch['items'], key=lambda item: len(item['groups']) != 1):
            tree, planned = plan_style(item, source, source_path, width, height, rows, by_id, recorded_bounds)
            manifest[item['id']] = tree
            sources_by_style[item['id']] = {'原始PSD': source, '图层': tree}
            for job in planned:
                if not Path(job['file']).exists():
                    jobs.setdefault(job['file'], job)
    atomic_json(MANIFEST, manifest)
    atomic_json(OUTPUT / 'PSD图层索引.json', sources_by_style, indent=2)
    if args.jobs:
        ordered = sorted(jobs.values(), key=lambda job: (
            not job['topLevel'], 'scene-' not in job['style'], job['source'], job['style'], job['id'],
        ))
        atomic_json(args.jobs, ordered)
    print(f'{len(manifest)} styles indexed; {len(jobs)} native exports pending')


if __name__ == '__main__':
    main()
