import { useId, type ReactNode } from 'react';
import type { BaseDvConfig, EmptyVariant } from '../types';
import { resolveThemedConfig, useDvTheme } from '../DvThemeProvider';
import { stateValues } from './ShowcaseStates';
import { showcaseDrawings } from './ShowcaseEmpty';
import { dur } from '../utils/color';

export const EMPTY_STATE_PALETTES = {
  'no-data': { primaryColor: '#58ECFF', secondaryColor: '#2372FA' },
  'signal-lost': { primaryColor: '#87CFFF', secondaryColor: '#5369F7' },
  'awaiting-data': { primaryColor: '#68FFDA', secondaryColor: '#119ACB' },
  ...stateValues(({ primaryColor, secondaryColor }) => ({ primaryColor, secondaryColor })),
  'filtered-out': { primaryColor: '#CAAEFF', secondaryColor: '#6865FF' },
} satisfies Record<EmptyVariant, Pick<BaseDvConfig, 'primaryColor' | 'secondaryColor'>>;

export interface DvEmptyIconProps {
  variant?: EmptyVariant;
  config?: Partial<BaseDvConfig & { size: number }>;
  className?: string;
  label?: string;
}

export interface Paint {
  primary: string;
  secondary: string;
  rim: string;
  light: string;
  shade: string;
  glass: string;
  reflection: string;
  shine: string;
  pulse: string;
  well: string;
  intensity: number;
}

function Material({ id, a, b }: { id: string; a: string; b: string }) {
  return <defs>
    <linearGradient id={id+'-rim'} x1=".18" x2=".84" y1=".03" y2=".94">
      <stop stopColor="#fff"/><stop offset=".29" stopColor={a}/>
      <stop offset=".56" stopColor={b}/><stop offset=".9" stopColor={a}/><stop offset="1" stopColor="#fff"/>
    </linearGradient>
    <linearGradient id={id+'-light'} x1=".1" y1="0" x2=".78" y2="1">
      <stop stopColor="#fff"/><stop offset=".24" stopColor={a}/><stop offset=".64" stopColor={b}/>
      <stop offset="1" stopColor="#091C42"/>
    </linearGradient>
    <linearGradient id={id+'-shade'} x1=".2" y1=".02" x2=".78" y2="1">
      <stop stopColor={a} stopOpacity=".85"/><stop offset=".35" stopColor={b} stopOpacity=".95"/>
      <stop offset=".83" stopColor="#091E42"/><stop offset="1" stopColor={b} stopOpacity=".76"/>
    </linearGradient>
    <linearGradient id={id+'-glass'} x1=".09" y1="0" x2=".88" y2="1">
      <stop stopColor={a} stopOpacity=".68"/><stop offset=".24" stopColor={b} stopOpacity=".46"/>
      <stop offset=".56" stopColor={b} stopOpacity=".13"/><stop offset=".84" stopColor={a} stopOpacity=".28"/>
      <stop offset="1" stopColor={a} stopOpacity=".6"/>
    </linearGradient>
    <linearGradient id={id+'-reflection'} x1="0" y1=".15" x2=".9" y2=".75">
      <stop stopColor="white" stopOpacity=".67"/><stop offset=".26" stopColor={a} stopOpacity=".1"/>
      <stop offset=".48" stopColor="#fff" stopOpacity=".38"/><stop offset=".49" stopColor="#fff" stopOpacity=".05"/>
      <stop offset=".9" stopColor={a} stopOpacity=".04"/><stop offset="1" stopColor="#fff" stopOpacity=".27"/>
    </linearGradient>
    <linearGradient id={id+'-shine'}>
      <stop stopColor={b}/><stop offset=".1" stopColor={a}/><stop offset=".22" stopColor="white"/>
      <stop offset=".38" stopColor={a}/><stop offset=".77" stopColor={b}/><stop offset="1" stopColor={a}/>
    </linearGradient>
    <radialGradient id={id+'-pulse'}>
      <stop stopColor={a} stopOpacity=".86"/><stop offset=".49" stopColor={b} stopOpacity=".38"/>
      <stop offset="1" stopColor={b} stopOpacity="0"/>
    </radialGradient>
    <radialGradient id={id+'-well'} cx=".51" cy=".32" r=".72">
      <stop stopColor="#08142E"/><stop offset=".48" stopColor="#091E3A"/>
      <stop offset=".86" stopColor={b}/><stop offset="1" stopColor={a}/>
    </radialGradient>
  </defs>;
}

