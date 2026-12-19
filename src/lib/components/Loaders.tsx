import React, { useId } from 'react';
import { LoadingConfig, LoadingVariant } from '../types';
import { resolveThemedConfig, useDvTheme } from '../DvThemeProvider';
import { dur, getGlowFilter, hexToRgba } from '../utils/color';
import { RailMeter, RingMeter } from './ProgressMeters';
import { getMotionStyle } from '../motionStyles';
import { MotionArtwork } from './ReferenceMotion';
import './loaders.css';

export const DEFAULT_LOADING_CONFIG: LoadingConfig = {
  primaryColor: '#00F0FF',
  secondaryColor: '#3B82F6',
  animated: true,
  animationSpeed: 1,
  glowIntensity: 65,
  size: 88,
  text: 'TELEMETRY SYNCING',
  showText: true,
  strokeWidth: 2,
  progress: 78,
  showProgress: false,
};

export interface DvLoadingProps {
  variant?: LoadingVariant;
  config?: Partial<LoadingConfig>;
  className?: string;
}

export const DvLoading: React.FC<DvLoadingProps> = ({
  variant = 'orbital',
  config,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const theme = useDvTheme();
  const referenceStyle = getMotionStyle(variant);
  if (referenceStyle) {
    const artwork = <MotionArtwork entry={referenceStyle} config={config} ariaLabel={config?.text || referenceStyle.name} className={className}/>;
    return config?.showText && config.text
      ? <div className="dv-loader inline-flex max-w-full flex-col items-center gap-2">{artwork}<span className="text-xs" style={{ color: config.primaryColor ?? theme?.primaryColor }}>{config.text}</span></div>
      : artwork;
  }
  const cfg = resolveThemedConfig(DEFAULT_LOADING_CONFIG, config, theme);
  const {
    primaryColor,
    secondaryColor,
    animated,
    animationSpeed,
    glowIntensity,
    size,
    text,
    showText,
    strokeWidth,
    showProgress,
  } = cfg;

  const progress = typeof cfg.progress === 'number' && Number.isFinite(cfg.progress)
    ? Math.round(Math.min(100, Math.max(0, cfg.progress)) * 10) / 10
    : DEFAULT_LOADING_CONFIG.progress ?? 78;
  const ringMeter = variant === 'segmented-ring' || variant === 'comet-ring' || variant === 'dot-orbit';
  const railMeter = variant === 'segment-rail' || variant === 'stripe-rail';
  const indeterminateDots = variant === 'dot-orbit' && config?.progress == null && !showProgress;
  const hasValue = (showProgress || ringMeter || railMeter) && !indeterminateDots;
  const needsReadout = showProgress && !ringMeter && !railMeter && variant !== 'orbital' && variant !== 'core-reactor';
  const glow = getGlowFilter(primaryColor, glowIntensity);

  const renderSvg = () => {
    switch (variant) {
      case 'segmented-ring':
      case 'comet-ring':
      case 'dot-orbit':
        return <RingMeter variant={variant} config={cfg} value={progress} id={uid} indeterminate={indeterminateDots} />;
      case 'segment-rail':
      case 'stripe-rail':
        return <RailMeter variant={variant} config={cfg} value={progress} id={uid} />;
      case 'signal-bars':
        return <svg width={size * 1.28} height={size * .85} viewBox="0 0 128 85" style={{ filter: glow }}>
          <path d="M5 73h118" stroke={hexToRgba(primaryColor, .38)} strokeWidth="1" />
          {Array.from({length: 13}, (_, i) => {
            const barHeight = 18 + Math.round((Math.sin(i * .85) + 1) * 23);
            return <g key={i}><rect x={5 + i * 9.5} y={9} width="5" height="59" fill={hexToRgba(secondaryColor, .1)} /><rect x={5 + i * 9.5} y={68 - barHeight} width="5" height={barHeight} fill={i % 3 ? primaryColor : secondaryColor} className={animated ? 'dv-anim-eq' : ''} style={{ ['--dv-dur' as string]: dur(.8 + (i % 5) * .16, animationSpeed), animationDelay: `${i * .08}s` }} /></g>;
          })}
          <path d="M5 5h22 M101 5h22" stroke={primaryColor} strokeWidth={strokeWidth} />
        </svg>;
      case 'pulse-dots':
        return <svg width={size * 1.25} height={size * .8} viewBox="0 0 125 80" style={{ filter: glow }}>
          <path d="M10 40h105" stroke={hexToRgba(primaryColor, .2)} strokeWidth="1" strokeDasharray="3 6" />
          {Array.from({length: 7}, (_, i) => <g key={i} className={animated ? 'dv-anim-blip' : ''} style={{ ['--dv-dur' as string]: dur(1.5, animationSpeed), animationDelay: `${i * .18}s` }}><circle cx={20 + i * 14} cy="40" r={i === 3 ? 7 : 4.5} fill={hexToRgba(i % 2 ? secondaryColor : primaryColor, .25)} stroke={i % 2 ? secondaryColor : primaryColor} strokeWidth={strokeWidth} /><circle cx={20 + i * 14} cy="40" r="1.5" fill="#fff" /></g>)}
          <path d="M8 18v-8h18 M117 62v8H99" fill="none" stroke={primaryColor} strokeWidth={strokeWidth} />
        </svg>;
      case 'orbital':
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            style={{ filter: glow }}
            className="overflow-visible"
          >
            <defs>
              <linearGradient id={`orb-g-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={primaryColor} />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.2" />
              </linearGradient>
            </defs>

            {/* Calibrated outer dashed ring */}
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke={hexToRgba(primaryColor, 0.25)}
              strokeWidth={strokeWidth * 0.65}
              strokeDasharray="3 5"
              className={animated ? 'dv-anim-spin-cw' : ''}
              style={{ ['--dv-dur' as string]: dur(16, animationSpeed) }}
            />

            {/* Primary dual arc rotating CW */}
            <g
              className={animated ? 'dv-anim-spin-cw' : ''}
              style={{ ['--dv-dur' as string]: dur(2.8, animationSpeed) }}
            >
              <circle
                cx="50"
                cy="50"
                r="36"
                fill="none"
                stroke={`url(#orb-g-${uid})`}
                strokeWidth={strokeWidth * 1.15}
                strokeLinecap="round"
                strokeDasharray="72 41"
              />
              <circle cx="86" cy="50" r="3.2" fill={primaryColor} />
              <circle cx="14" cy="50" r="2.2" fill={secondaryColor} />
            </g>

            {/* Secondary inner gyroscope rotating CCW */}
            <g
              className={animated ? 'dv-anim-spin-ccw' : ''}
              style={{ ['--dv-dur' as string]: dur(2.0, animationSpeed) }}
            >
              <circle
                cx="50"
                cy="50"
                r="24"
                fill="none"
                stroke={secondaryColor}
                strokeWidth={strokeWidth * 0.95}
                strokeLinecap="round"
                strokeDasharray="46 30"
              />
              <circle cx="50" cy="26" r="2.6" fill={primaryColor} />
            </g>

            {/* Central core */}
            <circle
              cx="50"
              cy="50"
              r="11"
              fill={hexToRgba(primaryColor, 0.14)}
              stroke={primaryColor}
              strokeWidth={strokeWidth * 0.6}
              className={animated ? 'dv-anim-pulse' : ''}
              style={{ ['--dv-dur' as string]: dur(1.8, animationSpeed) }}
            />
            {showProgress ? (
              <text
                x="50"
                y="53"
                textAnchor="middle"
                fill={primaryColor}
                fontSize="9"
                fontFamily="var(--font-mono)"
                fontWeight="600"
              >
                {progress}%
              </text>
            ) : (
              <circle cx="50" cy="50" r="3.5" fill={primaryColor} />
            )}
          </svg>
        );

      case 'radar':
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            style={{ filter: glow }}
            className="overflow-visible"
          >
            <defs>
              <linearGradient id={`rad-sweep-${uid}`} x1="50%" y1="0%" x2="100%" y2="50%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.65" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0" />
              </linearGradient>
              <radialGradient id={`rad-bg-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.14" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.02" />
              </radialGradient>
            </defs>

            <circle cx="50" cy="50" r="44" fill={`url(#rad-bg-${uid})`} stroke={hexToRgba(primaryColor, 0.55)} strokeWidth={strokeWidth * 0.8} />
            <circle cx="50" cy="50" r="30" fill="none" stroke={hexToRgba(primaryColor, 0.28)} strokeWidth={1} strokeDasharray="2 3" />
            <circle cx="50" cy="50" r="16" fill="none" stroke={hexToRgba(primaryColor, 0.25)} strokeWidth={1} />

            {/* Crosshairs */}
            <line x1="6" y1="50" x2="94" y2="50" stroke={hexToRgba(primaryColor, 0.22)} strokeWidth={0.8} />
            <line x1="50" y1="6" x2="50" y2="94" stroke={hexToRgba(primaryColor, 0.22)} strokeWidth={0.8} />

            {/* Rotating sweep beam */}
            <g
              className={animated ? 'dv-anim-spin-cw' : ''}
              style={{ ['--dv-dur' as string]: dur(2.4, animationSpeed) }}
            >
              <path d="M50,50 L50,6 A44,44 0 0,1 88,28 Z" fill={`url(#rad-sweep-${uid})`} />
              <line x1="50" y1="50" x2="50" y2="6" stroke={primaryColor} strokeWidth={strokeWidth * 0.9} strokeLinecap="round" />
            </g>

            {/* Animated target blips */}
            <circle
              cx="66"
              cy="32"
              r="2.8"
              fill={primaryColor}
              className={animated ? 'dv-anim-blip' : ''}
              style={{ ['--dv-dur' as string]: dur(2.4, animationSpeed), animationDelay: '0.1s' }}
            />
            <circle
              cx="31"
              cy="64"
              r="2.4"
              fill={secondaryColor}
              className={animated ? 'dv-anim-blip' : ''}
              style={{ ['--dv-dur' as string]: dur(2.4, animationSpeed), animationDelay: '1.1s' }}
            />
            <circle
              cx="69"
              cy="68"
              r="2"
              fill={primaryColor}
              className={animated ? 'dv-anim-blip' : ''}
              style={{ ['--dv-dur' as string]: dur(2.4, animationSpeed), animationDelay: '1.7s' }}
            />

            {/* Center beacon */}
            <circle cx="50" cy="50" r="3" fill={primaryColor} />
          </svg>
        );

      case 'hex-matrix': {
        const hexPoints = (cx: number, cy: number, r: number) => {
          const pts: string[] = [];
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 180) * (60 * i - 30);
            pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
          }
          return pts.join(' ');
        };
        const r = 12.5;
        const dist = 23.5;
        const cells = [
          { cx: 50, cy: 50, delay: 0 },
          ...Array.from({ length: 6 }, (_, i) => {
            const angle = (Math.PI / 180) * (60 * i);
            return {
              cx: 50 + dist * Math.cos(angle),
              cy: 50 + dist * Math.sin(angle),
              delay: (i + 1) * 0.16,
            };
          }),
        ];

        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            style={{ filter: glow }}
            className="overflow-visible"
          >
            {cells.map((cell, idx) => (
              <polygon
                key={idx}
                points={hexPoints(cell.cx, cell.cy, r)}
                fill={hexToRgba(idx === 0 ? primaryColor : secondaryColor, idx === 0 ? 0.28 : 0.16)}
                stroke={idx === 0 ? primaryColor : idx % 2 === 0 ? primaryColor : secondaryColor}
                strokeWidth={strokeWidth * 0.85}
                className={animated ? 'dv-anim-hex' : ''}
                style={{
                  ['--dv-dur' as string]: dur(1.8, animationSpeed),
                  animationDelay: `${(cell.delay / Math.max(0.2, animationSpeed)).toFixed(2)}s`,
                }}
              />
            ))}
          </svg>
        );
      }

      case 'dna-wave': {
        const cols = 8;
        return (
          <svg
            width={size * 1.35}
            height={size * 0.82}
            viewBox="0 0 136 80"
            style={{ filter: glow }}
            className="overflow-visible"
          >
            <line x1="6" y1="40" x2="130" y2="40" stroke={hexToRgba(primaryColor, 0.16)} strokeWidth="1" strokeDasharray="3 4" />
            {Array.from({ length: cols }, (_, i) => {
              const x = 14 + i * 15.5;
              const delayA = (i * 0.13) / Math.max(0.2, animationSpeed);
              const delayB = delayA + 0.65 / Math.max(0.2, animationSpeed);
              const duration = dur(1.3, animationSpeed);
              return (
                <g key={i}>
                  <line
                    x1={x}
                    y1="26"
                    x2={x}
                    y2="54"
                    stroke={hexToRgba(primaryColor, 0.22)}
                    strokeWidth={strokeWidth * 0.55}
                  />
                  <circle
                    cx={x}
                    cy="40"
                    r="4.2"
                    fill={primaryColor}
                    style={
                      animated
                        ? {
                            animation: `dv-wave-node ${duration} ease-in-out ${delayA.toFixed(2)}s infinite`,
                          }
                        : { transform: `translateY(${Math.sin(i) * 10}px)` }
                    }
                  />
                  <circle
                    cx={x}
                    cy="40"
                    r="3.2"
                    fill={secondaryColor}
                    style={
                      animated
                        ? {
                            animation: `dv-wave-node ${duration} ease-in-out ${delayB.toFixed(2)}s infinite`,
                          }
                        : { transform: `translateY(${-Math.sin(i) * 10}px)` }
                    }
                  />
                </g>
              );
            })}
          </svg>
        );
      }

      case 'core-reactor': {
        const segments = 12;
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            style={{ filter: glow }}
            className="overflow-visible"
          >
            {/* Outer static hairline */}
            <circle cx="50" cy="50" r="46" fill="none" stroke={hexToRgba(primaryColor, 0.18)} strokeWidth="1" />

            {/* 12 Arc Reactor blocks */}
            <g
              className={animated ? 'dv-anim-spin-cw' : ''}
              style={{ ['--dv-dur' as string]: dur(9, animationSpeed) }}
            >
              {Array.from({ length: segments }, (_, i) => {
                const angle = (i * 360) / segments;
                return (
                  <rect
                    key={i}
                    x="47.2"
                    y="7"
                    width="5.6"
                    height="10"
                    rx="1"
                    fill={i % 3 === 0 ? primaryColor : secondaryColor}
                    opacity={animated ? undefined : 0.4 + (i / segments) * 0.6}
                    transform={`rotate(${angle} 50 50)`}
                    className={animated ? 'dv-anim-pulse' : ''}
                    style={{
                      ['--dv-dur' as string]: dur(1.5, animationSpeed),
                      animationDelay: `${((i * 0.12) / Math.max(0.2, animationSpeed)).toFixed(2)}s`,
                    }}
                  />
                );
              })}
            </g>

            {/* Counter-rotating lock ring */}
            <g
              className={animated ? 'dv-anim-spin-ccw' : ''}
              style={{ ['--dv-dur' as string]: dur(3.2, animationSpeed) }}
            >
              <circle
                cx="50"
                cy="50"
                r="26"
                fill="none"
                stroke={primaryColor}
                strokeWidth={strokeWidth * 1.1}
                strokeDasharray="24 17"
              />
            </g>

            {/* Center readout */}
            <circle
              cx="50"
              cy="50"
              r="18"
              fill={hexToRgba(primaryColor, 0.08)}
              stroke={hexToRgba(secondaryColor, 0.55)}
              strokeWidth="1"
            />
            <text
              x="50"
              y="53.5"
              textAnchor="middle"
              fill={primaryColor}
              fontSize="11"
              fontFamily="var(--font-mono)"
              fontWeight="700"
            >
              {showProgress ? `${progress}%` : 'SYNC'}
            </text>
          </svg>
        );
      }

      case 'quantum-cube':
      default:
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            style={{ filter: glow }}
            className="overflow-visible"
          >
            <defs>
              <linearGradient id={`cube-scan-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={primaryColor} stopOpacity="0.1" />
                <stop offset="50%" stopColor={primaryColor} stopOpacity="0.95" />
                <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.1" />
              </linearGradient>
            </defs>

            {/* Outer isometric cube */}
            <polygon
              points="50,10 86,30 86,70 50,90 14,70 14,30"
              fill={hexToRgba(secondaryColor, 0.08)}
              stroke={hexToRgba(primaryColor, 0.6)}
              strokeWidth={strokeWidth * 0.85}
            />
            <polyline
              points="14,30 50,50 86,30"
              fill="none"
              stroke={hexToRgba(primaryColor, 0.75)}
              strokeWidth={strokeWidth * 0.75}
            />
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="90"
              stroke={hexToRgba(primaryColor, 0.75)}
              strokeWidth={strokeWidth * 0.75}
            />
            {/* Back dashed edges */}
            <line x1="50" y1="10" x2="50" y2="50" stroke={hexToRgba(secondaryColor, 0.35)} strokeWidth="1" strokeDasharray="3 3" />
            <line x1="14" y1="70" x2="50" y2="50" stroke={hexToRgba(secondaryColor, 0.3)} strokeWidth="1" strokeDasharray="3 3" />
            <line x1="86" y1="70" x2="50" y2="50" stroke={hexToRgba(secondaryColor, 0.3)} strokeWidth="1" strokeDasharray="3 3" />

            {/* Inner pulsing quantum core */}
            <polygon
              points="50,28 68,38 68,62 50,72 32,62 32,38"
              fill={hexToRgba(primaryColor, 0.16)}
              stroke={secondaryColor}
              strokeWidth={strokeWidth * 0.7}
              className={animated ? 'dv-anim-pulse' : ''}
              style={{ ['--dv-dur' as string]: dur(1.8, animationSpeed) }}
            />

            {/* Laser scan plane */}
            <g
              style={
                animated
                  ? { animation: `dv-cube-scan ${dur(2.2, animationSpeed)} ease-in-out infinite` }
                  : undefined
              }
            >
              <polygon
                points="50,39 84,50 50,61 16,50"
                fill={hexToRgba(primaryColor, 0.22)}
                stroke={`url(#cube-scan-${uid})`}
                strokeWidth={strokeWidth * 0.9}
              />
            </g>

            {/* Glowing vertices */}
            {[
              [50, 10],
              [86, 30],
              [86, 70],
              [50, 90],
              [14, 70],
              [14, 30],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="2.3" fill={idx % 2 === 0 ? primaryColor : secondaryColor} />
            ))}
          </svg>
        );
    }
  };

  return (
    <div role="progressbar" aria-label={text || '加载进度'} aria-valuemin={hasValue ? 0 : undefined}
      aria-valuemax={hasValue ? 100 : undefined} aria-valuenow={hasValue ? progress : undefined}
      className={`dv-loader inline-flex flex-col items-center justify-center gap-2.5 select-none ${className}`}>
      {renderSvg()}
      {needsReadout && <span className="dv-meter-number text-xs" style={{ color: primaryColor }}>{progress}%</span>}
      {showText && text && (
        <div className="flex max-w-full items-center justify-center gap-2">
          <span
            className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${animated ? 'dv-anim-pulse' : ''}`}
            style={{
              backgroundColor: primaryColor,
              boxShadow: `0 0 8px ${primaryColor}`,
              ['--dv-dur' as string]: dur(1.4, animationSpeed),
            }}
          />
          <span
            className="min-w-0 break-words text-center font-mono text-[11px] font-medium tracking-[0.2em] uppercase"
            style={{ color: hexToRgba(primaryColor, 0.92) }}
          >
            {text}
          </span>
        </div>
      )}
    </div>
  );
};
