import { localTitleAssets } from './localTitleAssets';

export const LOCAL_TITLE_CUTOUTS = import.meta.env.VITE_LOCAL_CUTOUTS === 'true';

export type PsdTitleCategory = 'main' | 'section' | 'framed';
export type PsdTitleRenderMode = 'code' | 'cutout' | 'original';

export interface PsdTitleConfig {
  /** Hex colors in #RGB or #RRGGBB format. */
  primaryColor?: string;
  secondaryColor?: string;
  /** Pass false to keep the PSD palette, with optional custom colors. */
  followTheme?: boolean;
}

type PsdTitleGradientStops = readonly (readonly [offset: number, color: string, opacity: number])[];

export type PsdTitleLinearGradient = readonly [
  x1: number, y1: number, x2: number, y2: number,
  stops: PsdTitleGradientStops,
];

export interface PsdTitleRadialGradient {
  type: 'radial';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotation?: number;
  stops: PsdTitleGradientStops;
}

export type PsdTitleGradient = PsdTitleLinearGradient | PsdTitleRadialGradient;

export interface PsdTitleGradientSurface {
  interpolation?: 'premultiplied';
  clip?: string;
  rows: readonly { y: number; stops: PsdTitleGradientStops }[];
}

export interface PsdTitleAlphaSurface extends PsdTitleGradientSurface {
  type: 'surface';
  x: number;
  width: number;
}

export type PsdTitleHairline = readonly [
  x1: number, y1: number, x2: number, y2: number,
  color: string, sourceWidth: number, opacity: number,
];

export interface PsdTitlePathStyle {
  fillRule?: 'nonzero' | 'evenodd';
  paintMask?: PsdTitleGradient | PsdTitleAlphaSurface;
  paintClip?: { d: string; fillRule?: 'nonzero' | 'evenodd' };
  blendMode?: 'screen' | 'multiply' | 'overlay' | 'lighten' | 'darken' | 'soft-light' | 'hard-light' | 'color-dodge' | 'color-burn' | 'luminosity';
  outerGlow?: {
    color: string;
    opacity: number;
    radius: number;
    spread?: number;
    dx?: number;
    dy?: number;
    effectOnly?: boolean;
  };
  innerGlow?: {
    color: string;
    opacity: number;
    radius: number;
    spread?: number;
    dx?: number;
    dy?: number;
    effectOnly?: boolean;
  };
  stroke?: {
    width: number;
    align?: 'center' | 'inside' | 'outside';
    cap?: 'butt' | 'round' | 'square';
    join?: 'miter' | 'round' | 'bevel';
    dash?: readonly number[];
    dashOffset?: number;
    miterLimit?: number;
  };
}

export interface PsdTitleVector {
  palette: readonly [string, string];
  paths: readonly (readonly [
    d: string, color: string, opacity: number, gradient?: PsdTitleGradient | null, style?: PsdTitlePathStyle,
  ])[];
  /** Native and deliberately authored curves with no pixel contour reconstruction. */
  authoredGeometry?: true;
  /** Partial redraws preserve the full title's original, unmodified fallback. */
  details?: { retained: string; paths: PsdTitleVector['paths']; surfaces?: PsdTitleVector['surfaces'] };
  /** Smooth illumination and hard contours are complementary SVG layers. */
  contourClip?: string;
  contourFit?: number;
  /** Paint coverage around edges where the source's thin-line falloff differs.
   * With no separate paint, use the existing glass below the decorative paths. */
  edgeFinish?: { clip: string; surface?: PsdTitleGradientSurface };
  /** Non-overlapping diagonal trims, with a gradient across each stroke. */
  edgeBands?: readonly {
    d: string;
    tangent?: readonly [number, number, number, number];
    profiles: readonly PsdTitleLinearGradient[];
  }[];
  mask?: PsdTitleLinearGradient;
  surfaces?: readonly PsdTitleGradientSurface[];
  pathGroups?: readonly { from: number; to: number; opacity: number }[];
  hairlines?: readonly PsdTitleHairline[];
}

export interface PsdTitleLayer {
  id: number;
  name: string;
  kind: 'group' | 'artwork';
  bounds: readonly [left: number, top: number, right: number, bottom: number];
  /** Path under the separate Photoshop hierarchy export directory. */
  file?: string;
  note?: string;
  children?: readonly PsdTitleLayer[];
}

export const PSD_TITLE_CATEGORIES = {
  main: { name: '大标题', component: 'DvMainTitle' },
  section: { name: '小标题', component: 'DvSectionTitle' },
  framed: { name: '小标题加框', component: 'DvFramedTitle' },
} as const;

export interface PsdTextBox {
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  italic?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
  text?: string;
  vertical?: boolean;
}

interface PsdTitleEntry {
  id: string;
  name: string;
  source: string;
  sourceIndex: number;
  sourceGroup?: string;
  width: number;
  height: number;
  image?: string;
  artwork?: string;
  textBox?: PsdTextBox;
  role?: 'cover';
  sourceBounds?: number[];
}

export interface PsdTitleStyle extends PsdTitleEntry {
  category: PsdTitleCategory;
  /** Selected transparent PNG, relative to the project root. */
  cutout?: string;
  cutoutSource?: 'photoshop';
}

