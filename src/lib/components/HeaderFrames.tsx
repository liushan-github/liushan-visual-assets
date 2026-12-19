import React, { useEffect, useId, useState } from 'react';
import { useElementSize } from '../hooks/useElementSize';
import { HeaderFrameConfig, HeaderFrameVariant } from '../types';
import { resolveThemedConfig, useDvTheme } from '../DvThemeProvider';
import { dur, getGlowFilter, hexToRgba } from '../utils/color';
import { FacetWing, OffsetRibbon } from './TitleRails';
import { ADVANCED_HEADERS, AdvancedHeaderArtwork } from './AdvancedHeaders';

export const DEFAULT_HEADER_FRAME_CONFIG: HeaderFrameConfig = {
  primaryColor: '#00F0FF',
  secondaryColor: '#3B82F6',
  backgroundColor: '#061326',
  title: '全域数字孪生指挥中心',
  subtitle: 'COMMAND TELEMETRY SYSTEM · V4.2',
  leftText: 'SECTOR-07 · 节点在线 128/128',
  rightText: 'SYNC 12ms',
  statusText: 'SYSTEM NOMINAL',
  showStatus: true,
  showTime: true,
  strokeWidth: 1.5,
  glowIntensity: 65,
  animated: true,
  animationSpeed: 1,
  height: 84,
  titleSize: 24,
};

export interface DvHeaderFrameProps {
  variant?: HeaderFrameVariant;
  config?: Partial<HeaderFrameConfig>;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

function useLiveClock(enabled: boolean) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [enabled]);

  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStr = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  return { dateStr, timeStr };
}

