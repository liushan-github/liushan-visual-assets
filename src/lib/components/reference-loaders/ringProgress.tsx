import type { CSSProperties, ReactNode } from 'react';
import type { MotionDrawingProps, MotionSpec } from './types';
import './ring-progress.css';

export const ringProgressStyles = [
  {
    id: 'ring-progress-citron-sectors',
    name: '柠黄分段环',
    row: 2,
    column: 5,
    primaryColor: '#e9dd55',
    secondaryColor: '#9dac40',
    progress: 44,
    description: '十段窄环以直切缝分隔，亮黄色扇区逐段覆盖暗色底轨。',
  },
  {
    id: 'ring-progress-aqua-beads',
    name: '水蓝圆珠环',
    row: 2,
    column: 9,
    primaryColor: '#82e5ea',
    secondaryColor: '#408e9c',
    progress: 65,
    description: '十颗等径圆珠围成一环，亮起的珠面从冰蓝渐变到青色。',
  },
  {
    id: 'ring-progress-azure-petals',
    name: '蓝色椭圆瓣',
    row: 3,
    column: 1,
    primaryColor: '#3898f4',
    secondaryColor: '#15538e',
    progress: 23,
    description: '十片椭圆沿圆周切向排列，亮蓝进度从底端向右上方展开。',
  },
  {
    id: 'ring-progress-coral-grid',
    name: '珊瑚同心扇格',
    row: 3,
    column: 2,
    primaryColor: '#f85e42',
    secondaryColor: '#a43425',
    progress: 85,
    description: '三道同心环与十二条径向切线组合，外圈比内圈更亮。',
  },
  {
    id: 'ring-progress-cyan-arc',
    name: '冰青圆头弧',
    row: 3,
    column: 7,
    primaryColor: '#6ae5f4',
    secondaryColor: '#329cab',
    progress: 85,
    description: '饱满的圆头亮弧压在纤细暗轨上，缺口随完成度缩小。',
  },
  {
    id: 'ring-progress-mint-capsules',
    name: '薄荷胶囊环',
    row: 4,
    column: 2,
    primaryColor: '#72e6d5',
    secondaryColor: '#20766d',
    progress: 44,
    description: '十四枚短胶囊首尾排列，圆润的边缘之间保留细缝。',
  },
  {
    id: 'ring-progress-dot-matrix',
    name: '放射点阵环',
    row: 4,
    column: 3,
    primaryColor: '#87baf2',
    secondaryColor: '#396ba7',
    progress: 85,
    description: '七十二颗蓝点排成圆形点阵，由内向外逐渐增大，中央留出读数。',
  },
  {
    id: 'ring-progress-amber-flare',
    name: '琥珀星芒环',
    row: 4,
    column: 5,
    primaryColor: '#ffad39',
    secondaryColor: '#288c82',
    progress: 23,
    description: '琥珀色弧段沿青色轨道前进，末端叠有星芒和柔光。',
  },
  {
    id: 'ring-progress-broken-orbits',
    name: '三层错位弧',
    row: 4,
    column: 6,
    primaryColor: '#59a6f4',
    secondaryColor: '#a8d9fc',
    progress: 23,
    description: '内外装饰弧与移动的中间进度弧错开，每层都带有独立短线。',
  },
  {
    id: 'ring-progress-ice-wedge',
    name: '冰白指示扇',
    row: 4,
    column: 8,
    primaryColor: '#ddf5ff',
    secondaryColor: '#7b888d',
    progress: 22,
    description: '细线标出已完成的范围，前端加宽为醒目的冰白色扇面。',
  },
  {
    id: 'ring-progress-blue-ticks',
    name: '蓝阶刻度环',
    row: 4,
    column: 9,
    primaryColor: '#5ca9f1',
    secondaryColor: '#285675',
    progress: 85,
    description: '二十四枚径向刻度围住读数，亮面从深蓝过渡到天蓝。',
  },
] as const satisfies readonly MotionSpec[];

const center = 50;
function point(radius: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  return [center + radius * Math.sin(radians), center - radius * Math.cos(radians)] as const;
}

