"""Export catalog titles with desktop Photoshop on macOS. Requires Pillow and NumPy.

Run with python3 scripts/psd/export_photoshop_titles.py. The default source
folder is the project's parent. --only accepts one or more component IDs.
Each disposable layered PSD retains the source's native layers and coordinates.
Photoshop performs the visibility changes, cropping and PNG export.
"""
import argparse
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory, NamedTemporaryFile

from PIL import Image
from compact_png_metadata import copy_compact_png, publication_lock
from photoshop_mattes import prepare_saveas_script, restore_photoshop_mattes
from prepare_viewport_layers import prepare_viewport_layers
from split_native_group import catalog, prepare_native_group

SCRIPTS = Path(__file__).resolve().parent
PROJECT = SCRIPTS.parents[1]
APPLESCRIPT = '''on run argv
    set code to read (POSIX file (item 1 of argv)) as «class utf8»
    with timeout of 3600 seconds
        tell application "Adobe Photoshop 2026" to do javascript code
    end timeout
end run'''


def validate_png(path, rect):
    with Image.open(path) as image:
        expected = rect[2] - rect[0], rect[3] - rect[1]
        if image.format != 'PNG' or image.size != expected:
            raise ValueError(f'Unexpected format or dimensions for {path.name}')
        if 'A' not in image.getbands() and 'transparency' not in image.info:
            raise ValueError(f'PNG has no transparency channel: {path.name}')
        low, high = image.convert('RGBA').getchannel('A').getextrema()
        if high == 0:
            raise ValueError(f'Empty PNG for {path.name}')
        if low == 255:
            raise ValueError(f'PNG is fully opaque: {path.name}')


def clear_artboard_backing(path):
    """Set the display background to transparent in a disposable PSD copy."""
    key = b'artboardBackgroundTypelong'
    with path.open('r+b') as working:
        for layer in catalog(working)[5]:
            block = layer['tags'].get(b'artb')
            if block is None:
                continue
            start, size = block
            working.seek(start)
            offset = working.read(size).find(key)
            if offset >= 0:
                working.seek(start + offset + len(key))
                working.write(struct.pack('>I', 3))


def export_item(source, item, destination, jsx):
    target = destination / item['file']
    if target.exists():
        validate_png(target, item['rect'])
        return 'existing'
    with TemporaryDirectory(prefix='title-cutout-') as temporary:
        workspace = Path(temporary)
        group_file = workspace / (item['id'] + '.psd')
        matte = item.get('matte')
        png = workspace / (item['id'] + '.png')
        # Siblings outside the selection are absent from the native working PSD.
        native_item = dict(item, outside=[], file=png.name)
        if item.get('cachedArtworkLayers'):
            # A legacy vector gradient redraws at a different position in newer
            # Photoshop versions. Retain its original per-layer Photoshop pixels.
            left, top, right, bottom = item['rect']
            artwork = item['cachedArtworkLayers']
            prepare_viewport_layers(source, group_file, artwork, item['rect'])
            native_item.update(show=artwork, hide=[], rect=[0, 0, right - left, bottom - top])
        else:
            layer_ids = item['groups'] + (matte['backdrop'] if matte else [])
            if item.get('usePlacedPixelCache'):
                # These placed Illustrator objects already have full-resolution
                # pixels in the PSD. Keep the canvas and all other layers intact.
                with source.open('rb') as original:
                    original.seek(14)
                    height, width = struct.unpack('>II', original.read(8))
                prepare_viewport_layers(source, group_file, layer_ids, [0, 0, width, height])
            else:
                prepare_native_group(source, group_file, layer_ids, preview='rle')
        if item.get('transparentArtboards'):
            clear_artboard_backing(group_file)
        sources = [{'source': group_file.name, 'items': [native_item]}]
        settings = {'quiet': True, 'downloads': temporary, 'destination': temporary, 'groupFile': True}
        if matte:
            settings['mattes'] = matte
        script = workspace / 'export.jsx'
        script.write_text('var titleCutoutSettings = ' + json.dumps(settings) + ';\n' +
                          'var titleCutoutSources = ' + json.dumps(sources) + ';\n' + jsx, encoding='utf-8')
        run = subprocess.run(['osascript', '-e', APPLESCRIPT, str(script)], capture_output=True, text=True, check=True)
        if matte:
            observed, background, white = [workspace / (item['id'] + '-' + part + '.png') for part in ('observed', 'base', 'white')]
            if not all(path.is_file() for path in (observed, background, white)):
                raise ValueError(run.stdout.strip() or 'Photoshop did not return all three exposures')
            recovered = restore_photoshop_mattes(observed, white, background, workspace / 'straight-alpha.png')
            script.write_text(prepare_saveas_script([(recovered, png)]), encoding='utf-8')
            run = subprocess.run(['osascript', '-e', APPLESCRIPT, str(script)], capture_output=True, text=True, check=True)
        if not png.is_file():
            raise ValueError(run.stdout.strip() or 'Photoshop did not return a PNG')
        validate_png(png, item['rect'])
        target.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(dir=target.parent, suffix='.part') as staged:
            with png.open('rb') as file:
                copy_compact_png(file, staged)
            staged.flush()
            try:
                with publication_lock(target.parent):
                    os.link(staged.name, target)
            except FileExistsError:
                # A simultaneous run can publish the same style first.
                validate_png(target, item['rect'])
        return 'exported'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', type=Path, default=PROJECT.parent)
    parser.add_argument('--output', type=Path, default=PROJECT / 'Photoshop无字切图')
    parser.add_argument('--only', nargs='+')
    args = parser.parse_args()
    raw_plan = (SCRIPTS / 'photoshop-title-plan.jsxinc').read_text(encoding='utf-8')
    plan = json.loads(raw_plan[raw_plan.index('['):raw_plan.rindex(']') + 1])
    jsx = '\n'.join(line for line in (SCRIPTS / 'export_photoshop_titles.jsx').read_text(encoding='utf-8').splitlines()
                    if not line.startswith(('#target', '#include')))
    work = [(args.source_dir / batch['source'], item) for batch in plan for item in batch['items']]
    if args.only:
        index = {item['id']: (source, item) for source, item in work}
        unknown = set(args.only) - index.keys()
        if unknown:
            parser.error('Unknown style IDs: ' + ', '.join(sorted(unknown)))
        work = [index[key] for key in dict.fromkeys(args.only)]
    errors = []
    for source, item in work:
        try:
            status = export_item(source, item, args.output, jsx)
            print(status, item['id'], flush=True)
        except (OSError, ValueError, subprocess.CalledProcessError) as error:
            reason = (error.stderr or error.stdout) if isinstance(error, subprocess.CalledProcessError) else str(error)
            errors.append((item['id'], reason))
            print('ERROR', item['id'], reason, flush=True)
            if '暂存盘' in reason or 'scratch disk' in reason.lower():
                break
    return bool(errors)


if __name__ == '__main__':
    sys.exit(main())
