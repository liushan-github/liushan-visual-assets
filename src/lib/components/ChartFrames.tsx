import React, { useId } from 'react';
import { useElementSize } from '../hooks/useElementSize';
import { ChartFrameConfig, ChartFrameVariant } from '../types';
import { resolveThemedConfig, useDvTheme } from '../DvThemeProvider';
import { dur, getGlowFilter, hexToRgba } from '../utils/color';
import { DvLoading } from './Loaders';
import { DvEmptyState } from './EmptyStates';
import { getFrameSpec } from './frames/catalog';
import { FrameArtwork } from './frames/FrameArtwork';
import { FrameHeading } from './frames/FrameHeading';
import { SectionTitle } from './TitleRails';

export const DEFAULT_CHART_FRAME_CONFIG: ChartFrameConfig = {
  primaryColor: '#00F0FF',
  secondaryColor: '#3B82F6',
  backgroundColor: '#061326',
  backgroundOpacity: 0.72,
  strokeWidth: 1.5,
  cornerSize: 16,
  padding: 16,
  glowIntensity: 55,
  animated: true,
  animationSpeed: 1,
  showHeader: true,
  title: '实时算力负载监控',
  subtitle: 'CLUSTER TELEMETRY · CH-01',
  badge: 'LIVE',
  showScanline: false,
  loading: false,
  loadingText: 'LOADING STREAM',
  loadingVariant: 'orbital',
  empty: false,
  emptyVariant: 'no-data',
  emptyShowText: false,
};

export interface DvChartFrameProps {
  variant?: ChartFrameVariant;
  config?: Partial<ChartFrameConfig>;
  className?: string;
  style?: React.CSSProperties;
  headerExtra?: React.ReactNode;
  /** Match headings across panels of different heights in a dashboard. */
  headingHeight?: number;
  children?: React.ReactNode;
  onClick?: () => void;
}

