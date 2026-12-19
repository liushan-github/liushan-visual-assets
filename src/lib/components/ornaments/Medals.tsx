import type { CSSProperties } from 'react';
import type { ArtProps } from './shared';

const night = '#040c20';
const axis = (angle: number) => `rotate(${angle} 120 120)`;
const halves = ['translate(0 0)', 'translate(240 0) scale(-1 1)'];
const paint = (uid: string) => (key: string) => `url(#${uid}-${key})`;

// Signed durations let adjacent parts turn independently while sharing user controls.
function motion({ animated, reverse, speed }: ArtProps, seconds: number, kind = 'turn', phase = 0): CSSProperties {
  const duration = Math.abs(seconds) / Math.max(.1, speed);
  return {
    animationName: `dv-medal-${kind}`,
    animationDuration: `${duration}s`,
    animationDelay: `${-phase * duration}s`,
    animationDirection: reverse !== (seconds < 0) ? 'reverse' : 'normal',
    animationPlayState: animated && speed > 0 ? 'running' : 'paused',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'linear',
    transformOrigin: '120px 120px',
  };
}

function Metal({ uid, p, s, ink }: ArtProps) {
  return <defs>
    <style>{`
      @keyframes dv-medal-turn { to { transform: rotate(360deg) } }
      @keyframes dv-medal-flow { to { stroke-dashoffset: -100 } }
      @keyframes dv-medal-flash { 0%,100% { opacity: .18 } 15% { opacity: 1 } 48% { opacity: .18 } }
      @media (prefers-reduced-motion: reduce) { .dv-medal * { animation: none !important } }
    `}</style>
    <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2=".85" y2="1">
      <stop stopColor={s}/><stop offset=".18" stopColor={p}/><stop offset=".31" stopColor={ink}/>
      <stop offset=".48" stopColor={p}/><stop offset=".68" stopColor={s}/><stop offset=".88" stopColor={p}/>
      <stop offset="1" stopColor={ink}/>
    </linearGradient>
    <linearGradient id={`${uid}-cut`} x1="0" y1="0" x2="1" y2=".25">
      <stop stopColor={night}/><stop offset=".27" stopColor={s}/><stop offset=".58" stopColor={p}/>
      <stop offset=".83" stopColor={s}/><stop offset="1" stopColor={night}/>
    </linearGradient>
    <linearGradient id={`${uid}-ray`}>
      <stop stopColor={p} stopOpacity="0"/><stop offset=".46" stopColor={p}/><stop offset=".88" stopColor={ink}/>
      <stop offset="1" stopColor={p}/>
    </linearGradient>
    <radialGradient id={`${uid}-enamel`}>
      <stop stopColor={night} stopOpacity=".54"/><stop offset=".78" stopColor={night} stopOpacity=".92"/>
      <stop offset=".94" stopColor={s} stopOpacity=".18"/><stop offset="1" stopColor={p} stopOpacity=".28"/>
    </radialGradient>
    <radialGradient id={`${uid}-bloom`}>
      <stop stopColor={ink}/><stop offset=".1" stopColor={p} stopOpacity=".85"/>
      <stop offset=".42" stopColor={p} stopOpacity=".33"/><stop offset="1" stopColor={s} stopOpacity="0"/>
    </radialGradient>
    <g id={`${uid}-gem`}>
      <path d="M0 -13 10 0 0 13 -10 0Z" fill={paint(uid)('metal')} stroke={p} strokeWidth=".7"/>
      <path d="M0 -13 3 -2 -10 0Z" fill={ink} opacity=".82"/>
      <path d="M0 -13 3 -2 10 0Z" fill={s}/>
      <path d="M-10 0 3 -2 0 13Z" fill={s}/>
      <path d="M-10 0 -3 2 0 13Z" fill={night} opacity=".55"/>
      <path d="M10 0 3 -2 0 13Z" fill={p}/>
      <path d="M0 -13 3 -2 0 13" stroke={ink} strokeWidth=".8"/>
    </g>
    <g id={`${uid}-glint`}>
      <path d="M-20 0 -2 -1 0 -9 2 -1 20 0 2 1 0 9 -2 1Z" fill={ink}/>
    </g>
  </defs>;
}

