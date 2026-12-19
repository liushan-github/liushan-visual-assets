import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronUp, Sparkles } from 'lucide-react';
import { ComponentWorkbench } from './components/ComponentWorkbench';
import { AppMode, SideNav, TopNav } from './components/TopNav';
import { LibraryGallery, type GalleryState } from './components/LibraryGallery';
import { PsdTitleLibrary } from './components/PsdTitleLibrary';
import { getPsdTitleStyle, type PsdTitleCategory } from './lib/psdTitles';
import { MotionLibrary, type MotionBrowserState } from './components/MotionLibrary';
import { MOTION_CATEGORIES, type MotionCategory } from './lib/motionStyles';
import { StyleLibrary } from './components/StyleLibrary';
import { getMatchingThemePreset, getThemeTokens } from './lib/theme';
import { DvThemeProvider } from './lib/DvThemeProvider';
import './workspace.css';
import './studio.css';
import { useComponentEdits } from './lib/useComponentEdits';
import { COMPONENT_REGISTRY } from './lib/registry';
import {
  DASHBOARD_SCENARIOS,
  SkillExecutionResult,
} from './lib/skills/skillsEngine';
import { DashboardScenario, EmptyVariant, THEME_PRESETS, ThemePreset } from './lib/types';

const LiveScreenSandbox = lazy(() => import('./components/LiveScreenSandbox').then(m => ({ default: m.LiveScreenSandbox })));
const SkillsStudio = lazy(() => import('./components/SkillsStudio').then(m => ({ default: m.SkillsStudio })));
const QuickSkillModal = lazy(() => import('./components/QuickSkillModal').then(m => ({ default: m.QuickSkillModal })));

const themeStorageKey = 'aether.theme.v1';
function preference(key: string) {
  try { return localStorage.getItem('aether.'+key); } catch { return null; }
}
function remember(key: string, value: string) {
  try { localStorage.setItem('aether.'+key, value); } catch { /* Private browsing */ }
}
function initialRecent(): string[] {
  try {
    const ids: unknown = JSON.parse(preference('recent') ?? '[]');
    return Array.isArray(ids) ? ids.filter(id=>COMPONENT_REGISTRY.some(item=>item.id===id)).slice(0,4) : [];
  } catch { return []; }
}

function readStoredTheme(): ThemePreset | null {
  try {
    const stored = localStorage.getItem(themeStorageKey);
    if (!stored) return null;
    const preset = THEME_PRESETS.find(item => item.id === stored);
    if (preset) return preset;
    // Skill commands can customize the colors of an existing preset.
    const custom = JSON.parse(stored);
    const base = THEME_PRESETS.find(item => item.id === custom?.id);
    if (!base || !['primaryColor', 'secondaryColor', 'backgroundColor'].every(key =>
      typeof custom[key] === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(custom[key]))) return null;
    return { ...base, primaryColor: custom.primaryColor, secondaryColor: custom.secondaryColor, backgroundColor: custom.backgroundColor };
  } catch { return null; }
}

function readLocation(): { mode: AppMode; id?: string; category?: PsdTitleCategory } {
  const [page, id, variant] = window.location.hash.slice(1).split('/');
  if (page === 'motion') return { mode: 'motion', id: id && Object.prototype.hasOwnProperty.call(MOTION_CATEGORIES, id) ? id : 'ring-loading' };
  if (page === 'titles') {
    const category = id === 'section' || id === 'framed' ? id : 'main';
    return { mode: 'titles', category, id: variant && getPsdTitleStyle(variant)?.category === category ? variant : undefined };
  }
  if (page === 'workbench' && COMPONENT_REGISTRY.some(item => item.id === id)) return { mode: 'workbench', id };
  if (page === 'favorites' || page === 'styles' || page === 'sandbox' || page === 'skills') return { mode: page };
  return { mode: 'catalog' };
}

function readFavorites(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem('aether.favorites.v1') ?? '[]');
    if (!Array.isArray(stored)) return [];
    const ids = stored.filter((id): id is string => typeof id === 'string' &&
      (Boolean(getPsdTitleStyle(id)) || COMPONENT_REGISTRY.some(item => item.id === id)));
    return [...new Set(ids)];
  } catch { return []; }
}

