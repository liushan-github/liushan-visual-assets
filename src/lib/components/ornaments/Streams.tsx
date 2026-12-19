import type { ArtProps } from './shared';

const motion = `
  @keyframes dv-stream-run { to { stroke-dashoffset: -100; } }
  @keyframes dv-stream-flash { 0%,100% { opacity:.45 } 36% { opacity:1 } 68% { opacity:.68 } }
  @keyframes dv-stream-level {
    0%,100% { transform:scaleY(.94) }
    15% { transform:scaleY(.6) }
    27% { transform:scaleY(1.02) }
    50% { transform:scaleY(.4) }
    65% { transform:scaleY(.78) }
    86% { transform:scaleY(.56) }
  }
  @keyframes dv-stream-tide {
    0%,100% { transform:translateY(-3px) scaleY(.96) }
    38% { transform:translateY(6px) scaleY(.84) }
    72% { transform:translateY(1px) scaleY(1.03) }
  }
  @media (prefers-reduced-motion:reduce) {
    .dv-stream-motion { animation:none !important; }
  }
`;

function play({ animated, speed, reverse }: ArtProps, name: 'run' | 'flash' | 'level' | 'tide', period: number, offset = 0) {
  if (!animated || speed <= 0) return {};
  const ease = name === 'run' ? 'linear' : 'ease-in-out';
  return {
    className: 'dv-stream-motion',
    style: {
      transformOrigin: name === 'level' ? '300px 90px' : '300px 80px',
      animation: `dv-stream-${name} ${period / speed}s ${ease} ${-offset / speed}s infinite ${reverse ? 'reverse' : 'normal'}`,
    },
  };
}

function Light({ uid, p, s }: ArtProps) {
  return <>
    <style>{motion}</style>
    <radialGradient id={`${uid}-light`}>
      <stop stopColor={p} />
      <stop offset=".26" stopColor={p} stopOpacity=".52" />
      <stop offset=".6" stopColor={s} stopOpacity=".22" />
      <stop offset="1" stopColor={s} stopOpacity="0" />
    </radialGradient>
  </>;
}

