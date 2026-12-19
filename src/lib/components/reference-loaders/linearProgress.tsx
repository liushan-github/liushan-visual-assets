import type { CSSProperties } from 'react';
import type { MotionDrawingProps, MotionSpec } from './types';
import './linearProgress.css';

export const linearProgressStyles = [
  {
    id: 'linear-progress-capsule',
    name: '青色渐变胶囊',
    row: 5,
    column: 1,
    primaryColor: '#63D1D9',
    secondaryColor: '#238F9C',
    progress: 75,
    description: '圆角细框内填充连续的青色渐变，百分比固定在轨道正上方。',
  },
  {
    id: 'linear-progress-tick-flare',
    name: '短刻度星点',
    row: 5,
    column: 2,
    primaryColor: '#A8DFE3',
    secondaryColor: '#427F80',
    progress: 65,
    description: '竖向短刻度在细框内逐格点亮，星点和百分比跟随进度。',
  },
  {
    id: 'linear-progress-cut-cells',
    name: '切角分仓',
    row: 6,
    column: 1,
    primaryColor: '#397FB6',
    secondaryColor: '#244C75',
    progress: 9,
    description: '两端切角的细框内排列 55 个方格，顶部保留 LOADING 字样。',
  },
  {
    id: 'linear-progress-diagonal',
    name: '冰蓝斜纹',
    row: 6,
    column: 2,
    primaryColor: '#A9E2EE',
    secondaryColor: '#26616F',
    progress: 52,
    description: '浅蓝斜纹在圆角填充区内移动，数值对齐当前进度端点。',
  },
  {
    id: 'linear-progress-amber-filament',
    name: '琥珀细丝',
    row: 7,
    column: 1,
    primaryColor: '#E6AB73',
    secondaryColor: '#337E77',
    progress: 38,
    description: '青色发丝边框内是一条暖色渐变细线，末端带四向光芒。',
  },
  {
    id: 'linear-progress-light-beam',
    name: '流星光束',
    row: 7,
    column: 2,
    primaryColor: '#C8F2F5',
    secondaryColor: '#40868D',
    progress: 78,
    description: '无框光束从暗到亮汇入白色星核，星核前方留有渐隐余光。',
  },
] as const satisfies readonly MotionSpec[];

const centerY = 36;
const softWhite = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, white)`;
const shade = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, black)`;

function Star({ x, uid, radius = 1 }: { x: number; uid: string; radius?: number }) {
  return (
    <g transform={`translate(${x} ${centerY}) scale(${radius})`}>
      <g className="dv-linear-star">
        <ellipse rx="15" ry="4.5" fill={`url(#${uid}-halo)`} />
        <path
          d="M-11 0Q-1.2-.45 0-2.5Q1.2-.45 11 0Q1.2.45 0 2.5Q-1.2.45-11 0Z"
          fill="#fff"
          opacity=".75"
        />
        <path
          d="M0-8Q.3-2.6 1.4-1.1Q2.2-.35 5 0Q2.2.35 1.4 1.1Q.3 2.6 0 8Q-.3 2.6-1.4 1.1Q-2.2.35-5 0Q-2.2-.35-1.4-1.1Q-.3-2.6 0-8Z"
          fill="#fff"
        />
        <circle r="1.95" fill="#fff" />
      </g>
    </g>
  );
}

function Percentage({ x, value, color }: { x: number; value: number; color: string }) {
  return (
    <text
      x={Math.min(580, Math.max(20, x))}
      y="18"
      className="dv-linear-label"
      fill={softWhite(color, 57)}
      textAnchor="middle"
    >
      {Number(value.toFixed(1))}%
    </text>
  );
}

