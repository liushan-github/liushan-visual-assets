import { useId, type CSSProperties, type ReactNode } from 'react';
import type { MotionDrawingProps, MotionSpec } from './types';
import { SHOWCASE_LOADERS, isShowcaseLoader } from '../ShowcaseStates';
import { ShowcaseLoader } from './ShowcaseLoader';
import './ringLoaders.css';

export const ringLoaderStyles = [
  ...SHOWCASE_LOADERS,
  {
    id: 'ring-load-comet-arc',
    name: '蓝弧彗尾',
    row: 1,
    column: 1,
    primaryColor: '#2476C2',
    secondaryColor: '#DDF6FF',
    progress: 48,
    description: '蓝色圆弧从透明渐亮，末端带一颗浅蓝圆珠。',
  },
  {
    id: 'ring-load-pink-spokes',
    name: '粉紫十二辐条',
    row: 1,
    column: 2,
    primaryColor: '#FA54C8',
    secondaryColor: '#BD86C7',
    progress: 65,
    description: '十二根圆头辐条由深紫过渡到亮粉，文字和三点置于环下。',
  },
  {
    id: 'ring-load-jade-sectors',
    name: '翡翠八瓣环',
    row: 1,
    column: 3,
    primaryColor: '#75CE85',
    secondaryColor: '#3A8149',
    progress: 58,
    description: '八块宽扇形围住内圈，细黑缝隙分隔逐瓣渐亮的翠绿环面。',
  },
  {
    id: 'ring-load-gold-beads',
    name: '金色十二珠',
    row: 1,
    column: 4,
    primaryColor: '#E6E88A',
    secondaryColor: '#AC963D',
    progress: 40,
    description: '十二颗黄绿色圆点从暗到亮逐级放大，标出旋转方向。',
  },
  {
    id: 'ring-load-fine-ticks',
    name: '冰蓝密刻星轨',
    row: 1,
    column: 5,
    primaryColor: '#529DD1',
    secondaryColor: '#D8F9FF',
    progress: 72,
    description: '密集短刻线构成细圈，四芒星沿刻度亮度的峰值移动。',
  },
  {
    id: 'ring-load-blue-arch',
    name: '天蓝半环栅尺',
    row: 1,
    column: 6,
    primaryColor: '#399DDD',
    secondaryColor: '#E4FBFF',
    progress: 70,
    description: '天蓝长刻线沿半圆展开，尾端的浅色栅格贴合弧线。',
  },
  {
    id: 'ring-load-ember-blocks',
    name: '橙红八舱星环',
    row: 1,
    column: 7,
    primaryColor: '#F75B28',
    secondaryColor: '#D24C25',
    progress: 38,
    description: '八块厚橙红环片由宽缝隔开，亮片外侧有细长横芒。',
  },
  {
    id: 'ring-load-green-core',
    name: '荧绿核心刻环',
    row: 1,
    column: 8,
    primaryColor: '#79DA5A',
    secondaryColor: '#3E9736',
    progress: 64,
    description: '荧绿方刻度环绕柔光球心，外沿光点随环转动。',
  },
  {
    id: 'ring-load-blue-squares',
    name: '蓝格白珠轨',
    row: 1,
    column: 9,
    primaryColor: '#387CD3',
    secondaryColor: '#EBF9FF',
    progress: 55,
    description: '细小蓝方格组成渐亮外圈，白色圆珠位于亮端。',
  },
  {
    id: 'ring-load-lagoon-loop',
    name: '湖蓝渐层实环',
    row: 2,
    column: 1,
    primaryColor: '#40D8E6',
    secondaryColor: '#16738A',
    progress: 62,
    description: '连续的青蓝色宽环在深蓝与湖蓝间渐变，文字位于下方。',
  },
  {
    id: 'ring-load-amber-dust',
    name: '琥珀双层星尘',
    row: 2,
    column: 2,
    primaryColor: '#FFAA40',
    secondaryColor: '#FFF1CE',
    progress: 67,
    description: '琥珀珠链叠加细密的外侧虚线，放大的链首带有十字闪光。',
  },
  {
    id: 'ring-load-spectrum-dial',
    name: '六色指针仪',
    row: 2,
    column: 3,
    primaryColor: '#327BFC',
    secondaryColor: '#FF7435',
    progress: 35,
    description: '六段彩色环围住金属球形轴心，细白指针绕轴摆动。',
  },
  {
    id: 'ring-load-silver-arch',
    name: '银白半环栅尺',
    row: 2,
    column: 4,
    primaryColor: '#F1F0EC',
    secondaryColor: '#A9AAB2',
    progress: 53,
    description: '银灰短刻格沿开口圆弧渐亮，内侧留出文字区域。',
  },
  {
    id: 'ring-load-dual-bezel',
    name: '蓝栅琥珀内弧',
    row: 2,
    column: 6,
    primaryColor: '#378BE2',
    secondaryColor: '#F3B253',
    progress: 60,
    description: '外圈蓝色方形刻度与内圈琥珀色扫弧反向转动。',
  },
  {
    id: 'ring-load-silver-dust',
    name: '银灰微点星轨',
    row: 2,
    column: 7,
    primaryColor: '#B8D6E3',
    secondaryColor: '#F2FFFF',
    progress: 71,
    description: '银蓝细点逐渐聚亮，在弧线尖端收束为白色十字星。',
  },
  {
    id: 'ring-load-indigo-dust',
    name: '靛蓝双层星轨',
    row: 2,
    column: 8,
    primaryColor: '#638DF0',
    secondaryColor: '#E4ECFF',
    progress: 57,
    description: '内层蓝紫珠链带星形光点，外侧另有一圈极细暗点。',
  },
  {
    id: 'ring-load-aqua-comet',
    name: '青色彗星珠串',
    row: 3,
    column: 3,
    primaryColor: '#A3F1F1',
    secondaryColor: '#54A5AD',
    progress: 42,
    description: '青色圆珠从微点渐次长大，彗头带横芒，中心保留双点。',
  },
  {
    id: 'ring-load-rounded-arc',
    name: '蓝色圆头实弧',
    row: 3,
    column: 4,
    primaryColor: '#61B5F8',
    secondaryColor: '#1269B3',
    progress: 34,
    description: '粗蓝色圆头短弧贴着完整深蓝底轨移动。',
  },
  {
    id: 'ring-load-ice-spokes',
    name: '冰蓝圆头辐条',
    row: 3,
    column: 5,
    primaryColor: '#83AFD5',
    secondaryColor: '#F8FDFF',
    progress: 58,
    description: '细长蓝灰辐条围成圆环，连续两根白色辐条突出亮端。',
  },
  {
    id: 'ring-load-lime-beads',
    name: '荧黄珠环',
    row: 3,
    column: 6,
    primaryColor: '#E0ED49',
    secondaryColor: '#8B9A12',
    progress: 61,
    description: '荧黄圆点沿圆周由暗到明排列，亮端珠径略大。',
  },
  {
    id: 'ring-load-twin-arcs',
    name: '蓝黄双弧轨道',
    row: 3,
    column: 8,
    primaryColor: '#3487E6',
    secondaryColor: '#CED75A',
    progress: 68,
    description: '外侧长蓝弧与短黄内弧各有渐隐尾迹，中心三点依次发亮。',
  },
  {
    id: 'ring-load-wire-sectors',
    name: '钢蓝镂空扇舱',
    row: 3,
    column: 9,
    primaryColor: '#899FB2',
    secondaryColor: '#36567A',
    progress: 47,
    description: '十二块细线勾边的梯形扇舱在暗部透空，亮端显出钢蓝填色。',
  },
  {
    id: 'ring-load-capsule-chain',
    name: '蓝色胶囊链',
    row: 4,
    column: 1,
    primaryColor: '#3D98E6',
    secondaryColor: '#C2E9FF',
    progress: 54,
    description: '宽短圆头链节构成开放的蓝色弧链，末节呈浅冰蓝色。',
  },
  {
    id: 'ring-load-jade-orbits',
    name: '青绿双层巡航',
    row: 4,
    column: 4,
    primaryColor: '#54D5C3',
    secondaryColor: '#9EFFF1',
    progress: 66,
    description: '两圈细青绿轨道各携一束反向渐隐的弧光，外圈尖端带星芒。',
  },
  {
    id: 'ring-load-blue-fan',
    name: '蓝色宽扇格环',
    row: 4,
    column: 7,
    primaryColor: '#63BAFF',
    secondaryColor: '#1D68B2',
    progress: 60,
    description: '宽扇格围成厚环，底部浅蓝高光逐格过渡到深蓝。',
  },
] as const satisfies readonly MotionSpec[];