export function PulseDivider(props: ArtProps) {
  const { uid, p, s, ink, step, n, glow } = props;
  const light = `url(#${uid}-light)`;
  const blade = `url(#${uid}-blade)`;
  return <g strokeLinejoin="round">
    <defs>
      <Light {...props} />
      <linearGradient id={`${uid}-blade`} gradientUnits="userSpaceOnUse" x1="14" x2="273">
        <stop stopColor={s} stopOpacity="0" />
        <stop offset=".46" stopColor={s} stopOpacity=".6" />
        <stop offset=".85" stopColor={p} />
        <stop offset="1" stopColor={ink} />
      </linearGradient>
      <linearGradient id={`${uid}-ice`} x1=".3" y1="0" x2=".78" y2=".96">
        <stop stopColor={ink} />
        <stop offset=".32" stopColor={p} />
        <stop offset=".7" stopColor={s} />
        <stop offset="1" stopColor={p} />
      </linearGradient>
    </defs>
    <g fill={light} opacity={glow}>
      <ellipse cx="300" cy="80" rx="290" ry="18" />
      <ellipse cx="300" cy="80" rx="105" ry="71" />
    </g>
    {[false, true].map(flip => <g key={String(flip)} transform={flip ? 'translate(600) scale(-1 1)' : undefined}>
      <path d="M17 67H114L123 73H193L204 66H225M72 96H129L137 90H183L193 96H212"
        stroke={blade} strokeWidth={step * .8} />
      <path d="M13 80L247 77L254 80L247 83Z" fill={blade} />
      <path d="M30 80H252" stroke={blade} strokeWidth={step * 1.1} />
      <path d="M29 80H249" pathLength="100" stroke={ink} strokeWidth={step * 1.1}
        strokeDasharray="1 2 12 85" {...play(props, 'run', 2.6, .87)} />
      <g fill={p}>
        {Array.from({ length: n }, (_, i) => {
          const x = 48 + i * (116 / n);
          return <path key={i} d={`M${x} 76v-${i % 5 === 0 ? 6 : 2.5}M${x} 84v${i % 5 === 0 ? 4 : 1.5}`}
            stroke={p} strokeWidth={step * .83} opacity={.25 + .57 * i / n} />;
        })}
        <path d="M24 80l8 -3 4 3 -4 3Z M120 67l-4 -2 -4 2 4 2Z" />
        <path d="M148 60h52l13 -6h27l22 12" fill="none" stroke={p} strokeWidth={step * .7} opacity=".65" />
        <path d="M160 63h27l6 -3h-24Z M219 54l5 -3h12l5 3Z" opacity=".75" />
      </g>
      {/* Layered blades with alternating polished and translucent facets. */}
      <path d="M102 46L229 59L259 76L202 70Z" fill={blade} opacity=".45" />
      <path d="M102 46L229 59L242 66L202 63Z" fill={blade} />
      <path d="M142 51L225 59L241 66" stroke={ink} strokeWidth={step * .78} opacity=".8" />
      <path d="M124 107L218 87L257 85L229 99Z" fill={blade} opacity=".68" />
      <path d="M124 107L218 87L244 86L203 96Z" fill={blade} />
      <path d="M138 104L218 87L247 85" stroke={blade} strokeWidth={step * 1.1} />
      <path d="M200 116L249 94L276 90L243 103Z M216 40L249 50L277 70L247 55Z" fill={blade} opacity=".67" />
      <path d="M225 44L251 51L270 65M215 110L248 95" stroke={p} strokeWidth={step * .7} />
      {[0, 1, 2].map(i => <path key={i} transform={`translate(${i * 9},0)`}
        d="M226 71L241 80L226 89L234 80Z" fill={i === 2 ? ink : p} {...play(props, 'flash', 1.9, 1.8 - i * .16)} />)}
      <path d="M294 32L257 78V82L294 128L264 80Z" fill={blade} />
      <path d="M280 42L251 77V83L280 118M300 18L300 28L266 69M300 142V132L266 91"
        stroke={p} strokeWidth={step * .8} opacity=".7" />
      <path d="M266 80L300 36V124Z" fill={s} fillOpacity=".23" stroke={p} strokeWidth={step} />
      <path d="M269 80L300 40L284 77Z M269 80L284 84L300 120Z" fill={p} />
      <path d="M282 76L300 40L300 58Z M269 80L284 77L300 80Z" fill={ink} />
      <path d="M270 80L283 83L300 119L280 91Z" fill={s} fillOpacity=".7" />
      <path d="M279 80L300 54V106Z" fill={s} stroke={ink} strokeWidth={step * .64} />
    </g>)}
    <path d="M300 56L320 80L300 104L280 80Z" fill={`url(#${uid}-ice)`} />
    <path d="M300 56V80H280Z M300 104V80H320Z" fill={ink} opacity=".7" />
    <path d="M300 66L310 80L300 94L290 80Z" fill={ink} />
    <g {...play(props, 'flash', 2.6)}>
      <ellipse cx="300" cy="80" rx="116" ry="6" fill={light} opacity={glow} />
      <path d="M230 80L298 78L300 45L302 78L370 80L302 82L300 115L298 82Z" fill={ink} />
      <path d="M300 12l3 6 -3 6 -3 -6Z M300 148l3 -6 -3 -6 -3 6Z" fill={p} />
    </g>
  </g>;
}

