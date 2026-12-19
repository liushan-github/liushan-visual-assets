import { downloadVector, vectorLabel } from './vectorExport';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowUpRight, Bookmark, Check, Download, ChevronLeft, ChevronRight, Code2, Pause, Play, X } from 'lucide-react';
import { componentLabel, generateTsxCode } from '../lib/registry';
import type { ComponentMeta, ThemePreset } from '../lib/types';
import { ComponentPreview } from './ComponentPreview';
import type { SampleChartType } from './SampleCharts';

interface Props {
  items: ComponentMeta[];
  selected: string;
  configs: Record<string, Record<string, unknown>>;
  theme: ThemePreset | null;
  favorites: string[];
  paused: boolean;
  chart?: SampleChartType | 'none';
  onSelect: (id: string) => void;
  onInspect: (id: string) => void;
  onSave: (id: string) => void;
  onClose: () => void;
}

export async function copyComponent(meta: ComponentMeta, config: Record<string, unknown>, theme: ThemePreset | null, chart?: SampleChartType | 'none') {
  const code = generateTsxCode(meta, config, theme, chart ?? 'auto');
  try {
    await navigator.clipboard.writeText(code);
    return true;
  } catch {
    const prev = document.activeElement as HTMLElement | null;
    const text = document.createElement('textarea');
    text.value = code;
    text.style.cssText = 'position:fixed;top:0;opacity:0;pointer-events:none';
    (document.querySelector('dialog[open]') ?? document.body).appendChild(text);
    text.select();
    try { return document.execCommand('copy'); }
    catch { return false; }
    finally { text.remove(); prev?.focus({preventScroll:true}); }
  }
}

export function QuickPreview({ items, selected, configs, theme, favorites, paused, chart, onSelect, onSave, onClose, onInspect }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [stop, setStop] = useState(paused);
  const [surface, setSurface] = useState('grid');
  const [copy, setCopy] = useState<{ id: string; ok: boolean }>();
  const index = items.findIndex(item => item.id === selected);
  const meta = items[index];
  const downloadLabel=meta && vectorLabel(meta);
  const change = (step: number) => onSelect(items[(index + step + items.length) % items.length].id);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLButtonElement>('[aria-label="关闭预览"]')?.focus({preventScroll:true});
    return () => element?.close();
  }, []);
  useEffect(() => {
    if (!copy) return;
    const timer = setTimeout(() => setCopy(undefined), 2000);
    return () => clearTimeout(timer);
  }, [copy]);
  if (!meta) return null;
  const cfg = configs[meta.id] ?? meta.defaultConfig;
  const saved = favorites.includes(meta.id);
  const isPanel = meta.category === 'chart-frame' || meta.category === 'data-chart';
  return <dialog ref={dialog} className="quick-preview" aria-labelledby={title}
    onCancel={e=>{e.preventDefault(); onClose();}} onClick={e=>{if (e.target === e.currentTarget) onClose();}}
    onKeyDown={e=>{
      if (e.defaultPrevented || e.target instanceof HTMLSelectElement) return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ e.preventDefault(); change(e.key==='ArrowLeft'?-1:1); }
    }}>
    <div className="qp-layout">
      <div className="qp-top">
        <div aria-live="polite"><h2 id={title}>{meta.cnName}</h2><span>{componentLabel(meta)} · {meta.variant}</span></div>
        <button type="button" aria-pressed={saved} aria-label={saved?'取消收藏':'收藏'} title={saved?'取消收藏':'收藏'} onClick={()=>onSave(meta.id)}><Bookmark size={17} fill={saved?'currentColor':'none'}/></button>
        <button type="button" aria-label="关闭预览" onClick={onClose}><X size={20}/></button>
      </div>
      <div className="qp-stage" data-surface={surface}>
        <div className="qp-settings">
          <select aria-label="预览底色" value={surface} onChange={e=>setSurface(e.target.value)}>
            <option value="grid">网格背景</option><option value="dark">深色背景</option><option value="light">浅色背景</option>
          </select>
          <button type="button" aria-label={stop?'播放动效':'暂停动效'} title={stop?'播放动效':'暂停动效'} onClick={()=>setStop(v=>!v)}>{stop?<Play size={15}/>:<Pause size={15}/>}</button>
        </div>
        <button type="button" className="qp-prev" aria-label="上一款" disabled={items.length===1} onClick={()=>change(-1)}><ChevronLeft size={21}/></button>
        <div className="qp-art" key={meta.id}>
          <ComponentPreview meta={meta} config={stop?{...cfg,animated:false,showTime:false}:cfg}
            chart={chart} width={isPanel?620:meta.defaultSize.width} height={isPanel?310:meta.defaultSize.height}/>
        </div>
        <button type="button" className="qp-next" aria-label="下一款" disabled={items.length===1} onClick={()=>change(1)}><ChevronRight size={21}/></button>
        <small>{index+1} / {items.length}</small>
      </div>
      <div className="qp-foot">
        <p>{meta.description}</p>
        {downloadLabel &&
          <button type="button" title={downloadLabel} aria-label={downloadLabel} onClick={()=>downloadVector(dialog.current,meta)}><Download size={16}/><span>{downloadLabel.includes('底图')?'无字底图':'SVG'}</span></button>}
        <button type="button" onClick={async()=>setCopy({id:meta.id,ok:await copyComponent(meta,cfg,theme,chart)})}>
          {copy?.id===meta.id && copy.ok?<Check size={16}/>:<Code2 size={16}/>}
          {copy?.id===meta.id?copy.ok?'已复制':'复制失败':'复制代码'}
        </button>
        <button type="button" className="qp-edit" onClick={()=>onInspect(meta.id)}>进入编辑器<ArrowUpRight size={16}/></button>
      </div>
    </div>
  </dialog>;
}