type RingId = (typeof ringLoaderStyles)[number]['id'];
type MarkKind = 'spoke' | 'wedge' | 'frame' | 'dot' | 'capsule' | 'tile';
interface MarkPattern {
  kind: MarkKind;
  count: number;
  radius: number;
  depth: number;
  width?: number;
  gap?: number;
  start?: number;
  span?: number;
  head: number;
  dim: number;
  falloff?: number;
  dotGrowth?: number;
  tip?: 'star' | 'bead';
  colorMode?: 'tail' | 'white-pair';
}

const patterns: Partial<Record<RingId, MarkPattern>> = {
  'ring-load-pink-spokes': {
    kind: 'spoke',
    count: 12,
    radius: 31,
    depth: 22,
    width: 5.5,
    head: 240,
    dim: 0.29,
    colorMode: 'tail',
  },
  'ring-load-jade-sectors': {
    kind: 'wedge',
    count: 8,
    radius: 34,
    depth: 17.5,
    gap: 3.8,
    start: 22.5,
    head: 23,
    dim: 0.67,
    falloff: 9,
    colorMode: 'tail',
  },
  'ring-load-gold-beads': {
    kind: 'dot',
    count: 12,
    radius: 36,
    depth: 5.7,
    head: 90,
    dim: 0.22,
    dotGrowth: 0.46,
    colorMode: 'tail',
  },
  'ring-load-fine-ticks': {
    kind: 'tile',
    count: 68,
    radius: 37.5,
    depth: 6.3,
    width: 1.65,
    head: 355,
    dim: 0.14,
    falloff: 2.1,
    tip: 'star',
  },
  'ring-load-ember-blocks': {
    kind: 'wedge',
    count: 8,
    radius: 34,
    depth: 14,
    gap: 5.6,
    start: 22.5,
    head: 67.5,
    dim: 0.62,
    falloff: 8,
    tip: 'star',
    colorMode: 'tail',
  },
  'ring-load-green-core': {
    kind: 'tile',
    count: 28,
    radius: 38.2,
    depth: 7.5,
    width: 5.1,
    head: 230,
    dim: 0.32,
    tip: 'star',
    falloff: 1.2,
    colorMode: 'tail',
  },
  'ring-load-blue-squares': {
    kind: 'tile',
    count: 32,
    radius: 37.2,
    depth: 3.9,
    width: 4.8,
    head: 168.75,
    dim: 0.28,
    tip: 'bead',
    falloff: 2.2,
  },
  'ring-load-silver-dust': {
    kind: 'dot',
    count: 75,
    radius: 38.5,
    depth: 1.65,
    head: 170,
    dim: 0.17,
    falloff: 4,
    dotGrowth: 0.55,
    tip: 'star',
  },
  'ring-load-indigo-dust': {
    kind: 'dot',
    count: 56,
    radius: 38,
    depth: 2.2,
    head: 158,
    dim: 0.2,
    falloff: 3.4,
    dotGrowth: 0.5,
    tip: 'star',
  },
  'ring-load-aqua-comet': {
    kind: 'dot',
    count: 26,
    radius: 36.8,
    depth: 4.4,
    head: 255,
    dim: 0.2,
    falloff: 3,
    dotGrowth: 0.79,
    tip: 'star',
    colorMode: 'tail',
  },
  'ring-load-ice-spokes': {
    kind: 'spoke',
    count: 24,
    radius: 33,
    depth: 14.1,
    width: 3.6,
    head: 150,
    dim: 0.28,
    falloff: 1.25,
    colorMode: 'white-pair',
  },
  'ring-load-lime-beads': {
    kind: 'dot',
    count: 20,
    radius: 36.5,
    depth: 3.85,
    head: 216,
    dim: 0.21,
    dotGrowth: 0.47,
    colorMode: 'tail',
  },
  'ring-load-wire-sectors': {
    kind: 'frame',
    count: 12,
    radius: 27.4,
    depth: 24.5,
    gap: 3.4,
    start: 15,
    head: 240,
    dim: 0.25,
    falloff: 2.2,
  },
  'ring-load-capsule-chain': {
    kind: 'capsule',
    count: 14,
    radius: 36.4,
    depth: 7.7,
    gap: 14.5,
    start: 0,
    head: 180,
    dim: 0.012,
    falloff: 1.1,
  },
  'ring-load-blue-fan': {
    kind: 'wedge',
    count: 16,
    radius: 33.3,
    depth: 15.1,
    gap: 3.6,
    start: 11.25,
    head: 236.25,
    dim: 0.5,
    falloff: 2.5,
    colorMode: 'tail',
  },
};

