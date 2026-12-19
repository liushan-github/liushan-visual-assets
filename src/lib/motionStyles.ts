import { ringLoaderStyles } from './components/reference-loaders/ringLoaders';
import { ringProgressStyles } from './components/reference-loaders/ringProgress';
import { linearProgressStyles } from './components/reference-loaders/linearProgress';
import type { MotionSpec } from './components/reference-loaders/types';

export const MOTION_CATEGORIES = {
  'ring-loading': { name: '环形加载', component: 'DvRingLoader' },
  'ring-progress': { name: '环形进度', component: 'DvRingProgress' },
  'linear-progress': { name: '横向进度条', component: 'DvLinearProgress' },
} as const;

export type MotionCategory = keyof typeof MOTION_CATEGORIES;
export type RingLoaderVariant = (typeof ringLoaderStyles)[number]['id'];
export type RingProgressVariant = (typeof ringProgressStyles)[number]['id'];
export type LinearProgressVariant = (typeof linearProgressStyles)[number]['id'];
interface VariantByCategory {
  'ring-loading': RingLoaderVariant;
  'ring-progress': RingProgressVariant;
  'linear-progress': LinearProgressVariant;
}
export type MotionVariant = VariantByCategory[MotionCategory];
export type MotionStyle<Category extends MotionCategory = MotionCategory> = {
  [Group in Category]: MotionSpec & { category: Group; id: VariantByCategory[Group] };
}[Category];

const stylesByCategory: { [Group in MotionCategory]: readonly MotionStyle<Group>[] } = {
  'ring-loading': ringLoaderStyles.map((style) => ({ ...style, category: 'ring-loading' })),
  'ring-progress': ringProgressStyles.map((style) => ({ ...style, category: 'ring-progress' })),
  'linear-progress': linearProgressStyles.map((style) => ({ ...style, category: 'linear-progress' })),
};
export const MOTION_STYLES: readonly MotionStyle[] = Object.values(stylesByCategory).flat();
const byId = new Map<string, MotionStyle>(MOTION_STYLES.map((style) => [style.id, style]));

export function getMotionStyle(variant: string): MotionStyle | undefined {
  return byId.get(variant);
}

export function getMotionStyles<Category extends MotionCategory>(
  category: Category,
): readonly MotionStyle<Category>[] {
  return stylesByCategory[category];
}