function Glint({ x, y, r, paint }: { x: number; y: number; r: number; paint: Paint }) {
  return <g transform={`translate(${x} ${y}) scale(${r / 8})`}>
    <circle r="21" fill={paint.pulse} opacity={paint.intensity}/>
    <path d="M0-9Q.9-1 7 0Q.9.8 0 9Q-.9.8-7 0Q-.9-1 0-9" fill="white"/>
  </g>;
}

// The two open flaps and both visible faces meet at the same perspective corners.
function EmptyBin(p: Paint) {
  return <>
    <path d="M45 80 27 60 79 39 110 54 142 39 193 59 175 80Z" fill={p.shade} stroke={p.rim} strokeWidth="1.5"/>
    <path d="M27 60 79 39 110 54 45 80Z M110 54 142 39 193 59 175 80Z" fill={p.reflection} opacity=".65"/>
    <path d="M45 80 110 54 175 80V130L110 162 45 130Z" fill="#09182F" stroke={p.rim} strokeWidth="2"/>
    <path d="M45 80 110 54 175 80 110 109Z" fill={p.well}/>
    <path d="M52 80 110 57 168 80 110 105Z" fill="#07162A" stroke={p.primary} strokeOpacity=".6"/>
    <path d="M52 80 110 57V91L92 97Z" fill={p.secondary} opacity=".33"/>
    <path d="M110 58 168 80 128 97 110 91Z" fill={p.secondary} opacity=".16"/>
    <ellipse cx="110" cy="85" rx="44" ry="14" fill={p.pulse} opacity={p.intensity}/>
    <path d="M45 80 110 108V162L45 130Z" fill={p.light} stroke={p.primary} strokeWidth="1.4"/>
    <path d="M110 108 175 80V130L110 162Z" fill={p.shade} stroke={p.rim} strokeWidth="1.4"/>
    <path d="M49 112 107 137V156L49 128Z" fill={p.reflection} opacity=".4"/>
    <path d="m115 153 54-26v-12l-54 22z" fill={p.glass} opacity=".45"/>
    <path d="m50 125 55 26m10 1 53-25" fill="none" stroke={p.primary} opacity=".69"/>
    <path d="m51 96 57 23-13 17-45-20m119-20-57 23 14 18 43-20" fill="#041D43" opacity=".56"/>
    <path d="M45 80 110 108 93 130 24 99Z M110 108 175 80 196 99 127 130Z" fill={p.light} stroke={p.rim} strokeWidth="2.2"/>
    <path d="M45 80 110 108 93 130 24 99Z" fill={p.reflection}/>
    <path d="m42 87-12 11 61 27 12-15m13 0 12 15 60-27-12-11" fill="none" stroke="white" opacity=".46"/>
    <path d="M45 80 110 108 175 80M110 108V159" stroke="white" strokeWidth="1.6" fill="none"/>
    <path d="M63 125 81 133" stroke="#E2FAFF" strokeWidth="3.2"/>
    <path d="M151 127l3-6m2 3 3-6m2 3 3-6" stroke={p.primary} strokeWidth="1.5"/>
    <g data-lift="">
      <path d="M94 66V30Q94 26 98 26H119L129 36V66Q129 70 125 70H98Q94 70 94 66Z" fill={p.glass} stroke={p.primary} strokeWidth="1.7" strokeDasharray="4 4"/>
      <rect x="102" y="44" width="19" height="4" rx="2" fill="white"/>
      <path d="M80 64v-9m60 12v-6m-37 25v-6m14 9v-8" stroke={p.primary} strokeOpacity=".7" strokeWidth="1.7"/>
      <Glint x={139} y={39} r={6} paint={p}/>
    </g>
    <Glint x={48} y={81} r={6} paint={p}/>
  </>;
}