// Split a 360° sweep into two arcs, since a single SVG arc with coincident
// endpoints has zero length. The same geometry is used by ticks and masks.
function arcTo(radius: number, from: number, to: number): string {
  const sweep = to - from;
  if (Math.abs(sweep) >= 359.999) {
    const middle = (from + to) / 2;
    return arcTo(radius, from, middle) + ' ' + arcTo(radius, middle, to);
  }
  const [x, y] = point(radius, to);
  return `A${radius} ${radius} 0 ${Math.abs(sweep) > 180 ? 1 : 0} ${sweep >= 0 ? 1 : 0} ${x} ${y}`;
}

function arc(radius: number, from: number, to: number) {
  return `M${point(radius, from).join(' ')} ${arcTo(radius, from, to)}`;
}

function sector(inner: number, outer: number, from: number, to: number) {
  return `${arc(outer, from, to)} L${point(inner, to).join(' ')} ${arcTo(inner, to, from)} Z`;
}

function pie(from: number, to: number) {
  return `M50 50 L${point(64, from).join(' ')} ${arcTo(64, from, to)} Z`;
}

function sectors(count: number, inner: number, outer: number, gap: number) {
  const step = 360 / count;
  return Array.from({ length: count }, (_, i) => (
    <path key={i} d={sector(inner, outer, i * step + gap / 2, (i + 1) * step - gap / 2)} />
  ));
}

// These are the dot centers in the upper-right quarter of the source artwork.
// Mirroring preserves the four aligned rows near each cardinal axis.
const dotQuarter = [
  [6, 45],
  [17, 41.5],
  [6, 37.5],
  [27, 35.5],
  [17, 34],
  [6, 30],
  [35.5, 27],
  [27, 27],
  [17, 25.5],
  [6, 22.5],
  [41.5, 17],
  [34, 17],
  [25.5, 17],
  [17, 17],
  [45, 6],
  [37.5, 6],
  [30, 6],
  [22.5, 6],
];
function dotMatrix() {
  return [0, 90, 180, 270].map((rotation) => (
    <g key={rotation} transform={`rotate(${rotation} 50 50)`}>
      {dotQuarter.map(([x, y]) => (
        <circle key={x + ',' + y} cx={50 + x} cy={50 - y} r={0.45 + Math.hypot(x, y) * 0.039} />
      ))}
    </g>
  ));
}

function roundBeads(variant: string, progress = 100) {
  const petals = variant === 'ring-progress-azure-petals';
  return Array.from({ length: 10 }, (_, i) => {
    // The oval-petal design begins at six o'clock and advances counterclockwise.
    const index = petals ? (15 - i) % 10 : i;
    const opacity = Math.min(1, Math.max(0, progress / 10 - index));
    const angle = i * 36;
    const [x, y] = point(petals ? 34.2 : 36, angle);
    if (petals)
      return (
        <ellipse
          key={i}
          cx={x}
          cy={y}
          rx="8.9"
          ry="4.7"
          opacity={opacity}
          transform={`rotate(${angle} ${x} ${y})`}
        />
      );
    return <circle key={i} cx={x} cy={y} r="7.6" opacity={opacity} />;
  });
}

function capsules(progress = 100) {
  const step = 360 / 14;
  const capDegrees = 5.8;
  const radius = 37.4;
  return Array.from({ length: 14 }, (_, i) => {
    const span = Math.min(1, Math.max(0, (progress * 14) / 100 - i)) * step;
    if (span <= 0) return null;
    const start = i * step;
    if (span <= 2 * capDegrees) {
      const [x, y] = point(radius, start + span / 2);
      return <circle key={i} cx={x} cy={y} r={(3.85 * span) / (2 * capDegrees)} strokeWidth="0" />;
    }
    return (
      <path
        key={i}
        d={arc(radius, start + capDegrees, start + span - capDegrees)}
        fill="none"
        strokeWidth="7.7"
        strokeLinecap="round"
      />
    );
  });
}

function segmentedGeometry(variant: string): ReactNode {
  switch (variant) {
    case 'ring-progress-citron-sectors':
      return sectors(10, 32, 40.3, 6.5);
    case 'ring-progress-aqua-beads':
    case 'ring-progress-azure-petals':
      return roundBeads(variant);
    case 'ring-progress-coral-grid':
      return [
        [17.5, 26, 0.76],
        [27.5, 35.3, 0.88],
        [37, 45.9, 1],
      ].map(([inner, outer, opacity]) => (
        <g key={inner} opacity={opacity}>
          {sectors(12, inner, outer, 2.1)}
        </g>
      ));
    case 'ring-progress-mint-capsules':
      return capsules();
    case 'ring-progress-dot-matrix':
      return dotMatrix();
    case 'ring-progress-blue-ticks':
      return sectors(24, 27.1, 41.9, 4.5);
    default:
      return null;
  }
}

