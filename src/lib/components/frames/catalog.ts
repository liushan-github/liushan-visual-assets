import { ATLAS_FRAMES } from './Atlas';
import { CRYSTAL_FRAMES } from './Crystal';
import { MECHA_FRAMES } from './Mecha';
import { PRISM_FRAMES } from './Prism';
import { NEON_FRAMES } from './Neon';

export { NEON_FRAMES, PRISM_FRAMES };
export const ADVANCED_FRAMES = [...PRISM_FRAMES, ...NEON_FRAMES, ...CRYSTAL_FRAMES, ...MECHA_FRAMES, ...ATLAS_FRAMES] as const;
export type AdvancedFrameVariant = typeof ADVANCED_FRAMES[number]['variant'];

export const FRAME_FAMILIES = {
  prism: '幻彩视界',
  neon: '霓光幻境',
  crystal: '晶面光影',
  mecha: '工业机甲',
  atlas: '航图仪表',
  classic: '经典边框',
};
export type FrameFamily = keyof typeof FRAME_FAMILIES;

const variants = new Map<string, typeof ADVANCED_FRAMES[number]>(ADVANCED_FRAMES.map(item => [item.variant, item]));
export const getFrameSpec = (variant: string) => variants.get(variant);
export function frameFamily(variant: string): FrameFamily {
  if (variant.startsWith('prism-')) return 'prism';
  if (variant.startsWith('neon-')) return 'neon';
  if (variant.startsWith('crystal-')) return 'crystal';
  if (variant.startsWith('mecha-')) return 'mecha';
  if (variant.startsWith('atlas-')) return 'atlas';
  return 'classic';
}