function LostDish(p: Paint) {
  return <>
    <ellipse cx="105" cy="153" rx="42" ry="11" fill={p.shade} stroke={p.rim} strokeWidth="1.4"/>
    <ellipse cx="105" cy="149" rx="42" ry="11" fill={p.glass} stroke={p.primary}/>
    <ellipse cx="105" cy="149" rx="33" ry="7" fill="#0A1936" stroke={p.secondary}/>
    <path d="M79 148 92 112H111L129 149Q103 159 79 148Z" fill={p.light} stroke={p.rim} strokeWidth="1.4"/>
    <path d="M101 116H111L129 149 113 151Z" fill={p.shade}/>
    <path d="m92 144 5-16 5 17z" fill={p.well}/>
    <circle cx="94" cy="116" r="19" fill={p.shade} stroke={p.rim} strokeWidth="2"/>
    <circle cx="94" cy="116" r="12" fill={p.well} stroke={p.primary}/>
    <g transform="translate(101 85) rotate(37)">
      <path d="M-66 0C-62 66 62 66 66 0Z" fill={p.light} stroke={p.rim} strokeWidth="2"/>
      <path d="M-63 8Q-33 51 16 42L0 50Q-47 48-63 8Z" fill={p.glass}/>
      <path d="M-55 16Q-43 36-16 46M-32 22Q-26 39-11 47M52 14Q43 37 19 46" fill="none" stroke="#092449" strokeWidth="1.25" opacity=".58"/>
      <ellipse rx="67" ry="21" fill={p.shine} stroke={p.primary} strokeWidth="1.8"/>
      <ellipse cy="-1" rx="63" ry="17" fill={p.well} stroke="white" strokeWidth="1.35"/>
      <ellipse cy="-1" rx="47" ry="12" fill={p.glass} stroke={p.primary} strokeOpacity=".6"/>
      <ellipse cy="-1" rx="19" ry="6.5" fill={p.shade} stroke={p.primary}/>
      <path d="M-33 7 0-39 33 7" fill="none" stroke={p.primary} strokeWidth="1.8"/>
      <rect x="-3.5" y="-38" width="7" height="38" rx="2.5" fill={p.shine}/>
      <rect x="-10" y="-43" width="20" height="12" rx="4" stroke={p.rim} fill={p.light} strokeWidth="1.5"/>
      <ellipse cy="-43" rx="9.4" ry="3.5" fill="white"/>
    </g>
    <g data-blink="" fill="none" stroke={p.primary} strokeWidth="3.5">
      <path d="M122 29Q147 30 153 53M121 15Q136 15 145 21M163 42 166 54"/>
    </g>
    <g transform="translate(159 100)">
      <circle r="34" fill={p.pulse} opacity={p.intensity}/>
      <circle r="20" fill={p.shade} stroke={p.rim} strokeWidth="2.4"/>
      <circle r="16.2" fill="#121F3D" stroke={p.primary} strokeOpacity=".54"/>
      <path d="m-6-6 12 12M-6 6 6-6" stroke="#FFD598" strokeWidth="4.5"/>
    </g>
    <Glint x={63} y={53} r={6} paint={p}/>
  </>;
}