export function RadarRing(props: ArtProps) {
  const { uid, p, s, ink, step, n, glow } = props;
  const fill = paint(uid);
  const divisions = 4 * Math.max(3, Math.round(n / 4));
  const ticks = divisions * 5;
  return <g className="dv-medal" strokeLinejoin="round" strokeWidth={step}>
    <Metal {...props}/>
    <circle cx="120" cy="120" r="100" fill={night} fillOpacity=".74" stroke={s} strokeOpacity=".42"/>
    <circle cx="120" cy="120" r="102" stroke={p} strokeOpacity={glow * .1} strokeWidth="7"/>
    <circle cx="120" cy="120" r="77" fill={fill('enamel')} stroke={p} strokeOpacity=".45"/>
    <circle cx="120" cy="120" r="61" stroke={p} strokeOpacity=".19"/>
    <circle cx="120" cy="120" r="64" stroke={s} strokeOpacity=".68" strokeWidth=".6" strokeDasharray="1.2 3.8"/>
    <g style={motion(props, -50)}>
      {Array.from({ length: ticks }, (_, i) => {
        const major = i % 5 === 0;
        return <path key={i} transform={axis(360 * i / ticks)} d={major ? 'M120 45v8' : 'M120 46v4'}
          stroke={major ? ink : p} strokeOpacity={major ? .95 : .62} strokeWidth={(major ? 1.7 : .85) * step}/>;
      })}
    </g>
    {/* Four independently machined shoulders, with recessed end caps. */}
    {[0, 90, 180, 270].map(angle => <g key={angle} transform={axis(angle)}>
      <path d="M129 10 A110 110 0 0 1 230 111 L226 107 A107 107 0 0 0 133 14Z" fill={fill('cut')}/>
      <path d="M142 9 A113 113 0 0 1 196 36" stroke={p} strokeOpacity=".65"/>
      <path d="M209 53 A111 111 0 0 1 228 93" stroke={p} strokeDasharray="1 3" strokeWidth={step * 2}/>
      <path d="M131 19 A102 102 0 0 1 221 109 L214 102 A96 96 0 0 0 138 26Z" fill={fill('metal')} opacity=".62"/>
      <path d="M134 21 A100 100 0 0 1 219 106" stroke={ink} strokeOpacity=".64"/>
      <path d="M133 26 A95 95 0 0 1 214 107 L205 100 A87 87 0 0 0 140 35Z" fill={fill('cut')}/>
      <path d="M144 32 A91 91 0 0 1 208 96" stroke={night} strokeOpacity=".75" strokeWidth="5"/>
      <path d="M144 32 A91 91 0 0 1 208 96" stroke={p} strokeWidth={step * 2.6} strokeDasharray="1.3 3" strokeOpacity=".75"/>
      <path d="M132 38 A83 83 0 0 1 202 108" stroke={s} strokeWidth="5" strokeOpacity=".42"/>
      <path d="M132 38 A83 83 0 0 1 202 108" stroke={p} strokeWidth={step * 1.55}/>
      <path d="M109 16 114 11H126L131 16 127 34 120 42 113 34Z" fill={night} stroke={fill('metal')}/>
      <path d="M111 17 120 22 129 17 125 33 120 39 115 33Z" fill={fill('metal')}/>
      <path d="M120 22 129 17 125 33 120 39Z" fill={s}/>
      <path d="M115 16H125M120 23V36" stroke={ink}/>
      <path d="M117 56 120 60 123 56Z" fill={p}/>
      <ellipse cx="120" cy="24" rx="15" ry="24" fill={fill('bloom')} opacity={glow * .64}/>
    </g>)}
    <g style={motion(props, 11)}>
      {[0, 180].map(angle => <g key={angle} transform={axis(angle)}>
        <path d="M62 33 A105 105 0 0 1 187 39" stroke={fill('ray')} strokeWidth={step * 2}/>
        <path d="M59 72 A78 78 0 0 1 165 56" stroke={fill('ray')} strokeWidth={step * 2}/>
        <ellipse cx="187" cy="39" rx="17" ry="12" fill={fill('bloom')} opacity={glow}/>
        <circle cx="187" cy="39" r="2.25" fill={ink}/>
        <circle cx="165" cy="56" r="1.5" fill={ink}/>
      </g>)}
    </g>
    {[0, 180].map(angle => <g key={angle} transform={axis(angle)}>
      <path d="M77 80 A59 59 0 0 1 163 80 L153 77 A54 54 0 0 0 87 77Z" fill={fill('metal')} fillOpacity=".8"/>
      <path d="M100 77H111L120 81 129 77H140" stroke={p} strokeOpacity=".6"/>
      <path d="M114 74 120 70 126 74 120 77Z" fill={ink}/>
      <ellipse cx="120" cy="74" rx="36" ry="10" fill={fill('bloom')} opacity={glow * .8}/>
    </g>)}
  </g>;
}

