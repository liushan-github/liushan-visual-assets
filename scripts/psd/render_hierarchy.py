"""Export PSD layer groups to transparent PNG with Photoshop 2026 on macOS.

Pass a JSON array of jobs:
    python scripts/psd/render_hierarchy.py /path/to/plan.json

Each job needs id, absolute source and file paths, groups (original layer IDs),
and rect ([left, top, right, bottom] on the full source canvas). Optional show
and hide arrays select descendants and exclusions. Text layers are omitted by
default. Existing verified outputs are skipped, so a stopped run can resume.
The PSD source is only read, and Photoshop works on a disposable layered copy.
"""

import argparse
from functools import lru_cache
from itertools import groupby
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import NamedTemporaryFile, TemporaryDirectory
import time

from PIL import Image

from compact_png_metadata import copy_compact_png, publication_lock
from export_photoshop_titles import APPLESCRIPT, clear_artboard_backing, export_item, validate_png
from index_photoshop_titles import last_save_software
from prepare_viewport_layers import prepare_viewport_layers
from split_native_group import catalog, prepare_native_group, selection


SCRIPTS = Path(__file__).resolve().parent
PLACED_TAGS = {b'PlLd', b'plLd', b'SoLd', b'SoLE'}
MAX_STYLE_BATCH = 8


@lru_cache(maxsize=16)
def source_tree(path):
    with path.open('rb') as file:
        _, height, width, _, _, layers, _, _ = catalog(file)
    ids = {}
    for row in layers:
        if row['id'] is not None and row['section'] != 3:
            ids.setdefault(row['id'], []).append(row)
    return width, height, layers, ids


def layer_ids(value, key):
    ids = value.get(key, [])
    if not isinstance(ids, list) or any(type(n) is not int or n <= 0 for n in ids):
        raise ValueError(f'{key} must contain positive native Photoshop layer IDs')
    return list(dict.fromkeys(ids))


def build_jobs(rows, only, force_native):
    if not isinstance(rows, list):
        raise ValueError('The plan must contain a top-level array of jobs')
    ids = set()
    outputs = set()
    jobs = []
    for row in rows:
        label = row['id']
        if not isinstance(label, str) or not label.strip() or label in ids:
            raise ValueError(f'Empty or repeated job ID: {label!r}')
        ids.add(label)
        if only and label not in only:
            continue
        source, target = Path(row['source']), Path(row['file'])
        if not source.is_absolute() or not target.is_absolute() or target.suffix.lower() != '.png':
            raise ValueError(f'{label}: expected absolute source and PNG output paths')
        source, target = source.resolve(strict=True), target.resolve()
        if target in outputs:
            raise ValueError(f'{label}: repeated output target {target}')
        outputs.add(target)
        width, height, layers, by_id = source_tree(source)
        rect = row['rect']
        if not isinstance(rect, list) or len(rect) != 4 or any(type(n) is not int for n in rect):
            raise ValueError(f'{label}: rect must contain four pixel coordinates')
        left, top, right, bottom = rect
        if not (0 <= left < right <= width and 0 <= top < bottom <= height):
            raise ValueError(f'{label}: crop {rect} outside the {width} × {height} source canvas')
        groups = layer_ids(row, 'groups')
        if not groups:
            raise ValueError(f'{label}: select at least one original layer or group')
        matte = row.get('matte')
        backdrop = layer_ids(matte, 'backdrop') if matte else []
        requested = groups + backdrop
        cached_artwork = layer_ids(row, 'cachedArtworkLayers')
        requested += cached_artwork
        for layer_id in requested:
            if len(by_id.get(layer_id, ())) != 1:
                raise ValueError(f'{label}: layer {layer_id} does not resolve uniquely')
        retained = selection(layers, [by_id[layer_id][0]['i'] for layer_id in requested])
        retained_ids = {r['id']: r for r in retained if r['id'] is not None and r['section'] != 3}
        show = groups + layer_ids(row, 'show')
        for layer_id in show:
            if layer_id not in retained_ids:
                raise ValueError(f'{label}: requested visible layer {layer_id} is outside the selected groups')
        for layer_id in list(show):
            show.extend(layers[i]['id'] for i in retained_ids[layer_id]['parents'] if layers[i]['id'])
        hide = {layer_id for layer_id in layer_ids(row, 'hide') if layer_id in retained_ids}
        if row.get('omitText', True):
            hide.update(r['id'] for r in retained_ids.values() if b'TySh' in r['tags'])
        if set(groups) <= hide:
            raise ValueError(f'{label}: every selected group or layer is explicitly hidden')
        use_cache = row.get('usePlacedPixelCache', any(PLACED_TAGS & r['tags'].keys() for r in retained))
        item = {
            'id': f'hierarchy-{len(jobs) + 1:03d}',
            'file': target.name,
            'style': row.get('style', label),
            'groups': groups,
            'show': list(dict.fromkeys(reversed(show))),
            'hide': sorted(hide),
            'rect': rect,
            'usePlacedPixelCache': use_cache and not force_native,
            'allowPlacedPixelCache': row.get('usePlacedPixelCache', True) and not force_native,
            'transparentArtboards': not matte and any(b'artb' in r['tags'] for r in retained),
        }
        if matte:
            item['matte'] = matte
        if cached_artwork:
            item['cachedArtworkLayers'] = cached_artwork
        jobs.append((label, source, target, item))
    if only and (unknown := only - ids):
        raise ValueError('Unknown job IDs: ' + ', '.join(sorted(unknown)))
    if not jobs:
        raise ValueError('No selected export jobs')
    return jobs


