"""Index the completed Photoshop PNG export. Run with Python 3 and Pillow."""

import argparse
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from xml.etree import ElementTree

from PIL import Image


PROJECT = Path(__file__).resolve().parents[2]
EVENT = '{http://ns.adobe.com/xap/1.0/sType/ResourceEvent#}'
RDF = '{http://www.w3.org/1999/02/22-rdf-syntax-ns#}'
HISTORY = '{http://ns.adobe.com/xap/1.0/mm/}History'


def last_save_software(image):
    """CreatorTool can name an earlier Windows editor. Use the last saved event."""
    xmp = image.info.get('XML:com.adobe.xmp') or image.info.get('xmp')
    if not xmp:
        return None
    history = ElementTree.fromstring(xmp).find('.//' + HISTORY)
    if history is None:
        return None
    for entry in reversed(history.findall('.//' + RDF + 'li')):
        action = entry.get(EVENT + 'action') or entry.findtext(EVENT + 'action')
        if action == 'saved':
            return entry.get(EVENT + 'softwareAgent') or entry.findtext(EVENT + 'softwareAgent')
    return None


def build_index(folder):
    catalog = {}
    for path in sorted((PROJECT / 'src/assets/psd-titles').glob('*/*catalog.json')):
        for entry in json.loads(path.read_text(encoding='utf-8')):
            key = entry['id']
            if key in catalog:
                raise ValueError(f'Duplicate style in source catalogs: {key}')
            catalog[key] = entry
    raw_plan = (PROJECT / 'scripts/psd/photoshop-title-plan.jsxinc').read_text(encoding='utf-8')
    sources = json.loads(raw_plan[raw_plan.index('['):raw_plan.rindex(']') + 1])
    records = []
    expected_files = set()
    for batch in sources:
        for item in batch['items']:
            key = item['id']
            entry = catalog.pop(key)
            file = Path(item['file'])
            if file in expected_files or not file.stem.endswith('__' + key):
                raise ValueError(f'Invalid filename in export plan for {key}: {file}')
            expected_files.add(file)
            left, top, right, bottom = item['rect']
            size = [right - left, bottom - top]
            if item['rect'] != entry['sourceBounds'] or size != [entry['width'], entry['height']]:
                raise ValueError(f'The catalog and Photoshop export plan disagree on the crop for {key}')
            records.append({
                '组件ID': key, '分类': file.parts[0], '样式': entry['name'],
                '原始PSD': batch['source'], '原始图层组': entry['sourceGroup'],
                '样式编号': entry['sourceIndex'], '原始图层ID': item['groups'],
                **({'附属装饰图层': item['extraLayers']} if item.get('extraLayers') else {}),
                **({'原稿像素图层ID': item['cachedArtworkLayers']} if item.get('cachedArtworkLayers') else {}),
                '原稿裁切像素范围': item['rect'], '像素尺寸': size, 'PNG': file.as_posix(),
            })
    if catalog:
        raise ValueError(f'No Photoshop export plan for {len(catalog)} catalog entries')
    actual = {f.relative_to(folder) for f in folder.rglob('*.png')}
    if actual != expected_files:
        missing, extra = expected_files - actual, actual - expected_files
        raise ValueError(f'{len(actual)} PNGs present, {len(missing)} missing, {len(extra)} unexpected')
    records.sort(key=lambda row: row['PNG'])
    for row in records:
        with Image.open(folder / row['PNG']) as image:
            if image.format != 'PNG' or list(image.size) != row['像素尺寸']:
                raise ValueError(f'Invalid PNG format or dimensions: {row["PNG"]}')
            image.load()
            row['最后保存软件'] = last_save_software(image)
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=PROJECT / 'Photoshop无字切图',
                        help='Folder containing the completed Photoshop PNG export')
    args = parser.parse_args()
    records = build_index(args.output)
    target = args.output / '切图索引.json'
    with NamedTemporaryFile(mode='w', encoding='utf-8', dir=args.output, delete=False) as staged:
        staged.write('[\n' + ',\n'.join('  ' + json.dumps(row, ensure_ascii=False) for row in records) + '\n]\n')
    Path(staged.name).replace(target)
    photoshop = sum('Adobe Photoshop' in (r['最后保存软件'] or '') for r in records)
    print(f'{len(records)} PNGs indexed, {photoshop} with a Photoshop saved event in XMP')


if __name__ == '__main__':
    main()
