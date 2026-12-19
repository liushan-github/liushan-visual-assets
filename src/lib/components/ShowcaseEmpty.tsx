import type { ReactNode } from 'react';
import type { Paint } from './EmptyIcons';
import type { ShowcaseEmptyVariant } from './ShowcaseStates';

const ink = '#061635', white = '#FAFDFF';

function Lens({x,y,r=7,p}:{x:number;y:number;r?:number;p:Paint}) {
  return <g transform={'translate('+x+' '+y+') scale('+r/8+')'}>
    <circle r="22" fill={p.pulse} opacity={p.intensity}/>
    <path d="M0 -9Q.8 -.7 14 0Q.8 .7 0 9Q-.8 .7-14 0Q-.8-.7 0-9" fill="white"/>
  </g>;
}

function PowerOff(p:Paint) {
  const shell = (socket:boolean)=><g transform={socket?'scale(-1 1)':undefined}>
    <path d="M-61 0H-75Q-88 0-88 14V24Q-88 33-95 35" stroke={p.shade} strokeWidth="12"/>
    <path d="M-61 -4H-75Q-91-4-91 13V24Q-91 31-96 33" stroke={p.primary} strokeWidth="1.6"/>
    <rect x="-74" y="-11" width="27" height="22" rx="6" fill={p.light} stroke={p.rim}/>
    <path d="M-70-8V8M-66-9V9M-62-10V10" stroke={ink} strokeOpacity=".7" strokeWidth="2.3"/>
    <path d="M-62-15L-49-25H-27V25H-49L-62 15Z" fill={p.shade} stroke={p.rim} strokeWidth="2"/>
    <path d="M-61-14L-48-24H-28V-5H-61Z" fill={p.reflection}/>
    <path d="M-59 11H-35V20H-49Z" fill={ink} opacity=".65"/>
    <path d="M-55-14H-38M-50 15H-41" stroke={white} strokeWidth="2"/>
    {!socket&&[-11,11].map(y=><rect key={y} x="-28" y={y-4} width="18" height="8" rx="2" fill={p.shine} stroke={white} strokeWidth="1.3"/>)}
    <rect x="-35" y="-30" width="11" height="60" rx="3" fill={p.light} stroke={p.primary} strokeWidth="1.5"/>
    <path d="M-32-26V13" stroke={white} strokeWidth="1.4"/>
    {socket&&<path d="M-24-17V-5M-24 5V17" stroke={ink} strokeWidth="3.5"/>}
  </g>;
  return <>
    <g transform="translate(110 97) rotate(-26)">
      {shell(false)}{shell(true)}
      <circle cx="5" r="41" fill={p.pulse} opacity={p.intensity} data-blink=""/>
      <g data-blink="">
        <path d="M0-26L-6-43M13-21L23-39M-5 25L-13 41M10 26L16 42" stroke={p.primary} strokeWidth="3"/>
        <path d="M8-29L-4 3H6L2 26L18-4H9L16-29Z" fill={p.light} stroke={white} strokeWidth="1.7"/>
      </g>
      <Lens x={-32} y={-22} p={p}/><Lens x={29} y={24} p={p} r={5}/>
    </g>
  </>;
}

function AccessSeal(p:Paint) {
  // Nested lacquer panels with a metal shackle and ruyi cloud terminals.
  const body = 'M56 73L66 63H154L164 73V138L151 151H69L56 138Z';
  const clouds = <path d="M85 121H38Q23 121 23 110Q23 101 34 101Q36 85 52 87Q66 87 66 102H59Q57 95 52 95Q43 95 43 104Q43 111 54 111H85M34 129H72" stroke={p.shine} strokeWidth="3"/>;
  return <>
    {clouds}<g transform="translate(220 0) scale(-1 1)">{clouds}</g>
    <path d="M77 85V56A33 33 0 0 1 143 56V85" stroke={p.secondary} strokeWidth="18"/>
    <path d="M77 83V56A33 33 0 0 1 143 56V83" stroke={p.shine} strokeWidth="14"/>
    <path d="M73 64V56A37 37 0 0 1 147 56V65" stroke={white} strokeWidth="2"/>
    <path d={body} transform="translate(0 6)" fill={p.shade} stroke={p.rim} strokeWidth="2"/>
    <path d={body} fill={ink} stroke={p.rim} strokeWidth="3"/>
    <path d={body} fill={p.secondary} fillOpacity=".67" stroke={p.primary} strokeWidth="1.5"/>
    <path d="M57 74L67 64H153L163 74V107L110 94L57 107Z" fill={p.reflection}/>
    <path d="M62 91V78L71 70H85M135 70H149L158 78V91M62 122V135L71 144H85M135 144H149L158 135V122" stroke={p.primary} strokeWidth="2.5"/>
    {[-1,1].map(j=><path key={j} d="M-47 0L-40-7L-33 0L-40 7Z" transform={'translate(110 107) scale('+j+' 1)'} fill={p.light} stroke={p.primary}/>)}
    <path d="M110 65L150 107L110 149L70 107Z" fill={p.shine} stroke={white} strokeWidth="1.2"/>
    <circle cx="110" cy="107" r="29" fill={p.well} stroke={ink} strokeWidth="2"/>
    <circle cx="110" cy="107" r="26" stroke={p.primary} strokeWidth="2.5" strokeDasharray="4 3"/>
    <path d="M105 108A10 10 0 1 1 115 108L119 123H101Z" fill={p.shine} stroke={white} strokeWidth="1.4"/>
    <g data-blink=""><Lens x={84} y={36} r={8} p={p}/><Lens x={146} y={147} p={p}/></g>
  </>;
}