export function App() {
  const [{mode, id, category}, setRoute] = useState(readLocation);
  const [collapsed,setCollapsed] = useState(()=>preference('rail')==='closed');
  const [recent,setRecent] = useState(initialRecent);
  const [scrolled,setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [favorites, setFavorites] = useState(readFavorites);
  const [editorParent, setEditorParent] = useState<AppMode>('catalog');
  const scrollArea = useRef<HTMLDivElement>(null);
  const catalogScroll = useRef(0);
  const motionScroll = useRef({ category: '', top: 0 });
  const [galleryState, setGalleryState] = useState<GalleryState>({filter: 'all', query: '', layout: preference('layout') === 'list' ? 'list' : 'grid'});
  const [motionBrowser, setMotionBrowser] = useState<MotionBrowserState>({ query: '', playing: false });
  const motionCategory = mode === 'motion' ? id as MotionCategory : undefined;
  const openTitles = (group: PsdTitleCategory, entry?: string) => {
    setMobileOpen(false);
    const hash = `#titles/${group}${entry ? '/' + entry : ''}`;
    if (mode === 'titles' && id && !entry && group === category && history.state?.fromTitleGrid) {
      history.back();
      return;
    }
    if (mode === 'titles' && id) history.replaceState(history.state, '', hash);
    else if (entry && ((mode === 'titles' && category === group) || mode === 'favorites')) history.pushState({fromTitleGrid: true}, '', hash);
    else window.location.hash = hash;
    setRoute(readLocation());
    if (group !== category) scrollArea.current?.scrollTo({top: 0});
  };
  const navigate = (next: AppMode, componentId?: string) => {
    if (next === 'titles') { openTitles('main'); return; }
    setMobileOpen(false);
    if ((mode === 'catalog' || mode === 'favorites') && next === 'workbench') catalogScroll.current = scrollArea.current?.scrollTop ?? 0;
    if ((next === 'catalog' || next === 'favorites') && mode !== 'workbench') catalogScroll.current = 0;
    if (next === 'motion') {
      if (mode !== 'motion' && componentId !== motionCategory) setMotionBrowser(prev => ({ ...prev, query: '' }));
      window.location.hash = 'motion/' + (componentId ?? 'ring-loading');
      if (mode === 'motion' && componentId !== id) scrollArea.current?.scrollTo({ top: 0 });
    } else if (next === 'workbench' && mode === 'motion') {
      motionScroll.current = { category: id ?? '', top: scrollArea.current?.scrollTop ?? 0 };
      history.pushState({ fromMotion: id }, '', '#workbench/' + componentId);
    } else {
      window.location.hash = next === 'workbench' ? `workbench/${componentId}` : next;
    }
    setRoute(readLocation());
  };
  useEffect(() => {
    const update = () => {
      const next = readLocation();
      setRoute(prev => prev.mode === next.mode && prev.id === next.id && prev.category === next.category ? prev : next);
      setMobileOpen(false);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useLayoutEffect(() => {
    if (scrollArea.current) {
      scrollArea.current.scrollTop = mode === 'catalog' || mode === 'favorites' ? catalogScroll.current :
        motionCategory && motionScroll.current.category === motionCategory ? motionScroll.current.top : 0;
    }
  }, [mode, motionCategory]);
  useEffect(() => {
    try { localStorage.setItem('aether.favorites.v1', JSON.stringify(favorites)); } catch { /* Storage access is optional. */ }
  }, [favorites]);
  useEffect(() => {
    if (!mobileOpen) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [mobileOpen]);
  const [themeChoice, setThemeChoice] = useState(readStoredTheme);
  const [scenario, setScenario] = useState<DashboardScenario>(DASHBOARD_SCENARIOS[0]);
  const activeTheme = themeChoice ?? THEME_PRESETS.find(theme => theme.id === scenario.themeId) ?? THEME_PRESETS[0];
  const selectedComponentId = id ?? COMPONENT_REGISTRY[0].id;
  const [{configs:configsById,edits}, change] = useComponentEdits(themeChoice);
  const historyForItem = edits[selectedComponentId];
  useEffect(()=>{ remember('rail',collapsed?'closed':'open'); },[collapsed]);
  useEffect(()=>{ remember('layout',galleryState.layout); },[galleryState.layout]);
  useEffect(()=>{
    if (mode==='workbench' && id) setRecent(prev=>[id,...prev.filter(key=>key!==id)].slice(0,4));
  },[mode,id]);
  useEffect(()=>{remember('recent',JSON.stringify(recent));},[recent]);
  useEffect(()=>{
    const media=matchMedia('(min-width:801px)');
    const close=()=>{ if(media.matches)setMobileOpen(false); };
    media.addEventListener('change',close);
    return ()=>media.removeEventListener('change',close);
  },[]);
  useEffect(()=>{
    if (mode!=='workbench') return;
    const undo=(event: KeyboardEvent)=>{
      if (event.defaultPrevented || event.isComposing || !(event.metaKey||event.ctrlKey)) return;
      if ((event.target as Element).closest('input[type=text],textarea,[contenteditable=true]')) return;
      const key=event.key.toLowerCase();
      if (key==='z'||(key==='y'&&event.ctrlKey)) {
        event.preventDefault();
        change({type:event.shiftKey||key==='y'?'redo':'undo',id:selectedComponentId});
      }
    };
    window.addEventListener('keydown',undo);
    return ()=>window.removeEventListener('keydown',undo);
  },[mode,selectedComponentId]);
  useEffect(() => {
    try {
      if (themeChoice) localStorage.setItem(themeStorageKey, getMatchingThemePreset(themeChoice)?.id ?? JSON.stringify(themeChoice));
      else localStorage.removeItem(themeStorageKey);
    } catch { /* Still allow switching if browser storage is unavailable. */ }
  }, [themeChoice]);
  const [sandboxEmpty, setSandboxEmpty] = useState<{ moduleId: string; variant: EmptyVariant } | null>(null);
  const [quickSkillOpen, setQuickSkillOpen] = useState(false);
  const [skillStudioPrompt, setSkillStudioPrompt] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimeout = useRef<number|undefined>(undefined);
  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimeout.current);
    toastTimeout.current=window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Global Cmd+K / Ctrl+K shortcut for Quick Skill Runner
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]:not(.quick-dialog)')) return;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.isComposing &&
          !(e.target as Element).closest('input,textarea,select,[contenteditable],dialog,[role=dialog]')) {
        const search = scrollArea.current?.querySelector<HTMLInputElement>('.catalog-search input');
        if (search) {
          e.preventDefault();
          search.focus();
          search.select();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSkillOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const applyThemeGlobally = (theme: ThemePreset | null) => {
    if (theme === themeChoice) return;
    setThemeChoice(theme);
    change({type:'theme',theme});
  };
  const handleApplySkillToSandbox = (result: SkillExecutionResult) => {
    applyThemeGlobally(result.theme);
    setScenario(result.scenario);
    setSandboxEmpty(result.skill.category === 'empty' ? { moduleId: result.scenario.modules[0].id, variant: result.targetComponentId.replace('empty-', '') as EmptyVariant } : null);
    navigate('sandbox');
    showToast(`Skill 已应用至大屏沙盘：${result.scenario.headerTitle} (${result.theme.cnName})`);
  };

  const handleApplySkillToWorkbench = (result: SkillExecutionResult) => {
    setThemeChoice(result.theme);
    setEditorParent('catalog');
    change({type:'theme',theme:result.theme,patch:{id:result.targetComponentId,values:result.targetConfigPatch}});
    navigate('workbench', result.targetComponentId);
    showToast(`Skill 配置已同步至组件编辑器 · ${result.targetComponentId}`);
  };

  const handleInspectComponentFromSandbox = (componentId: string) => {
    if(mode!=='workbench') setEditorParent(mode);
    navigate('workbench', componentId);
  };

  const toggleFavorite = (itemId: string) => {
    setFavorites(prev => prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]);
  };

  const handleOpenSkillWithPrompt = (prompt: string) => {
    setSkillStudioPrompt(prompt);
    navigate('skills');
  };

  return (
    <DvThemeProvider theme={themeChoice}>
    <div className={`app-shell mode-${mode}${collapsed?' rail-closed':''}`} data-theme={themeChoice?.id ?? 'original'} style={getThemeTokens(activeTheme) as CSSProperties}>
      <SideNav recent={recent} onRecent={handleInspectComponentFromSandbox} mode={mode === 'workbench' && history.state?.fromMotion ? 'motion' : mode} onModeChange={next => {
        catalogScroll.current = 0;
        if (mode===next) scrollArea.current?.scrollTo({top:0});
        if (mode !== next && (next === 'catalog' || next === 'favorites')) setGalleryState({ ...galleryState, filter: 'all', query: '' });
        navigate(next);
      }} activeTheme={activeTheme} isOriginalPalette={!themeChoice} favoritesCount={favorites.length} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)}/>
      <div className="app-column" inert={mobileOpen}>
        <TopNav collapsed={collapsed} onToggleRail={()=>setCollapsed(value=>!value)} mode={mode} activeTheme={activeTheme} isOriginalPalette={!themeChoice} onThemeChange={applyThemeGlobally} onModeChange={navigate} onOpenQuickSkill={() => setQuickSkillOpen(true)} onMenu={() => setMobileOpen(true)}/>
        <div className="app-content" ref={scrollArea} onScroll={e=>setScrolled(e.currentTarget.scrollTop>640)}>
      {(mode === 'catalog' || mode === 'favorites') && <LibraryGallery onNotify={showToast} collection={mode === 'favorites'} state={galleryState} onStateChange={setGalleryState} configs={configsById} favorites={favorites}
        onSave={toggleFavorite} onOpenPsdEntry={openTitles} onMotion={group => navigate('motion', group)}
        onInspect={(id,copy)=>{
          if(copy) change({type:'applyTitle',id,copy});
          handleInspectComponentFromSandbox(id);
        }} onTitles={openTitles} onSandbox={() => navigate('sandbox')} onStyles={() => navigate('styles')}/>}
      {motionCategory && <MotionLibrary state={motionBrowser} onState={setMotionBrowser} configs={configsById} category={motionCategory} onCategory={group => navigate('motion', group)}
        onOpen={handleInspectComponentFromSandbox} favorites={favorites} onFavorite={toggleFavorite}/>}
      {mode === 'titles' && <PsdTitleLibrary key={category} category={category ?? 'main'} selectedId={id} onNavigate={openTitles} favorites={favorites} onSave={toggleFavorite}/>}
      {mode === 'styles' && <StyleLibrary activeTheme={activeTheme} isOriginalPalette={!themeChoice} onApply={applyThemeGlobally} onCatalog={() => navigate('catalog')}/>}
      {mode === 'workbench' && (
        <ComponentWorkbench
          activeTheme={themeChoice}
          selectedId={selectedComponentId}
          onSelectId={componentId => navigate('workbench', componentId)}
          onBack={() => history.state?.fromMotion ? history.back() : navigate(editorParent)}
          configsById={configsById}
          onUpdateConfig={(id,key,value)=>change({type:'edit',id,key,value,at:Date.now()})}
          onUndo={historyForItem?.past.length ? ()=>change({type:'undo',id:selectedComponentId}) : undefined}
          onRedo={historyForItem?.future.length ? ()=>change({type:'redo',id:selectedComponentId}) : undefined}
          onResetConfig={id=>change({type:'reset',id,theme:themeChoice})}
          onApplyThemeToComponent={id=>change({type:'colors',id,theme:themeChoice})}
          onOpenSkillWithPrompt={handleOpenSkillWithPrompt}
          onNotify={showToast}
        />
      )}

      <Suspense fallback={<div role="status" className="p-6">正在加载工作区…</div>}>
      {mode === 'sandbox' && (
        <LiveScreenSandbox
          scenario={scenario}
          activeTheme={activeTheme}
          onThemeChange={applyThemeGlobally}
          onSelectScenario={(sc) => {
            setScenario(sc);
            setSandboxEmpty(null);
          }}
          initialEmpty={sandboxEmpty}
          onUpdateScenario={(patch) => setScenario((prev) => ({ ...prev, ...patch }))}
          onInspectComponent={handleInspectComponentFromSandbox}
          onOpenQuickSkill={() => setQuickSkillOpen(true)}
        />
      )}

      {mode === 'skills' && (
        <SkillsStudio
          key={skillStudioPrompt ?? 'default'}
          activeTheme={activeTheme}
          initialPrompt={skillStudioPrompt}
          onApplyToSandbox={handleApplySkillToSandbox}
          onApplyToWorkbench={handleApplySkillToWorkbench}
        />
      )}

      </Suspense>
        </div>
      </div>

      {scrolled && ['catalog','favorites','titles','motion','styles'].includes(mode) &&
        <button className="back-to-top" aria-label="回到顶部" title="回到顶部"
          onClick={()=>scrollArea.current?.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}><ChevronUp size={19}/></button>}
      {quickSkillOpen && <Suspense fallback={null}><QuickSkillModal
        open={quickSkillOpen}
        activeTheme={activeTheme}
        onClose={() => setQuickSkillOpen(false)}
        onExecuteAndApply={(res, target) => {
          if (target === 'workbench') {
            handleApplySkillToWorkbench(res);
          } else {
            handleApplySkillToSandbox(res);
          }
        }}
      /></Suspense>}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xs border bg-[#070C16]/95 px-4 py-2.5 text-xs text-white shadow-2xl backdrop-blur-md"
          style={{
            borderColor: `${activeTheme.primaryColor}77`,
            boxShadow: `0 0 24px ${activeTheme.primaryColor}28`,
          }}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: activeTheme.primaryColor }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
    </DvThemeProvider>
  );
}

export default App;