function point(radius: number, angle: number) {
  const rad = (angle * Math.PI) / 180;
  return { x: +(radius * Math.sin(rad)).toFixed(3), y: +(-radius * Math.cos(rad)).toFixed(3) };
}
function arc(radius: number, start: number, end: number) {
  const a = point(radius, start);
  const b = point(radius, end);
  return `M ${a.x},${a.y} A ${radius},${radius} 0 ${end - start > 180 ? 1 : 0} 1 ${b.x},${b.y}`;
}
function sector(radius: number, thickness: number, start: number, end: number) {
  const inner = radius - thickness / 2;
  const b = point(inner, end);
  const a = point(inner, start);
  return `${arc(radius + thickness / 2, start, end)} L ${b.x},${b.y} A ${inner},${inner} 0 0 0 ${a.x},${a.y} Z`;
}
function blend(first: string, second: string, ratio: number) {
  if (ratio <= 0) return first;
  if (ratio >= 1) return second;
  return `color-mix(in srgb, ${second} ${Math.round(ratio * 100)}%, ${first})`;
}
function phaseAt(angle: number, head: number) {
  const distance = (((head - angle) % 360) + 360) % 360;
  return 1 - distance / 360;
}

type Paint = Pick<
  MotionDrawingProps,
  'primaryColor' | 'secondaryColor' | 'progress' | 'determinate' | 'uid'