export const DvHeaderFrame: React.FC<DvHeaderFrameProps> = ({
  variant = 'command',
  config,
  leftSlot,
  rightSlot,
  className = '',
  onClick,
}) => {
  const uid = useId().replace(/:/g, '');
  const { ref, width } = useElementSize<HTMLDivElement>();
  const advanced = ADVANCED_HEADERS.find(item => item.variant === variant);
  const defaults = advanced ? { ...DEFAULT_HEADER_FRAME_CONFIG, ...advanced.config } : DEFAULT_HEADER_FRAME_CONFIG;
  const cfg = resolveThemedConfig(defaults, config, useDvTheme());

  const {
    primaryColor,
    secondaryColor,
    backgroundColor,
    title,
    subtitle,
    leftText,
    rightText,
    statusText,
    showStatus,
    showTime,
    strokeWidth,
    glowIntensity,
    animated,
    animationSpeed,
    height,
    titleSize,
  } = cfg;

  const w = Math.max(width, 1);
  const h = Math.max(60, height);
  const cx = w / 2;
  const glow = getGlowFilter(primaryColor, glowIntensity);
  const sw = strokeWidth;
  const compact = width < 640;
  const offset = variant === 'offset-ribbon' || variant === 'split-matrix';
  const titleUnits = advanced ? [...title].reduce((n, ch) => n + (/[\x00-\x7f]/.test(ch) ? .74 : 1.12), 0) : 0;
  const textInset = compact ? 9 : 18;
  const titleWidth = advanced
    ? Math.min(w * (w < 380 ? .82 : w < 500 ? .7 : compact ? .63 : .54),
      Math.max(w * .26, offset ? 300 : 207, titleUnits * titleSize + 2 * textInset + 12, subtitle.length * 7.6 + 2 * textInset))
    : Math.min(w * (compact ? .81 : .49), Math.max(360, title.length * titleSize * 1.16 + 76), 640);
  const showLeftInfo = w >= 650;
  const showRightInfo = w >= (offset ? 540 : 650);
  const compactSlots = compact && (leftSlot != null || rightSlot != null);
  const sideText = advanced && !compactSlots ? hexToRgba(backgroundColor, .81) : undefined;
  const titleFontSize = advanced
    ? Math.max(11, Math.min(titleSize, h * (subtitle ? .37 : .54),
      (titleWidth - 2 * textInset) / Math.max(1, titleUnits)))
    : Math.min(titleSize, Math.max(15, (titleWidth - (compact ? 16 : 36)) / Math.max(1, Math.min(14, [...title].length)) / 1.1));
  const sideLift = offset ? h * .21 : variant === 'facet-wing' ? -h * .26 : 0;
  const { dateStr, timeStr } = useLiveClock(showRightInfo && showTime && rightSlot == null);

  const renderSvg = () => {
    if (width <= 0) return null;
    if (advanced) return <AdvancedHeaderArtwork variant={advanced.variant} width={w} titleWidth={titleWidth} config={cfg} />;

    switch (variant) {
      case 'facet-wing':
        return <FacetWing width={w} height={h} titleWidth={titleWidth} config={cfg} />;
      case 'offset-ribbon':
        return <OffsetRibbon width={w} height={h} titleWidth={titleWidth} config={cfg} />;
      case 'split-horizon': {
        const span = Math.min(w * .27, 245);
        const d = `M 2 9 H ${cx - span - 22} L ${cx - span} ${h - 10} H ${cx + span} L ${cx + span + 22} 9 H ${w - 2}`;
        return <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
          <path d={`M 0 0 H ${w} V ${h * .56} H ${cx + span + 22} L ${cx + span} ${h - 10} H ${cx - span} L ${cx - span - 22} ${h * .56} H 0 Z`} fill={hexToRgba(backgroundColor, .88)} />
          <path d={d} fill="none" stroke={hexToRgba(primaryColor, .7)} strokeWidth={sw} />
          <path d={`M 0 ${h * .56} H ${cx - span - 22} M ${cx + span + 22} ${h * .56} H ${w}`} stroke={secondaryColor} strokeWidth="1" />
          <path d={`M ${cx - 80} ${h - 8} H ${cx + 80}`} stroke={primaryColor} strokeWidth="2.5" style={{ filter: glow }} />
          {[0, 1, 2, 3, 4].map(i => <g key={i}><rect x={cx - span - 55 - i * 13} y={h * .56 + 6} width="8" height="2" fill={i % 2 ? secondaryColor : primaryColor} /><rect x={cx + span + 47 + i * 13} y={h * .56 + 6} width="8" height="2" fill={i % 2 ? secondaryColor : primaryColor} /></g>)}
          {animated && <path d={d} pathLength={1000} stroke={primaryColor} strokeWidth={sw * 1.8} strokeDasharray="90 910" fill="none" style={{ filter: glow, animation: `dv-dash-flow ${dur(4, animationSpeed)} linear infinite` }} />}
        </svg>;
      }
      case 'signal-deck': {
        const span = Math.min(w * .28, 250);
        const d = `M 0 ${h - 22} H ${cx - span - 25} L ${cx - span} ${h - 5} H ${cx + span} L ${cx + span + 25} ${h - 22} H ${w}`;
        return <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
          <rect width={w} height={h - 22} fill={hexToRgba(backgroundColor, .86)} />
          <path d={`M 0 ${h - 22} H ${cx - span - 25} L ${cx - span} ${h - 5} H ${cx + span} L ${cx + span + 25} ${h - 22} H ${w} V 0 H 0 Z`} fill={hexToRgba(backgroundColor, .62)} />
          <path d={d} fill="none" stroke={primaryColor} strokeWidth={sw} style={{ filter: glow }} />
          <path d={`M ${cx - span - 2} 7 H ${cx + span + 2}`} stroke={hexToRgba(primaryColor, .55)} strokeWidth="1" />
          {Array.from({length: 18}, (_, i) => {
            const x = 8 + i * 11;
            return <g key={i}><rect x={x} y="5" width="7" height="3" fill={i % 4 ? secondaryColor : primaryColor} opacity={.25 + (i % 5) * .14} /><rect x={w - x - 7} y="5" width="7" height="3" fill={i % 4 ? secondaryColor : primaryColor} opacity={.25 + (i % 5) * .14} /></g>;
          })}
          {[0,1,2,3,4,5].map(i => <g key={i}><rect x={cx - span - 68 - i * 12} y={h - 31} width="5" height={6 + i % 3 * 4} fill={primaryColor} className={animated ? 'dv-anim-eq' : ''} style={{ ['--dv-dur' as string]: dur(1.1 + i * .12, animationSpeed) }} /><rect x={cx + span + 63 + i * 12} y={h - 31} width="5" height={6 + i % 3 * 4} fill={primaryColor} className={animated ? 'dv-anim-eq' : ''} style={{ ['--dv-dur' as string]: dur(1.1 + i * .12, animationSpeed) }} /></g>)}
          {animated && <path d={d} fill="none" pathLength={1000} stroke={primaryColor} strokeWidth={sw * 2} strokeDasharray="110 890" style={{ filter: glow, animation: `dv-dash-flow ${dur(3.6, animationSpeed)} linear infinite` }} />}
        </svg>;
      }
      case 'command': {
        const centerHalf = Math.min(Math.max(150, w * 0.21), w * 0.36);
        const wingY = Math.round(h * 0.56);
        const slope = 24;
        const bottomY = h - 4;

        // Full chassis polygon
        const chassisD = `
          M 0,0 L ${w},0 L ${w},${wingY - 10} L ${w - 14},${wingY}
          L ${cx + centerHalf + slope},${wingY}
          L ${cx + centerHalf},${bottomY}
          L ${cx - centerHalf},${bottomY}
          L ${cx - centerHalf - slope},${wingY}
          L 14,${wingY} L 0,${wingY - 10} Z
        `;

        const leftRailD = `M ${cx},${bottomY} L ${cx - centerHalf},${bottomY} L ${cx - centerHalf - slope},${wingY} L 14,${wingY} L 2,${wingY - 10}`;
        const rightRailD = `M ${cx},${bottomY} L ${cx + centerHalf},${bottomY} L ${cx + centerHalf + slope},${wingY} L ${w - 14},${wingY} L ${w - 2},${wingY - 10}`;

        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id={`cmd-bg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={backgroundColor} stopOpacity="0.92" />
                <stop offset="100%" stopColor={backgroundColor} stopOpacity="0.58" />
              </linearGradient>
              <radialGradient id={`cmd-halo-${uid}`} cx="50%" cy="100%" r="55%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.28" />
                <stop offset="70%" stopColor={secondaryColor} stopOpacity="0.06" />
                <stop offset="100%" stopColor={backgroundColor} stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`cmd-line-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.18" />
                <stop offset="28%" stopColor={secondaryColor} stopOpacity="0.75" />
                <stop offset="50%" stopColor={primaryColor} stopOpacity="1" />
                <stop offset="72%" stopColor={secondaryColor} stopOpacity="0.75" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.18" />
              </linearGradient>
            </defs>

            <path d={chassisD} fill={`url(#cmd-bg-${uid})`} />
            <path d={chassisD} fill={`url(#cmd-halo-${uid})`} />

            {/* Top faint instrument horizon */}
            <line x1={12} y1={2} x2={w - 12} y2={2} stroke={`url(#cmd-line-${uid})`} strokeWidth={1} />

            {/* Main sculpted bottom contour */}
            <path d={leftRailD} fill="none" stroke={`url(#cmd-line-${uid})`} strokeWidth={sw} />
            <path d={rightRailD} fill="none" stroke={`url(#cmd-line-${uid})`} strokeWidth={sw} />

            {/* Dual animated energy beams firing from center outward */}
            {animated && (
              <>
                <path
                  d={leftRailD}
                  pathLength={1000}
                  fill="none"
                  stroke={primaryColor}
                  strokeWidth={sw * 1.5}
                  strokeDasharray="140 860"
                  strokeLinecap="round"
                  style={{
                    filter: glow,
                    animation: `dv-dash-flow ${dur(3.2, animationSpeed)} linear infinite`,
                  }}
                />
                <path
                  d={rightRailD}
                  pathLength={1000}
                  fill="none"
                  stroke={primaryColor}
                  strokeWidth={sw * 1.5}
                  strokeDasharray="140 860"
                  strokeLinecap="round"
                  style={{
                    filter: glow,
                    animation: `dv-dash-flow ${dur(3.2, animationSpeed)} linear infinite`,
                  }}
                />
              </>
            )}

            {/* Wing chevron fins flanking the centerpiece */}
            {Array.from({ length: 4 }, (_, i) => {
              const offset = centerHalf + slope + 16 + i * 11;
              const yTop = wingY + 5;
              const yBot = wingY + 13;
              return (
                <g key={i} opacity={1 - i * 0.2}>
                  <polygon
                    points={`${cx - offset},${yTop} ${cx - offset - 6},${yTop} ${cx - offset - 10},${yBot} ${cx - offset - 4},${yBot}`}
                    fill={i === 0 ? primaryColor : secondaryColor}
                  />
                  <polygon
                    points={`${cx + offset},${yTop} ${cx + offset + 6},${yTop} ${cx + offset + 10},${yBot} ${cx + offset + 4},${yBot}`}
                    fill={i === 0 ? primaryColor : secondaryColor}
                  />
                </g>
              );
            })}

            {/* Glowing central keel bar */}
            <rect
              x={cx - Math.min(90, centerHalf * 0.52)}
              y={bottomY - 2}
              width={Math.min(180, centerHalf * 1.04)}
              height={3.5}
              rx={1.5}
              fill={primaryColor}
              style={{ filter: glow }}
            />
          </svg>
        );
      }

      case 'orbital': {
        const wingY = Math.round(h * 0.52);
        const arcSpan = Math.min(Math.max(190, w * 0.28), w * 0.42);
        const arcD = `M 8,${wingY} L ${cx - arcSpan},${wingY} Q ${cx},${h + 14} ${cx + arcSpan},${wingY} L ${w - 8},${wingY}`;
        const fillD = `M 0,0 L ${w},0 L ${w},${wingY} L ${cx + arcSpan},${wingY} Q ${cx},${h + 14} ${cx - arcSpan},${wingY} L 0,${wingY} Z`;
        const tickCount = Math.min(64, Math.floor(w / 18));

        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <radialGradient id={`orb-hdr-${uid}`} cx="50%" cy="65%" r="55%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor={backgroundColor} stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`orb-stroke-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.15" />
                <stop offset="35%" stopColor={primaryColor} stopOpacity="0.85" />
                <stop offset="50%" stopColor={primaryColor} stopOpacity="1" />
                <stop offset="65%" stopColor={primaryColor} stopOpacity="0.85" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.15" />
              </linearGradient>
            </defs>

            <path d={fillD} fill={hexToRgba(backgroundColor, 0.82)} />
            <path d={fillD} fill={`url(#orb-hdr-${uid})`} />

            {/* Top azimuth calibration ticks */}
            <g>
              {Array.from({ length: tickCount }, (_, i) => {
                const x = (w / (tickCount + 1)) * (i + 1);
                const distFromCenter = Math.abs(x - cx) / cx;
                const major = i % 4 === 0;
                return (
                  <line
                    key={i}
                    x1={x}
                    y1={2}
                    x2={x}
                    y2={major ? 9 : 5}
                    stroke={major ? primaryColor : secondaryColor}
                    strokeWidth={1}
                    opacity={Math.max(0.15, (1 - distFromCenter * 0.75) * (major ? 0.8 : 0.4))}
                  />
                );
              })}
            </g>

            {/* Graceful orbital arc */}
            <path d={arcD} fill="none" stroke={`url(#orb-stroke-${uid})`} strokeWidth={sw} />
            <path
              d={`M ${cx - arcSpan * 0.78},${wingY + 6} Q ${cx},${h + 2} ${cx + arcSpan * 0.78},${wingY + 6}`}
              fill="none"
              stroke={hexToRgba(primaryColor, 0.35)}
              strokeWidth={0.9}
              strokeDasharray="4 4"
            />

            {animated && (
              <path
                d={arcD}
                pathLength={1000}
                fill="none"
                stroke={primaryColor}
                strokeWidth={sw * 1.5}
                strokeDasharray="160 840"
                strokeLinecap="round"
                style={{
                  filter: glow,
                  animation: `dv-dash-flow ${dur(4.0, animationSpeed)} linear infinite`,
                }}
              />
            )}

            {/* Center bottom orbital diamond */}
            <polygon
              points={`${cx},${h - 11} ${cx + 5},${h - 6} ${cx},${h - 1} ${cx - 5},${h - 6}`}
              fill={primaryColor}
              style={{ filter: glow }}
            />
          </svg>
        );
      }

      case 'prism': {
        const halfCore = Math.min(Math.max(160, w * 0.22), w * 0.35);
        const coreD = `
          M ${cx - halfCore - 18},4
          L ${cx + halfCore + 18},4
          L ${cx + halfCore + 30},${h * 0.44}
          L ${cx + halfCore},${h - 4}
          L ${cx - halfCore},${h - 4}
          L ${cx - halfCore - 30},${h * 0.44}
          Z
        `;
        const wingW = Math.max(80, cx - halfCore - 48);
        const wingTop = 14;
        const wingBot = h - 18;
        const leftWingD = `M 14,${wingTop} L ${14 + wingW},${wingTop} L ${14 + wingW - 12},${wingBot} L 6,${wingBot} L 6,${wingTop + 10} Z`;
        const rightWingD = `M ${w - 14},${wingTop} L ${w - 14 - wingW},${wingTop} L ${w - 14 - wingW + 12},${wingBot} L ${w - 6},${wingBot} L ${w - 6},${wingTop + 10} Z`;

        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id={`pr-core-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.18" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.06" />
              </linearGradient>
            </defs>

            {/* Side auxiliary floating bevel trays */}
            {wingW > 85 && (
              <>
                <path d={leftWingD} fill={hexToRgba(backgroundColor, 0.72)} stroke={hexToRgba(secondaryColor, 0.55)} strokeWidth={sw * 0.85} />
                <path d={rightWingD} fill={hexToRgba(backgroundColor, 0.72)} stroke={hexToRgba(secondaryColor, 0.55)} strokeWidth={sw * 0.85} />
                {/* Connector bridges */}
                <line x1={14 + wingW - 4} y1={h * 0.44} x2={cx - halfCore - 30} y2={h * 0.44} stroke={primaryColor} strokeWidth={sw} />
                <line x1={w - 14 - wingW + 4} y1={h * 0.44} x2={cx + halfCore + 30} y2={h * 0.44} stroke={primaryColor} strokeWidth={sw} />
              </>
            )}

            {/* Central Prism Citadel */}
            <path d={coreD} fill={hexToRgba(backgroundColor, 0.9)} />
            <path d={coreD} fill={`url(#pr-core-${uid})`} stroke={primaryColor} strokeWidth={sw * 1.1} />

            {animated && (
              <path
                d={coreD}
                pathLength={1000}
                fill="none"
                stroke={primaryColor}
                strokeWidth={sw * 1.6}
                strokeDasharray="130 370"
                style={{
                  filter: glow,
                  animation: `dv-dash-flow ${dur(4.4, animationSpeed)} linear infinite`,
                }}
              />
            )}

            {/* Prism facet inner accents */}
            <polyline
              points={`${cx - halfCore - 18},${h * 0.44} ${cx - halfCore + 6},${h - 10} ${cx + halfCore - 6},${h - 10} ${cx + halfCore + 18},${h * 0.44}`}
              fill="none"
              stroke={hexToRgba(primaryColor, 0.4)}
              strokeWidth={1}
            />
          </svg>
        );
      }

      case 'minimal-rail': {
        const stepHalf = Math.min(Math.max(150, w * 0.2), w * 0.34);
        const railD = `M 0,${h - 10} L ${cx - stepHalf - 16},${h - 10} L ${cx - stepHalf},${h - 2} L ${cx + stepHalf},${h - 2} L ${cx + stepHalf + 16},${h - 10} L ${w},${h - 10}`;
        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id={`min-bg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={backgroundColor} stopOpacity="0.86" />
                <stop offset="100%" stopColor={backgroundColor} stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id={`min-line-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.15" />
                <stop offset="50%" stopColor={primaryColor} stopOpacity="0.9" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.15" />
              </linearGradient>
            </defs>

            <rect x={0} y={0} width={w} height={h - 10} fill={`url(#min-bg-${uid})`} />
            <polygon
              points={`${cx - stepHalf - 16},${h - 10} ${cx - stepHalf},${h - 2} ${cx + stepHalf},${h - 2} ${cx + stepHalf + 16},${h - 10}`}
              fill={hexToRgba(primaryColor, 0.12)}
            />
            <path d={railD} fill="none" stroke={`url(#min-line-${uid})`} strokeWidth={sw} />

            {animated && (
              <path
                d={railD}
                pathLength={1000}
                fill="none"
                stroke={primaryColor}
                strokeWidth={sw * 1.4}
                strokeDasharray="120 880"
                style={{
                  filter: glow,
                  animation: `dv-dash-flow ${dur(3.6, animationSpeed)} linear infinite`,
                }}
              />
            )}

            {/* Subtle minimal side registration corners */}
            <polyline points={`2,14 2,2 14,2`} fill="none" stroke={primaryColor} strokeWidth={sw} />
            <polyline points={`${w - 14},2 ${w - 2},2 ${w - 2},14`} fill="none" stroke={primaryColor} strokeWidth={sw} />
          </svg>
        );
      }

      case 'cyber-bridge':
      default: {
        const topDeckH = 12;
        const visorHalf = Math.min(Math.max(155, w * 0.21), w * 0.35);
        const visorD = `
          M 8,${topDeckH}
          L ${w - 8},${topDeckH}
          L ${w - 2},${topDeckH + 8}
          L ${w - 2},${h - 18}
          L ${w - 14},${h - 10}
          L ${cx + visorHalf + 22},${h - 10}
          L ${cx + visorHalf},${h - 2}
          L ${cx - visorHalf},${h - 2}
          L ${cx - visorHalf - 22},${h - 10}
          L 14,${h - 10}
          L 2,${h - 18}
          L 2,${topDeckH + 8}
          Z
        `;
        return (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`}>
            {/* Upper narrow coordinate deck */}
            <rect x={0} y={0} width={w} height={topDeckH} fill={hexToRgba(primaryColor, 0.08)} />
            <line x1={0} y1={topDeckH} x2={w} y2={topDeckH} stroke={hexToRgba(primaryColor, 0.32)} strokeWidth={0.8} />

            {/* Lower bridge visor */}
            <path d={visorD} fill={hexToRgba(backgroundColor, 0.86)} stroke={hexToRgba(secondaryColor, 0.65)} strokeWidth={sw} />

            {/* Highlighted central cradle */}
            <polyline
              points={`${cx - visorHalf - 22},${h - 10} ${cx - visorHalf},${h - 2} ${cx + visorHalf},${h - 2} ${cx + visorHalf + 22},${h - 10}`}
              fill="none"
              stroke={primaryColor}
              strokeWidth={sw * 1.5}
              style={{ filter: glow }}
            />

            {/* Animated equalizer dashes flanking title */}
            {Array.from({ length: 5 }, (_, i) => {
              const barH = 8 + ((i * 5) % 12);
              const xL = cx - visorHalf - 16 - i * 8;
              const xR = cx + visorHalf + 12 + i * 8;
              const yBase = h * 0.56;
              return (
                <g key={i}>
                  <rect
                    x={xL}
                    y={yBase - barH}
                    width={4}
                    height={barH}
                    rx={1}
                    fill={i % 2 === 0 ? primaryColor : secondaryColor}
                    className={animated ? 'dv-anim-eq' : ''}
                    style={{
                      ['--dv-dur' as string]: dur(1.2 + i * 0.15, animationSpeed),
                      animationDelay: `${i * 0.12}s`,
                    }}
                  />
                  <rect
                    x={xR}
                    y={yBase - barH}
                    width={4}
                    height={barH}
                    rx={1}
                    fill={i % 2 === 0 ? primaryColor : secondaryColor}
                    className={animated ? 'dv-anim-eq' : ''}
                    style={{
                      ['--dv-dur' as string]: dur(1.2 + i * 0.15, animationSpeed),
                      animationDelay: `${i * 0.12}s`,
                    }}
                  />
                </g>
              );
            })}

            {/* Anchor corner pins */}
            <circle cx={12} cy={topDeckH + 10} r={2.2} fill={primaryColor} />
            <circle cx={w - 12} cy={topDeckH + 10} r={2.2} fill={primaryColor} />
          </svg>
        );
      }
    }
  };

  return (
    <header
      ref={ref}
      onClick={onClick}
      className={`relative w-full select-none overflow-hidden ${className}`}
      style={{ height: `${h}px` }}
    >
      {renderSvg()}

      <div className="relative z-10 grid h-full w-full items-center"
        style={{
          gridTemplateRows: compactSlots ? 'minmax(0, 1fr) 20px' : undefined,
          gridTemplateColumns: compactSlots ? 'minmax(0, 1fr) minmax(0, 1fr)' : offset
            ? `${titleWidth}px minmax(0, 1fr) auto`
            : `minmax(0, 1fr) ${titleWidth}px minmax(0, 1fr)`,
          paddingTop: variant === 'cyber-bridge' ? 10 : 0,
          paddingBottom: !compactSlots && (advanced || variant === 'facet-wing' || offset) ? h * .13 : 0,
        }}>
        <div className="row-start-1 flex min-w-0 items-center gap-3 overflow-hidden"
          style={{
            gridRow: compactSlots ? 2 : 1, gridColumn: offset && !compactSlots ? 2 : 1,
            paddingInline: compactSlots ? 8 : 16, transform: compactSlots ? undefined : `translateY(${sideLift}px)`,
            textShadow: sideText ? `0 1px 3px ${sideText}, 0 0 7px ${backgroundColor}` : undefined,
          }}>
          {leftSlot ?? (showLeftInfo && (
            <>
              {showStatus && statusText && (
                <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[9px] font-semibold tracking-[.12em] uppercase" style={{ color: primaryColor }}>
                  <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${animated ? 'dv-anim-pulse' : ''}`}
                    style={{ background: primaryColor, filter: glow, ['--dv-dur' as string]: dur(2, animationSpeed) }} />
                  <span className="truncate">{statusText}</span>
                </span>
              )}
              {leftText && (
                <span title={leftText} className="truncate font-mono text-[10px] tracking-wide text-slate-300">{leftText}</span>
              )}
            </>
          ))}
        </div>

        <div className={`row-start-1 flex min-w-0 flex-col justify-center ${offset ? 'items-start text-left' : 'items-center text-center'}`}
          style={{ gridColumn: compactSlots ? '1 / -1' : offset ? 1 : 2, paddingInline: advanced ? textInset : compact ? 8 : 18 }}>
          <h1 title={title} className="max-w-full truncate font-display font-bold tracking-[.1em]"
            style={{
              fontSize: titleFontSize,
              lineHeight: 1.2,
              backgroundImage: `linear-gradient(180deg, #fff 26%, ${hexToRgba(primaryColor, .96)} 130%)`,
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              filter: glowIntensity > 0 ? `drop-shadow(0 0 9px ${hexToRgba(primaryColor, .3 * glowIntensity / 100)})` : 'none',
            }}>
            {title}
          </h1>
          {subtitle && <p title={subtitle} className="mt-1 max-w-full truncate font-mono font-medium tracking-[.18em] uppercase"
            style={{ color: hexToRgba(primaryColor, .83), fontSize: compact ? 8 : 9.5 }}>{subtitle}</p>}
        </div>

        <div className="col-start-3 row-start-1 flex min-w-0 items-center justify-end gap-3 overflow-hidden"
          style={{
            gridRow: compactSlots ? 2 : 1, gridColumn: compactSlots ? 2 : 3,
            paddingInline: compactSlots ? 8 : showRightInfo ? 16 : 0,
            transform: compactSlots ? undefined : `translateY(${sideLift}px)`,
            textShadow: sideText ? `0 1px 3px ${sideText}, 0 0 7px ${backgroundColor}` : undefined,
          }}>
          {rightSlot ?? (showRightInfo && (
            <>
              {rightText && (
                <span title={rightText} className="truncate font-mono text-[10px] tracking-wide text-slate-300">{rightText}</span>
              )}
              {showTime && (
                <div className="flex shrink-0 flex-col items-end font-mono leading-tight tabular-nums">
                  <span className="text-[13px] font-semibold tracking-[.1em]" style={{ color: primaryColor }}>{timeStr}</span>
                  <span className="text-[9px] tracking-[.1em] text-slate-400">{dateStr}</span>
                </div>
              )}
            </>
          ))}
        </div>
      </div>
    </header>
  );
};