export function FlowConduit(props: ArtProps) {
  const { uid, p, s, ink, step, n, glow } = props;
  const light = `url(#${uid}-light)`;
  const tube = `url(#${uid}-tube)`;
  const routes = [
    'M12 63H78C119 63 113 119 164 119H206C251 119 256 49 310 49H427C458 49 467 80 502 80H588',
    'M12 99H65C105 99 111 43 160 43H197C267 43 248 120 326 120H402C449 120 458 63 507 63H588',
    'M12 80H103C156 80 138 61 187 61H210C249 61 265 97 301 97H352C408 97 407 35 461 35H570',
    'M31 127H99C150 127 152 80 205 80H396C446 80 443 106 493 106H588',
  ];
  const nodes = [[103, 80], [166, 43], [186, 119], [273, 80], [352, 97], [420, 49], [502, 80], [539, 106]];
  return <g strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <Light {...props} />
      <linearGradient id={`${uid}-tube`} gradientUnits="userSpaceOnUse" x1="12" x2="588">
        <stop stopColor={s} stopOpacity="0" />
        <stop offset=".15" stopColor={p} />
        <stop offset=".38" stopColor={s} />
        <stop offset=".56" stopColor={p} />
        <stop offset=".68" stopColor={ink} />
        <stop offset=".83" stopColor={p} />
        <stop offset="1" stopColor={s} stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${uid}-lens`} cx=".36" cy=".29" r=".72">
        <stop stopColor={ink} />
        <stop offset=".28" stopColor={p} />
        <stop offset=".8" stopColor={s} />
        <stop offset="1" stopColor={p} />
      </radialGradient>
    </defs>
    <ellipse cx="300" cy="80" rx="286" ry="70" fill={light} opacity={glow * .35} />
    <g stroke={tube} strokeWidth={step * .8} opacity=".72">
      <path d="M20 45H90L111 24H213L232 43H260L273 56H367M74 136H221L250 107H273M364 136H465L482 119H584" />
      <path d="M20 52H89L111 30H210L231 51H260L274 65H366M297 110H391L425 76M384 24H505L529 48H584"
        strokeDasharray="2 4" />
      {Array.from({ length: n }, (_, i) => {
        const x = 124 + 350 * i / (n - 1);
        return <path key={i} d={`M${x} 19v${i % 4 === 0 ? 5 : 2}M${600 - x} 141v-${i % 4 === 0 ? 5 : 2}`} stroke={p} opacity=".58" />;
      })}
    </g>
    {routes.map((d, i) => {
      const width = [6, 9, 5, 11][i] * (.7 + step * .3);
      return <g key={d}>
        <path d={d} stroke={tube} strokeWidth={width + 12} opacity={glow * .11} />
        <path d={d} stroke={tube} strokeWidth={width + 5} opacity={glow * .16} />
        <path d={d} stroke={tube} strokeWidth={width} opacity=".72" />
        <path d={d} stroke="#041926" strokeWidth={width * .77} opacity=".83" />
        <path d={d} stroke={tube} strokeWidth={width * .52} opacity={i % 2 ? .78 : .41} />
        <path d={d} transform={`translate(0 -${width * .26})`} stroke={tube} strokeWidth={step * .92} />
        <path d={d} pathLength="100" stroke={ink} strokeWidth={step * .8} strokeDasharray=".1 2.4" opacity=".6" />
        <g {...play(props, 'run', 5.6 - i * .65, .94 * i + .15)}>
          <path d={d} pathLength="100" stroke={p} strokeDasharray="9 24 9 24 9 25" strokeWidth={width * .6} opacity=".65" />
          <path d={d} pathLength="100" stroke={ink} strokeDasharray="5 .7 .5 .7 .3 25.8 5 .7 .5 .7 .3 25.8 5 .7 .5 .7 .3 26.8"
            strokeWidth={width * .25} />
        </g>
      </g>;
    })}
    {nodes.map(([x, y], i) => <g key={x} transform={`translate(${x} ${y})`}>
      <ellipse rx="36" ry="26" fill={light} opacity={glow} />
      <circle r="11.5" stroke={p} strokeWidth={step} strokeDasharray="9 3 1 5" opacity=".84" />
      <circle r="8.8" fill="#051925" stroke={s} strokeWidth={step * 1.5} />
      <circle r="6.6" fill={`url(#${uid}-lens)`} stroke={p} strokeWidth={step} />
      <g {...play(props, 'flash', 2.3, 2 - i * .25)}>
        <path d="M-23 0L-3 -1L0 -4L3 -1L23 0L3 1L0 4L-3 1Z" fill={ink} />
        <circle r="3.3" fill={ink} />
      </g>
    </g>)}
  </g>;
}