export const PSD_CUTOUT_SOURCE_NAMES = {
  photoshop: 'Photoshop 切图',
} as const;

const catalogs = import.meta.glob<PsdTitleEntry[]>('../assets/psd-titles/*/*catalog.json', {
  eager: true,
  import: 'default',
});

const assets = LOCAL_TITLE_CUTOUTS ? localTitleAssets : undefined;
const cutoutsById = new Map<string, Pick<PsdTitleStyle, 'cutout' | 'cutoutSource'>>();
for (const path of Object.keys(assets?.cutouts ?? {})) {
  const id = path.slice(path.lastIndexOf('__') + 2, -'.png'.length);
  cutoutsById.set(id, { cutout: path.slice(1), cutoutSource: 'photoshop' });
}

export const PSD_TITLE_STYLES: readonly PsdTitleStyle[] = Object.entries(catalogs).flatMap(
  ([path, entries]) => {
    const category = path.split('/').slice(-2)[0] as PsdTitleCategory;
    return entries.map((entry) => ({ ...entry, category, ...cutoutsById.get(entry.id) }));
  },
);
const byId = new Map(PSD_TITLE_STYLES.map((entry) => [entry.id, entry]));

export function getPsdTitleStyle(id: string): PsdTitleStyle | undefined {
  return byId.get(id);
}

export function getPsdTitleStyles(category: PsdTitleCategory): readonly PsdTitleStyle[] {
  return PSD_TITLE_STYLES.filter((entry) => entry.category === category);
}

export async function getPsdTitleLayers(entry: PsdTitleStyle): Promise<PsdTitleLayer[]> {
  if (!assets) return [];
  const index = await assets.hierarchy();
  return index[entry.id] ?? [];
}

export function getPsdTitleLayerUrl(file: string): string {
  if (!assets) throw new Error('仅本地支持此功能');
  return assets.layerUrl(file);
}

export async function getPsdTitleLayerDownload(file: string): Promise<string> {
  const read = assets?.layers[file];
  return read ? read() : getPsdTitleLayerUrl(file);
}

type VectorLoader = () => Promise<PsdTitleVector>;
const vectors: Record<string, VectorLoader | undefined> = import.meta.glob<PsdTitleVector>('../assets/psd-vectors/*.json', {
  import: 'default',
});
const authoredVectors: Record<string, VectorLoader | undefined> = import.meta.glob<PsdTitleVector>('../assets/psd-authored/*.json', {
  import: 'default',
});
const hairlines = import.meta.glob<readonly PsdTitleHairline[]>('../assets/psd-hairlines/*.json', {
  import: 'default',
});
const vectorRequests = new Map<string, Promise<PsdTitleVector>>();
const detailLayers = import.meta.glob<NonNullable<PsdTitleVector['details']>>('../assets/psd-details/*.json', {
  import: 'default',
});

function getAuthoredVector(id: string) {
  return authoredVectors[`../assets/psd-authored/${id}.json`];
}

export function hasAuthoredPsdTitleVector(id: string): boolean {
  return Boolean(getAuthoredVector(id));
}

export function getPsdTitleVector(entry: PsdTitleStyle): Promise<PsdTitleVector> {
  const cached = vectorRequests.get(entry.id);
  if (cached) return cached;
  const authored = getAuthoredVector(entry.id);
  const fallback = vectors[`../assets/psd-vectors/${entry.id}.json`];
  const read = authored ?? fallback;
  if (!read) return Promise.reject(new Error(`缺少代码版 ${entry.id}`));
  const request = Promise.all([
    authored && fallback ? authored().catch(fallback) : read(),
    hairlines[`../assets/psd-hairlines/${entry.id}.json`]?.().catch(() => undefined),
    !authored ? detailLayers[`../assets/psd-details/${entry.id}.json`]?.() : undefined,
  ]).then(([artwork, strokes, details]) => ({
    ...artwork,
    details,
    hairlines: artwork.authoredGeometry ? artwork.hairlines : strokes,
  })).catch(error => {
    vectorRequests.delete(entry.id);
    throw error;
  });
  vectorRequests.set(entry.id, request);
  return request;
}

const loaded = new Map<string, Promise<string>>();

export type PsdTitleImageLayer = 'cutout' | 'original' | 'artwork';

export function getPsdTitleImage(
  entry: PsdTitleStyle,
  layer: PsdTitleImageLayer = 'cutout',
): Promise<string> {
  // Older callers use "artwork" for the editable layer. It now resolves to the text-free PNG.
  const original = layer === 'original';
  const key = original
    ? `../assets/psd-titles/${entry.category}/${entry.image}`
    : '/' + (entry.cutout ?? '');
  const cached = loaded.get(key);
  if (cached) return cached;
  const load = original ? assets?.originals[key] : assets?.cutouts[key];
  if (!load) return Promise.reject(new Error(`缺少素材 ${entry.id} / ${layer}`));
  const request = load().catch((error) => {
    loaded.delete(key);
    throw error;
  });
  loaded.set(key, request);
  return request;
}
