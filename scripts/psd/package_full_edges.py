"""Validate and package all 8x scan results for browsing from file://."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
from compare_zoom import insert_link
import argparse
import json

ROOT=Path(__file__).resolve().parents[2]


def package(folder,prior):
    styles=[]
    report=json.loads((folder/'report.json').read_text())
    records=json.loads((folder/'full/summary.json').read_text())
    if (report['zoomScale']!=8 or len(records)!=len(report['results']) or
        not report['offline'] or sha256((ROOT/'dist/index.html').read_bytes()).hexdigest()!=report['sha256']):
        raise ValueError('Report does not match the current offline package')
    metadata={v['id']:v for v in report['results']}
    regions=0
    for record in records:
        key=record['id']
        meta=metadata.pop(key)
        svg=(folder/key/(key+'.svg')).read_bytes()
        png=(ROOT/'Photoshop无字切图'/meta['reference']).read_bytes()
        digest=sha256(svg+b64encode(png)).hexdigest()
        data=json.loads((folder/'full'/(key+'.json')).read_text())
        cells=data.pop('cells')
        if (data!=record or digest!=record['digest'] or
            len(cells)!=data['cols']*data['rows'] or
            meta['size']!=[data['width'],data['height']] or
            data['pixels']!=data['width']*data['height']*64):
            raise ValueError('Stale or incomplete scan '+key)
        regions+=len(cells)
        styles.append(dict(**record,cells=cells,reference=meta['reference'],
                        name=meta['name'],category=meta['category']))
    if metadata:
        raise ValueError('Unscanned assets '+str(metadata.keys()))
    for entry in styles:
        key=entry['id']
        insert_link(folder/key/'index.html',f'../full.html#{key}','在 800% 全图中定位')
    insert_link(folder/'index.html','./full.html','800% 全幅对照与差异分布')
    html=Path(__file__).with_name('full_edges.html').read_text()
    catalog=json.dumps(styles,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    (folder/'full.html').write_text(html.replace('/*DATA*/[]',catalog))

    def metrics(rows):
        p=sum(t['pixels'] for t in rows)
        return dict(styles=len(rows),tiles=sum(t['tileCount'] for t in rows),pixels=p,
            changed=sum(t['changed'] for t in rows),
            **{k:round(sum(t[k]*t['pixels'] for t in rows)/p,6) for k in ['darkMae','alphaMae','gridSteps']})
    summary=dict(sha256=report['sha256'],regions=regions,current=metrics(records))
    if prior:
        old=json.loads(prior.read_text())
        if {(t['id'],t['width'],t['height']) for t in old}!={(t['id'],t['width'],t['height']) for t in records}:
            raise ValueError('Different source catalog')
        summary['previous']=metrics(old)
        old={t['id']:t for t in old}
        summary['changedFiles']=sum(t['digest']!=old[t['id']]['digest'] for t in records)
    (folder/'full/metrics.json').write_text(json.dumps(summary,indent=2)+'\n')
    print(summary)


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('folder',type=Path)
    args.add_argument('--prior',type=Path)
    o=args.parse_args()
    package(o.folder,o.prior)