>;
function star(radius: number, angle: number, color: string, uid: string, size = 1) {
  const p = point(radius, angle);
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${size})`}>
      <circle r="6.5" fill={`url(#${uid}-halo)`} />
      <path
        d="M-12 0 -2.4 -.65 -1.15 -1.4 0 -6.25 1.05 -1.3 2.6 -.6 12 0 2.6 .58 1.05 1.3 0 6.2 -1.1 1.4 -2.3 .64Z"
        fill={color}
      />
      <circle r="1.52" fill="white" />
    </g>
  );
}

function markShape(
  spec: MarkPattern,
  angle: number,
  pitch: number,
  intensity: number,
  fill: string,
  alpha: number,
  innerFill: string,
) {
  const { kind, radius, depth, width = 4 } = spec;
  const half = (pitch - (spec.gap ?? 3)) / 2;
  if (kind === 'frame' || kind === 'wedge') {
    const d = sector(radius, depth, angle - half, angle + half);
    return kind === 'wedge' ? (
      <path d={d} fill={fill} opacity={alpha} />
    ) : (
      <path
        d={d}
        stroke={fill}
        opacity={alpha}
        strokeWidth="1.12"
        fill={innerFill}
        fillOpacity={0.04 + 0.29 * intensity}
        strokeLinejoin="round"
      />
    );
  }
  if (kind === 'capsule') {
    return (
      <path
        d={arc(radius, angle - half, angle + half)}
        fill="none"
        stroke={fill}
        strokeWidth={depth}
        opacity={alpha}
        strokeLinecap="round"
      />
    );
  }
  if (kind === 'dot') {
    const p = point(radius, angle);
    const growth = spec.dotGrowth ?? 0;
    return (
      <circle
        cx={p.x}
        cy={p.y}
        r={depth * (1 - growth + growth * intensity)}
        fill={fill}
        opacity={alpha}
      />
    );
  }
  return (
    <rect
      transform={`rotate(${angle})`}
      x={-width / 2}
      y={-radius - depth / 2}
      width={width}
      height={depth}
      rx={kind === 'spoke' ? width / 2 : 0.18}
      fill={fill}
      opacity={alpha}
    />
  );
}

