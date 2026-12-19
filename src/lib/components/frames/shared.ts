import type { ReactNode } from 'react';
import type { ChartFrameConfig } from '../../types';

export type FrameSample = import('../dataCharts/analytics').AnalyticalVariant | 'area' | 'bars' | 'gauge' | 'waveform' | 'kpi-grid' | 'radar-map';

export interface FrameSpec {
  variant: string;
  name: string;
  description: string;
  tags: readonly string[];
  config: Partial<ChartFrameConfig> & Pick<ChartFrameConfig,
    'title' | 'subtitle' | 'badge' | 'primaryColor' | 'secondaryColor' | 'backgroundColor' | 'cornerSize'>;
  sample: FrameSample;
}

// The artwork and the HTML title share the same pixel coordinate system.
// head is the bottom of the title band or zero for a headerless frame.
export interface FrameArt {
  variant: string;
  w: number;
  h: number;
  c: number;
  sw: number;
  p: string;
  s: string;
  bg: string;
  fill: string;
  glow: number;
  animated: boolean;
  speed: number;
  head: number;
  id: string;
  url: (key: string) => string;
  flow: (path: string, seconds?: number, length?: number) => ReactNode;
  spark: (x: number, y: number, radius?: number) => ReactNode;
}

export const FRAME_MARKS = {
  auto: '跟随边框', prism: '棱镜', wings: '双翼', hex: '蜂巢', pulse: '脉冲',
  target: '准星', orbit: '星环', none: '隐藏图形',
};
