import { ORNAMENT_GROUPS, ornamentSpec } from '../lib/components/ornaments/catalog';
import { chartGroup, CHART_GROUPS } from '../lib/components/dataCharts/analytics';
import { DESIGN_COLLECTIONS, SHOWCASE_COLLECTIONS, type DesignCollection } from '../lib/showcaseCollections';
import { NEON_COLLECTIONS } from '../lib/neonCollections';
import { CollectionPreview } from './CollectionPreview';
import { LIBRARY_NAME } from '../brand';
import { Sparkles, ArrowUpRight, Bookmark, Check, Code2, Expand, LayoutGrid, List, Palette, Pause, Play, Search, X, MonitorPlay, Layers3, ChartNoAxesCombined, PanelTop, LetterText, PanelsTopLeft, Shapes, LoaderCircle, Inbox } from 'lucide-react';
import { useMemo, useRef, useEffect, useState } from 'react';
import { ADVANCED_FRAMES, frameFamily, FRAME_FAMILIES } from '../lib/components/frames/catalog';
import { frameGroups, ExampleOptions } from './FrameOptions';
import type { SampleChartType } from './SampleCharts';
import { CATEGORY_META, COMPONENT_REGISTRY, componentLabel, isSectionHeading } from '../lib/registry';
import type { ComponentCategory, ComponentMeta } from '../lib/types';
import { MOTION_CATEGORIES, type MotionCategory } from '../lib/motionStyles';
import { ComponentPreview } from './ComponentPreview';
import { LibraryArtwork } from './LibraryArtwork';
import { QuickPreview, copyComponent } from './QuickPreview';
import { useDvTheme } from '../lib/DvThemeProvider';
import { THEME_PRESETS } from '../lib/types';
import { DvEmptyState } from '../lib/components/EmptyStates';
import { PsdTitleArtwork } from '../lib/components/PsdTitles';
import { getPsdTitleStyle, PSD_TITLE_STYLES, PSD_TITLE_CATEGORIES, type PsdTitleCategory, type PsdTitleStyle } from '../lib/psdTitles';


type GalleryCategory = ComponentCategory | 'section-title';
export const CATEGORIES: GalleryCategory[] = ['data-chart', 'chart-frame', 'header-frame', 'section-title', 'decoration', 'loading', 'empty'];
const categories = {
  'header-frame': PanelTop, 'section-title': LetterText, 'chart-frame': PanelsTopLeft, 'data-chart': ChartNoAxesCombined,
  decoration: Shapes, loading: LoaderCircle, empty: Inbox,
};
// Keep the featured row mixed, with the full release at the front of each category.
const collectionById = new Map<string, DesignCollection>();
for (const family of DESIGN_COLLECTIONS) {
  for (const id of family.items) collectionById.set(id, family);
}
const featureOrder = [
  ...DESIGN_COLLECTIONS.flatMap(({items:[header, section, art, frame, chart, ...states]}) =>
    [header, chart, art, section, frame, ...states]),
  'load-ring-load-comet-arc', 'empty-no-data',
  'header-harbor-span', 'frame-crystal-wings', 'deco-aegis-crest',
  'header-aurora-crown','chart-gauge',
  'chart-waveform', 'deco-orbit-beacon',
  'frame-atlas-stars', 'chart-radar-map',
  'header-solar-eclipse', 'frame-mecha-turbo', 'deco-section-turbine',
  'chart-bars', 'header-vector-drive', 'deco-section-prism',
  'deco-section-wave', 'frame-mecha-hive', 'load-linear-progress-tick-flare',
  'chart-area', 'header-tidal-glass', 'chart-kpi-grid',
  'deco-aurora-ribbon','deco-prism-tag','deco-section-nova',
  ...ADVANCED_FRAMES.map(item => 'frame-' + item.variant),
];
const sortedComponents = [...COMPONENT_REGISTRY].sort((a, b) => {
  const rank = (item: ComponentMeta) => featureOrder.includes(item.id) ? featureOrder.indexOf(item.id) : featureOrder.length;
  return rank(a) - rank(b);
});
const componentsById = new Map(sortedComponents.map(item => [item.id, item]));
const originalCategories: PsdTitleCategory[] = ['main', 'section', 'framed'];
type GalleryItem = ComponentMeta | PsdTitleStyle;
type Trial = {main?:string; sub?:string};
type HeadingGroup = 'header-frame'|'section-title';