function Marks({ spec, paint }: { spec: MarkPattern; paint: Paint }) {
  const { primaryColor, secondaryColor, determinate, progress, uid } = paint;
  const span = spec.span ?? 360;
  const pitch = span / spec.count;
  const start = spec.start ?? 0;
  const shapes = Array.from({ length: spec.count }, (_, i) => {
    const angle = start + i * pitch;
    const fraction = Math.max(0, Math.min(1, (progress / 100) * spec.count - i));
    const trail = Math.pow(phaseAt(angle, spec.head), spec.falloff ?? 1.8);
    const level = determinate ? fraction : trail;
    const opacity = determinate ? 0.14 + 0.86 * level : spec.dim + (1 - spec.dim) * level;
    let color = primaryColor;
    if (spec.colorMode === 'tail')
      color = blend(secondaryColor, primaryColor, determinate ? 0.65 + (0.35 * i) / spec.count : trail);
    if (spec.colorMode === 'white-pair')
      color = blend(primaryColor, secondaryColor, trail > 0.89 ? 0.97 : trail * 0.24);
    if (spec.kind === 'capsule')
      color = blend(primaryColor, secondaryColor, trail > 0.98 ? 0.95 : 0.08 * trail);
    if (spec.kind === 'frame') color = blend(primaryColor, secondaryColor, 0.2 * (1 - trail));
    if (determinate && !fraction) color = primaryColor;
    return <g key={i}>{markShape(spec, angle, pitch, level, color, opacity, secondaryColor)}</g>;
  });
  const head = determinate ? start - pitch / 2 + (span * progress) / 100 : spec.head;
  const p = point(spec.radius, head);
  const tip =
    spec.tip &&
    (!determinate || progress > 0) &&
    (spec.tip === 'star' ? (
      star(spec.radius, head, blend(secondaryColor, 'white', 0.9), uid)
    ) : (
      <circle cx={p.x} cy={p.y} r="4.05" fill={blend(secondaryColor, 'white', 0.35)} />
    ));
  return (
    <g className={determinate ? undefined : 'aether-ring-load-spin'}>
      {shapes}
      {tip}
    </g>
  );
}

// Each short arc interpolates along its chord. Matching stop colours and opacity
// create a continuous angular gradient without raster textures or per-frame JS.
function Sweep({
  radius,
  depth,
  start,
  span,
  color,
  tailColor = color,
  floor = 0.02,
}: {
  radius: number;
  depth: number;
  start: number;
  span: number;
  color: string;
  tailColor?: string;
  floor?: number;
}) {
  const gradientId = useId().replace(/:/g, '');
  if (span <= 0) return null;
  const steps = Math.ceil(span / 60);
  return (
    <g fill="none">
      {Array.from({ length: steps }, (_, i) => {
        const from = i / steps,
          to = (i + 1) / steps;
        const a = start + from * span,
          b = start + to * span;
        const first = point(radius, a),
          last = point(radius, b);
        const id = `${gradientId}-sweep-${i}`;
        return (
          <g key={i}>
            <defs>
              <linearGradient
                id={id}
                gradientUnits="userSpaceOnUse"
                x1={first.x}
                y1={first.y}
                x2={last.x}
                y2={last.y}
              >
                <stop
                  stopColor={blend(tailColor, color, from)}
                  stopOpacity={floor + (1 - floor) * from}
                />
                <stop
                  offset="1"
                  stopColor={blend(tailColor, color, to)}
                  stopOpacity={floor + (1 - floor) * to}
                />
              </linearGradient>
            </defs>
            <path
              d={arc(radius, a, b + (i === steps - 1 ? 0 : 0.12))}
              stroke={`url(#${id})`}
              strokeWidth={depth}
            />
          </g>
        );
      })}
    </g>
  );
}
function circleAt(radius: number, angle: number) {
  const p = point(radius, angle);
  return { cx: p.x, cy: p.y };
}
function track(radius: number, depth: number, color: string, opacity = 0.17) {
  return <circle r={radius} fill="none" stroke={color} strokeWidth={depth} opacity={opacity} />;
}
function dust(radius: number, count: number, color: string, opacity: number) {
  return (
    <g fill={color} opacity={opacity}>
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} {...circleAt(radius, (360 * i) / count)} r=".78" />
      ))}
    </g>
  );
}

