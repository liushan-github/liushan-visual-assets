import type { ChartFrameConfig } from '../../types';
import { dur, hexToRgba } from '../../utils/color';
import { AtlasArt } from './Atlas';
import { CrystalArt } from './Crystal';
import { MechaArt } from './Mecha';
import { PrismArt } from './Prism';
import { NeonArt } from './Neon';
import type { AdvancedFrameVariant } from './catalog';
import type { FrameArt } from './shared';

interface Props {
  variant: AdvancedFrameVariant;
  id: string;
  w: number;
  h: number;
  c: number;
  head: number;
  config: ChartFrameConfig;
}

export function FrameArtwork({ variant, id: instance, w, h, c, head, config }: Props) {
  const id = instance + '-' + variant;
  const { primaryColor: p, secondaryColor: s, backgroundColor: bg, strokeWidth: sw,
    backgroundOpacity, animated, animationSpeed: speed, glowIntensity } = config;
  const glow = Math.min(1, Math.max(0, glowIntensity / 100));
  const url = (key: string) => 'url(#' + id + '-' + key + ')';
  const flow: FrameArt['flow'] = (d, seconds = 5, length = 54) => {
    if (!animated) return null;
    const dash = Math.min(950, Math.max(1, length));
    return <path d={d} fill="none" pathLength={1000} stroke="white" strokeLinecap="round"
      opacity={.38 + glow * .56} strokeWidth={Math.max(.9, sw * .91)}
      strokeDasharray={dash + ' ' + (1000 - dash)}
      style={{ animation: 'dv-dash-flow ' + dur(seconds, speed) + ' linear infinite' }} />;
  };
  const spark: FrameArt['spark'] = (x, y, r = 3.8) => (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <ellipse rx="5" ry="1.88" fill={url('light')} opacity={glow} />
      <path d="M-2.5 0Q-.12 -.11 0 -1.16Q.12 -.11 2.5 0Q.12 .11 0 1.16Q-.12 .11 -2.5 0" fill="white" opacity={.55 + .45 * glow}/>
    </g>
  );
  const Art = variant.startsWith('prism-') ? PrismArt : variant.startsWith('neon-') ? NeonArt : variant.startsWith('crystal-') ? CrystalArt : variant.startsWith('mecha-') ? MechaArt : AtlasArt;
  return (
    <svg aria-hidden="true" data-frame-art={variant} className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" fill="none" strokeLinejoin="round" shapeRendering="geometricPrecision">
      <defs>
        <linearGradient id={id+'-edge'} gradientUnits="userSpaceOnUse" x2={w} y2={h}>
          <stop stopColor={p} stopOpacity=".88"/>
          <stop offset=".23" stopColor={s} stopOpacity=".55"/>
          <stop offset=".48" stopColor={p} stopOpacity=".26"/>
          <stop offset=".8" stopColor={s} stopOpacity=".6"/>
          <stop offset="1" stopColor={p} stopOpacity=".87"/>
        </linearGradient>
        <linearGradient id={id+'-pane'} x2="0" y2="1">
          <stop stopColor={p} stopOpacity=".13"/>
          <stop offset=".27" stopColor={s} stopOpacity=".053"/>
          <stop offset=".72" stopColor={s} stopOpacity="0"/>
          <stop offset="1" stopColor={s} stopOpacity=".09"/>
        </linearGradient>
        <linearGradient id={id+'-shine'} gradientUnits="userSpaceOnUse" x2={w} y2="0">
          <stop stopColor={s} stopOpacity="0"/>
          <stop offset=".27" stopColor={p} stopOpacity=".72"/>
          <stop offset=".5" stopColor="white"/>
          <stop offset=".73" stopColor={p} stopOpacity=".72"/>
          <stop offset="1" stopColor={s} stopOpacity="0"/>
        </linearGradient>
        <linearGradient id={id+'-facet'} x2=".36" y2="1">
          <stop stopColor="white"/>
          <stop offset=".21" stopColor={p}/>
          <stop offset=".62" stopColor={s}/>
          <stop offset="1" stopColor={s} stopOpacity=".32"/>
        </linearGradient>
        <radialGradient id={id+'-light'}>
          <stop stopColor="white"/>
          <stop offset=".17" stopColor={p} stopOpacity=".95"/>
          <stop offset=".6" stopColor={s} stopOpacity=".28"/>
          <stop offset="1" stopColor={s} stopOpacity="0"/>
        </radialGradient>
      </defs>
      <Art {...{ variant, w, h, c, head, sw, p, s, bg, glow, animated, speed, id, url, flow, spark }}
        fill={hexToRgba(bg, backgroundOpacity)} />
    </svg>
  );
}
