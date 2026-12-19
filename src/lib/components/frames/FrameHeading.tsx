import type { ReactNode } from 'react';
import type { ChartFrameConfig } from '../../types';
import { hexToRgba } from '../../utils/color';
import type { AdvancedFrameVariant } from './catalog';
import { PrismMark, type PrismVariant } from './Prism';
import { NeonMark, type NeonVariant } from './Neon';

type Mark = Exclude<ChartFrameConfig['headingMark'], 'auto' | undefined> | NeonVariant | PrismVariant;
const marks: Record<Exclude<AdvancedFrameVariant, NeonVariant | PrismVariant>, Mark> = {
  'crystal-wings': 'wings', 'crystal-float': 'prism', 'crystal-tide': 'pulse',
  'crystal-orbit': 'orbit', 'crystal-gilt': 'prism', 'crystal-amethyst': 'prism',
  'mecha-hive': 'hex', 'mecha-vault': 'hex', 'mecha-alert': 'pulse',
  'mecha-wafer': 'target', 'mecha-turbo': 'wings', 'mecha-armor': 'wings',
  'atlas-chart': 'target', 'atlas-radar': 'target', 'atlas-optic': 'target',
  'atlas-sonar': 'pulse', 'atlas-flight': 'wings', 'atlas-stars': 'orbit',
};

function isPrism(key: string): key is PrismVariant {
  return key.startsWith('prism-');
}

function isNeon(key: string): key is NeonVariant {
  return key.startsWith('neon-');
}

function MarkIcon({ mark, p, s, size }: { mark: Mark; p: string; s: string; size: number }) {
  if (mark === 'none') return null;
  return <svg aria-hidden="true" viewBox="0 0 26 26" width={size} height={size}
    className="shrink-0" fill="none" strokeLinejoin="round">
    {isPrism(mark) && <PrismMark variant={mark} p={p} s={s}/>}
    {isNeon(mark) && <NeonMark variant={mark} p={p} s={s}/>}
    {mark === 'prism' && <>
      <path d="m13 1 11 8-11 16L2 9Z" fill={s} fillOpacity=".4" stroke={p}/>
      <path d="m2 9 11-8-4 8h8l-4 16-4-16Z" fill={p}/>
      <path d="m17 9 7 0-11 16Z" fill={s}/><path d="M9 9h8l-4-8Z" fill="white" opacity=".8"/>
    </>}
    {mark === 'wings' && <>
      <path d="M1 4h24L13 22H1L13 7Z" fill={s}/>
      <path d="M1 4h19L6 22H1L12 7Z" fill={p}/>
      <path d="M1 4h24L12 7Z" fill="white"/><path d="M24 11 16 22h4l5-8Z" fill={p}/>
    </>}
    {mark === 'hex' && <>
      <path d="M13 1 24 7v12l-11 6-11-6V7Z" stroke={p} strokeWidth="1.35" fill={s} fillOpacity=".2"/>
      <path d="m13 5 7 4-7 4-7-4Zm0 8v8l-7-4V9Z" fill={p}/><path d="m13 13 7-4v8l-7 4Z" fill={s}/>
      <path d="m6 9 7 4 7-4" stroke="white" strokeWidth="1.5"/>
    </>}
    {mark === 'pulse' && <>
      <path d="M2 6h22M2 21h22" stroke={s} strokeDasharray="2 3"/>
      <path d="M1 14h5l3-8 5 15 4-12 2 5h5" stroke={p} strokeWidth="2.2"/>
      <circle cx="9" cy="6" r="2" fill="white"/>
    </>}
    {mark === 'target' && <>
      <circle cx="13" cy="13" r="10" stroke={p} strokeDasharray="12 3.71" strokeWidth="1.4"/>
      <circle cx="13" cy="13" r="6.5" stroke={s} strokeWidth="2.6"/>
      <path stroke={p} strokeWidth="1.4" d="M13 0v8m0 10v8M0 13h8m10 0h8"/>
      <circle cx="13" cy="13" r="2" fill="white"/>
    </>}
    {mark === 'orbit' && <g transform="rotate(-34 13 13)">
      <circle cx="13" cy="13" r="8" fill={s} fillOpacity=".55" stroke={p}/>
      <path d="M5 13a8 8 0 0 1 16 0Z" fill={p} opacity=".73"/>
      <ellipse cx="13" cy="13" rx="14" ry="3.5" stroke={p} strokeWidth="1.4"/>
      <circle cx="21" cy="16" r="1.9" fill="white"/>
    </g>}
  </svg>;
}

interface Props {
  variant: AdvancedFrameVariant;
  cfg: ChartFrameConfig;
  head: number;
  available: number;
  extra?: ReactNode;
  status?: ReactNode;
  fixed?: boolean;
}

export function FrameHeading({ variant, cfg, head, available, extra, status, fixed }: Props) {
  const { title, subtitle, primaryColor: p, secondaryColor: s, headingMark, glowIntensity } = cfg;
  const mark = !headingMark || headingMark === 'auto' ? (isNeon(variant) || isPrism(variant) ? variant : marks[variant]) : headingMark;
  const narrow = available < 252;
  const tight = head < 49;
  const size = fixed ? tight ? 16 : 21 : narrow ? 18 : tight ? 21 : 25;
  return <div className="flex min-w-0 shrink-0 items-center" data-frame-heading={variant}
    style={{ height: head, paddingTop: 4, marginBottom: fixed ? tight ? 5 : 9 : tight ? 8 : 12, gap: fixed ? tight ? 5 : 8 : narrow ? 6 : 10 }}>
    {available >= (fixed ? 116 : 178) && <MarkIcon mark={mark} p={p} s={s} size={size} />}
    <div className="min-w-0 flex-1">
      {title && <div title={title} className="truncate font-display font-bold text-slate-50" style={{
        letterSpacing: '.075em', lineHeight: '1.35', fontSize: narrow ? 13 : tight ? 14 : 16,
        textShadow: glowIntensity ? '0 0 10px ' + hexToRgba(p, glowIntensity / 270) : undefined,
      }}>{title}</div>}
      {subtitle && head >= 40 && available > 165 && <div title={subtitle} className="truncate font-mono uppercase"
        style={{ color: hexToRgba(p, .82), lineHeight: '1.3', fontSize: tight || narrow ? 9 : 10, letterSpacing: '.13em' }}>
        {subtitle}
      </div>}
    </div>
    {extra}
    {(!extra || !narrow) && available > 140 && status}
  </div>;
}