function highlight(uid: string) {
  return (
    <g mask={`url(#${uid}-light-mask)`} aria-hidden="true">
      <defs>
        <radialGradient id={uid + '-sheen'}>
          <stop stopColor="white" stopOpacity=".36" />
          <stop offset=".42" stopColor="white" stopOpacity=".14" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="aether-rp-sweep">
        <circle cx="50" cy="14" r="17" fill={`url(#${uid}-sheen)`} />
      </g>
    </g>
  );
}

function lightMask(uid: string, shape: ReactNode) {
  return (
    <mask
      id={uid + '-light-mask'}
      style={{ maskType: 'alpha' }}
      maskUnits="userSpaceOnUse"
      x="0"
      y="0"
      width="100"
      height="100"
    >
      {shape}
    </mask>
  );
}

function segmentedDial(props: MotionDrawingProps, shape: ReactNode) {
  const { variant, uid, progress, secondaryColor } = props;
  const beads = variant === 'ring-progress-azure-petals' || variant === 'ring-progress-aqua-beads';
  const reveal = beads ? (
    roundBeads(variant, progress)
  ) : variant === 'ring-progress-mint-capsules' ? (
    <g stroke="white">{capsules(progress)}</g>
  ) : (
    <path d={pie(0, progress * 3.6)} />
  );
  const shapeRef = '#' + uid + '-cells';
  const paint = `url(#${uid}-paint)`;
  const trackOpacity: Record<string, number> = {
    'ring-progress-azure-petals': 0.52,
    'ring-progress-aqua-beads': 0.45,
    'ring-progress-coral-grid': 0.42,
    'ring-progress-dot-matrix': 0.23,
    'ring-progress-blue-ticks': 0.28,
  };
  return (
    <>
      <defs>
        <g id={uid + '-cells'} strokeWidth="0">
          {shape}
        </g>
        <mask
          id={uid + '-reveal'}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="100"
          height="100"
          fill="white"
        >
          {reveal}
        </mask>
        {lightMask(uid, <use href={shapeRef} fill="white" stroke="white" />)}
      </defs>
      <use
        href={shapeRef}
        fill={secondaryColor}
        stroke={secondaryColor}
        opacity={trackOpacity[variant] ?? 0.23}
      />
      {progress > 0 && (
        <g mask={progress < 100 ? `url(#${uid}-reveal)` : undefined}>
          <use href={shapeRef} fill={paint} stroke={paint} />
          {highlight(uid)}
        </g>
      )}
    </>
  );
}

function flare(uid: string, x: number, y: number, primaryColor: string) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id={uid + '-halo'}>
          <stop stopColor="#fff" />
          <stop offset=".28" stopColor={primaryColor} stopOpacity=".68" />
          <stop offset="1" stopColor={primaryColor} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="aether-rp-flare">
        <circle r="6.8" fill={`url(#${uid}-halo)`} />
        <path d="M-9 0 -1.45 -.75 0 -6 .9 -1 8 0 1.05 .7 0 6.2 -1.05 .75Z" fill="#fff" opacity=".89" />
        <circle r="1.55" fill="#fff" />
      </g>
    </g>
  );
}