export function Equalizer(props: ArtProps) {
  const { uid, p, s, ink, n, glow, step } = props;
  const stride = 544 / n;
  const w = Math.min(32, stride * .76);
  const gap = Math.min(2.6, step * 1.14);
  const segment = 6;
  const light = `url(#${uid}-light)`;
  return <g>
    <defs>
      <Light {...props} />
      <linearGradient id={`${uid}-heat`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-65">
        <stop stopColor={p} />
        <stop offset=".36" stopColor={p} stopOpacity=".86" />
        <stop offset=".78" stopColor={s} />
        <stop offset="1" stopColor={ink} />
      </linearGradient>
      <linearGradient id={`${uid}-wake`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={s} stopOpacity=".7" />
        <stop offset=".32" stopColor={p} stopOpacity=".54" />
        <stop offset="1" stopColor={p} stopOpacity="0" />
      </linearGradient>
      <pattern id={`${uid}-steps`} patternUnits="userSpaceOnUse" width="600" height={segment}>
        <rect width="600" height={segment - gap} fill="white" />
      </pattern>
      <mask id={`${uid}-slits`} maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="160">
        <rect width="600" height="160" fill={`url(#${uid}-steps)`} />
      </mask>
    </defs>
    <ellipse cx="300" cy="90" rx="291" ry="60" fill={light} opacity={glow * .5} />
    <g stroke={s} strokeWidth={step} opacity=".7">
      <path d="M11 81H17V99H11M589 81H583V99H589M30 140H96M504 140H570" />
      <path d="M103 140H497M29 40H101M499 40H571" strokeDasharray="1 6" opacity=".58" />
    </g>
    <g mask={`url(#${uid}-slits)`}>
      {Array.from({ length: n }, (_, i) => {
        const t = (i + .5) / n;
        const x = 28 + i * stride + (stride - w) / 2;
        const peak = .58 + .25 * Math.sin(t * 23 - 2.3) + .18 * Math.cos(t * 62.6) + .13 * Math.sin(i * 5.3);
        const h = segment * Math.max(2, Math.min(11, Math.round(2 + 10 * peak * Math.sin(t * Math.PI) ** .55)));
        return <g key={i} {...play(props, 'level', 1.9 + .4 * Math.cos(i * .47), i * .17)}>
          <g transform={`translate(${x} 90)`}>
            <rect width={w} height={h} y={-h} fill={`url(#${uid}-heat)`} />
            <rect width={w * .14} height={h} y={-h} fill={ink} opacity=".32" />
            <path d={`M${w * .73} 0V${-h}l${w * .27} -2V0Z`} fill="#3a0918" opacity=".4" />
            <path d={`M0 ${-h}l${w * .23} -2h${w * .77}l-${w * .27} 2Z`} fill={ink} />
            <rect width={w} height={2 * step} y={-h - segment} fill={h > 36 ? ink : s} />
            <rect width={w} height={h * .81} fill={`url(#${uid}-wake)`} />
          </g>
        </g>;
      })}
    </g>
    <ellipse cx="300" cy="90" rx="291" ry="8" fill={light} opacity={glow} />
    <path d="M12 90L300 88.7L588 90L300 91.3Z" fill={s} />
    <path d="M33 90H567" stroke={ink} strokeWidth={step * .95} pathLength="100" strokeDasharray="1 1 12 36"
      {...play(props, 'run', 4.2)} />
  </g>;
}

// Each family of Bézier curves pinches to a different waist as it crosses the other two.
function filament(family: number, t: number) {
  if (family === 0) {
    return `M10 ${91 + 22*t} C103 ${94 + 23*t} 127 ${-12 + 82*t} 214 ${43 + 16*t} S348 ${169 - 68*t} 421 ${110 - 32*t} S522 ${20 + 62*t} 590 ${62 - 6*t}`;
  }
  if (family === 1) {
    return `M10 ${69 - 18*t} C103 ${14 + 89*t} 132 ${146 - 16*t} 218 ${109 - 47*t} S328 ${-6 + 66*t} 408 ${62 + 7*t} S524 ${152 - 68*t} 590 ${91 - 20*t}`;
  }
  return `M10 ${85 - 8*t} C95 ${72 - 48*t} 124 ${136 - 22*t} 202 ${92 + 25*t} S327 ${28 - 31*t} 413 ${83 - 16*t} S525 ${115 + 50*t} 590 ${86 + 10*t}`;
}

export function AuroraRibbon(props: ArtProps) {
  const { uid, p, s, ink, n, glow, step } = props;
  const light = `url(#${uid}-light)`;
  const strands = n + 6;
  return <g strokeLinecap="round">
    <defs>
      <Light {...props} />
      {[p, s, ink].map((color, i) => <linearGradient key={i} id={`${uid}-silk-${i}`} gradientUnits="userSpaceOnUse" x1="10" x2="590">
        <stop stopColor={p} stopOpacity="0" />
        <stop offset=".12" stopColor={color} stopOpacity=".64" />
        <stop offset=".24" stopColor={i === 1 ? p : s} />
        <stop offset=".4" stopColor={color} />
        <stop offset=".58" stopColor={i === 1 ? s : p} />
        <stop offset=".73" stopColor={i === 2 ? ink : s} />
        <stop offset=".86" stopColor={color} />
        <stop offset="1" stopColor={s} stopOpacity="0" />
      </linearGradient>)}
    </defs>
    <g opacity={glow * .46} fill={light}>
      <ellipse cx="206" cy="63" rx="174" ry="54" />
      <ellipse cx="363" cy="98" rx="184" ry="53" />
    </g>
    {[2, 1, 0].map(family => {
      const silk = `url(#${uid}-silk-${family})`;
      const ridge = filament(family, .21);
      return <g key={family} {...play(props, 'tide', 7.4 + family * .66, family * 3.1)}>
        <g stroke={silk} opacity={glow}>
          <path d={ridge} strokeWidth="24" opacity=".055" />
          <path d={ridge} strokeWidth="13" opacity=".083" />
          <path d={ridge} strokeWidth="5" opacity=".14" />
        </g>
        {Array.from({ length: strands }, (_, i) => {
          const t = i / (strands - 1);
          const density = Math.abs(Math.cos(t * Math.PI * 1.5 - .61));
          return <path key={i} d={filament(family, t)} stroke={silk} strokeWidth={step * (.44 + .56 * density)}
            opacity={(family === 2 ? .53 : .88) * (.28 + .72 * density ** 3)} />;
        })}
        <path d={ridge} stroke={silk} strokeWidth={1.6 * step} />
        <path d={ridge} stroke={ink} strokeWidth={1.25 * step} pathLength="100"
          strokeDasharray=".25 .5 1 .5 6 41.75" opacity=".91" {...play(props, 'run', 8 + family * 1.25, 2.3 + family * 2.5)} />
        <path d={filament(family, .95)} stroke={silk} strokeWidth={step * 2} pathLength="100"
          strokeDasharray=".05 1.95" {...play(props, 'run', 24 + family * 6, family * 4)} />
      </g>;
    })}
    {Array.from({ length: n * 2 }, (_, i) => {
      const x = 64 + (i * 137.1) % 470;
      const y = 80 + 49 * Math.sin(2.3 * i) + 11 * Math.cos(i * .4);
      return <g key={i} transform={`translate(${x} ${y})`}>
        <g {...play(props, 'flash', 2.5 + (i % 4) * .4, i * .19)}>
          {i % 8 === 0 ? <>
            <ellipse rx="13" ry="11" fill={light} opacity={glow} />
            <path d="M0 -5L1 -1L7 0L1 1L0 5L-1 1L-7 0L-1 -1Z" fill={ink} />
          </> : <circle r={.54 + (i % 3) * .32} fill={i % 2 ? s : ink} opacity=".85" />}
        </g>
      </g>;
    })}
  </g>;
}