function IceFolder(p:Paint) {
  return <>
    <path d="M39 140L31 58Q31 48 40 48H84L99 61H168Q179 61 179 70V147Q179 157 165 157H53Z" fill={p.shade} stroke={p.rim} strokeWidth="2.5"/>
    <path d="M36 58H78L89 67H50" fill={p.reflection}/>
    <path d="M58 146L48 75H171V140" fill={ink} stroke={p.primary} strokeOpacity=".84" strokeWidth="2"/>
    <g data-lift="">
      <path d="M78 101V34L86 26H129L145 42V101Z" fill={p.glass} stroke={p.primary} strokeDasharray="5 5" strokeWidth="1.7"/>
      <path d="M128 26V42H145" fill={p.light} stroke={p.primary} strokeWidth="1.6"/>
      <path d="M96 60H128" stroke={white} strokeWidth="6"/>
      <path d="M64 71V51M158 72V58" stroke={p.primary} strokeDasharray="1 6" strokeWidth="2"/>
      <Lens x={85} y={28} p={p} r={5}/>
    </g>
    <path d="M39 146L55 92Q57 85 66 85H187Q197 85 194 95L176 151Q173 158 164 158H49Q37 158 39 146Z" fill={ink} stroke={p.rim} strokeWidth="2.4"/>
    <path d="M41 146L57 93Q58 88 67 88H187Q194 88 191 95L173 150Q171 155 164 155H49Q39 155 41 146Z" fill={p.light}/>
    <path d="M42 144L58 93Q59 88 67 88H142L93 135Z" fill={p.reflection}/>
    <path d="M86 137L114 103L123 118L135 111L153 137Z" fill={white} opacity=".94"/>
    <path d="M114 103L123 118L113 136H105ZM135 111L132 135H151Z" fill={p.shade}/>
    <path d="M60 141H163M60 146H130" stroke={p.primary} strokeWidth="1.3"/>
    <Lens x={176} y={87} p={p}/>
  </>;
}

function Media(p:Paint) {
  return <>
    <g transform="rotate(-7 110 99)">
      <path d="M44 42H179L167 56H36Z" fill={p.light} stroke={p.rim} strokeWidth="1.6"/>
      <path d="M167 56L179 42V132L167 146Z" fill={p.shade} stroke={p.rim} strokeWidth="2"/>
      <rect x="31" y="53" width="137" height="96" rx="7" fill={ink} stroke={p.rim} strokeWidth="2.8"/>
      <rect x="35" y="57" width="129" height="88" rx="4" fill={p.glass}/>
      {[60,134].map(y=><g key={y}>
        {Array.from({length:10},(_,i)=><rect key={i} x={40+i*12.2} y={y} width="8" height="7" rx="1" fill={i%3===1?white:p.primary} opacity={1-i*.05}/>)}
      </g>)}
      <rect x="38" y="72" width="123" height="57" rx="2" fill={ink} stroke={p.shine} strokeWidth="1.4"/>
      <path d="M72 111A28 28 0 0 1 128 111Z" fill={p.light}/>
      <path d="M71 94H128M71 99H128M71 105H129" stroke={ink} strokeWidth="2.6"/>
      <path d="M39 110H159M39 115H159M39 122H159M74 111L46 128M88 111L75 128M100 111V128M115 111L129 128M128 111L155 128" stroke={p.secondary} strokeWidth="1.4"/>
      <path d="M88 84L117 100L88 117Z" fill={white} stroke={ink} strokeWidth="2"/>
      <Lens x={43} y={54} p={p}/>
    </g>
    <g data-lift="">
      <circle cx="157" cy="131" r="32" fill={p.pulse} opacity={p.intensity}/>
      <circle cx="157" cy="131" r="26" fill={p.shine} stroke={white} strokeWidth="1.8"/>
      <circle cx="157" cy="131" r="21" fill={p.well} stroke={ink} strokeWidth="2"/>
      <path d="M146 131H168" stroke={white} strokeWidth="5"/>
    </g>
  </>;
}