def require_photoshop_png(path, rect):
    validate_png(path, rect)
    with Image.open(path) as image:
        if 'Adobe Photoshop' not in (last_save_software(image) or ''):
            raise ValueError(f'{path} does not have a native Adobe Photoshop save event')


def render_job(source, target, item, jsx):
    if target.exists():
        require_photoshop_png(target, item['rect'])
        return 'existing'
    try:
        status = export_item(source, item, target.parent, jsx)
    except ValueError as error:
        # The reduced path keeps editable masks, blends and layer effects. When
        # a smart cache lacks required source data, use Photoshop's native object.
        if not item['usePlacedPixelCache'] or not str(error).startswith((
            'unsupported', 'missing color', 'document-aligned',
        )):
            raise
        status = export_item(source, {**item, 'usePlacedPixelCache': False}, target.parent, jsx)
    require_photoshop_png(target, item['rect'])
    return status


def style_batches(jobs):
    """Share a working document only for consecutive, compatible exports."""
    def key(job):
        label, source, _, item = job
        style = ('single', label) if item.get('matte') or item.get('cachedArtworkLayers') else ('style', item['style'])
        return source, style, item['allowPlacedPixelCache']

    for _, sequence in groupby(jobs, key=key):
        batch = list(sequence)
        for start in range(0, len(batch), MAX_STYLE_BATCH):
            yield batch[start:start + MAX_STYLE_BATCH]


def plan_shared_document(source, batch):
    width, height, layers, by_id = source_tree(source)
    requested = sorted({layer_id for _, _, _, item in batch for layer_id in item['groups']})
    union = selection(layers, [by_id[layer_id][0]['i'] for layer_id in requested])
    results = []
    for _, _, _, item in batch:
        rows = selection(layers, [by_id[layer_id][0]['i'] for layer_id in item['groups']])
        retained = {row['i'] for row in rows}
        outside = []
        for row in union:
            if row['i'] in retained or row['section'] == 3:
                continue
            if any(parent not in retained for parent in row['parents']):
                continue
            if not row['id']:
                raise ValueError('Shared working document has an isolated layer without an ID')
            outside.append(row['id'])
        results.append({
            key: item[key] for key in ('id', 'groups', 'show', 'hide', 'rect')
        } | {'outside': outside, 'file': item['id'] + '.png'})
    return requested, (0, 0, width, height), results


def publish_batch_png(staged, target, rect):
    require_photoshop_png(staged, rect)
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, suffix='.part') as output:
        with staged.open('rb') as file:
            copy_compact_png(file, output)
        output.flush()
        try:
            with publication_lock(target.parent):
                os.link(output.name, target)
        except FileExistsError:
            require_photoshop_png(target, rect)
            return 'existing'
    return 'exported'