export interface GalleryState {
  filter: GalleryCategory | PsdTitleCategory | 'all' | 'latest';
  query: string;
  neonFamily?: string;
  archive?: boolean;
  layout: 'grid' | 'list';
  titleTrials?: Partial<Record<HeadingGroup,Trial>>;
  chartGroup?: string;
  frameGroup?: string;
  artGroup?: string;
  artOnly?: boolean;
  paused?: boolean;
  example?: SampleChartType | 'none' | 'auto';
}

interface GalleryProps {
  state: GalleryState;
  onStateChange: (state: GalleryState) => void;
  collection: boolean;
  favorites: string[];
  configs: Record<string, Record<string, unknown>>;
  onInspect: (id: string, copy?: Record<string,string>) => void;
  onNotify: (message: string) => void;
  onSave: (id: string) => void;
  onSandbox: () => void;
  onStyles: () => void;
  onTitles: (category: PsdTitleCategory) => void;
  onMotion: (category: MotionCategory) => void;
  onOpenPsdEntry: (category: PsdTitleCategory, id: string) => void;
}

export function LibraryGallery({ state, onStateChange, collection, favorites, configs, onInspect, onNotify, onSave, onSandbox, onStyles, onTitles, onMotion, onOpenPsdEntry }: GalleryProps) {
  const { query, layout, paused = false } = state;
  const [previewId, setPreviewId] = useState<string>();
  const theme = useDvTheme();
  const catalog = useRef<HTMLElement>(null);
  const resetScroll = () => {
    const el = catalog.current;
    const scroller = el?.closest('.app-content');
    if (el && scroller && el.getBoundingClientRect().top < scroller.getBoundingClientRect().top)
      el.scrollIntoView({ block: 'start' });
  };
  const filter = !collection && state.filter in PSD_TITLE_CATEGORIES ? 'all' : state.filter;
  const setFilter = (filter: GalleryState['filter']) => {
    resetScroll();
    onStateChange({ ...state, filter, neonFamily:undefined, archive:false, chartGroup:undefined, artGroup: undefined, frameGroup: undefined });
  };
  const setQuery = (query: string) => { resetScroll(); onStateChange({ ...state, query }); };
  const setLayout = (layout: GalleryState['layout']) => {
    const firstVisible = Array.from(cardsRef.current?.children ?? []).find(el => el.getBoundingClientRect().bottom > 190);
    onStateChange({ ...state, layout });
    if (firstVisible && catalog.current && catalog.current.getBoundingClientRect().top < 0)
      requestAnimationFrame(()=>firstVisible.scrollIntoView({block:'start'}));
  };
  const search = useRef<HTMLInputElement>(null);
  const source = useMemo<GalleryItem[]>(() => {
    if (!collection) return sortedComponents;
    return favorites.map(id => componentsById.get(id) ?? getPsdTitleStyle(id)).filter((item): item is GalleryItem => Boolean(item));
  }, [collection, favorites]);
  const collections = state.archive ? NEON_COLLECTIONS : SHOWCASE_COLLECTIONS;
  const selectedFamily = filter==='latest' ? collections.find(item => item.id===state.neonFamily) : undefined;
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return source.filter(item => {
      const group = 'variant' in item && isSectionHeading(item) ? 'section-title' : item.category;
      if (filter==='latest') {
        const family = collectionById.get(item.id);
        if (!family || (selectedFamily ? selectedFamily!==family : !collections.some(f=>f===family))) return false;
      } else if (filter!=='all' && group!==filter) return false;
      if (filter==='data-chart' && state.chartGroup && 'variant' in item && chartGroup(item.variant)!==state.chartGroup) return false;
      if (filter === 'chart-frame' && state.frameGroup && 'variant' in item && frameFamily(item.variant) !== state.frameGroup) return false;
      if (filter === 'decoration' && state.artGroup && 'variant' in item && ornamentSpec(item.variant)?.group !== state.artGroup) return false;
      const terms = 'variant' in item
        ? [item.cnName, item.componentName, item.variant, componentLabel(item), String(item.defaultConfig.title ?? item.defaultConfig.text ?? ''), item.description, ...item.tags]
        : [item.name, item.source, item.sourceIndex, item.sourceGroup, item.textBox?.text, '标题素材',
          PSD_TITLE_CATEGORIES[item.category].name, PSD_TITLE_CATEGORIES[item.category].component];
      const keywords = [item.id, collectionById.get(item.id)?.name, ...terms].join(' ').toLowerCase();
      return needle.split(/\s+/).every(word => keywords.includes(word));
    });
  }, [source, query, filter, selectedFamily, collections, state.frameGroup, state.artGroup, state.chartGroup]);
  const heading=!collection && (filter==='header-frame'||filter==='section-title') ? filter : undefined;
  const trial=heading ? state.titleTrials?.[heading] : undefined;
  const trialConfig=useMemo(()=>{
    const fields:Record<string,string>={};
    if(trial?.main?.trim()) fields[heading==='header-frame'?'title':'text']=trial.main.trim();
    if(trial?.sub?.trim()) fields[heading==='header-frame'?'subtitle':'subtext']=trial.sub.trim();
    return Object.keys(fields).length ? fields : undefined;
  },[heading,trial]);
  const changeTrial=(next:Trial)=>{
    if(heading) onStateChange({...state,titleTrials:{...state.titleTrials,[heading]:next}});
  };
  const galleryConfigs = useMemo(() => {
    const textHidden=filter==='decoration' && state.artOnly;
    if (!textHidden && !trialConfig) return configs;
    const preview={...configs};
    for(const item of results) {
      if('variant' in item) preview[item.id]={...configs[item.id],...trialConfig,...(textHidden && {showText:false})};
    }
    return preview;
  },[configs,filter,state.artOnly,trialConfig,results]);
  const previewItems = results.filter((item): item is ComponentMeta => 'variant' in item);
  const chart = filter === 'chart-frame' && state.example !== 'auto' ? state.example : undefined;
  const emptyCollection = collection && source.length === 0;
  const cardsRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    const grid = cardsRef.current;
    if (!grid || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      setVisible(prev => {
        const next = new Set(prev);
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.componentId!;
          if (entry.isIntersecting) next.add(id);
          else next.delete(id);
        }
        return next;
      });
    }, {rootMargin: '300px 0px'});
    for (const card of grid.children) observer.observe(card);
    return () => observer.disconnect();
  }, [results]);
  return <main className="library-page resource-page" data-paused={paused}>
    {!collection ? <section className="library-hero">
      <LibraryArtwork/>
      <div className="hero-content">
        <div className="hero-eyebrow"><i/>DASHBOARD COMPONENTS</div>
        <h1>{LIBRARY_NAME}</h1>
        <p>
          <b>{COMPONENT_REGISTRY.length}</b> 款可调组件<i/>
          <button onClick={()=>onTitles('main')} title="浏览标题素材库"><b>{PSD_TITLE_STYLES.length}</b> 款标题素材</button><i/>
          <button onClick={onStyles}><b>{THEME_PRESETS.length}</b> 套主题</button>
        </p>
        <div className="hero-actions">
          <button onClick={onSandbox}><MonitorPlay size={16}/>探索实景沙盘<ArrowUpRight size={14}/></button>
          <button className="hero-link" onClick={onStyles}><Palette size={15}/>视觉样式库</button>
        </div>
      </div>
    </section> : <div className="page-title"><Bookmark size={24}/><h1>我的收藏</h1></div>}
    <section className="catalog-section" ref={catalog}>
      <div className="catalog-sticky">
      <div className="section-toolbar">
        <div className="section-title"><span className="title-mark"/><h2>{collection ? '已收藏组件' : '组件浏览'}</h2><span className="result-count">{results.length}</span></div>
        <div className="catalog-tools"><div className="catalog-search">
          <Search size={15}/><input ref={search} type="search" aria-label="搜索组件" placeholder="搜索名称、样式或关键词" onKeyDown={e=>{if(e.key==='Escape') { setQuery(''); search.current?.blur(); } if(e.key==='Enter' && !e.nativeEvent.isComposing && results.length && query.trim()) {
            e.preventDefault();
            const first=results[0];
            if ('variant' in first) setPreviewId(first.id);
            else onOpenPsdEntry(first.category,first.id);
          }}} value={query} onChange={e => setQuery(e.target.value)}/>
          {query ? <button onClick={() => { setQuery(''); search.current?.focus(); }} aria-label="清除搜索"><X size={12}/></button> : <kbd>/</kbd>}
        </div>
        <button className="catalog-play" aria-label={paused?'播放全部动效':'暂停全部动效'} title={paused?'播放全部动效':'暂停全部动效'}
          aria-pressed={paused} onClick={()=>onStateChange({...state,paused:!paused})}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>
        <div className="view-options"><button aria-label="网格视图" aria-pressed={layout === 'grid'} onClick={()=>setLayout('grid')}><LayoutGrid size={15}/></button><button aria-label="列表视图" aria-pressed={layout === 'list'} onClick={()=>setLayout('list')}><List size={16}/></button></div></div>
      </div>
      <div className="category-tabs" aria-label="组件分类">
        <button className={filter === 'all' ? 'active' : ''} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}><Layers3 size={15}/>全部组件</button>
        {!collection && <button className={filter==='latest'?'active':''} aria-pressed={filter==='latest'} onClick={()=>setFilter('latest')}><Sparkles size={15}/>本次新增</button>}
        {CATEGORIES.map(category => { const Icon = categories[category]; return <button key={category} className={filter === category ? 'active' : ''} aria-pressed={filter === category} onClick={e=>{setFilter(category);e.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'});}}><Icon size={15}/>{category === 'section-title' ? '自定义小标题' : CATEGORY_META[category].label}</button>; })}
        {collection && originalCategories.map(category => <button key={category} className={filter === category ? 'active' : ''}
          aria-pressed={filter === category} onClick={() => setFilter(category)}>素材 · {PSD_TITLE_CATEGORIES[category].name}</button>)}
      </div>
      </div>
      {!collection && filter === 'latest' && <>
        <div className="neon-filter" role="group" aria-label="选择设计系列">
          <button aria-pressed={!selectedFamily} onClick={()=>{resetScroll(); onStateChange({...state,neonFamily:undefined});}}>全部系列</button>
          {collections.map(family => <button key={family.id} aria-pressed={selectedFamily===family}
            onClick={e=>{
              resetScroll();
              e.currentTarget.scrollIntoView({block:'nearest', inline:'nearest'});
              onStateChange({...state, neonFamily:family.id});
            }}>
            <i style={{background:'linear-gradient(120deg,'+family.primaryColor+','+family.secondaryColor+')'}}/>
            {family.name}
          </button>)}
          <button className="switch-collections" onClick={()=>{
            resetScroll();
            onStateChange({...state, archive:!state.archive, neonFamily:undefined, query:''});
          }}>{state.archive?'返回本次新增':'往期系列 · '+NEON_COLLECTIONS.length}<ArrowUpRight size={13}/></button>
        </div>
        {selectedFamily && !query.trim() && <CollectionPreview key={selectedFamily.id} family={selectedFamily} paused={paused}/>}
      </>}
      {!collection && (filter === 'header-frame' || filter === 'section-title' || filter === 'chart-frame') &&
        <div className="resource-related">
          {heading&&<div className="title-trial">
            <label htmlFor="trial-main"><LetterText size={15}/>试填标题</label>
            <input id="trial-main" aria-label="试填主标题" placeholder="输入主标题，对比所有款式" maxLength={64}
              value={trial?.main??''} onChange={e=>changeTrial({...trial,main:e.target.value})}/>
            <input aria-label="试填副标题" placeholder="副标题（选填）" maxLength={100}
              value={trial?.sub??''} onChange={e=>changeTrial({...trial,sub:e.target.value})}/>
            {(trial?.main||trial?.sub)&&<button type="button" onClick={()=>changeTrial({})} title="清空试填" aria-label="清空试填"><X size={15}/></button>}
            {trialConfig&&<small>进入编辑器时仅应用到所选款</small>}
          </div>}
          <button onClick={()=>onTitles(filter==='header-frame'?'main':filter==='section-title'?'section':'framed')}>
          查看标题素材库 · {filter==='header-frame'?'大标题':filter==='section-title'?'小标题':'小标题加框'}<ArrowUpRight size={13}/></button></div>}
      {filter === 'data-chart' && <div className="frame-tools chart-tools">
        <div role="group" aria-label="图表用途">
          <button aria-pressed={!state.chartGroup} onClick={()=>onStateChange({...state,chartGroup:undefined})}>全部图表</button>
          {Object.entries(CHART_GROUPS).map(([group,label])=>
            <button key={group} aria-pressed={state.chartGroup===group} onClick={()=>onStateChange({...state,chartGroup:group})}>{label}</button>)}
        </div>
      </div>}
      {filter === 'decoration' && <div className="frame-tools ornament-tools">
        <div role="group" aria-label="装饰类型">
          <button aria-pressed={!state.artGroup} onClick={()=>onStateChange({...state, artGroup:undefined})}>全部装饰</button>
          {Object.entries(ORNAMENT_GROUPS).map(([group,label])=>
            <button key={group} aria-pressed={group===state.artGroup} onClick={()=>onStateChange({...state,artGroup:group})}>{label}</button>
          )}
        </div>
        <label><input type="checkbox" checked={state.artOnly ?? false} onChange={e=>onStateChange({...state,artOnly:e.target.checked})}/>无字预览</label>
      </div>}
      {filter === 'chart-frame' && <div className="frame-tools">
        <div role="group" aria-label="边框风格">
          <button aria-pressed={!state.frameGroup} onClick={() => onStateChange({ ...state, frameGroup: undefined })}>全部风格</button>
          {frameGroups.map(({key, label}) => <button key={key} aria-pressed={state.frameGroup === key}
            onClick={() => onStateChange({ ...state, frameGroup: key })}>{label}</button>)}
        </div>
        <label>预览内容<select value={state.example ?? 'auto'} onChange={e => onStateChange({ ...state, example: e.target.value as GalleryState['example'] })}>
          <option value="auto">推荐图表</option><ExampleOptions/>
        </select></label>
      </div>}
      {!collection && filter === 'loading' && <nav className="catalog-motion-links" aria-label="按类型浏览动效">
        {Object.entries(MOTION_CATEGORIES).map(([group, details]) => <button className="catalog-motion-link" key={group}
          onClick={() => onMotion(group as MotionCategory)}>{details.name}<ArrowUpRight size={13}/></button>)}
      </nav>}
      {results.length ? <div ref={cardsRef} data-filter={filter} className={`catalog-cards ${layout === 'list' ? 'list-layout' : ''}`}>
        {results.map((meta, index) => {
          const original = !('variant' in meta);
          const name = original ? meta.name : meta.cnName;
          const categoryName = original ? `素材 · ${PSD_TITLE_CATEGORIES[meta.category].name}` :
            filter === 'latest' && !selectedFamily ? collectionById.get(meta.id)?.name :
            filter === 'data-chart' ? CHART_GROUPS[chartGroup(meta.variant)] :
            filter === 'chart-frame' ? FRAME_FAMILIES[frameFamily(meta.variant)] :
            filter === 'decoration' ? ORNAMENT_GROUPS[ornamentSpec(meta.variant)!.group] : componentLabel(meta);
          const saved = favorites.includes(meta.id);
          const config = !original ? galleryConfigs[meta.id] ?? meta.defaultConfig : {};
          const tint = 'primaryColor' in config ? String(config.primaryColor) : 'var(--ws-brand)';
          const showPreview = index < 3 || visible.has(meta.id) || !('IntersectionObserver' in window);
          return <article className="component-card" key={meta.id} data-component-id={meta.id} style={{'--art-tint':tint} as React.CSSProperties}>
            <div className={`card-visual visual-${meta.category}`} aria-hidden="true" inert>
              {original ? <div style={{ width: `min(100%, ${meta.width / meta.height * (layout === 'list' ? 84 : 136)}px)` }}>
                {showPreview && <PsdTitleArtwork entry={meta} decorative/>}
              </div> : <div className="thumbnail-content">{showPreview && <ComponentPreview meta={meta} config={paused ? {...config,animated:false} : config}
                chart={chart} thumbnail/>}</div>}
            </div>
            {!original && <div className="card-shortcuts">
              <button type="button" aria-label={'快速预览'+name} title="快速预览" onClick={()=>setPreviewId(meta.id)}><Expand size={15}/></button>
              <button type="button" aria-label={'复制'+name+'代码'} title="复制 TSX 代码" onClick={async()=>{
                const copied = await copyComponent(meta, config, theme, chart);
                onNotify(copied?'已复制「'+name+'」调用代码':'无法访问剪贴板，请在编辑器中选中代码复制');
              }}><Code2 size={16}/></button>
            </div>}
            <div className="card-foot">
              <div className="card-caption"><span className={`category-dot dot-${original ? 'header-frame' : meta.category}`}/>{categoryName}</div>
              <h3><button className="card-open" onClick={() => original ? onOpenPsdEntry(meta.category, meta.id) : onInspect(meta.id,trialConfig)}>{name}</button></h3>
              <code>{original ? meta.id : meta.variant}</code>
            </div>
            <button aria-label={`${saved ? '取消收藏' : '收藏'}${name}`} title={saved ? '取消收藏' : '收藏组件'} aria-pressed={saved} className="card-save" onClick={()=>onSave(meta.id)}>{saved ? <Check size={14}/> : <Bookmark size={14}/>}</button>
          </article>;
        })}
      </div> : <div className="catalog-empty">
        <DvEmptyState variant={emptyCollection ? 'no-favorites' : 'filtered-out'} config={{
          title: emptyCollection ? '还没有收藏组件' : '没有找到匹配的组件',
          description: emptyCollection ? '点击组件卡片上的书签，即可在这里查看。' : '可尝试其他关键词或组件分类。',
          code: '', actionText: '清除筛选', showAction: Boolean(query || filter !== 'all'),
        }} onAction={() => onStateChange({ ...state, query: '', frameGroup: undefined, chartGroup:undefined, artGroup: undefined, filter: 'all' })}/>
      </div>}
    </section>
    {previewId && previewItems.some(item=>item.id===previewId) && <QuickPreview items={previewItems} selected={previewId}
      configs={galleryConfigs} theme={theme} favorites={favorites} paused={paused} chart={chart} onSelect={setPreviewId}
      onSave={id=>{
        if(collection && favorites.includes(id)) {
          const position=previewItems.findIndex(item=>item.id===id);
          setPreviewId((previewItems[position+1]??previewItems[position-1])?.id);
        }
        onSave(id);
      }}
      onInspect={id=>{setPreviewId(undefined);onInspect(id,trialConfig);}} onClose={()=>setPreviewId(undefined)}/>}
  </main>;
}
