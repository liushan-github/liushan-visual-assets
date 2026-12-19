import {
  ArrowUpRight,
  Bookmark,
  CircleDashed,
  CircleGauge,
  GalleryHorizontalEnd,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react';
import {
  getMotionStyles,
  MOTION_CATEGORIES, MOTION_STYLES,
  type MotionCategory,
} from '../lib/motionStyles';
import { DvEmptyState } from '../lib/components/EmptyStates';
import { MotionArtwork, type MotionConfig } from '../lib/components/ReferenceMotion';
import './motion-library.css';

const categories = Object.keys(MOTION_CATEGORIES) as MotionCategory[];
const icons = {
  'ring-loading': CircleDashed,
  'ring-progress': CircleGauge,
  'linear-progress': GalleryHorizontalEnd,
};

export interface MotionBrowserState {
  query: string;
  playing: boolean;
}
interface MotionLibraryProps {
  state: MotionBrowserState;
  configs: Record<string, Record<string, unknown>>;
  onState: (state: MotionBrowserState) => void;
  category: MotionCategory;
  onCategory: (category: MotionCategory) => void;
  onOpen: (componentId: string) => void;
  favorites: readonly string[];
  onFavorite: (componentId: string) => void;
}

export function MotionLibrary({
  category,
  onCategory,
  onOpen,
  favorites,
  onFavorite,
  state,
  configs,
  onState,
}: MotionLibraryProps) {
  const { query, playing } = state;
  const setQuery = (query: string) => onState({ ...state, query });
  const needle = query.trim().toLowerCase().replace(/\s+/g, '');
  const matches = MOTION_STYLES.filter((entry) =>
    [
      entry.name,
      entry.id,
      entry.description, MOTION_CATEGORIES[entry.category].name,
    ]
      .join(' ')
      .toLowerCase()
      .replace(/\s+/g, '')
      .includes(needle),
  );
  const active = matches.some(entry=>entry.category===category) ? category : matches[0]?.category ?? category;
  const visible = matches.filter(entry=>entry.category===active);
  const linear = active === 'linear-progress';
  return (
    <main className="library-page motion-library">
      <header className="motion-intro">
        <h1>加载与进度</h1>
        <p>选择一款动效，调整配色、进度和动画速度。</p>
      </header>
      <nav className="motion-categories" aria-label="加载与进度分类">
        {categories.map((key) => {
          const Icon = icons[key];
          return (
            <button
              key={key}
              aria-current={key === active ? 'page' : undefined}
              onClick={() => {
                if (!matches.some(entry=>entry.category===key)) setQuery('');
                onCategory(key);
              }}
            >
              <Icon size={18} />
              <strong>{MOTION_CATEGORIES[key].name}</strong>
              <small>{needle ? matches.filter(entry=>entry.category===key).length : getMotionStyles(key).length}</small>
            </button>
          );
        })}
      </nav>
      <div className="motion-toolbar">
        <button
          className="motion-play"
          aria-pressed={playing}
          onClick={() => onState({ ...state, playing: !playing })}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? '暂停动效' : '播放动效'}
        </button>
        <div className="catalog-search motion-search">
          <Search size={14} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="搜索动效款式"
            onKeyDown={event=>{
              if (event.key==='Escape') { setQuery('');event.currentTarget.blur(); }
              if (event.key==='Enter' && !event.nativeEvent.isComposing && visible.length) { event.preventDefault(); onOpen('load-'+visible[0].id); }
            }}
            placeholder="搜索名称、类型或关键词"
          />
          {!query && <kbd>/</kbd>}
          {query && (
            <button aria-label="清除动效搜索" onClick={() => setQuery('')}>
              <X size={13} />
            </button>
          )}
        </div>
      </div>
      <div
        className={'motion-grid' + (linear ? ' is-linear' : '')}
        aria-label={MOTION_CATEGORIES[active].name}
      >
        {visible.map((entry) => {
          const componentId = 'load-' + entry.id;
          const saved = favorites.includes(componentId);
          const config: MotionConfig = configs[componentId] ?? {};
          const primary = config.primaryColor ?? entry.primaryColor;
          const secondary = config.secondaryColor ?? entry.secondaryColor;
          return (
            <article key={entry.id} className="motion-card">
              <div className="motion-card-stage" aria-hidden="true">
                <MotionArtwork
                  entry={entry}
                  config={{ ...config, animated: playing, size: linear ? 600 : 120 }}
                />
              </div>
              <div className="motion-card-foot">
                <div className="motion-caption" aria-hidden="true">
                  <i style={{ background: primary }} />
                  <i style={{ background: secondary }} />
                </div>
                <h2>
                  <button onClick={() => onOpen(componentId)}>
                    {entry.name}
                    <ArrowUpRight size={13} />
                  </button>
                </h2>
                <button
                  className="motion-favorite"
                  aria-label={`${saved ? '取消收藏' : '收藏'}${entry.name}`}
                  aria-pressed={saved}
                  onClick={() => onFavorite(componentId)}
                >
                  <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {visible.length === 0 && (
        <div className="catalog-empty">
          <DvEmptyState
            variant="filtered-out"
            config={{ title: '没有匹配的款式', description: '', code: '', actionText: '清除搜索' }}
            onAction={() => setQuery('')}
          />
        </div>
      )}
    </main>
  );
}