def render_shared_document(batch, jsx):
    """Publish each finished native PNG and return jobs needing isolated fallback."""
    source = batch[0][1]
    requested, bounds, prepared = plan_shared_document(source, batch)
    with TemporaryDirectory(prefix='title-style-') as temporary:
        work = Path(temporary)
        psd = work / 'style.psd'
        if any(item['usePlacedPixelCache'] for _, _, _, item in batch):
            prepare_viewport_layers(source, psd, requested, bounds)
        else:
            prepare_native_group(source, psd, requested, preview='rle')
        if any(item['transparentArtboards'] for _, _, _, item in batch):
            clear_artboard_backing(psd)
        settings = {'quiet': True, 'downloads': temporary, 'destination': temporary}
        plan = [{'source': psd.name, 'items': prepared}]
        script = work / 'export.jsx'
        script.write_text(
            'var titleCutoutSettings = ' + json.dumps(settings) + ';\n'
            'var titleCutoutSources = ' + json.dumps(plan) + ';\n' + jsx,
            encoding='utf-8',
        )
        pending = list(zip(batch, prepared))
        invalid = []
        with (work / 'photoshop.log').open('wb') as log:
            call = subprocess.Popen(['osascript', '-e', APPLESCRIPT, str(script)], stdout=log, stderr=log)
            try:
                while pending:
                    completed = call.poll() is not None
                    for job, item in pending[:]:
                        staged = work / item['file']
                        if not staged.is_file():
                            continue
                        label, _, target, _ = job
                        try:
                            result = publish_batch_png(staged, target, item['rect'])
                            print(f'{result}\t{label}\t{target}', flush=True)
                        except (OSError, ValueError) as error:
                            print(f'RETRY\t{label}\t{error}', file=sys.stderr, flush=True)
                            invalid.append(job)
                        pending.remove((job, item))
                    if completed:
                        break
                    time.sleep(.20)
                call.wait()
            except KeyboardInterrupt:
                if call.poll() is None:
                    call.terminate()
                raise
        retry = [job for job, _ in pending] + invalid
        if retry:
            reason = (work / 'photoshop.log').read_text(encoding='utf-8', errors='replace').strip()
            print(f'RETRY\t{len(retry)} isolated jobs\t{reason}', file=sys.stderr, flush=True)
        return retry


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plan', type=Path)
    parser.add_argument('--only', nargs='+', default=[], help='Render only these job IDs')
    parser.add_argument('--native', action='store_true', help='Open placed objects in native form')
    parser.add_argument('--check', action='store_true', help='Validate the plan without opening Photoshop')
    parser.add_argument('--fail-fast', action='store_true')
    parser.add_argument('--by-style', action='store_true', help='Share a small working PSD for each style')
    options = parser.parse_args()
    try:
        jobs = build_jobs(json.loads(options.plan.read_text(encoding='utf-8')), set(options.only), options.native)
    except (KeyError, OSError, TypeError, ValueError) as error:
        parser.error(str(error))
    if options.check:
        print(f'Validated {len(jobs)} jobs from {len({job[1] for job in jobs})} PSD files')
        if options.by_style:
            shared = [batch for batch in style_batches(jobs) if len(batch) > 1]
            print(f'{sum(len(batch) for batch in shared)} jobs can share {len(shared)} style documents')
            for batch in shared:
                plan_shared_document(batch[0][1], batch)
        return 0
    jsx = '\n'.join(
        line for line in (SCRIPTS / 'export_photoshop_titles.jsx').read_text(encoding='utf-8').splitlines()
        if not line.startswith(('#target', '#include'))
    )
    failed = []
    blocks = style_batches(jobs) if options.by_style else ([job] for job in jobs)
    try:
        for block in blocks:
            pending = [job for job in block if not job[2].exists()]
            if len(pending) > 1:
                finished = [job for job in block if job not in pending]
                try:
                    block = finished + render_shared_document(pending, jsx)
                except (OSError, ValueError) as error:
                    print(f'RETRY\t{block[0][0]} and style siblings\t{error}', file=sys.stderr, flush=True)
            for label, source, target, item in block:
                try:
                    result = render_job(source, target, item, jsx)
                    print(f'{result}\t{label}\t{target}', flush=True)
                except (OSError, TypeError, ValueError, subprocess.CalledProcessError) as error:
                    reason = (error.stderr or error.stdout) if isinstance(error, subprocess.CalledProcessError) else str(error)
                    failed.append(label)
                    print(f'ERROR\t{label}\t{reason}', file=sys.stderr, flush=True)
                    if options.fail_fast or '暂存盘' in reason or 'scratch disk' in reason.lower():
                        return 1
    except KeyboardInterrupt:
        print('Stopped. Completed PNGs can be resumed with the same plan.', file=sys.stderr)
        return 130
    if failed:
        print('Failed jobs: ' + ', '.join(failed), file=sys.stderr)
    return int(bool(failed))


if __name__ == '__main__':
    sys.exit(main())