function Hourglass(p: Paint) {
  return <>
    <path d="M60 153V161C60 180 160 180 160 161V153" fill={p.shade} stroke={p.rim} strokeWidth="1.6"/>
    <ellipse cx="110" cy="153" rx="50" ry="13.5" fill={p.well} stroke={p.primary} strokeWidth="2"/>
    <path d="M68 48V149M152 48V149" stroke={p.shine} strokeWidth="6" />
    <path d="M67 53V148M151 53V148" stroke={p.primary} strokeWidth="1.5"/>
    <path d="M72 42H148C148 81 132 82 120 94Q114 101 124 108C139 118 148 126 148 149C148 165 72 165 72 149C72 126 81 118 96 108Q106 101 100 94C88 82 72 81 72 42Z"
      fill={p.glass} stroke={p.rim} strokeWidth="2.5"/>
    <path d="M78 54C80 83 99 83 103 97L109 96C100 79 91 74 93 55ZM78 145C78 121 100 115 104 108Q89 129 90 153Z" fill={p.reflection}/>
    <path d="M83 68C90 83 107 86 109 99H111C113 86 130 83 137 68Z" fill={p.light}/>
    <ellipse cx="110" cy="68" rx="27" ry="6" fill={p.shine} stroke="white" strokeWidth="1.2"/>
    <path d="M78 147C90 142 99 131 110 130C122 131 130 141 142 147Q141 156 110 156T78 147Z" fill={p.light} stroke={p.primary}/>
    <path d="M82 147Q110 157 138 147M96 139L109 133 118 136" stroke="white" fill="none" opacity=".86"/>
    <ellipse cx="110" cy="109" rx="24" ry="38" fill={p.pulse} opacity={p.intensity}/>
    <path d="M110 98V127" stroke="white" strokeDasharray="1.7 5.3" strokeWidth="3.2" data-fall=""/>
    <path d="M110 98V129" stroke={p.primary} strokeWidth="1.2"/>
    <path d="M60 36V45C60 64 160 64 160 45V36" fill={p.shine} stroke={p.rim} strokeWidth="1.7"/>
    <ellipse cx="110" cy="36" rx="50" ry="14" fill={p.light} stroke={p.rim} strokeWidth="2"/>
    <ellipse cx="110" cy="36" rx="39" ry="9.6" fill={p.well} stroke={p.primary}/>
    <ellipse cx="110" cy="36" rx="25" ry="6" fill={p.glass} stroke={p.primary} strokeOpacity=".7"/>
    <g stroke={p.primary} strokeWidth="2" opacity=".78">
      <path d="M46 74h6M41 86h9M40 98h6M41 110h9M46 122h6M168 74h6M170 86h9M174 98h6M170 110h9M168 122h6"/>
    </g>
    <Glint x={75} y={47} r={7} paint={p}/>
    <Glint x={140} y={144} r={5} paint={p}/>
  </>;
}

function NoResults(p: Paint) {
  return <>
    <g transform="translate(8 4) rotate(-12 96 95)">
      <path d="M46 30H116L139 53V134Q139 142 131 142H46Q38 142 38 134V38Q38 30 46 30Z" fill={p.shade} stroke={p.rim} strokeWidth="1.6"/>
      <path d="M44 131V39Q44 36 48 36H111V55Q111 61 116 61H133V134H48Q44 134 44 131Z" fill={p.glass}/>
      <path d="M116 30V49Q116 54 121 54H139Z" fill={p.light} stroke={p.primary} strokeWidth="1.5"/>
      <path d="M54 53H84M54 66H99" stroke="#F1F6FF" strokeWidth="4.5"/>
      <path d="M54 82H79M54 94H70M54 106H73M54 118H85" stroke={p.primary} strokeWidth="3.5"/>
      <path d="M42 67V39Q42 34 49 34H71" fill="none" stroke="#fff" strokeWidth="1.25"/>
    </g>
    <g data-lift="">
      <g transform="translate(119 101) rotate(-44)">
        <rect x="-6" y="35" width="12" height="25" fill={p.shine} stroke={p.rim}/>
        <rect x="-10" y="52" width="20" height="42" rx="7" fill={p.light} stroke={p.rim} strokeWidth="2"/>
        <path d="M-7 58H7M-7 84H7M-5 62V80" stroke="white" strokeWidth="1.4" opacity=".72"/>
      </g>
      <circle cx="119" cy="104" r="44" fill={p.shade} stroke={p.secondary} strokeWidth="2"/>
      <circle cx="119" cy="99" r="43.8" fill={p.shine} stroke={p.rim} strokeWidth="2.3"/>
      <circle cx="119" cy="99" r="37" fill="#101C3A" stroke="white" strokeWidth="1.6"/>
      <circle cx="119" cy="99" r="35" fill={p.glass} stroke={p.primary} strokeWidth="1.5"/>
      <path d="M88 92A32 32 0 0 1 132 70L91 114Q85 104 88 92" fill={p.reflection} opacity=".68"/>
      <path d="M96 87 119 110M119 87 96 110" transform="translate(11.5 .5)" stroke={p.primary} strokeOpacity=".34" strokeWidth="10"/>
      <path d="M109 89 129 109M129 89 109 109" stroke="white" strokeWidth="5"/>
      <path d="M78 89Q85 59 114 57" fill="none" stroke="white" strokeWidth="2"/>
      <Glint x={88} y={70} r={7} paint={p}/>
    </g>
  </>;
}

