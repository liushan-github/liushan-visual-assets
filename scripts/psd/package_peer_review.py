"""Build a standalone, coordinate-locked review of actual SVG downloads."""
import argparse
import json
from collections import Counter
from pathlib import Path
from hashlib import sha256
from compare_zoom import read, insert_link

def package(folder, evidence):
    report=read(folder)
    rows=json.loads(evidence.read_text())
    full={r['id']:r for r in json.loads((folder/'full/summary.json').read_text())}
    if len(rows)!=len({r['id'] for r in rows}):
        raise ValueError('Duplicate review')
    for item in rows:
        key=item['id']
        dest=folder/key
        if not report[key]['reviewed'] or item['file']!=full[key]['digest']:
            raise ValueError('Outdated review for '+key)
        trials=item.get('trials',[])
        ext = '.png' if item.get('lossless') else '.webp'
        if set(item['images'])!={'peer-ps'+ext,'peer-first.webp','peer'+ext,*(t['image'] for t in trials)}:
            raise ValueError('Incomplete image set for '+key)
        for image,checksum in item['images'].items():
            if sha256((dest/image).read_bytes()).hexdigest()!=checksum:
                raise ValueError('Review image changed for '+key)
        x,y,w,h=item['box']
        u,v,b,c=item['focus']
        if not (x<=u and y<=v and u+b<=x+w and v+c<=y+h):
            raise ValueError('Focus is outside the evidence window '+key)
        checks=[item['initial'],item['latest'],*trials]
        checks += [c['crossCheck'] for c in checks if 'crossCheck' in c]
        for check in checks:
            if not check['note'] or check['status'] not in ('fix','notice','pass'):
                raise ValueError('Missing observation '+key)
        item.update(name=report[key]['name'],category=report[key]['category'])
        item['current']=[full[key][k] for k in ['darkMae','alphaMae','gridSteps']]
        insert_link(dest/'index.html',f'../checks.html#{key}','查看同坐标复检记录')
    insert_link(folder/'index.html','./checks.html',f'{len(rows)} 款同坐标复检')
    template=Path(__file__).with_name('peer_review.html').read_text()
    data=json.dumps(rows,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    (folder/'checks.html').write_text(template.replace('/*DATA*/[]',data))
    batch=[row for row in rows if row.get('trials')]
    if batch:
        sub=json.dumps(batch,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
        (folder/'review96.html').write_text(template.replace('/*DATA*/[]',sub))
        insert_link(folder/'index.html','./review96.html',f'本轮 {len(batch)} 款逐轮核验')
    (folder/'checks.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
    for phase in ['initial','latest']:
        print(phase,len(rows),Counter(a[phase]['status']for a in rows))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--records',type=Path,default=Path(__file__).with_name('zoom_peer_review.json'))
    options=parser.parse_args()
    package(options.folder,options.records)
