"""Package a local before/after viewer for two audit_svg_zoom reports."""
import argparse
import json
from pathlib import Path
from shutil import copyfile
from statistics import mean


def read(folder):
    report=json.loads((folder/'report.json').read_text())
    if report['zoomScale']!=8 or not report['results'] or any('error' in v for v in report['results']):
        raise ValueError(f'Incomplete 800% audit in {folder}')
    return {v['id']:v for v in report['results']}


def package(old, new):
    if old.resolve()==new.resolve():
        raise ValueError('Use separate input and output folders')
    before,after=read(old),read(new)
    catalog=[]
    changes=[]
    for key,v in after.items():
        origin=before[key]
        if origin['size']!=v['size'] or origin['reference']!=v['reference']:
            raise ValueError(f'Artwork mismatch for {key}')
        windows=[]
        for i,item in enumerate(origin['zoom']):
            box=item['viewBox']
            j,match=next((j,w) for j,w in enumerate(v['zoom']) if w['viewBox']==box)
            a=item['metrics']['darkMae']
            b=match['metrics']['darkMae']
            original=old/key/f'{i}-svg.webp'
            current=new/key/f'{j}-svg.webp'
            if not current.is_file() or not (new/key/f'{j}-ps.webp').is_file():
                raise ValueError(f'Missing export for {key}')
            copyfile(original,new/key/f'{j}-before.webp')
            windows.append([j,item['kind'],*box,a,b])
            changes.append((a,b))
        catalog.append(dict(id=key,name=v['name'],category=v['category'],windows=windows))
        insert_link(new/key/'index.html',f'../compare.html#{key}', '拖动对比新旧版')
    insert_link(new/'index.html','./compare.html','拖动对比新旧版')
    data=json.dumps(catalog,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    page=Path(__file__).with_name('compare_zoom.html').read_text()
    (new/'compare.html').write_text(page.replace('/*CATALOG*/[]',data))
    print(f'{len(catalog)} styles / {len(changes)} identical windows')
    print('mean dark MAE',*[round(mean(col),4) for col in zip(*changes)])


def insert_link(file,url,title):
    text=file.read_text()
    if url not in text:
        file.write_text(text.replace('</h1>',f'</h1><p><a href="{url}">{title}</a></p>',1))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('baseline',type=Path)
    p.add_argument('current',type=Path)
    options=p.parse_args()
    package(options.baseline,options.current)