function smoothDial({ variant, uid, primaryColor, secondaryColor, progress }: MotionDrawingProps) {
  const end = progress * 3.6;
  const paint = `url(#${uid}-paint)`;
  const radius = 37.8;
  let track: ReactNode;
  let active: ReactNode;
  let tip: ReactNode;
  switch (variant) {
    case 'ring-progress-cyan-arc':
      track = (
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={secondaryColor}
          opacity=".4"
          strokeWidth="2.5"
        />
      );
      active = (
        <path d={arc(radius, 0, end)} fill="none" stroke={paint} strokeWidth="8.1" strokeLinecap="round" />
      );
      break;
    case 'ring-progress-amber-flare': {
      track = (
        <g fill="none" stroke={secondaryColor}>
          <circle cx="50" cy="50" r="45" opacity=".34" strokeWidth=".65" />
          <circle cx="50" cy="50" r={radius} opacity=".65" strokeWidth="3.3" />
        </g>
      );
      active = (
        <path
          d={arc(radius, 0, end)}
          fill="none"
          stroke={primaryColor}
          strokeWidth="6.4"
          strokeLinecap="round"
        />
      );
      const [x, y] = point(radius, end);
      tip = flare(uid, x, y, primaryColor);
      break;
    }
    case 'ring-progress-broken-orbits':
      track = (
        <g fill="none" strokeLinecap="round">
          <g stroke={primaryColor}>
            <path d={arc(42.3, 236, 364)} strokeWidth="3.3" opacity=".94" />
            <path d={arc(42.3, 15, 26)} strokeWidth="3.1" opacity=".32" />
            <path d={arc(27.7, 246, 418)} strokeWidth="1.65" opacity=".74" />
            <path d={arc(27.7, 72, 84)} strokeWidth="1.45" opacity=".32" />
          </g>
        </g>
      );
      active = (
        <path
          d={arc(34.4, 51, 51 + end)}
          fill="none"
          stroke={paint}
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      );
      if (progress < 96)
        tip = (
          <path
            d={arc(34.4, 64 + end, 72 + end)}
            fill="none"
            stroke={secondaryColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity=".26"
          />
        );
      break;
    case 'ring-progress-ice-wedge':
      track = (
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={secondaryColor}
          opacity=".42"
          strokeWidth="1.9"
        />
      );
      active = (
        <g>
          <path d={arc(radius, 0, end)} fill="none" stroke={primaryColor} strokeWidth="2.1" opacity=".82" />
          <path d={sector(32.2, 43.4, Math.max(0, end - 44), end)} fill={primaryColor} />
        </g>
      );
      break;
    default:
      return null;
  }
  return (
    <>
      {track}
      {progress > 0 && (
        <>
          <defs>{lightMask(uid, <use href={'#' + uid + '-active'} />)}</defs>
          <g id={uid + '-active'}>{active}</g>
          {highlight(uid)}
          {tip}
        </>
      )}
    </>
  );
}

export function RingProgressDrawing(props: MotionDrawingProps) {
  const { variant, uid, primaryColor, secondaryColor, progress, animationSpeed, animated } = props;
  const reversed = variant === 'ring-progress-azure-petals' || variant === 'ring-progress-blue-ticks';
  const citron = variant === 'ring-progress-citron-sectors';
  const coral = variant === 'ring-progress-coral-grid';
  const mint = variant === 'ring-progress-mint-capsules';
  const softGradient = citron || coral || mint || variant === 'ring-progress-cyan-arc';
  const label = citron
    ? `color-mix(in srgb, ${primaryColor} 74%, ${secondaryColor})`
    : `color-mix(in srgb, ${primaryColor} ${coral ? '62%' : '40%'}, white)`;
  const geometry = segmentedGeometry(variant);
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      style={
        {
          '--aether-rp-period': 2.65 / animationSpeed + 's',
          '--aether-rp-state': animated ? 'running' : 'paused',
        } as CSSProperties
      }
    >
      <defs>
        <linearGradient
          id={uid + '-paint'}
          gradientUnits="userSpaceOnUse"
          x1={reversed ? '0%' : '10%'}
          y1={reversed ? '100%' : '0%'}
          x2={reversed ? '90%' : '100%'}
          y2={reversed ? '0%' : '100%'}
        >
          <stop stopColor={primaryColor} />
          <stop offset={softGradient ? '.72' : '.25'} stopColor={primaryColor} />
          <stop
            offset="1"
            stopColor={
              softGradient ? `color-mix(in srgb, ${primaryColor} 70%, ${secondaryColor})` : secondaryColor
            }
          />
        </linearGradient>
      </defs>
      {geometry ? segmentedDial(props, geometry) : smoothDial(props)}
      <text
        x="50"
        y="50.7"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={
          variant === 'ring-progress-coral-grid' ? 12.6 : variant === 'ring-progress-dot-matrix' ? 13.6 : 15.6
        }
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="700"
        letterSpacing=".85"
        fill={label}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {Number(progress.toFixed(1))}%
      </text>
    </svg>
  );
}