const drawings: Record<EmptyVariant, (p: Paint) => ReactNode> = {
  ...showcaseDrawings,
  'no-data': EmptyBin, 'signal-lost': LostDish, 'awaiting-data': Hourglass, 'filtered-out': NoResults,
};

/** Independent, text-free SVG. Paint IDs are scoped so several palettes can share a page. */
export function DvEmptyIcon({ variant = 'no-data', config, className, label }: DvEmptyIconProps) {
  const state = Object.prototype.hasOwnProperty.call(drawings, variant) ? variant : 'no-data';
  const { primaryColor: a, secondaryColor: b, size, animated, animationSpeed, glowIntensity } =
    resolveThemedConfig({ ...EMPTY_STATE_PALETTES[state], size: 176, animated: true, animationSpeed: 1, glowIntensity: 58 }, config, useDvTheme());
  const intensity = Math.min(1, Math.max(0, glowIntensity / 100));
  const id = 'dv-empty-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const paint = (key: string) => `url(#${id}-${key})`;
  const colors: Paint = {
    primary: a, secondary: b, rim: paint('rim'), light: paint('light'), shade: paint('shade'), well: paint('well'),
    glass: paint('glass'), reflection: paint('reflection'), shine: paint('shine'), pulse: paint('pulse'), intensity,
  };
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} id={id} width={size} height={size}
      data-empty-icon={state} viewBox="0 0 220 208" fill="none" strokeLinejoin="round" strokeLinecap="round"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      <Material id={id} a={a} b={b}/>
      {animated && <style>{`
        @media (prefers-reduced-motion:no-preference) {
          #${id} [data-lift] {animation:${id}-lift ${dur(3.8,animationSpeed)} ease-in-out infinite}
          #${id} [data-blink] {animation:${id}-blink ${dur(2.9,animationSpeed)} ease-in-out infinite}
          #${id} [data-fall] {animation:${id}-fall ${dur(1.2,animationSpeed)} linear infinite}
        }
        @keyframes ${id}-lift {0%,100% {transform:translateY(0)} 50% {transform:translateY(-5px)}}
        @keyframes ${id}-blink {0%,100% {opacity:1} 48% {opacity:.34}}
        @keyframes ${id}-fall {to {stroke-dashoffset:-21}}
      `}</style>}
      {animated && state === 'maintenance' && <style>{`
        @media (prefers-reduced-motion:no-preference) {
          #${id} [data-cog] { animation:${id}-cog ${dur(32,animationSpeed)} linear infinite;transform-origin:0 0 }
        }
        @keyframes ${id}-cog { to { transform:rotate(-1turn) } }
      `}</style>}
      <ellipse cx="110" cy="107" rx="105" ry="97" fill={colors.pulse} opacity={intensity * .35}/>
      <ellipse cx="110" cy="176" rx="95" ry="25" fill={colors.pulse} opacity={intensity}/>
      <ellipse cx="110" cy="175" rx="80" ry="17" stroke={a} strokeWidth=".85" opacity=".33" strokeDasharray="2 5"/>
      <path d="M42 176C57 195 162 195 178 176M59 167C86 158 135 158 161 167" stroke={colors.shine} opacity=".74" strokeWidth="1.6"/>
      <ellipse cx="110" cy="174" rx="57" ry="10" fill={b} fillOpacity=".14" stroke={a} strokeOpacity=".47"/>
      <g data-blink="">
        <Glint x={36} y={43} r={5} paint={colors}/><Glint x={181} y={135} r={4} paint={colors}/>
        <circle cx="177" cy="37" r="2.4" fill={a}/><circle cx="43" cy="145" r="2.5" fill={a}/>
        <path d="M19 118 23 114 27 118 23 122Z M190 73 193 70 196 73 193 76Z" stroke={a} strokeWidth="1.2"/>
      </g>
      {drawings[state](colors)}
    </svg>
  );
}