function Maintenance(p:Paint) {
  const teeth = Array.from({length:10},(_,i)=>'rotate('+i*36+')');
  const gear = <g>
    {teeth.map(t=><path key={t} transform={t} d="M-14-46L-11-63H11L14-46Z" fill={p.shade} stroke={p.rim} strokeWidth="2"/>)}
    <circle r="52" fill={p.light} stroke={p.primary} strokeWidth="2"/>
    <circle r="44" fill={p.shade} stroke={ink} strokeWidth="2"/>
    <circle r="40" stroke={p.primary} strokeWidth="2.5" strokeDasharray="2.5 6"/>
    <circle r="32" fill={p.well} stroke={p.rim} strokeWidth="2"/>
    <circle r="24" fill={ink} stroke={p.secondary} strokeWidth="4"/>
    {teeth.map(t=><path key={t} transform={t} d="M-7-58H7" stroke={white} strokeWidth="2"/>)}
  </g>;
  return <>
    <g transform="translate(101 90)"><g data-cog="">{gear}</g></g>
    <g transform="translate(140 117) rotate(39)">
      <path d="M-10 -13A29 29 0 0 1-12-67L-12-40L0-31L12-40V-67A29 29 0 0 1 10-13L14 46A14 14 0 0 1-14 46Z" stroke={ink} strokeWidth="8" fill={ink}/>
      <path d="M-10 -13A29 29 0 0 1-12-67L-12-40L0-31L12-40V-67A29 29 0 0 1 10-13L14 46A14 14 0 0 1-14 46Z" fill={p.light} stroke={p.rim} strokeWidth="2.4"/>
      <path d="M-7-15L-10 42M16-57Q30-37 12-22" stroke={white} strokeWidth="2"/>
      <path d="M0-9V28" stroke={ink} strokeWidth="7"/><path d="M0-8V27" stroke={p.primary} strokeWidth="2"/>
      <circle cy="45" r="7" fill={ink} stroke={p.primary} strokeWidth="1.7"/>
    </g>
    <Lens x={70} y={48} p={p}/>
  </>;
}

function StarOrbit(p:Paint) {
  const orbit='M22 128C-3 80 164 40 194 66C222 94 43 165 22 128Z';
  const star='M110 24L133 67L181 75L147 111L153 159L110 137L67 159L73 111L39 75L87 67Z';
  const hollow='M110 56L122 81L150 86L130 106L134 132L110 119L86 132L90 106L70 86L98 81Z';
  return <>
    <path d={orbit} stroke={p.primary} strokeOpacity=".46" strokeWidth="2"/>
    <g data-lift="">
      <path d={star} transform="translate(0 7)" stroke={p.rim} strokeWidth="2" fill={p.shade}/>
      <path d={star} fill={p.light} stroke={p.rim} strokeWidth="2.6"/>
      <path d="M110 24L133 67L123 82L110 56ZM181 75L147 111L130 105L150 86ZM153 159L110 137V119L134 132ZM67 159L73 111L90 106L86 132ZM39 75L87 67L98 81L70 86Z" fill={p.shade}/>
      <path d={hollow} stroke={p.primary} strokeWidth="2" fill={ink}/>
      <path d={hollow} fill={p.reflection} opacity=".4"/>
      <Lens x={111} y={28} r={9} p={p}/>
    </g>
    <path d="M194 66C222 94 43 165 22 128" stroke={p.shine} strokeWidth="3.2"/>
    <circle cx="164" cy="98" r="8" fill={p.light} stroke={p.primary} strokeWidth="1.5"/>
    <g data-blink=""><Lens x={46} y={136} p={p}/><Lens x={183} y={53} r={5} p={p}/></g>
  </>;
}

export const showcaseDrawings = {
  'power-off': PowerOff, 'access-denied': AccessSeal, 'no-files': IceFolder,
  'no-media': Media, maintenance: Maintenance, 'no-favorites': StarOrbit,
} satisfies Record<ShowcaseEmptyVariant, (p: Paint) => ReactNode>;