const hexagon = 'M120 10 215.26 65V175L120 230 24.74 175V65Z';
const hexCore = 'M120 44 185.82 82V158L120 196 54.18 158V82Z';

export function HexBadge(props: ArtProps) {
  const { uid, p, s, ink, step, n, glow } = props;
  const fill = paint(uid);
  const count = Math.max(2, Math.round(n / 3));
  return <g className="dv-medal" strokeLinejoin="round" strokeWidth={step}>
    <Metal {...props}/>
    <path d={hexagon} fill={night} fillOpacity=".84" stroke={p} strokeOpacity=".42"/>
    <path d={hexCore} fill={fill('enamel')} stroke={p}/>
    <path d="M120 51 179.76 85.5V154.5L120 189 60.24 154.5V85.5Z" stroke={s} strokeOpacity=".74"/>
    <path d="M120 56 175.43 88V152L120 184 64.57 152V88Z" stroke={p} strokeOpacity=".26" strokeDasharray="1 3"/>
    {/* Bevels use a local horizontal face. Each face meets its neighbour at a 60° cut. */}
    {[0, 60, 120, 180, 240, 300].map((angle, i) => <g key={angle} transform={axis(angle)}>
      <g transform={axis(30)}>
        <path d="M70 31H170L158 52H82Z" fill={fill('cut')} stroke={s}/>
        <path d="M70 31H170L145 39H92Z" fill={fill('metal')}/>
        <path d="M70 31 92 39 108 50 82 52Z" fill={p} opacity=".58"/>
        <path d="M92 39H145L108 50Z" fill={s} fillOpacity=".78"/>
        <path d="M145 39 170 31 158 52 108 50Z" fill={fill('metal')} opacity={i % 2 ? .82 : .42}/>
        <path d="M145 39 158 52 108 50Z" fill={night} opacity=".44"/>
        <path d="M74 32 92 39H145L166 32M108 50 145 39 158 52" stroke={ink} strokeOpacity=".62" strokeWidth={step * .68}/>
        <path d="M82 52H158L151 56H89Z" fill={s} opacity=".54"/>
        <path d="M84 52H156M90 56H110" stroke={p} strokeWidth={step * 1.2}/>
        <path d="M73 28 86 21H154L167 28 146 25H94Z" fill={fill('metal')} opacity=".7"/>
        <path d="M95 20H145L138 16H102Z" fill={s} opacity=".45"/>
        <g fill={p}>
          {Array.from({ length: count }, (_, j) => <path key={j} d="M-1 0 1 -3H3L1 0Z"
            transform={`translate(${100 + 40 * (j + .5) / count} 20)`} opacity={.95 - .6 * j / count}/>)}
        </g>
      </g>
      <path d="M99 27 120 7 141 27 132 26 120 43 108 26Z" fill={night} stroke={fill('metal')}/>
      <path d="M102 26 120 9 138 26 120 18Z" fill={fill('metal')}/>
      <path d="M105 26 120 21 135 26 120 43Z" fill={fill('cut')}/>
      <path d="M105 26 120 32 135 26 120 43Z" fill={night} opacity=".66"/>
      <path d="M108 30 120 43 132 30" stroke={ink} strokeOpacity=".74"/>
      <use href={`#${uid}-gem`} transform="translate(120 26) scale(.76)"/>
      <ellipse cx="120" cy="26" rx="24" ry="24" fill={fill('bloom')} opacity={glow * .55}/>
      <use href={`#${uid}-glint`} transform="translate(120 20) scale(.62)" style={motion(props, 4, 'flash', i / 6)}/>
    </g>)}
    <g strokeLinecap="round">
      <path d={hexagon} pathLength="100" stroke={ink} strokeWidth={step * 1.6} strokeDasharray="5 45" style={motion(props, 9, 'flow')}/>
      <path d={hexCore} pathLength="100" stroke={ink} strokeWidth={step * 2} strokeDasharray="3 47" style={motion(props, -7, 'flow', .2)}/>
    </g>
    {[0, 180].map(angle => <g key={angle} transform={axis(angle)}>
      <path d="M82 84 120 62 158 84 120 71Z" fill={fill('metal')} opacity=".74"/>
      <path d="M102 80 120 73 138 80 120 77Z" fill={p}/>
      <path d="M116 83 120 80 124 83 120 86Z" fill={ink}/>
      <ellipse cx="120" cy="68" rx="42" ry="12" fill={fill('bloom')} opacity={glow}/>
    </g>)}
  </g>;
}

