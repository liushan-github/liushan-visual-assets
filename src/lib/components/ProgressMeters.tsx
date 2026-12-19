import type { CSSProperties } from 'react';
import type { LoadingConfig } from '../types';
import { dur, getGlowFilter } from '../utils/color';

type RingVariant = 'segmented-ring' | 'comet-ring' | 'dot-orbit';
type RailVariant = 'segment-rail' | 'stripe-rail';

interface MeterProps {
  config: LoadingConfig;
  value: number;
  id: string;
}

function pointOnRing(fraction: number, radius: number) {
  const angle = (fraction * 2 - 0.5) * Math.PI;
  return { x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
}

export function RingMeter({
  variant, config, value, id, indeterminate,
}: MeterProps & { variant: RingVariant; indeterminate: boolean }) {
  const { primaryColor, secondaryColor, strokeWidth, animated, glowIntensity, size, showProgress } = config;
  const dots = variant === 'dot-orbit';
  const segmented = variant === 'segmented-ring';
  const radius = dots ? 39 : 38;
  const thickness = segmented ? 7 + 1.6 * strokeWidth : 4 + 1.3 * strokeWidth;
  const endpoint = pointOnRing(value / 100, radius);
  const gradient = `url(#dv-meter-color-${id})`;
  const mask = `url(#dv-meter-reveal-${id})`;
  const glow = getGlowFilter(primaryColor, glowIntensity * 0.65);

  const ring = (color: string, rotating = false) => {
    if (dots) {
      return (
        <g className={rotating && animated ? 'dv-meter-orbit' : undefined}>
          {Array.from({ length: 16 }, (_, i) => {
            const point = pointOnRing((i + 0.5) / 16, radius);
            return <circle key={i} cx={point.x} cy={point.y} r={2.2 + strokeWidth * 0.7}
              fill={color} opacity={rotating ? 0.1 + 0.9 * ((i + 1) / 16) ** 2 : 1} />;
          })}
        </g>
      );
    }
    return (
      <circle cx="50" cy="50" r={radius} fill="none" stroke={color} strokeWidth={thickness}
        pathLength="100" strokeDasharray={segmented ? '2.28 0.845' : undefined}
        transform="rotate(-90 50 50)" />
    );
  };

  return (
    <svg className="dv-meter-ring" width={size} height={size} viewBox="0 0 100 100"
      aria-hidden="true" focusable="false"
      style={{ '--dv-meter-duration': dur(1.8, config.animationSpeed) } as CSSProperties}>
      <defs>
        <linearGradient id={`dv-meter-color-${id}`} gradientUnits="userSpaceOnUse" x1="12" y1="78" x2="78" y2="12">
          <stop stopColor={secondaryColor} />
          <stop offset=".82" stopColor={primaryColor} />
          <stop offset="1" stopColor={primaryColor} />
        </linearGradient>
        <mask id={`dv-meter-reveal-${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          {value > 0 && <circle cx="50" cy="50" r={radius} fill="none" stroke="white"
            strokeWidth={thickness + 8} pathLength="100" strokeDasharray={`${value} 100`} transform="rotate(-90 50 50)" />}
        </mask>
      </defs>
      {segmented && (
        <g fill="none" stroke={primaryColor}>
          <circle cx="50" cy="50" r="29" strokeOpacity=".22" strokeWidth=".65" />
          {Array.from({ length: 8 }, (_, i) => <path key={i} d="M50 3v2.4" strokeOpacity={i % 2 ? '.28' : '.75'}
            transform={`rotate(${i * 45} 50 50)`} />)}
        </g>
      )}
      {variant === 'comet-ring' && <circle cx="50" cy="50" r="45" fill="none" stroke={primaryColor} strokeOpacity=".2" strokeWidth=".7" />}
      {!indeterminate && <g opacity=".16">{ring(primaryColor)}</g>}
      <g style={{ filter: glow }} mask={indeterminate ? undefined : mask}>{ring(gradient, indeterminate)}</g>
      {variant !== 'comet-ring' && !indeterminate && value > 0 && (
        <path d="M50 19v2" transform={`rotate(${value * 3.6} 50 50)`}
          stroke={primaryColor} strokeWidth="1.4" strokeLinecap="round"
          className={animated ? 'dv-meter-beacon' : undefined} />
      )}
      {variant === 'comet-ring' && value > 0 && (
        <g>
          <circle cx={endpoint.x} cy={endpoint.y} r={thickness / 2 + 1.2} fill={primaryColor}
            className={animated ? 'dv-meter-beacon' : undefined} opacity=".4" />
          <circle cx={endpoint.x} cy={endpoint.y} r={thickness / 2} fill={primaryColor} />
          <circle cx={endpoint.x} cy={endpoint.y} r={thickness * 0.24} fill="#f0ffff" />
        </g>
      )}
      {showProgress && !indeterminate && (
        <text x="50" y="51" textAnchor="middle" dominantBaseline="central" fill="#effaff"
          className="dv-meter-number" fontSize="20" fontWeight="650">
          {value}<tspan dx="1" fill={primaryColor} fontSize="10">%</tspan>
        </text>
      )}
    </svg>
  );
}

export function RailMeter({ variant, config, value, id }: MeterProps & { variant: RailVariant }) {
  const { primaryColor, secondaryColor, size, strokeWidth, glowIntensity, animated, showProgress } = config;
  const segmented = variant === 'segment-rail';
  const trackX = 7;
  const trackWidth = 306;
  const end = trackX + trackWidth * value / 100;

  return (
    <div className="dv-meter-rail" aria-hidden="true"
      style={{ width: size * 3.6, '--dv-meter-duration': dur(2.4, config.animationSpeed) } as CSSProperties}>
      {showProgress && (
        <div className="dv-meter-scale">
          <span className="dv-meter-number"
            style={{ left: `clamp(1.25em, ${100 * end / 320}%, calc(100% - 1.25em))` }}>
            {value}<small style={{ color: primaryColor }}>%</small>
          </span>
        </div>
      )}
      <svg width="100%" height="18" viewBox="0 0 320 18" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id={`dv-rail-color-${id}`} x1="0" x2="1" y1="0" y2="0" gradientUnits="objectBoundingBox">
            <stop stopColor={secondaryColor} /><stop offset="1" stopColor={primaryColor} />
          </linearGradient>
          <pattern id={`dv-rail-cells-${id}`} x={trackX} width={segmented ? 8.5 : 8} height="18"
            patternUnits="userSpaceOnUse" patternTransform={segmented ? undefined : 'skewX(-30)'}>
            <rect width={segmented ? 6 : 4.8} height="18" fill="white" />
          </pattern>
          <mask id={`dv-rail-mask-${id}`} maskUnits="userSpaceOnUse" x={trackX} y="0" width={trackWidth} height="18">
            <rect x={trackX} y="5.5" width={trackWidth} height="7" rx={segmented ? 0 : 3.5}
              fill={`url(#dv-rail-cells-${id})`} />
          </mask>
        </defs>
        {segmented
          ? <path d="M6 2H314L319 9L314 16H6L1 9Z" fill={secondaryColor} fillOpacity=".06"
              stroke={secondaryColor} strokeOpacity=".55" strokeWidth={strokeWidth * 0.6} />
          : <rect x="1.5" y="2" width="317" height="14" rx="7" fill={secondaryColor} fillOpacity=".07"
              stroke={primaryColor} strokeOpacity=".46" strokeWidth={strokeWidth * 0.6} />}
        <g mask={`url(#dv-rail-mask-${id})`}>
          <rect x={trackX} y="4" width={trackWidth} height="10" fill={primaryColor} opacity=".15" />
          <rect x={trackX} y="4" width={end - trackX} height="10" fill={`url(#dv-rail-color-${id})`} />
        </g>
        {value > 0 && (
          <line x1={end} y1="5.6" x2={end} y2="12.4" stroke="#e6ffff" strokeWidth="1.2"
            style={{ filter: getGlowFilter(primaryColor, glowIntensity) }}
            className={animated ? 'dv-meter-beacon' : undefined} />
        )}
      </svg>
    </div>
  );
}
