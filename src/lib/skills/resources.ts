import { PSD_TITLE_CATEGORIES, PSD_TITLE_STYLES } from '../psdTitles';
import { scenes } from '../../components/sandbox/scenes';
import { LIBRARY_NAME } from '../../brand';
export const sceneList = Object.entries(scenes).map(([id, { name }]) => ({ id, name }));
export const titleList = PSD_TITLE_STYLES.map(({ id, name, category, width, height }) => ({
  id,
  name,
  category,
  component: PSD_TITLE_CATEGORIES[category].component,
  width,
  height,
}));
export function resourceList(ids: ReadonlySet<string>) {
  const titles = titleList
    .filter((t) => ids.has(t.id))
    .sort(
      (a, b) =>
        Object.keys(PSD_TITLE_CATEGORIES).indexOf(a.category) -
        Object.keys(PSD_TITLE_CATEGORIES).indexOf(b.category),
    );
  return {
    schemaVersion: '1.0',
    titleFormat: titles.length ? 'code' as const : null,
    titles,
    scenes: sceneList.filter((t) => ids.has(t.id)),
  };
}
export type Resources = ReturnType<typeof resourceList>;

export function resourceCommands({ titles, scenes }: Resources) {
  return [
    ...(titles.length ? ['node scripts/run.mjs --title ' + titles[0].id + ' --text "运行监测"'] : []),
    ...(scenes.length ? ['node scripts/run.mjs --scene ' + scenes[0].id + ' --mode hologram'] : []),
  ].join('\n');
}

export function resourceDemo({ titles, scenes }: Resources, theme: string) {
  const t = titles.length > 0,
    s = scenes.length > 0;
  return `import { useState, type ReactNode } from 'react';
import { DvThemeProvider } from '@aether-dv/ui';
import './Resources.css';
${t ? "import { DvMainTitle, DvSectionTitle, DvFramedTitle, PSD_TITLE_STYLES } from '@aether-dv/ui/titles';" : ''}
${s ? "import { DvSandbox, SANDBOX_SCENES } from '@aether-dv/ui/sandbox';" : ''}
${t ? 'const components = { main:DvMainTitle, section:DvSectionTitle, framed:DvFramedTitle };' : ''}
export function Resources({children}:{children:ReactNode}) {
 const [demo,setDemo]=useState(false);
 const [themed,setThemed]=useState(true);
 ${
   t
     ? `const [index,setIndex]=useState(0);
 const [text,setText]=useState('运行监测');
 const item=PSD_TITLE_STYLES[index];
 const Title=components[item.category];`
     : ''
 }
 ${s ? 'const [scene,setScene]=useState(0); const active=SANDBOX_SCENES[scene];' : ''}
 return <div style={{background:'#04101e',color:'#c4e5fe',minHeight:'100dvh',fontFamily:'system-ui'}}>
 <nav className="aether-resources">
 <strong>${LIBRARY_NAME}</strong>
 <button onClick={()=>setDemo(!demo)}>{demo?'返回资源预览':'查看运行器结果'}</button>
 {!demo&&<>
 ${
   t
     ? `<select aria-label="选择标题" value={index} onChange={e=>setIndex(Number(e.target.value))} style={{maxWidth:'100%'}}>
 {PSD_TITLE_STYLES.map(({id,name},i)=><option value={i} key={id}>{name} · {id}</option>)}</select>
 <input aria-label="标题文字" value={text} onChange={e=>setText(e.target.value)}/>`
     : ''
 }
 ${
   s
     ? `<select aria-label="选择沙盘" value={scene} onChange={e=>setScene(Number(e.target.value))}>
 {SANDBOX_SCENES.map(({id,name},i)=><option value={i} key={id}>{name}</option>)}</select>`
     : ''
 }
 <label><input type="checkbox" checked={themed} onChange={e=>setThemed(e.target.checked)}/>跟随主题</label>
 </>}
 </nav>
 {demo?children:<DvThemeProvider theme={themed?${JSON.stringify(theme)}:null}>
 <section style={{padding:20,display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:20}}>
 ${
   t
     ? `<div style={{margin:'auto',width:'100%',maxWidth:item.category==='main'?1920:Math.min(item.width,640)}}>
 <Title key={item.id} variant={item.id} title={text} />
 </div>`
     : ''
 }
 ${s ? `<DvSandbox key={active.id} scene={active.id} style={{height:'clamp(360px,66vh,900px)'}}/>` : ''}
 </section>
 </DvThemeProvider>}
 </div>
}
`;
}

// Restore by ID only. Names, imports, paths and component types always come
// from this build's own catalog, even if the JSON came from someone else.
export function parseResources(text: string) {
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch {
    throw new Error('请选择有效的 resources.json 文件。');
  }
  if (
    manifest?.schemaVersion !== '1.0' ||
    !Array.isArray(manifest.titles) ||
    !Array.isArray(manifest.scenes) ||
    // Older manifests restore the selection, never a legacy output format.
    (manifest.titles.length && !['code', 'both', 'cutout'].includes(manifest.titleFormat)) ||
    manifest.titles.length > titleList.length ||
    manifest.scenes.length > sceneList.length
  )
    throw new Error('清单版本、标题格式或资源数量无效。');
  const ids = new Set<string>();
  for (const [input, valid] of [
    [manifest.titles, titleList],
    [manifest.scenes, sceneList],
  ] as const) {
    for (const row of input) {
      if (!valid.some(({ id }) => id === row?.id) || ids.has(row.id))
        throw new Error('清单包含未收录或重复的资源，原选择已保留。');
      ids.add(row.id);
    }
  }
  if (!ids.size) throw new Error('清单没有可导入的资源。');
  return { ids, converted: Boolean(manifest.titles.length && manifest.titleFormat !== 'code') };
}
