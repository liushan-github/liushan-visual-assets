import { type ReactNode, useId } from 'react';
import { useElementSize } from '../hooks/useElementSize';
import type { BaseDvConfig, HeaderFrameConfig } from '../types';
import { dur, getGlowFilter, hexToRgba } from '../utils/color';

interface HeaderArtworkProps {
  width: number;
  height: number;
  titleWidth: number;
  config: HeaderFrameConfig;
}

export function FacetWing({ width, height, titleWidth, config }: HeaderArtworkProps) {
  const id = useId();
  const { primaryColor, secondaryColor, backgroundColor, strokeWidth, animated, animationSpeed, glowIntensity } = config;
  const half = width / 2;
  const shoulder = (width - titleWidth) / 2;
  const knee = shoulder * 0.65;
  const lip = half - Math.min(36, titleWidth * 0.1);
  const ridge = `M 0 30 H ${knee * .58} L ${knee} 35 L ${shoulder} 64 H ${lip - 5} L ${lip} 69 H ${half + 1}`;
  const edge = `M 0 35 L ${knee} 40 L ${shoulder} 68 L ${lip - 9} 72 L ${lip} 76 H ${half + 1}`;

  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${width} 80`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`${id}-shield`} x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor={backgroundColor} stopOpacity=".25" />
          <stop offset=".52" stopColor={secondaryColor} stopOpacity=".22" />
          <stop offset="1" stopColor={secondaryColor} stopOpacity=".55" />
        </linearGradient>
        <linearGradient id={`${id}-facet`} x2="1" y2="1">
          <stop stopColor={primaryColor} stopOpacity=".8" />
          <stop offset=".42" stopColor={secondaryColor} stopOpacity=".5" />
          <stop offset="1" stopColor={backgroundColor} stopOpacity=".25" />
        </linearGradient>
        <linearGradient id={`${id}-rim`}>
          <stop stopColor={secondaryColor} stopOpacity=".05" />
          <stop offset=".65" stopColor={secondaryColor} stopOpacity=".85" />
          <stop offset="1" stopColor={primaryColor} />
        </linearGradient>
        <radialGradient id={`${id}-halo`} cx=".5" cy="1" r=".72">
          <stop stopColor={primaryColor} stopOpacity=".32" />
          <stop offset="1" stopColor={secondaryColor} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={`M ${knee * .55} 9 H ${width - knee * .55} L ${width - shoulder} 64 H ${shoulder} Z`}
        fill={`url(#${id}-shield)`} />
      <ellipse cx={half} cy="43" rx={titleWidth * .49} ry="22" fill={`url(#${id}-halo)`} />
      {[false, true].map(mirror => (
        <g key={String(mirror)} transform={mirror ? `translate(${width} 0) scale(-1 1)` : undefined}>
          <path d={`M 0 30 L ${knee * .38} 28 L ${knee} 35 L ${shoulder} 64 L ${knee * .88} 50 Z`}
            fill={`url(#${id}-facet)`} />
          <path d={`M ${knee * .58} 12 L ${knee * .98} 18 L ${shoulder - 3} 57 L ${knee * .85} 36 Z`}
            fill={`url(#${id}-facet)`} opacity=".75" />
          <path d={`M ${knee * .55} 9 L ${knee * 1.12} 14 L ${shoulder + 4} 46`} stroke={secondaryColor} strokeOpacity=".45" fill="none" />
          <path d={ridge} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={strokeWidth * 1.2} />
          <path d={edge} fill="none" stroke={secondaryColor} strokeWidth={strokeWidth * .65} strokeOpacity=".7" />
          <path d={`M ${knee * .14} 41 H ${knee * .45} L ${knee * .54} 45 H ${knee * .67}`}
            fill="none" stroke={primaryColor} strokeOpacity=".7" strokeWidth={strokeWidth} />
          {animated && <path d={ridge} pathLength={1000} strokeDasharray="75 925" fill="none" stroke={primaryColor} strokeWidth={strokeWidth}
            style={{ animation: `dv-dash-flow ${dur(5.8, animationSpeed)} linear infinite` }} />}
        </g>
      ))}
      <path d={`M ${lip + 4} 71 H ${width - lip - 4}`} stroke={primaryColor} strokeWidth={Math.min(3, height / 32)}
        style={{ filter: getGlowFilter(primaryColor, glowIntensity) }} />
    </svg>
  );
}

export function OffsetRibbon({ width, titleWidth, config }: HeaderArtworkProps) {
  const id = useId();
  const { primaryColor, secondaryColor, backgroundColor, strokeWidth, glowIntensity, animated, animationSpeed } = config;
  const bend = Math.min(37, width * .085);
  const end = Math.min(width - bend - 7, titleWidth + bend * .65);
  const line = `M 1 66 H ${end - bend} L ${end + 2} 33 H ${width - 2}`;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${width} 80`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`${id}-ribbon`} x2="1" y2=".25">
          <stop stopColor={secondaryColor} stopOpacity=".55" />
          <stop offset=".5" stopColor={primaryColor} stopOpacity=".34" />
          <stop offset="1" stopColor={backgroundColor} stopOpacity=".9" />
        </linearGradient>
        <linearGradient id={`${id}-line`}>
          <stop stopColor={primaryColor} stopOpacity=".45" />
          <stop offset=".42" stopColor={primaryColor} />
          <stop offset="1" stopColor={secondaryColor} stopOpacity=".1" />
        </linearGradient>
      </defs>
      <path d={`M 0 7 H ${end + bend * .45} L ${end - bend} 64 H 0 Z`} fill={backgroundColor} fillOpacity=".85" />
      <path d={`M 0 7 H ${end + bend * .45} L ${end - bend} 64 H 0 Z`} fill={`url(#${id}-ribbon)`} />
      <path d={`M 0 8 H ${end + bend * .45} L ${end + bend * .73} 1 H ${width}`}
        fill="none" stroke={`url(#${id}-line)`} strokeWidth={strokeWidth} />
      <path d={line} fill="none" stroke={`url(#${id}-line)`} strokeWidth={strokeWidth} />
      <path d={`M ${Math.max(3, end - 130)} 72 H ${end - bend + 3} L ${end + 5} 40 H ${Math.min(width, end + 72)}`}
        fill="none" stroke={primaryColor} strokeOpacity=".6" strokeWidth={strokeWidth * .65} />
      {[0, 1, 2].map(i => <path key={i} d={`M ${end - bend + 10 - i * 9} 58 l 7 -8 h -4 l -7 8 z`}
        fill={primaryColor} opacity={.9 - i * .2} />)}
      {animated && <path d={line} pathLength={1000} strokeDasharray="68 932" fill="none" stroke={primaryColor} strokeWidth={strokeWidth}
        style={{ filter: getGlowFilter(primaryColor, glowIntensity), animation: `dv-dash-flow ${dur(6, animationSpeed)} linear infinite` }} />}
    </svg>
  );
}

