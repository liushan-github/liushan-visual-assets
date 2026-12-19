import { Bookmark, Box, Boxes, CircleDashed, ChevronDown, ChevronRight, Command, Hexagon, History, PanelLeftOpen, Menu, Monitor, Palette, PanelLeftClose, PanelTop, TerminalSquare } from 'lucide-react';
import { COMPONENT_REGISTRY } from '../lib/registry';
import { LIBRARY_NAME } from '../brand';
import { MOTION_STYLES } from '../lib/motionStyles';
import { PSD_TITLE_STYLES } from '../lib/psdTitles';
import { getMatchingThemePreset } from '../lib/theme';
import { THEME_PRESETS, type ThemePreset } from '../lib/types';
import './theme-switcher.css';

export type AppMode = 'catalog' | 'favorites' | 'styles' | 'workbench' | 'sandbox' | 'skills' | 'titles' | 'motion';

export const PAGE_NAMES: Record<AppMode, string> = {
  motion: '动效组件库', titles: '标题素材库', catalog: '组件资源库', favorites: '我的收藏', styles: '视觉样式库', workbench: '组件编辑器', sandbox: '实景沙盘', skills: 'Skills 工作台',
};

interface NavigationProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export function SideNav({ recent, onRecent, mode, onModeChange, activeTheme, isOriginalPalette, favoritesCount, mobileOpen, onClose }: NavigationProps & {
  activeTheme: ThemePreset;
  isOriginalPalette: boolean;
  favoritesCount: number;
  recent: string[];
  onRecent: (id:string)=>void;
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const groups = [
    [{ mode: 'catalog', icon: Boxes, count: COMPONENT_REGISTRY.length }, { mode: 'titles', icon: PanelTop, count: PSD_TITLE_STYLES.length }, { mode: 'motion', icon: CircleDashed, count: MOTION_STYLES.length }, { mode: 'styles', icon: Palette }, { mode: 'favorites', icon: Bookmark, count: favoritesCount }],
    [{ mode: 'sandbox', icon: Monitor }, { mode: 'skills', icon: TerminalSquare }],
  ] as const;
  return <>
    {mobileOpen && <button className="rail-backdrop" aria-label="关闭导航" onClick={onClose} />}
    <aside className={`app-rail ${mobileOpen ? 'is-open' : ''}`} aria-label="工作区导航">
      <button className="brand" onClick={() => onModeChange('catalog')} aria-label={LIBRARY_NAME} title={LIBRARY_NAME}>
        <span className="brand-mark"><svg width="40" height="40" viewBox="0 0 42 42" fill="none">
          <defs><linearGradient id="aether-logo" x2=".5" y2="1"><stop stopColor="#87faff"/><stop offset="1" stopColor="#3076ff"/></linearGradient></defs>
          <path d="M1 33 17 4h9L10 33Z" fill="url(#aether-logo)"/><path d="M25 4 41 33H31L20.5 13Z" fill="#478cff"/>
          <path d="m25 4 1 19-5.5-10Z" fill="#284cdc"/><path d="M12 32 18 22H33L39 32Z" fill="url(#aether-logo)"/>
          <path d="m12 32 9 6 18-6Z" fill="#3457db"/><path d="m18 22 4 4 11-4Z" fill="#b8faff"/>
        </svg></span>
        <span><strong>{LIBRARY_NAME}</strong><small>可视化设计系统</small></span>
      </button>
      <button className="close-rail icon-button" aria-label="收起导航" onClick={onClose}><PanelLeftClose size={18}/></button>
      <nav>
        {groups.map((group, index) => <div className="rail-group" key={index}>
          <h2>{index === 0 ? '资源工作区' : '开发工具'}</h2>
          {group.map(item => {
            const active = mode === item.mode || (mode === 'workbench' && item.mode === 'catalog');
            return <button key={item.mode} title={PAGE_NAMES[item.mode]} aria-label={PAGE_NAMES[item.mode]} aria-current={active ? 'page' : undefined} className={`rail-item ${active ? 'is-active' : ''}`} onClick={() => onModeChange(item.mode)}>
              <item.icon size={17} strokeWidth={1.7}/><span>{PAGE_NAMES[item.mode]}</span>
              {'count' in item && <small>{item.count}</small>}
            </button>;
          })}
        </div>)}
        {recent.length>0 && <div className="rail-group rail-recent"><h2><History size={13}/>最近使用</h2>
          {recent.map(id=>{
            const item=COMPONENT_REGISTRY.find(v=>v.id===id);
            return item && <button key={id} onClick={()=>onRecent(item.id)} title={item.cnName}>
              <i style={{background: String(item.defaultConfig.primaryColor)}}/>{item.cnName}
            </button>;
          })}
        </div>}
      </nav>
      <div className="rail-footer">
        <button className="rail-theme" title="视觉样式库" aria-label="查看当前主题" onClick={() => onModeChange('styles')}>
          <span className="theme-icon" style={{ color: activeTheme.primaryColor }}><Hexagon size={17}/></span>
          <span><small>当前主题</small><strong>{isOriginalPalette ? '组件原色' : getMatchingThemePreset(activeTheme)?.cnName ?? '自定义配色'}</strong></span><ChevronRight size={14}/>
        </button>
        <div className="package-version"><Box size={12}/> 组件库 <span>v2.1</span></div>
      </div>
    </aside>
  </>;
}

export function TopNav({collapsed, onToggleRail, mode, onModeChange, activeTheme, isOriginalPalette, onThemeChange, onOpenQuickSkill, onMenu}: NavigationProps & {
  activeTheme: ThemePreset;
  isOriginalPalette: boolean;
  onThemeChange: (theme: ThemePreset | null) => void;
  onOpenQuickSkill: () => void;
  onMenu: () => void;
  onToggleRail: () => void;
  collapsed: boolean;
}) {
  const preset = getMatchingThemePreset(activeTheme);
  const custom = !isOriginalPalette && !preset;
  return <header className="app-topbar">
    <div className="app-crumbs">
      <button className="icon-button mobile-menu" onClick={onMenu} aria-label="打开导航"><Menu size={19}/></button>
      <button className="icon-button rail-toggle" title={collapsed?'展开侧栏':'收起侧栏'} aria-label={collapsed?'展开侧栏':'收起侧栏'} aria-expanded={!collapsed} onClick={onToggleRail}>
      {collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button><button className="crumb-parent" onClick={() => onModeChange('catalog')}>工作空间</button><ChevronRight className="crumb-separator" size={13}/><b>{PAGE_NAMES[mode]}</b>
    </div>
    <div className="topbar-actions">
      <label className="theme-picker" title="切换主题">
        <span className="theme-picker-prefix" aria-hidden="true">
          <span className="theme-picker-chip" style={isOriginalPalette ? undefined : {
            background: `linear-gradient(135deg, ${activeTheme.primaryColor} 0 48%, ${activeTheme.secondaryColor} 48% 76%, ${activeTheme.backgroundColor} 76%)`,
          }}/>
          <span className="theme-picker-label">主题</span>
        </span>
        <select aria-label="切换主题" value={isOriginalPalette ? 'original' : preset?.id ?? 'custom'}
          onChange={event => onThemeChange(event.target.value === 'custom' ? activeTheme : THEME_PRESETS.find(theme => theme.id === event.target.value) ?? null)}>
          <option value="original">组件原色</option>
          {custom && <option value="custom">自定义配色</option>}
          {THEME_PRESETS.map(theme => <option key={theme.id} value={theme.id}>{theme.cnName}</option>)}
        </select>
        <ChevronDown className="theme-picker-chevron" size={13} aria-hidden="true"/>
      </label>
      <button className="command-button" onClick={onOpenQuickSkill} aria-label="快捷指令"><Command size={14}/> <span>快捷指令</span> <kbd>⌘ K</kbd></button>
    </div>
  </header>;
}
