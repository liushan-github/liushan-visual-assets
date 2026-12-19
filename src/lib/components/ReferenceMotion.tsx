import { useId, type CSSProperties } from 'react';
import { useDvTheme } from '../DvThemeProvider';
import {
  getMotionStyle,
  type LinearProgressVariant,
  type MotionStyle,
  type RingLoaderVariant,
  type RingProgressVariant,
} from '../motionStyles';
import { RingLoaderDrawing } from './reference-loaders/ringLoaders';
import { RingProgressDrawing } from './reference-loaders/ringProgress';
import { LinearProgressDrawing } from './reference-loaders/linearProgress';
import './reference-loaders/motion.css';

export interface MotionConfig {
  primaryColor?: string;
  secondaryColor?: string;
  progress?: number;
  /** Set false to show the original indeterminate spinner when a value is stored. */
  showProgress?: boolean;
  animated?: boolean;
  animationSpeed?: number;
  /** Width in CSS pixels. */
  size?: number;
}
interface MotionProps {
  config?: MotionConfig;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
}
export interface DvRingLoaderProps extends MotionProps {
  variant: RingLoaderVariant;
}
export interface DvRingProgressProps extends MotionProps {
  variant: RingProgressVariant;
}
export interface DvLinearProgressProps extends MotionProps {
  variant: LinearProgressVariant;
}

const drawings = {
  'ring-loading': RingLoaderDrawing,
  'ring-progress': RingProgressDrawing,
  'linear-progress': LinearProgressDrawing,
};
function clamp(value: number | undefined, fallback: number, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

export function MotionArtwork({
  entry,
  config = {},
  className = '',
  style,
  ariaLabel,
}: MotionProps & { entry: MotionStyle }) {
  const uid = 'dv-motion-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const theme = useDvTheme();
  const linear = entry.category === 'linear-progress';
  const determinate =
    entry.category !== 'ring-loading' || (config.showProgress ?? Number.isFinite(config.progress));
  const progress = clamp(config.progress, entry.progress, 0, 100);
  const Drawing = drawings[entry.category];
  return (
    <div
      className={'dv-reference-motion ' + className}
      data-variant={entry.id}
      role="progressbar"
      aria-label={ariaLabel ?? entry.name}
      aria-valuemin={determinate ? 0 : undefined}
      aria-valuemax={determinate ? 100 : undefined}
      aria-valuenow={determinate ? progress : undefined}
      style={{
        width: clamp(config.size, linear ? 600 : 120, 1, 8192),
        maxWidth: '100%',
        aspectRatio: linear ? '600 / 52' : '1',
        ...style,
      }}
    >
      <Drawing
        uid={uid}
        variant={entry.id}
        primaryColor={config.primaryColor ?? theme?.primaryColor ?? entry.primaryColor}
        secondaryColor={config.secondaryColor ?? theme?.secondaryColor ?? entry.secondaryColor}
        progress={progress}
        determinate={determinate}
        animated={config.animated ?? true}
        animationSpeed={clamp(config.animationSpeed, 1, 0.25, 4)}
      />
    </div>
  );
}

export function DvRingLoader({ variant, ...props }: DvRingLoaderProps) {
  const entry = getMotionStyle(variant);
  return entry?.category === 'ring-loading' ? <MotionArtwork entry={entry} {...props} /> : null;
}
export function DvRingProgress({ variant, ...props }: DvRingProgressProps) {
  const entry = getMotionStyle(variant);
  return entry?.category === 'ring-progress' ? <MotionArtwork entry={entry} {...props} /> : null;
}
export function DvLinearProgress({ variant, ...props }: DvLinearProgressProps) {
  const entry = getMotionStyle(variant);
  return entry?.category === 'linear-progress' ? <MotionArtwork entry={entry} {...props} /> : null;
}
