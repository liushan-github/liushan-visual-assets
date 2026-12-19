import type { PsdTitleLayer } from './psdTitles';

type ImageLoaders = Record<string, () => Promise<string>>;

export interface LocalTitleAssets {
  cutouts: ImageLoaders;
  originals: ImageLoaders;
  layers: ImageLoaders;
  layerUrl: (file: string) => string;
  hierarchy: () => Promise<Record<string, PsdTitleLayer[]>>;
}

// Keep all bitmap globs out of the default module graph. Vite emits assets
// for glob imports before Rollup removes unreachable code.
export const localTitleAssets: LocalTitleAssets | undefined = undefined;