export function LinearProgressDrawing({
  variant,
  primaryColor,
  secondaryColor,
  progress,
  animated,
  animationSpeed,
  uid,
}: MotionDrawingProps) {
  const capsule = variant === 'linear-progress-capsule';
  const ticks = variant === 'linear-progress-tick-flare';
  const cells = variant === 'linear-progress-cut-cells';
  const diagonal = variant === 'linear-progress-diagonal';
  const filament = variant === 'linear-progress-amber-filament';
  const beam = variant === 'linear-progress-light-beam';
  const start = beam ? 9 : cells ? 23 : 16;
  const span = 600 - 2 * start;
  const width = (span * progress) / 100;
  const head = start + width;
  const cellPitch = span / 55;
  const effects = {
    '--dv-linear-cycle': `${2.2 / animationSpeed}s`,
    '--dv-linear-twinkle': `${1.7 / animationSpeed}s`,
    '--dv-linear-play': animated ? 'running' : 'paused',
  } as CSSProperties;
  const outlineOpacity = capsule ? 0.64 : filament ? 0.64 : 0.88;
  const paint = (name: string) => `url(#${uid}-${name})`;

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 600 52"
      aria-hidden="true"
      focusable="false"
      className="dv-reference-linear"
      style={effects}
    >
      <defs>
        <linearGradient id={`${uid}-fill`}>
          <stop
            stopColor={
              filament ? shade(primaryColor, 38) : ticks ? softWhite(secondaryColor, 71) : secondaryColor
            }
          />
          <stop
            offset=".72"
            stopColor={filament ? shade(primaryColor, 81) : primaryColor}
            stopOpacity={filament ? 1 : 0.84}
          />
          <stop offset="1" stopColor={primaryColor} />
        </linearGradient>
        <linearGradient id={`${uid}-gloss`}>
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset=".62" stopColor={softWhite(primaryColor, 36)} stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {(ticks || cells) && (
          <>
            <pattern
              id={`${uid}-slots`}
              patternUnits="userSpaceOnUse"
              x={start}
              width={ticks ? span / 70 : cellPitch}
              height="52"
            >
              <rect
                y={ticks ? 31.4 : 31.2}
                width={ticks ? 1.65 : cellPitch - 2.2}
                height={ticks ? 9.2 : 9.6}
                rx={ticks ? 0.65 : 0.2}
                fill="#fff"
              />
            </pattern>
            <mask
              id={`${uid}-mask`}
              maskUnits="userSpaceOnUse"
              x={start}
              y="29"
              width={span}
              height="14"
            >
              <rect x={start} y="29" width={span} height="14" fill={paint('slots')} />
            </mask>
          </>
        )}
        {diagonal && (
          <pattern
            id={`${uid}-hatch`}
            patternUnits="userSpaceOnUse"
            width="11"
            height="52"
            patternTransform="skewX(-28)"
          >
            <rect width="6.3" height="52" fill={primaryColor} />
            <rect x="6.3" width=".9" height="52" fill={softWhite(primaryColor, 68)} opacity=".53" />
          </pattern>
        )}
        {(diagonal || capsule) && (
          <clipPath id={`${uid}-clip`}>
            <rect
              x={start}
              y={diagonal ? 30.6 : 32.0}
              width={width}
              height={diagonal ? 10.8 : 8}
              rx={diagonal ? 5.4 : 4}
            />
          </clipPath>
        )}
        {(ticks || filament || beam) && (
          <radialGradient id={`${uid}-halo`}>
            <stop stopColor="#fff" stopOpacity=".95" />
            <stop offset=".19" stopColor={softWhite(primaryColor, 45)} stopOpacity=".68" />
            <stop offset=".52" stopColor={primaryColor} stopOpacity=".20" />
            <stop offset="1" stopColor={primaryColor} stopOpacity="0" />
          </radialGradient>
        )}
        {beam && (
          <>
            <linearGradient id={`${uid}-trail`}>
              <stop stopColor={secondaryColor} stopOpacity="0" />
              <stop offset=".39" stopColor={secondaryColor} stopOpacity=".33" />
              <stop offset=".67" stopColor={secondaryColor} stopOpacity=".62" />
              <stop offset=".93" stopColor={primaryColor} stopOpacity=".9" />
              <stop offset="1" stopColor={softWhite(primaryColor, 28)} />
            </linearGradient>
            <linearGradient id={`${uid}-overshoot`}>
              <stop stopColor={softWhite(primaryColor, 38)} />
              <stop offset=".32" stopColor={primaryColor} stopOpacity=".72" />
              <stop offset=".72" stopColor={secondaryColor} stopOpacity=".47" />
              <stop offset="1" stopColor={secondaryColor} stopOpacity="0" />
            </linearGradient>
          </>
        )}
      </defs>
      <g transform={beam ? 'translate(0 -8.5)' : 'translate(0 -2)'}>
        {!beam &&
          (cells ? (
            <path
              d="M19 27.75H581L588.3 36 581 44.25H19L11.7 36Z"
              fill="none"
              stroke={primaryColor}
              strokeOpacity=".65"
              strokeWidth="1.35"
            />
          ) : (
            <rect
              x="11.7"
              y={filament ? 30.4 : ticks || diagonal ? 27.9 : 28.7}
              width="576.6"
              height={filament ? 11.2 : ticks || diagonal ? 16.2 : 14.6}
              rx={ticks ? 3.2 : filament ? 5.6 : 8}
              fill="none"
              stroke={secondaryColor}
              strokeOpacity={outlineOpacity}
              strokeWidth="1.35"
            />
          ))}

        {capsule && width > 0 && (
          <g clipPath={paint('clip')}>
            <rect x={start} y="32" width={width} height="8" fill={paint('fill')} />
            <rect
              className="dv-linear-sheen"
              x="-140"
              y="32"
              width="118"
              height="8"
              fill={paint('gloss')}
            />
          </g>
        )}

        {(ticks || cells) && (
          <g mask={paint('mask')}>
            <rect
              x={start}
              y="29"
              width={span}
              height="14"
              fill={primaryColor}
              opacity={ticks ? 0.1 : 0.18}
            />
            {width > 0 && (
              <>
                <rect
                  x={start}
                  y="29"
                  width={width}
                  height="14"
                  fill={ticks ? paint('fill') : primaryColor}
                />
                {cells && (
                  <rect
                    className="dv-linear-leading-cell"
                    x={Math.max(start, head - cellPitch)}
                    y="29"
                    width={Math.min(cellPitch, width)}
                    height="14"
                    fill={softWhite(primaryColor, 65)}
                  />
                )}
              </>
            )}
          </g>
        )}
        {ticks && width > 0 && <Star x={head} uid={uid} radius={0.76} />}

        {diagonal && width > 0 && (
          <g clipPath={paint('clip')}>
            <rect x={start} y="30" width={width} height="12" fill={secondaryColor} />
            <rect
              className="dv-linear-hatch"
              x={start - 22}
              y="30"
              width={span + 44}
              height="12"
              fill={paint('hatch')}
            />
          </g>
        )}

        {filament && width > 0 && (
          <>
            <rect
              x={start}
              y="34.5"
              width={width}
              height="3"
              rx="1.5"
              fill={primaryColor}
              opacity=".17"
            />
            <rect x={start} y="35.15" width={width} height="1.7" rx=".85" fill={paint('fill')} />
            <Star x={head} uid={uid} radius={0.93} />
          </>
        )}

        {beam && width > 0 && (
          <>
            <rect x={start} y="34.0" width={width} height="4" fill={paint('trail')} opacity=".13" />
            <rect x={start} y="35.05" width={width} height="1.9" fill={paint('trail')} />
            <rect
              x={head}
              y="34.35"
              width={Math.min(137, span - width)}
              height="3.3"
              fill={paint('overshoot')}
              opacity=".21"
            />
            <rect
              x={head}
              y="35.0"
              width={Math.min(137, span - width)}
              height="2"
              fill={paint('overshoot')}
            />
            <Star x={head} uid={uid} radius={1.27} />
          </>
        )}

        {cells ? (
          <text
            x="300"
            y="18"
            className="dv-linear-caption"
            textAnchor="middle"
            fill={softWhite(primaryColor, 65)}
          >
            LOADING
          </text>
        ) : (
          !beam && <Percentage x={capsule ? 300 : head} value={progress} color={primaryColor} />
        )}
      </g>
    </svg>
  );
}