// Each row gives a leaf base, the tip of its outer blade, and the tip of its inner blade.
const laurel = [
  [97, 204, 47, 198, 67, 175],
  [76, 194, 28, 177, 55, 158],
  [58, 179, 15, 150, 49, 141],
  [44, 160, 7, 121, 47, 124],
  [34, 137, 6, 93, 49, 104],
  [31, 114, 12, 69, 53, 85],
  [33, 92, 24, 50, 60, 66],
  [41, 71, 42, 34, 70, 49],
];
const stem = 'M116 209C39 199 5 110 51 53';
const plate = 'M120 40 188 73V127Q188 169 120 199Q52 169 52 127V73Z';
const crown = 'M72 26 98 40 120 12 142 40 168 26 155 62Q120 51 85 62Z';

export function LaurelCrest(props: ArtProps) {
  const { uid, p, s, ink, step, n, glow } = props;
  const fill = paint(uid);
  return <g className="dv-medal" strokeWidth={step} strokeLinejoin="round">
    <Metal {...props}/>
    <defs>
      <g id={`${uid}-leaf`}>
        <path d="M0 0Q-13 -18 0 -40Q15 -13 0 0Z" fill={fill('metal')} stroke={night} strokeWidth="1.1"/>
        <path d="M0 0Q-2 -18 0 -40Q15 -13 0 0Z" fill={fill('cut')}/>
        <path d="M0 -1Q-9 -17 0 -38L-3 -15Z" fill={ink} opacity=".56"/>
        <path d="M0 -38 -1 -15 0 -1 3 -20Z" fill={p} opacity=".65"/>
        <path d="M0 -39 -1 -15 0 -1" stroke={ink} strokeWidth={step * .55}/>
      </g>
    </defs>
    <path d={plate} fill={night} fillOpacity=".9" stroke={fill('metal')} strokeWidth={step * 6}/>
    <path d={plate} fill={fill('enamel')} stroke={ink} strokeOpacity=".67"/>
    <path d="M120 50 181 79V127Q181 161 120 190Q59 161 59 127V79Z" stroke={p} strokeOpacity=".66"/>
    <path d="M120 56 177 83V126Q177 156 120 184Q63 156 63 126V83Z" stroke={s} strokeDasharray={`1 ${90 / n + 1}`} strokeWidth={step * 1.6}/>
    <path d={plate} stroke={ink} pathLength="100" strokeDasharray="7 43" strokeWidth={step * 1.5} style={motion(props, 9, 'flow')}/>
    {halves.map((mirror, side) => <g key={side} transform={mirror}>
      <path d="M110 200Q80 204 45 216L55 202 37 198Q71 191 110 200Z" fill={fill('cut')} stroke={s}/>
      <path d="M110 200 45 216 55 202Z" fill={fill('metal')}/>
      <path d={stem} stroke={s} strokeWidth={step * 3.4}/>
      {laurel.map(([x, y, ox, oy, ix, iy], i) => <g key={i} transform={`translate(${x} ${y})`}>
        {[[ox, oy], [ix, iy]].map(([tx, ty], j) => {
          const angle = Math.atan2(tx - x, y - ty) * 180 / Math.PI;
          const scale = Math.hypot(tx - x, ty - y) / 40;
          return <g key={j} transform={`rotate(${angle}) scale(${j ? -.8 : 1.14} ${scale})`}>
            <use href={`#${uid}-leaf`}/>
            <path d="M0 -1Q-12 -18 0 -40L-1 -15Z" fill={ink} fillOpacity=".48" style={motion(props, 4.6, 'flash', .85 - .07 * i)}/>
          </g>;
        })}
      </g>)}
      <path d={stem} stroke={fill('metal')} strokeWidth={step * 2}/>
      <path d={stem} stroke={ink} pathLength="100" strokeDasharray="11 89" style={motion(props, 4.6, 'flow')}/>
      <path d="M70 70 120 46 120 53 75 74Z" fill={fill('metal')}/>
      <path d="M80 153 120 171V179L104 170Z" fill={fill('cut')}/>
      <path d="M78 156 120 179" stroke={p} opacity=".65"/>
      <path d="M65 188 99 197 120 194 120 225 93 210Z" fill={fill('metal')} stroke={s}/>
      <path d="M65 188 99 197 120 219 93 204Z" fill={fill('cut')}/>
      <path d="M81 194 99 200 119 219" stroke={ink} strokeOpacity=".8"/>
    </g>)}
    <path d={crown} fill={fill('metal')} stroke={p} strokeWidth={step * 1.6}/>
    {halves.map((mirror, side) => <g key={side} transform={mirror}>
      <path d="M72 26 97 45 85 61Z" fill={s}/>
      <path d="M72 26 93 46 85 61Z" fill={night} opacity=".38"/>
      <path d="M98 40 120 12 110 50Z" fill={fill('cut')}/>
      <path d="M98 40 120 12 110 37Z" fill={ink} opacity=".7"/>
      <path d="M85 61 97 45 110 50 120 46V53Z" fill={s} opacity=".8"/>
      <path d="M72 26 98 40 120 12M85 61 97 45 110 50" stroke={ink} strokeOpacity=".88"/>
      <use href={`#${uid}-gem`} transform="translate(72 26) scale(.43)"/>
      <use href={`#${uid}-gem`} transform="translate(96 47) scale(.35)"/>
      <path d="M74 84 103 78 110 82 103 83Z" fill={fill('metal')}/>
      <path d="M100 160 105 157 110 160 105 163Z" fill={p}/>
    </g>)}
    <path d="M84 59Q120 46 156 59L154 66Q120 56 86 66Z" fill={fill('metal')} stroke={s}/>
    <path d="M86 61Q120 49 154 61" stroke={ink} strokeWidth={step * 1.4}/>
    <path d="M120 24 134 42 120 61 106 42Z" fill={night} stroke={fill('metal')} strokeWidth={step * 2}/>
    <use href={`#${uid}-gem`} transform="translate(120 42) scale(.9 1.05)"/>
    <use href={`#${uid}-gem`} transform="translate(120 13) scale(.48)"/>
    <path d="M120 187 141 206 120 233 99 206Z" fill={fill('metal')} stroke={p}/>
    <path d="M120 193 135 206 120 227 105 206Z" fill={night} stroke={s}/>
    <use href={`#${uid}-gem`} transform="translate(120 209) scale(1.1 1.16)"/>
    <use href={`#${uid}-gem`} transform="translate(120 80) scale(.62)"/>
    <use href={`#${uid}-gem`} transform="translate(120 158) scale(.53)"/>
    {[32, 61, 199].map((y, i) => <g key={y} transform={`translate(120 ${y})`}>
      <ellipse rx="42" ry="14" fill={fill('bloom')} opacity={glow * .85}/>
      <use href={`#${uid}-glint`} style={motion(props, 3.6, 'flash', i * .36)}/>
    </g>)}
  </g>;
}