function gauge(tinted: boolean, paint: Paint) {
  const { primaryColor, secondaryColor, progress, determinate } = paint;
  const n = tinted ? 32 : 28;
  const span = tinted ? 204 : 218;
  const pitch = span / n,
    start = 360 - span / 2 + pitch / 2;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const f = i / (n - 1),
          amount = Math.max(0, Math.min(1, (progress / 100) * n - i));
        const color = tinted
          ? blend(primaryColor, secondaryColor, f > 0.96 ? 0.88 : 0.13 * f)
          : blend(secondaryColor, primaryColor, 0.35 + 0.65 * f);
        return (
          <g key={i} transform={`rotate(${start + i * pitch})`}>
            <rect
              fill={color}
              opacity={determinate ? 0.15 + 0.85 * amount : tinted ? 0.75 + 0.25 * f : 0.71 + 0.29 * f}
              x={tinted ? -1.5 : -1.62}
              y={tinted ? -42 : -41}
              width={tinted ? 3 : 3.24}
              height={tinted ? 12.5 : 8.7}
            />
            {!determinate && (
              <rect
                className="aether-ring-load-gauge-glint"
                style={{ '--aether-ring-delay': -(1 - f) } as CSSProperties}
                x={-1.5}
                y={tinted ? -42 : -41}
                width="3"
                height={tinted ? 12.5 : 8.7}
                fill={blend(secondaryColor, 'white', 0.85)}
                opacity="0"
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

function spectrum(paint: Paint) {
  const { primaryColor: p, secondaryColor: s, determinate, progress, uid } = paint;
  const hue = (color: string, degrees: number) => `hsl(from ${color} calc(h + ${degrees}) s l)`;
  const colors = [
    hue(s, -11),
    hue(s, 18),
    blend(hue(s, 35), '#C9AC69', 0.18),
    blend(hue(p, -70), '#719688', 0.36),
    blend(hue(p, -26), '#6A9DB1', 0.24),
    p,
  ];
  return (
    <>
      {colors.map((color, i) => {
        const start = i * 60 + 1.7,
          end = (i + 1) * 60 - 1.7;
        const fraction = Math.max(0, Math.min(1, (progress / 100) * 6 - i));
        return (
          <g key={i}>
            <path d={sector(37.3, 7.6, start, end)} fill={color} opacity={determinate ? 0.18 : 1} />
            {determinate && fraction > 0 && (
              <path d={sector(37.3, 7.6, start, start + (end - start) * fraction)} fill={color} />
            )}
          </g>
        );
      })}
      <g opacity={determinate && progress === 0 ? 0 : 1}>
        <circle r="13.8" fill={`url(#${uid}-hub)`} />
        <g transform={`rotate(${determinate ? -138 + progress * 2.76 : -60})`}>
          <g className={determinate ? undefined : 'aether-ring-load-needle'}>
            <path
              d="M-1.1 .6 -1.1 -19.7 -.7 -26.6 Q0 -28.2 .72 -26.6 L1.1 -19.7 1.1 .6Z"
              fill="#F5F7FF"
            />
            <circle r="1.5" fill="white" />
          </g>
        </g>
      </g>
    </>
  );
}

function rings(id: RingId, paint: Paint) {
  const { primaryColor: p, secondaryColor: s, determinate, progress, uid } = paint;
  const spin = determinate ? undefined : 'aether-ring-load-spin';
  const rev = determinate ? undefined : 'aether-ring-load-reverse';
  const span = progress * 3.6;
  const pat = patterns[id];
  if (pat)
    return (
      <>
        {id === 'ring-load-green-core' && (
          <circle
            className="aether-ring-load-breathe"
            r="31.5"
            fill={`url(#${uid}-core)`}
            opacity={determinate && progress === 0 ? 0.2 : 1}
          />
        )}
        {id === 'ring-load-indigo-dust' && dust(44.4, 76, p, 0.1)}
        <Marks spec={pat} paint={paint} />
      </>
    );
  switch (id) {
    case 'ring-load-comet-arc':
      return (
        <>
          {determinate && track(37.5, 8, p, 0.15)}
          <g className={spin}>
            <Sweep
              radius={37.5}
              depth={8}
              start={determinate ? 0 : -23}
              span={determinate ? span : 203}
              color={p}
              floor={determinate ? 0.47 : 0}
            />
            {(!determinate || progress > 0) && (
              <circle {...circleAt(37.5, determinate ? span : 180)} r="6.2" fill={s} />
            )}
          </g>
        </>
      );
    case 'ring-load-blue-arch':
      return gauge(true, paint);
    case 'ring-load-silver-arch':
      return gauge(false, paint);
    case 'ring-load-lagoon-loop':
      return (
        <>
          {track(35.3, 7.8, p, 0.22)}
          <g className={spin}>
            <Sweep
              radius={35.3}
              depth={7.8}
              start={determinate ? 0 : 216}
              span={determinate ? span : 360}
              color={p}
              tailColor={s}
              floor={determinate ? 0.57 : 0.12}
            />
          </g>
        </>
      );
    case 'ring-load-amber-dust':
      return (
        <>
          {dust(42.3, 48, s, 0.24)}
          <Marks
            spec={{
              kind: 'dot',
              count: 70,
              radius: 36.6,
              depth: 3.38,
              head: 309,
              dim: 0.12,
              falloff: 2.9,
              dotGrowth: 0.75,
              tip: 'star',
            }}
            paint={paint}
          />
        </>
      );
    case 'ring-load-spectrum-dial':
      return spectrum(paint);
    case 'ring-load-dual-bezel':
      return (
        <>
          <Marks
            spec={{
              kind: 'tile',
              count: 38,
              radius: 39.4,
              depth: 6.2,
              width: 4.7,
              head: 300,
              dim: 0.58,
              falloff: 1.5,
            }}
            paint={paint}
          />
          <g className={rev}>
            <Sweep
              radius={30.5}
              depth={3.8}
              start={determinate ? 0 : 231}
              span={determinate ? span : 106}
              color={s}
              floor={determinate ? 0.55 : 0.08}
            />
          </g>
        </>
      );
    case 'ring-load-rounded-arc':
      return (
        <>
          {track(33.6, 8.2, s, 0.36)}
          <g className={spin}>
            {(!determinate || progress > 0) && (
              <path
                d={arc(33.6, determinate ? 0 : 121, determinate ? Math.min(359.99, span) : 239)}
                fill="none"
                stroke={p}
                strokeWidth="8.2"
                strokeLinecap="round"
              />
            )}
          </g>
        </>
      );
    case 'ring-load-twin-arcs':
      return (
        <>
          {determinate && (
            <>
              {track(38.4, 5, p)}
              {track(28.9, 3.1, s)}
            </>
          )}
          <g className={spin}>
            <Sweep
              radius={38.4}
              depth={5}
              start={determinate ? 0 : 154}
              span={determinate ? span : 231}
              color={p}
              floor={determinate ? 0.58 : 0}
            />
          </g>
          <g className={rev}>
            <Sweep
              radius={28.9}
              depth={3.1}
              start={determinate ? 0 : -8}
              span={determinate ? span : 103}
              color={s}
              floor={determinate ? 0.5 : 0.005}
            />
          </g>
        </>
      );
    case 'ring-load-jade-orbits':
      return (
        <>
          {track(39.2, 1.65, p, 0.33)}
          {track(30.2, 1.5, p, 0.32)}
          <g className={spin}>
            <Sweep
              radius={39.2}
              depth={3.5}
              start={determinate ? 0 : 193}
              span={determinate ? span : 117}
              color={p}
              floor={determinate ? 0.55 : 0.02}
            />
            {(!determinate || progress > 0) && star(39.2, determinate ? span : 310, s, uid, 0.85)}
          </g>
          <g className={rev}>
            <Sweep
              radius={30.2}
              depth={3.25}
              start={determinate ? 0 : 94}
              span={determinate ? span : 80}
              color={p}
              floor={determinate ? 0.6 : 0.02}
            />
          </g>
        </>
      );
  }
}

const belowLabel = new Set<RingId>([
  'ring-load-pink-spokes',
  'ring-load-ember-blocks',
  'ring-load-lagoon-loop',
]);
function readout(id: RingId, paint: Paint): ReactNode {
  const { primaryColor, secondaryColor, determinate, progress } = paint;
  const isBelow = belowLabel.has(id);
  const textColor =
    id === 'ring-load-dual-bezel'
      ? secondaryColor
      : ['ring-load-rounded-arc', 'ring-load-ice-spokes', 'ring-load-silver-arch'].includes(id)
        ? blend(primaryColor, 'white', 0.78)
        : blend(primaryColor, secondaryColor, 0.21);
  if (determinate)
    return (
      <text
        className="aether-ring-load-value"
        y={id === 'ring-load-spectrum-dial' ? 22 : isBelow ? 54 : 1}
        fill={blend(textColor, 'white', 0.4)}
      >
        {Number(progress.toFixed(1))}%
      </text>
    );
  if (id === 'ring-load-spectrum-dial' || id === 'ring-load-wire-sectors') return null;
  if (id === 'ring-load-aqua-comet' || id === 'ring-load-twin-arcs') {
    const twin = id === 'ring-load-twin-arcs';
    return (
      <g fill={twin ? '#EEEAF7' : blend(primaryColor, secondaryColor, 0.27)}>
        {(twin ? [-7, 0, 7] : [-4.5, 4.5]).map((x, i) => (
          <circle
            key={x}
            className="aether-ring-load-dot"
            cx={x}
            cy={twin ? [2, -1, -2][i] : 0}
            r={twin ? 2.1 : 1.65}
            style={{ '--aether-ring-delay': -i / 3 } as CSSProperties}
            opacity={twin ? 0.45 + i * 0.22 : 0.4}
          />
        ))}
      </g>
    );
  }
  const label =
    id === 'ring-load-comet-arc'
      ? 'LOADING...'
      : id === 'ring-load-jade-sectors'
        ? '...LOADING'
        : 'LOADING';
  const small = id === 'ring-load-comet-arc' || id === 'ring-load-jade-sectors';
  return (
    <>
      <text
        className="aether-ring-load-label"
        y={isBelow ? 54 : id === 'ring-load-blue-arch' || id === 'ring-load-silver-arch' ? 6 : 1}
        style={{ fontSize: small ? 6.3 : undefined }}
        fill={textColor}
        opacity={id === 'ring-load-dual-bezel' ? 0.99 : 0.84}
      >
        {label}
      </text>
      {id === 'ring-load-pink-spokes' && (
        <g fill={primaryColor} opacity=".46">
          {[-5, 0, 5].map((x) => (
            <circle key={x} cx={x} cy="62.7" r="1.15" />
          ))}
        </g>
      )}
    </>
  );
}

export function RingLoaderDrawing(props: MotionDrawingProps) {
  const { variant, primaryColor, secondaryColor, animated, animationSpeed, uid } = props;
  if (isShowcaseLoader(variant)) return <ShowcaseLoader {...props} variant={variant} />;
  const id = variant as RingId;
  const gaugeView = id === 'ring-load-blue-arch' || id === 'ring-load-silver-arch';
  const centerY = belowLabel.has(id) ? 49 : gaugeView ? 66 : 57;
  const style = {
    '--aether-ring-period': `${2.7 / animationSpeed}s`,
    '--aether-ring-play': animated ? 'running' : 'paused',
  } as CSSProperties;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 112 116"
      width="100%"
      height="100%"
      aria-hidden="true"
      className="aether-ring-load-svg"
      style={style}
    >
      <defs>
        <radialGradient id={`${uid}-halo`}>
          <stop stopColor="#FFF" />
          <stop offset=".28" stopColor={secondaryColor} stopOpacity=".88" />
          <stop offset="1" stopColor={primaryColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-core`} cx="43%" cy="39%" r="72%">
          <stop stopColor={blend(primaryColor, '#64636B', 0.7)} stopOpacity=".39" />
          <stop offset=".77" stopColor={blend(primaryColor, '#626169', 0.65)} stopOpacity=".17" />
          <stop offset="1" stopColor={primaryColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-hub`} cx="28%" cy="28%" r="85%">
          <stop stopColor="#969AA3" />
          <stop offset=".46" stopColor="#5F6269" />
          <stop offset="1" stopColor="#33343A" />
        </radialGradient>
      </defs>
      <g transform={`translate(56 ${centerY})`}>
        <g className={props.determinate && props.progress > 0 ? 'aether-ring-load-active' : undefined}>
          {rings(id, props)}
        </g>
        {readout(id, props)}
      </g>
    </svg>
  );
}