interface SectionTitleProps extends BaseDvConfig {
  variant: 'section-rail' | 'section-tab';
  strokeWidth: number;
  title: ReactNode;
  subtitle?: string;
  extra?: ReactNode;
  count?: number;
  reverse?: boolean;
  scale?: number;
  className?: string;
}

export function SectionTitle({
  variant, primaryColor, secondaryColor, animated, animationSpeed, glowIntensity, strokeWidth,
  title, subtitle, extra, count = 10, reverse = false, scale = 1, className = '',
}: SectionTitleProps) {
  const id = useId();
  const { ref, width } = useElementSize<HTMLDivElement>();
  const ratio = Math.max(.55, Math.min(1.6, scale));
  const w = Math.max(1, width / ratio);
  const rail = variant === 'section-rail';
  const step = w * .62;
  const line = rail ? `M 2 43 H ${step} l 9 -8 H ${w - 5}` : `M 2 44 H ${w - 2}`;
  const ticks = Math.min(Math.round(count), Math.max(0, Math.floor((w * .3 - 22) / 5)));
  return (
    <div ref={ref} className={`relative isolate w-full min-w-0 shrink-0 ${className}`} style={{ height: 48 * ratio }}>
      {width > 0 && <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true"
        viewBox={`0 0 ${w} 48`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`${id}-band`}>
            <stop stopColor={secondaryColor} stopOpacity={rail ? .18 : .52} />
            <stop offset=".54" stopColor={secondaryColor} stopOpacity=".16" />
            <stop offset="1" stopColor={primaryColor} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}-wire`}>
            <stop stopColor={primaryColor} />
            <stop offset=".6" stopColor={secondaryColor} stopOpacity=".8" />
            <stop offset="1" stopColor={primaryColor} stopOpacity=".35" />
          </linearGradient>
        </defs>
        <path d={rail ? `M 2 6 H ${w - 4} V 34 H ${step + 9} L ${step} 43 H 2 Z` : `M 3 4 H ${w - 3} V 44 H 3 Z`}
          fill={`url(#${id}-band)`} />
        <path d={line} fill="none" stroke={`url(#${id}-wire)`} strokeWidth={strokeWidth} />
        {rail ? <g>
          <path d="M 7 22 l 6 -6 6 6 -6 6 z" stroke={secondaryColor} fill="none" strokeWidth={strokeWidth} />
          <path d="M 10 22 l 3 -3 3 3 -3 3 z" fill={primaryColor} style={{ filter: getGlowFilter(primaryColor, glowIntensity) }} />
          <circle cx={w - 5} cy="35" r={1.75} fill={primaryColor} />
        </g> : <g>
          <path d="M 1 4 h 4 v 13 l -4 4 z M 1 25 l 4 -4 v 17 l -4 4 z" fill={primaryColor} />
          <path d="M 8 8 h 10 M 8 10 h 4" stroke={primaryColor} strokeOpacity=".55" />
        </g>}
        <g fill={primaryColor}>
          {Array.from({ length: ticks }, (_, i) => <path key={i} d={`M ${w - 12 - i * 5} ${rail ? 40 : 37} l -2 3 h -1.5 l 2 -3 z`}
            opacity={.18 + .44 * (ticks - i) / ticks} />)}
        </g>
        {animated && <path d={line} pathLength={1000} fill="none" stroke={primaryColor} strokeWidth={strokeWidth} strokeDasharray="28 972"
          style={{ animation: `${reverse ? 'dv-dash-flow-reverse' : 'dv-dash-flow'} ${dur(5.6, animationSpeed)} linear infinite`, filter: getGlowFilter(primaryColor, glowIntensity) }} />}
      </svg>}
      <div className="relative flex h-full min-w-0 items-center justify-between gap-3" style={{ padding: `0 ${12 * ratio}px ${3 * ratio}px ${(rail ? 28 : 18) * ratio}px` }}>
        <div className="min-w-0 leading-none">
          <div className="truncate font-display font-bold tracking-[.09em] text-slate-50" style={{ fontSize: 15 * ratio }}>{title}</div>
          {subtitle && <div className="mt-1 truncate font-mono uppercase tracking-[.15em]" style={{ fontSize: 8.5 * ratio, color: hexToRgba(primaryColor, .82) }}>{subtitle}</div>}
        </div>
        {extra && <div className="flex shrink-0 items-center gap-2">{extra}</div>}
      </div>
    </div>
  );
}