export const DvChartFrame: React.FC<DvChartFrameProps> = ({
  variant = 'chamfer',
  config,
  className = '',
  style,
  headerExtra,
  headingHeight,
  children,
  onClick,
}) => {
  const uid = useId().replace(/:/g, '');
  const { ref, width, height } = useElementSize<HTMLDivElement>();
  const custom = getFrameSpec(variant);
  const defaults = custom ? { ...DEFAULT_CHART_FRAME_CONFIG, ...custom.config } : DEFAULT_CHART_FRAME_CONFIG;
  const cfg = resolveThemedConfig<ChartFrameConfig>(defaults, config, useDvTheme());

  const {
    primaryColor,
    secondaryColor,
    backgroundColor,
    backgroundOpacity,
    strokeWidth,
    cornerSize,
    padding,
    glowIntensity,
    animated,
    animationSpeed,
    showHeader,
    title,
    subtitle,
    badge,
    showScanline,
    loading,
    loadingText,
    loadingVariant,
    empty,
    emptyVariant,
    emptyShowText,
    emptyTitle,
    emptyDescription,
  } = cfg;

  const w = Math.max(width, 120);
  const h = Math.max(height, 80);
  const c = Math.max(8, Math.min(cornerSize, Math.min(w, h) * 0.24));
  const sw = strokeWidth;
  const glow = getGlowFilter(primaryColor, glowIntensity);
  const bgFill = hexToRgba(backgroundColor, backgroundOpacity);

  const autoHead = Math.min(Math.round(h * .4), h < 195 ? 46 : h < 315 ? 54 : 58);
  const head = custom && showHeader
    ? headingHeight == null ? autoHead : Math.max(32, Math.min(h - 34, headingHeight))
    : 0;
  const renderBorderSvg = () => {
    if (width <= 0 || height <= 0) return null;

    if (custom) return <FrameArtwork variant={custom.variant} id={'dv-frame-' + uid.replace(/[^a-zA-Z0-9_-]/g, '')}
      config={cfg} w={w} h={h} c={c} head={head} />;
    switch (variant) {
      case 'section-ledger': {
        const edge = `M 2 2 H ${w - c - 2} L ${w - 2} ${c + 2} V ${h - 2} H ${c * .6 + 2} L 2 ${h - c * .6 - 2} Z`;
        return (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id={`ledger-edge-${uid}`} x2="1" y2="1">
                <stop stopColor={primaryColor} stopOpacity=".75" />
                <stop offset=".4" stopColor={secondaryColor} stopOpacity=".2" />
                <stop offset="1" stopColor={secondaryColor} stopOpacity=".6" />
              </linearGradient>
              <linearGradient id={`ledger-fill-${uid}`} x2="0" y2="1">
                <stop stopColor={secondaryColor} stopOpacity=".14" />
                <stop offset=".32" stopColor={backgroundColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={edge} fill={bgFill} />
            <path d={edge} fill={`url(#ledger-fill-${uid})`} stroke={`url(#ledger-edge-${uid})`} strokeWidth={sw} />
            <path d={`M 2 ${c + 8} V 2 H ${c * 1.7} M ${w - 2} ${h - c - 3} V ${h - 2} H ${w - c * 1.7}`}
              stroke={primaryColor} strokeWidth={sw * 1.2} fill="none" />
            <path d={`M ${w - c - 8} 6 h 4 l ${c} ${c} v 7`} stroke={secondaryColor} fill="none" />
            <path d={`M ${c + 8} ${h - 6} h ${Math.min(50, w * .13)}`} stroke={primaryColor} strokeOpacity=".56"
              strokeWidth={2} strokeDasharray="2 4" />
          </svg>
        );
      }
      case 'circuit': {
        const d = `M 22 2 H ${w - 42} L ${w - 2} 42 V ${h - 22} L ${w - 22} ${h - 2} H 2 V 22 Z`;
        return <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
          <path d={d} fill={bgFill} stroke={hexToRgba(primaryColor, .48)} strokeWidth={sw} />
          <path d={`M 2 ${h * .6} H 9 V ${h - 32} L 24 ${h - 17} H ${Math.min(w * .37, 130)}`} fill="none" stroke={secondaryColor} strokeWidth={sw} />
          <path d={`M ${w - 42} 2 V 12 L ${w - 15} 39 V ${Math.min(h * .45, 120)}`} fill="none" stroke={primaryColor} strokeWidth={sw * 1.4} style={{ filter: glow }} />
          <path d={`M ${w - 15} ${h - 40} V ${h - 19} L ${w - 32} ${h - 7} H ${w * .64}`} fill="none" stroke={secondaryColor} strokeWidth={sw} strokeDasharray="6 4" />
          {Array.from({length: 5}, (_, i) => <rect key={i} x={w - 74 + i * 10} y={h - 4} width="6" height="2" fill={i % 2 ? secondaryColor : primaryColor} />)}
          {[[22, 2], [w - 42, 2], [w - 2, 42], [w - 22, h - 2], [2, h - 22]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.5" fill={primaryColor} />)}
          {animated && <path d={d} pathLength={1000} fill="none" stroke={primaryColor} strokeWidth={sw * 1.7} strokeDasharray="90 910" style={{ filter: glow, animation: `dv-dash-flow ${dur(5, animationSpeed)} linear infinite` }} />}
        </svg>;
      }
      case 'notched': {
        const n = Math.min(32, c + 12);
        const d = `M 2 2 H ${w * .34} L ${w * .34 + n} ${2 + n / 2} H ${w * .66 - n} L ${w * .66} 2 H ${w - 2} V ${h - n} L ${w - n} ${h - 2} H ${n} L 2 ${h - n} Z`;
        return <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
          <path d={d} fill={bgFill} stroke={hexToRgba(primaryColor, .68)} strokeWidth={sw} />
          <path d={`M ${w * .34 + n + 6} ${7 + n / 2} H ${w * .66 - n - 6}`} stroke={primaryColor} strokeWidth="2" style={{ filter: glow }} />
          <path d={`M 10 ${h - 30} V ${h - 14} L 24 ${h - 6} H ${w * .28} M ${w - 10} 30 V 14 H ${w * .72}`} fill="none" stroke={secondaryColor} strokeWidth={sw} />
          <path d={`M ${w * .43} ${h - 2} H ${w * .57}`} stroke={primaryColor} strokeWidth="3" style={{ filter: glow }} />
          {[0, 1, 2, 3].map(i => <rect key={i} x={w * .5 - 20 + i * 12} y={h - 12} width="7" height="2" fill={i % 2 ? secondaryColor : primaryColor} />)}
          {animated && <path d={d} pathLength={1000} fill="none" stroke={primaryColor} strokeWidth={sw * 1.8} strokeDasharray="85 915" style={{ filter: glow, animation: `dv-dash-flow ${dur(5.4, animationSpeed)} linear infinite` }} />}
        </svg>;
      }
      case 'chamfer': {
        const pad = 2;
        const pathD = `M ${c + pad},${pad} L ${w - c - pad},${pad} L ${w - pad},${c + pad} L ${w - pad},${h - c - pad} L ${w - c - pad},${h - pad} L ${c + pad},${h - pad} L ${pad},${h - c - pad} L ${pad},${c + pad} Z`;
        const innerPad = 6;
        const ic = Math.max(4, c - 3);
        const innerD = `M ${ic + innerPad},${innerPad} L ${w - ic - innerPad},${innerPad} L ${w - innerPad},${ic + innerPad} L ${w - innerPad},${h - ic - innerPad} L ${w - ic - innerPad},${h - innerPad} L ${ic + innerPad},${h - innerPad} L ${innerPad},${h - ic - innerPad} L ${innerPad},${ic + innerPad} Z`;
        const arm = Math.min(26, Math.max(14, c + 8));

        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id={`ch-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.9" />
                <stop offset="50%" stopColor={secondaryColor} stopOpacity="0.45" />
                <stop offset="100%" stopColor={primaryColor} stopOpacity="0.9" />
              </linearGradient>
              <radialGradient id={`ch-bg-${uid}`} cx="50%" cy="0%" r="90%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.1" />
                <stop offset="100%" stopColor={backgroundColor} stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Backdrop fill */}
            <path d={pathD} fill={bgFill} />
            <path d={pathD} fill={`url(#ch-bg-${uid})`} />

            {/* Base outer perimeter & inner hairline */}
            <path d={pathD} fill="none" stroke={`url(#ch-grad-${uid})`} strokeWidth={sw} />
            <path d={innerD} fill="none" stroke={hexToRgba(primaryColor, 0.2)} strokeWidth={0.8} strokeDasharray="4 4" />

            {/* Animated perimeter laser flow */}
            {animated && (
              <path
                d={pathD}
                pathLength={1000}
                fill="none"
                stroke={primaryColor}
                strokeWidth={sw * 1.35}
                strokeDasharray="110 390"
                strokeLinecap="round"
                style={{
                  filter: glow,
                  animation: `dv-dash-flow ${dur(5.2, animationSpeed)} linear infinite`,
                }}
              />
            )}

            {/* Reinforced corner angle irons */}
            <g fill="none" stroke={primaryColor} strokeWidth={sw * 1.6} style={{ filter: glow }}>
              <polyline points={`${pad},${c + arm * 0.6} ${pad},${c + pad} ${c + pad},${pad} ${c + arm * 0.8},${pad}`} />
              <polyline points={`${w - c - arm * 0.8},${pad} ${w - c - pad},${pad} ${w - pad},${c + pad} ${w - pad},${c + arm * 0.6}`} />
              <polyline points={`${w - pad},${h - c - arm * 0.6} ${w - pad},${h - c - pad} ${w - c - pad},${h - pad} ${w - c - arm * 0.8},${h - pad}`} />
              <polyline points={`${c + arm * 0.8},${h - pad} ${c + pad},${h - pad} ${pad},${h - c - pad} ${pad},${h - c - arm * 0.6}`} />
            </g>

            {/* Top center registration calipers */}
            <rect x={w / 2 - 22} y={1} width={44} height={3} fill={primaryColor} opacity={0.85} />
            <rect x={w / 2 - 34} y={1.5} width={8} height={2} fill={secondaryColor} opacity={0.7} />
            <rect x={w / 2 + 26} y={1.5} width={8} height={2} fill={secondaryColor} opacity={0.7} />
          </svg>
        );
      }

      case 'brackets': {
        const arm = Math.min(34, Math.max(16, c + 10));
        const pad = 2;
        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id={`br-bg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.09" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Subtle glass frame */}
            <rect x={pad + 3} y={pad + 3} width={w - (pad + 3) * 2} height={h - (pad + 3) * 2} fill={bgFill} />
            <rect x={pad + 3} y={pad + 3} width={w - (pad + 3) * 2} height={h - (pad + 3) * 2} fill={`url(#br-bg-${uid})`} stroke={hexToRgba(primaryColor, 0.22)} strokeWidth={1} />

            {/* Dashed mid-edge guide rails */}
            <line x1={arm + 12} y1={pad + 3} x2={w - arm - 12} y2={pad + 3} stroke={hexToRgba(primaryColor, 0.5)} strokeWidth={sw * 0.8} strokeDasharray="8 6" />
            <line x1={arm + 12} y1={h - pad - 3} x2={w - arm - 12} y2={h - pad - 3} stroke={hexToRgba(secondaryColor, 0.45)} strokeWidth={sw * 0.8} strokeDasharray="8 6" />

            {/* Reinforced Tactical L-Brackets */}
            <g fill="none" stroke={primaryColor} strokeWidth={sw * 1.7} strokeLinecap="square" style={{ filter: glow }}>
              <polyline points={`${pad},${arm} ${pad},${pad} ${arm},${pad}`} />
              <polyline points={`${w - arm},${pad} ${w - pad},${pad} ${w - pad},${arm}`} />
              <polyline points={`${w - pad},${h - arm} ${w - pad},${h - pad} ${w - arm},${h - pad}`} />
              <polyline points={`${arm},${h - pad} ${pad},${h - pad} ${pad},${h - arm}`} />
            </g>

            {/* Inner secondary accent pips */}
            <g fill={secondaryColor}>
              <rect x={pad + 6} y={pad + 6} width={4} height={4} className={animated ? 'dv-anim-pulse' : ''} style={{ ['--dv-dur' as string]: dur(2.2, animationSpeed) }} />
              <rect x={w - pad - 10} y={pad + 6} width={4} height={4} className={animated ? 'dv-anim-pulse' : ''} style={{ ['--dv-dur' as string]: dur(2.2, animationSpeed), animationDelay: '0.4s' }} />
              <rect x={w - pad - 10} y={h - pad - 10} width={4} height={4} className={animated ? 'dv-anim-pulse' : ''} style={{ ['--dv-dur' as string]: dur(2.2, animationSpeed), animationDelay: '0.8s' }} />
              <rect x={pad + 6} y={h - pad - 10} width={4} height={4} className={animated ? 'dv-anim-pulse' : ''} style={{ ['--dv-dur' as string]: dur(2.2, animationSpeed), animationDelay: '1.2s' }} />
            </g>

            {/* Side vertical midpoint stabilizers */}
            <rect x={1} y={h / 2 - 14} width={2.5} height={28} fill={primaryColor} opacity={0.7} />
            <rect x={w - 3.5} y={h / 2 - 14} width={2.5} height={28} fill={primaryColor} opacity={0.7} />
          </svg>
        );
      }

      case 'cyber-tab': {
        const tabW = Math.min(Math.max(145, w * 0.44), w - 60);
        const tabDrop = 12;
        const pad = 2;
        const pathD = `
          M ${pad + c * 0.6},${pad}
          L ${tabW},${pad}
          L ${tabW + tabDrop},${pad + tabDrop}
          L ${w - pad - 8},${pad + tabDrop}
          L ${w - pad},${pad + tabDrop + 8}
          L ${w - pad},${h - pad - c}
          L ${w - pad - c},${h - pad}
          L ${pad + 8},${h - pad}
          L ${pad},${h - pad - 8}
          L ${pad},${pad + c * 0.6}
          Z
        `;
        const hatchCount = Math.max(3, Math.floor((w - tabW - 32) / 11));

        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id={`ct-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.95" />
                <stop offset="55%" stopColor={secondaryColor} stopOpacity="0.65" />
                <stop offset="100%" stopColor={primaryColor} stopOpacity="0.85" />
              </linearGradient>
              <linearGradient id={`ct-tab-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.03" />
              </linearGradient>
            </defs>

            <path d={pathD} fill={bgFill} />
            {/* Top-left illuminated tab highlight */}
            <polygon
              points={`${pad + c * 0.6},${pad} ${tabW},${pad} ${tabW + tabDrop},${pad + tabDrop} ${pad},${pad + tabDrop} ${pad},${pad + c * 0.6}`}
              fill={`url(#ct-tab-${uid})`}
            />

            {/* Main silhouette stroke */}
            <path d={pathD} fill="none" stroke={`url(#ct-grad-${uid})`} strokeWidth={sw} />

            {/* Animated flowing edge light */}
            {animated && (
              <path
                d={pathD}
                pathLength={1000}
                fill="none"
                stroke={primaryColor}
                strokeWidth={sw * 1.4}
                strokeDasharray="90 410"
                style={{
                  filter: glow,
                  animation: `dv-dash-flow ${dur(4.8, animationSpeed)} linear infinite`,
                }}
              />
            )}

            {/* Top-right diagonal hatch armor ticks */}
            <g>
              {Array.from({ length: Math.min(hatchCount, 12) }, (_, i) => {
                const x = tabW + tabDrop + 10 + i * 10;
                if (x + 6 > w - 14) return null;
                return (
                  <polygon
                    key={i}
                    points={`${x},${pad + 2} ${x + 5},${pad + 2} ${x + 1},${pad + tabDrop - 2} ${x - 4},${pad + tabDrop - 2}`}
                    fill={i < 4 ? primaryColor : secondaryColor}
                    opacity={Math.max(0.2, 0.9 - i * 0.06)}
                  />
                );
              })}
            </g>

            {/* Bottom-right solid corner wedge */}
            <polygon
              points={`${w - pad},${h - pad - c + 6} ${w - pad},${h - pad} ${w - pad - c + 6},${h - pad}`}
              fill={primaryColor}
              opacity={0.75}
              style={{ filter: glow }}
            />
          </svg>
        );
      }

      case 'optic-grid': {
        const pad = 6;
        const ticks = Math.max(4, Math.floor((h - 40) / 14));
        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            {/* Inner recessed background */}
            <rect x={pad} y={pad} width={w - pad * 2} height={h - pad * 2} fill={bgFill} stroke={hexToRgba(primaryColor, 0.35)} strokeWidth={sw * 0.85} />
            <rect x={pad + 4} y={pad + 4} width={w - (pad + 4) * 2} height={h - (pad + 4) * 2} fill="none" stroke={hexToRgba(secondaryColor, 0.22)} strokeWidth={0.75} />

            {/* 4 Corner Optical Crosshair Reticles */}
            {[
              [pad, pad],
              [w - pad, pad],
              [w - pad, h - pad],
              [pad, h - pad],
            ].map(([cx, cy], idx) => (
              <g key={idx} stroke={primaryColor} strokeWidth={sw * 1.1} style={{ filter: glow }}>
                <line x1={cx - 6} y1={cy} x2={cx + 6} y2={cy} />
                <line x1={cx} y1={cy - 6} x2={cx} y2={cy + 6} />
                <circle cx={cx} cy={cy} r={2} fill={primaryColor} />
              </g>
            ))}

            {/* Left & Right Calibrated Ruler Ticks */}
            <g stroke={hexToRgba(primaryColor, 0.45)} strokeWidth={1}>
              {Array.from({ length: ticks }, (_, i) => {
                const y = 24 + i * 14;
                const major = i % 3 === 0;
                return (
                  <React.Fragment key={i}>
                    <line x1={1} y1={y} x2={major ? 6 : 4} y2={y} stroke={major ? primaryColor : hexToRgba(secondaryColor, 0.5)} />
                    <line x1={w - (major ? 6 : 4)} y1={y} x2={w - 1} y2={y} stroke={major ? primaryColor : hexToRgba(secondaryColor, 0.5)} />
                  </React.Fragment>
                );
              })}
            </g>

            {/* Top & Bottom precision center sights */}
            <line x1={w / 2 - 28} y1={pad} x2={w / 2 + 28} y2={pad} stroke={primaryColor} strokeWidth={sw * 1.5} style={{ filter: glow }} />
            <line x1={w / 2 - 18} y1={h - pad} x2={w / 2 + 18} y2={h - pad} stroke={secondaryColor} strokeWidth={sw * 1.3} />
          </svg>
        );
      }

      case 'segmented': {
        const pad = 3;
        const inset = 9;
        const innerD = `M ${inset + 10},${inset} L ${w - inset - 10},${inset} L ${w - inset},${inset + 10} L ${w - inset},${h - inset - 10} L ${w - inset - 10},${h - inset} L ${inset + 10},${h - inset} L ${inset},${h - inset - 10} L ${inset},${inset + 10} Z`;

        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            {/* Recessed panel fill */}
            <path d={innerD} fill={bgFill} stroke={hexToRgba(secondaryColor, 0.5)} strokeWidth={sw * 0.9} />

            {/* Inner animated energy circuit */}
            {animated && (
              <path
                d={innerD}
                pathLength={1000}
                fill="none"
                stroke={primaryColor}
                strokeWidth={sw * 1.2}
                strokeDasharray="65 268"
                style={{
                  filter: glow,
                  animation: `dv-dash-flow ${dur(4.2, animationSpeed)} linear infinite`,
                }}
              />
            )}

            {/* Outer Modular Segmented Rails */}
            <g stroke={primaryColor} strokeWidth={sw * 1.4} strokeLinecap="round" style={{ filter: glow }}>
              {/* Top segments */}
              <line x1={26} y1={pad} x2={w * 0.36} y2={pad} />
              <line x1={w * 0.64} y1={pad} x2={w - 26} y2={pad} />
              {/* Bottom segments */}
              <line x1={26} y1={h - pad} x2={w * 0.36} y2={h - pad} />
              <line x1={w * 0.64} y1={h - pad} x2={w - 26} y2={h - pad} />
              {/* Left & right vertical rails */}
              <line x1={pad} y1={26} x2={pad} y2={h - 26} stroke={secondaryColor} />
              <line x1={w - pad} y1={26} x2={w - pad} y2={h - 26} stroke={secondaryColor} />
            </g>

            {/* Energy joint nodes */}
            {[
              [w * 0.36 + 8, pad],
              [w * 0.64 - 8, pad],
              [w * 0.36 + 8, h - pad],
              [w * 0.64 - 8, h - pad],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={2.5}
                fill={primaryColor}
                className={animated ? 'dv-anim-pulse' : ''}
                style={{ ['--dv-dur' as string]: dur(1.8, animationSpeed), animationDelay: `${idx * 0.25}s` }}
              />
            ))}

            {/* Corner Triangular Armor Caps */}
            <g fill={primaryColor} opacity={0.85}>
              <polygon points={`2,2 16,2 2,16`} />
              <polygon points={`${w - 2},2 ${w - 16},2 ${w - 2},16`} />
              <polygon points={`${w - 2},${h - 2} ${w - 16},${h - 2} ${w - 2},${h - 16}`} />
              <polygon points={`2,${h - 2} 16,${h - 2} 2,${h - 16}`} />
            </g>
          </svg>
        );
      }

      case 'holo-card':
      default: {
        const r = Math.min(14, Math.max(4, cornerSize * 0.55));
        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id={`hc-stroke-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.75" />
                <stop offset="50%" stopColor={secondaryColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor={primaryColor} stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id={`hc-top-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0" />
                <stop offset="50%" stopColor={primaryColor} stopOpacity="1" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0" />
              </linearGradient>
              <radialGradient id={`hc-ambient-${uid}`} cx="50%" cy="0%" r="70%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.15" />
                <stop offset="100%" stopColor={backgroundColor} stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect x={1} y={1} width={w - 2} height={h - 2} rx={r} fill={bgFill} />
            <rect x={1} y={1} width={w - 2} height={h - 2} rx={r} fill={`url(#hc-ambient-${uid})`} stroke={`url(#hc-stroke-${uid})`} strokeWidth={sw * 0.9} />

            {/* Top plasma filament */}
            <line
              x1={w * 0.14}
              y1={1.5}
              x2={w * 0.86}
              y2={1.5}
              stroke={`url(#hc-top-${uid})`}
              strokeWidth={sw * 1.6}
              style={{ filter: glow }}
            />

            {/* Bottom minimal anchor */}
            <line
              x1={w * 0.35}
              y1={h - 1.5}
              x2={w * 0.65}
              y2={h - 1.5}
              stroke={hexToRgba(secondaryColor, 0.7)}
              strokeWidth={sw * 1.2}
            />

            {/* Corner micro-rivets */}
            {[
              [10, 10],
              [w - 10, 10],
              [w - 10, h - 10],
              [10, h - 10],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r={1.6} fill={hexToRgba(primaryColor, 0.65)} />
            ))}
          </svg>
        );
      }
    }
  };

  const compactBadge = custom ? width - 2 * padding < 218 : variant === 'section-ledger' && width - 2 * padding < 205;
  const statusBadge = badge && (
    <span
      title={badge} aria-label={badge}
      className={`inline-flex items-center gap-1.5 rounded-xs py-0.5 font-mono text-[10px] font-semibold tracking-widest uppercase ${compactBadge ? 'px-1' : 'px-2'}`}
      style={{
        color: primaryColor,
        maxWidth: custom ? '32%' : undefined,
        backgroundColor: hexToRgba(primaryColor, 0.12),
        border: `1px solid ${hexToRgba(primaryColor, 0.35)}`,
      }}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${animated ? 'dv-anim-pulse' : ''}`}
        style={{
          backgroundColor: primaryColor,
          ['--dv-dur' as string]: dur(1.6, animationSpeed),
        }}
      />
      {!compactBadge && (custom ? <span className="truncate">{badge}</span> : badge)}
    </span>
  );

  const topPaddingExtra = variant === 'cyber-tab' ? 6 : 0;
  // Reserve the lower orbit, including the small planet, outside the plot.
  const orbitInset = variant === 'crystal-orbit' ? Math.min(16, h * .065) : 0;
  const sidePadding = padding + orbitInset * .32;

  return (
    <div
      ref={ref}
      data-frame-variant={variant}
      onClick={onClick}
      className={`relative flex flex-col overflow-hidden backdrop-blur-md ${className}`}
      style={style}
    >
      {/* Precision SVG Border Layer */}
      {renderBorderSvg()}

      {/* Optional subtle scanline + shimmer beam */}
      {showScanline && (
        <div className="dv-scanlines pointer-events-none absolute inset-[3px] overflow-hidden opacity-75">
          {animated && (
            <div
              className="h-16 w-full"
              style={{
                background: `linear-gradient(180deg, transparent, ${hexToRgba(primaryColor, 0.12)}, transparent)`,
                animation: `dv-scan-y ${dur(4.5, animationSpeed)} linear infinite`,
              }}
            />
          )}
        </div>
      )}

      {/* Inner Content Container */}
      <div
        className="relative z-10 flex h-full min-h-0 w-full flex-col"
        style={{
          padding: `${head ? 0 : padding + topPaddingExtra}px ${sidePadding}px ${padding + orbitInset}px`,
        }}
      >
        {showHeader && custom && <FrameHeading variant={custom.variant} cfg={cfg} head={head}
          fixed={headingHeight != null} available={w - 2 * sidePadding} extra={headerExtra} status={statusBadge} />}
        {showHeader && variant === 'section-ledger' && (
          <SectionTitle variant="section-rail" {...cfg} title={title} subtitle={subtitle} className="mb-2"
            extra={headerExtra || statusBadge ? <>{headerExtra}{statusBadge}</> : undefined} />
        )}
        {showHeader && !custom && variant !== 'section-ledger' && (
          <div
            className="mb-2.5 flex shrink-0 items-center justify-between gap-2 pb-2"
            style={{
              borderBottom: `1px solid ${hexToRgba(primaryColor, 0.16)}`,
            }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="h-3.5 w-1 shrink-0 rounded-xs"
                style={{
                  backgroundColor: primaryColor,
                  boxShadow: glowIntensity > 0 ? `0 0 8px ${primaryColor}` : 'none',
                }}
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold tracking-wide text-slate-100">
                  {title}
                </div>
                {subtitle && (
                  <div className="truncate font-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase">
                    {subtitle}
                  </div>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {headerExtra}
              {statusBadge}
            </div>
          </div>
        )}

        <div className={`relative flex min-h-0 flex-1 flex-col${empty ? ' dv-empty-frame-slot' : ''}`}>
          {empty ? <DvEmptyState variant={emptyVariant} config={{ showText: emptyShowText, primaryColor, secondaryColor, animated, animationSpeed, glowIntensity, ...(emptyTitle !== undefined && { title: emptyTitle }), ...(emptyDescription !== undefined && { description: emptyDescription }), compact: h < 220, size: Math.min(148, h * .53), showAction: false }} /> : children}
        </div>
      </div>

      {/* Integrated Loading State Overlay */}
      {loading && (
        <div
          className="absolute inset-[3px] z-20 flex items-center justify-center backdrop-blur-sm transition-opacity"
          style={{ backgroundColor: hexToRgba(backgroundColor, 0.82) }}
        >
          <DvLoading
            variant={loadingVariant}
            config={{
              primaryColor,
              secondaryColor,
              animated,
              animationSpeed,
              glowIntensity,
              size: loadingVariant.startsWith('linear-progress-') ? Math.min(340, w * 0.76) : 72,
              text: loadingText,
              showText: true,
            }}
          />
        </div>
      )}
    </div>
  );
};
