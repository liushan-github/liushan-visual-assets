import type { ArtProps } from './shared';

const range = (length: number) => Array.from({ length }, (_, i) => i);

function paints(uid: string) {
  return (name: string) => `url(#${uid}-${name})`;
}

function SignalDefs({ uid, p, s, ink, animated, speed, reverse }: ArtProps) {
  const dur = (seconds: number) => `${seconds / Math.max(.1, speed)}s`;
  const scope = `signal-${uid}`;
  const dir = reverse ? 'reverse' : 'normal';
  return <defs>
    {animated && <style>{`
      @media (prefers-reduced-motion: no-preference) {
        @keyframes ${scope}-rise { 0%,100% { transform:translateY(2px) } 45% { transform:translateY(-4px) } }
        @keyframes ${scope}-orbit { to { transform:rotate(360deg) } }
        @keyframes ${scope}-pulse { 0%,100% { opacity:.32 } 28% { opacity:1 } }
        @keyframes ${scope}-flow { to { stroke-dashoffset:-100 } }
        .${scope} .rise { animation:${scope}-rise ${dur(3.6)} ease-in-out infinite ${dir} }
        .${scope} .orbit { animation:${scope}-orbit ${dur(14)} linear infinite ${dir}; transform-origin:0 0 }
        .${scope} .pulse { animation:${scope}-pulse ${dur(2.4)} ease-in-out infinite ${dir} }
        .${scope} .flow { animation:${scope}-flow ${dur(3.2)} linear infinite ${dir} }
      }
    `}</style>}
    <radialGradient id={`${uid}-halo`}>
      <stop stopColor={ink}/><stop offset=".12" stopColor={p} stopOpacity=".85"/>
      <stop offset=".53" stopColor={p} stopOpacity=".24"/><stop offset="1" stopColor={s} stopOpacity="0"/>
    </radialGradient>
    <linearGradient id={`${uid}-rim`} x2=".91" y2=".45">
      <stop stopColor={ink}/><stop offset=".21" stopColor={p}/>
      <stop offset=".46" stopColor={s} stopOpacity=".4"/><stop offset=".76" stopColor={p} stopOpacity=".64"/>
      <stop offset="1" stopColor={ink}/>
    </linearGradient>
    <linearGradient id={`${uid}-face`} x2=".54" y2="1">
      <stop stopColor={ink}/><stop offset=".29" stopColor={p}/><stop offset=".69" stopColor={s}/>
      <stop offset=".86" stopColor={p}/><stop offset="1" stopColor={ink}/>
    </linearGradient>
    <linearGradient id={`${uid}-edge`}>
      <stop stopColor={s}/><stop offset=".22" stopColor={p}/><stop offset=".5" stopColor={ink}/>
      <stop offset=".53" stopColor={p}/><stop offset=".8" stopColor={s}/><stop offset="1" stopColor={p}/>
    </linearGradient>
    <linearGradient id={`${uid}-glass`} x2=".16" y2="1">
      <stop stopColor={p} stopOpacity=".36"/><stop offset=".32" stopColor={s} stopOpacity=".17"/>
      <stop offset=".68" stopColor={s} stopOpacity=".06"/><stop offset="1" stopColor={p} stopOpacity=".28"/>
    </linearGradient>
    <linearGradient id={`${uid}-beam`} x2="0" y2="1">
      <stop stopColor={p} stopOpacity="0"/><stop offset=".72" stopColor={p} stopOpacity=".16"/>
      <stop offset="1" stopColor={p} stopOpacity=".64"/>
    </linearGradient>
  </defs>;
}

export function CornerHud(props: ArtProps) {
  const { uid, p, s, ink, glow, n, step } = props;
  const paint = paints(uid);
  const pin = 'M83 122C79 112 47 82 47 60a36 36 0 1 1 72 0c0 22-32 52-36 62Z';
  const panel = 'M165 54l19-19h213l7 7h42l12 12v53l-15 15H221l-8-8h-35l-13-13Z';
  return <g className={`signal-${uid}`} strokeWidth={step}>
    <SignalDefs {...props}/>
    <defs>
      <radialGradient id={`${uid}-lens`} cx=".32" cy=".23" r=".79">
        <stop stopColor={ink}/><stop offset=".26" stopColor={p}/><stop offset=".77" stopColor={s}/>
        <stop offset="1" stopColor="#091739"/>
      </radialGradient>
    </defs>

    {/* Shallow turntable with a separate circular coordinate space for the rotating scale. */}
    <ellipse cx="83" cy="137" rx="82" ry="33" fill={paint('halo')} opacity={glow}/>
    <path d="M20 133a63 19 0 0 0 126 0v7a63 19 0 0 1-126 0Z" fill={paint('edge')} fillOpacity=".44"/>
    <path d="M21 140a62 19 0 0 0 124 0M36 151q47 20 94 0" stroke={s} opacity=".82"/>
    <ellipse cx="83" cy="133" rx="63" ry="19" fill="#051c39" fillOpacity=".76" stroke={paint('rim')}/>
    <g transform="translate(83 133) scale(1 .305)">
      <circle r="72" stroke={p} strokeWidth={2*step} opacity=".34"/>
      <g className="orbit">
        <circle r="72" pathLength="100" strokeDasharray="17 8 3 5 12 5" stroke={p} strokeWidth={3*step}/>
        <circle r="61" pathLength="100" strokeDasharray="10 15" stroke={ink} strokeWidth={3*step}/>
        {range(n*2).map(i => <path key={i} transform={`rotate(${180*i/n})`} d={i%4 ? 'M0 52v6' : 'M0 48v10'}
          stroke={i%4 ? p : ink} strokeWidth={i%4 ? 1.6 : 3} opacity={i%4 ? .6 : .96}/>)}
      </g>
      <circle r="43" stroke={s} strokeWidth="4"/>
      <circle r="39" stroke={p} strokeWidth="2.5"/>
    </g>
    <path d="M32 57h102l-13 76a38 11 0 0 1-76 0Z" fill={paint('beam')} opacity={.46+glow*.45}/>
    <ellipse cx="83" cy="133" rx="24" ry="7" fill={p} fillOpacity=".27" stroke={p}/>
    <ellipse cx="83" cy="133" rx="34" ry="9" fill={paint('halo')} opacity={glow}/>
    <ellipse cx="83" cy="133" rx="9" ry="2.5" fill={ink}/>
    <path d="M83 118v15M18 133H7m141 0h11" stroke={ink}/>
    <path d="M41 121v-13m88 20v-23M52 104V88m-9-9V62m80-6v25" stroke={p} strokeDasharray="2 4" opacity=".68"/>

    {/* Folded back plate and its illuminated leader. */}
    <path d={panel} transform="translate(0 5)" fill={s} fillOpacity=".19" stroke={s} strokeOpacity=".63"/>
    <path d={panel} fill="#051832" fillOpacity=".86"/>
    <path d={panel} fill={paint('glass')} stroke={paint('rim')}/>
    <path d="M166 54l18-18h212l6 6H193l-22 22v31l-5 5Zm277 67H222l-6-6h228l13-13v5Z" fill={p} opacity=".21"/>
    <path d="M172 85V58l17-17h104m142 7h8l9 9v18m0 22v7l-12 12h-28" stroke={p} opacity=".55"/>
    <path d="M103 95h26l30-30h18" stroke={s} strokeWidth={step*4} opacity=".35"/>
    <path d="M103 95h26l30-30h18" stroke={p} strokeWidth={step*1.7}/>
    <path d="M103 95h26l30-30h18" stroke={ink} pathLength="100" strokeDasharray="14 86" className="flow" strokeWidth={2*step}/>
    <circle cx="129" cy="95" r="4" fill="#0b2a45" stroke={p}/>
    <circle cx="129" cy="95" r="1.8" fill={ink}/>
    <path d="M176 59l4 6-4 6-4-6Z" fill={ink}/>
    <path d="M164 63V53l19-19h57m171 8h36l12 12v13m-1 31v10l-14 15h-38" stroke={p} strokeWidth={2*step}/>
    <path d="M187 35h45m190 88h20" stroke={ink} strokeWidth={2.5*step}/>
    <path d="M266 35l7-7h61l4 4h32M223 131h91l6-6m3 6h50" stroke={s} opacity=".84"/>
    <path d="M276 32l4-4h33l4 4Z" fill={p}/>
    {range(6).map(i => <path key={i} d={`M${376+i*5} 47l4 4h3l-4-4Z`} fill={p} opacity={.28+i*.1}/>)}
    <path d="M436 68v26m-6-18 6-6 6 6m-12 10 6 6 6-6" stroke={p} opacity=".54"/>
    <circle cx="436" cy="81" r="2.6" fill={ink} className="pulse"/>
    <ellipse cx="219" cy="35" rx="58" ry="7" fill={paint('halo')} opacity={glow}/>

    {/* The pin's blue rear bevel is visible below its polished front. */}
    <g className="rise">
      <ellipse cx="83" cy="64" rx="62" ry="65" fill={paint('halo')} opacity={glow*.8}/>
      <path d={pin} transform="translate(3 1)" fill={s} stroke={p} strokeOpacity=".62"/>
      <path d={pin} fill={paint('face')} stroke={ink} strokeOpacity=".87"/>
      <path d="M83 121 62 85l21-3 22 2Z" fill={p} opacity=".6"/>
      <path d="M83 121V83l24-8Z" fill={s} opacity=".85"/>
      <path d="M83 121c6-15 31-40 34-57l-13 12Z" fill={ink} opacity=".54"/>
      <path d="M49 66q7-32 39-40c-24-3-42 17-39 40Z" fill={ink}/>
      <path d="M53 54q8-25 36-25m10 4 7 6M57 80l17 24" stroke={ink} strokeLinecap="round" strokeWidth={2*step}/>
      <circle cx="83" cy="59" r="24" fill={paint('edge')} stroke={ink}/>
      <circle cx="83" cy="59" r="21" fill="#041939" stroke={s} strokeWidth="2"/>
      <circle cx="83" cy="59" r="17.5" stroke={p} strokeDasharray="26 5 2 3" opacity=".78"/>
      <circle cx="83" cy="59" r="12" fill={paint('lens')} stroke={p}/>
      <path d="M73 58q3-12 15-8-8 0-15 8Z" fill={ink}/>
      <circle cx="83" cy="59" r="5.5" fill={ink} className="pulse"/>
    </g>
  </g>;
}

export function DataTicker(props: ArtProps) {
  const { uid, p, s, ink, step, n, glow, speed } = props;
  const paint = paints(uid);
  const frame = 'M33 54l26-26h126l9 8h168l10-8h78l18 19-20 83-19 17H170l-9-8H40l-21-21Z';
  const bolt = 'M100 35h29L97 80h26l-56 66 17-49H57Z';
  const cell = 247/n;
  return <g className={`signal-${uid}`} strokeWidth={step} strokeLinejoin="round">
    <SignalDefs {...props}/>
    <defs>
      <linearGradient id={`${uid}-steel`} x2="0" y2="1">
        <stop stopColor="#a6b2c2"/><stop offset=".08" stopColor="#3e495c"/>
        <stop offset=".4" stopColor="#192437"/><stop offset=".74" stopColor="#354156"/>
        <stop offset=".93" stopColor="#111927"/><stop offset="1" stopColor="#647184"/>
      </linearGradient>
      <pattern id={`${uid}-warning`} width="11" height="14" patternUnits="userSpaceOnUse" patternTransform="skewX(-25)">
        <path d="M0 0h6v14H0Z" fill={p}/>
      </pattern>
    </defs>
    <path d={frame} transform="translate(0 5)" fill="#060f1b" stroke="#536479"/>
    <path d={frame} fill={paint('steel')} stroke={paint('rim')}/>
    <path d="M142 42h300l12 12-19 73-12 10H122Z" fill="#161619" stroke="#060c17" strokeWidth="4"/>
    <path d="M142 42h300l12 12-19 73-12 10H122Z" fill={paint('glass')} fillOpacity=".6" stroke={s} strokeOpacity=".74"/>
    <path d="M168 49h260l-15 61H152Z" fill="#150f16" opacity=".42"/>
    <path d="M145 28h40l9 8h168l10-8h40l-5 5h-33l-9 8H187l-9-7h-35Z" fill={paint('edge')}/>
    <path d="M374 31h72l14 14-5 4-12-12h-76Zm-203 111h252l-4 4H175Z" fill="#101520"/>
    <path d="M375 32h67v5h-72ZM303 142h83v4h-83Z" fill={paint('warning')}/>
    {range(38).map(i => <path key={i} d={`M${180+i*6.4} 44l-1 ${i%5 ? 3 : 6}`} stroke={i%5 ? p : ink} opacity={i%5 ? .56 : .95}/>)}
    <path d="M438 56h11l-16 62h-11Z" fill={paint('warning')} opacity=".69"/>
    <path d="M433 57l-12 46m35-32-7 28" stroke={ink} opacity=".7"/>
    <path d="M453 104l-6 24-17 15h-23M168 139h108" stroke={p} strokeWidth={step*2}/>
    <path d="M157 114h264l-5 19H151Z" fill="#080e19" stroke="#637182"/>
    {range(n).map(i => {
      const active = i < n*.76;
      const d = `M${162+cell*i} 117h${cell*.81}l-4 13h-${cell*.81}Z`;
      return <g key={i}>
        <path d={d} fill={active ? paint('face') : s} fillOpacity={active ? .87 : .14} stroke={active ? p : s} strokeOpacity=".52" strokeWidth=".7"/>
        {active && <path d={d} className="pulse" fill={i<n*.58 ? p : s} style={{ animationDelay: `${-2.4*(1-i/n)/Math.max(.1,speed)}s` }}/>}
      </g>;
    })}
    <ellipse cx="261" cy="123" rx="124" ry="18" fill={paint('halo')} opacity={glow*.46}/>
    <path d="M160 116h183" stroke={ink} strokeWidth={step*1.5} pathLength="100" strokeDasharray="12 88" className="flow"/>

    {/* Machined locking collar with four slotted fasteners. */}
    <path d="M14 106l14-53 35-34h68l42 40-13 65-37 37H58Z" fill={paint('steel')} stroke="#92a1b4"/>
    <path d="M21 104l13-49 31-30h63l38 36-12 61-34 33H60Z" fill="#121824" stroke={paint('rim')} strokeWidth={step*2}/>
    <path d="M19 95l11-41 25-25m111 45-10 48-22 22M42 139l18 19h36" stroke={p} strokeWidth={step*3}/>
    <circle cx="93" cy="90" r="60" fill={paint('glass')} stroke="#596476" strokeWidth="3"/>
    <circle cx="93" cy="90" r="55" stroke={p} strokeDasharray="64 8 4 5 4 30" strokeWidth={2*step}/>
    <g transform="translate(93 90)">
      <g className="orbit">
        <circle r="51" stroke={s} strokeWidth="4" pathLength="100" strokeDasharray="16 9"/>
        <circle r="45" stroke={p} strokeWidth="3" pathLength="100" strokeDasharray=".5 2" opacity=".76"/>
      </g>
    </g>
    {[[43,56],[145,57],[41,119],[141,121]].map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <circle r="5" fill="#08121e" stroke="#687688"/><circle r="3" fill={paint('steel')}/>
      <path d="M-2 2 2-2" stroke="#0b1320"/>
    </g>)}
    <ellipse cx="93" cy="90" rx="80" ry="80" fill={paint('halo')} opacity={glow*.94}/>
    <path d={bolt} transform="translate(3 5)" fill={s} stroke="#1f1310" strokeWidth="4"/>
    <path d={bolt} fill={paint('face')} stroke={ink} strokeWidth={step*1.4}/>
    <path d="M101 36h27l-14 7-43 46-13 7Z" fill={ink} opacity=".65"/>
    <path d="M128 36 96 81l-11 7 29-45Z" fill={s}/>
    <path d="M58 96l13-7 38-1 13-7-40 44-14 19 26-55-10 7Z" fill={p}/>
    <path d="M68 144l26-55 15-1Z" fill={ink} opacity=".75"/>
    <path d="M127 36h-26L67 83m51 1-38 45" stroke={ink} strokeWidth={2*step}/>
    <ellipse cx="104" cy="37" rx="38" ry="8" fill={paint('halo')} opacity={glow}/>
  </g>;
}

export function PrismTag(props: ArtProps) {
  const { uid, p, s, ink, glow, n, step, speed } = props;
  const paint = paints(uid);
  const glass = 'M129 81l49-47h251l31 31-15 46-31 24H169Z';
  const orbit = 'M12 122C-2 91 91 45 155 69c44 17 12 54-54 65-40 7-81 5-89-12Z';
  const trail = 'M94 133c45-4 55-28 78-13l24 16h194l26-16h23l26-21';
  return <g className={`signal-${uid}`} strokeWidth={step} strokeLinejoin="round">
    <SignalDefs {...props}/>
    <defs>
      <linearGradient id={`${uid}-crystal`} x1=".12" y1=".24" x2=".73" y2=".91">
        <stop stopColor={ink} stopOpacity=".83"/><stop offset=".32" stopColor={p} stopOpacity=".48"/>
        <stop offset=".65" stopColor={s} stopOpacity=".7"/><stop offset="1" stopColor={p} stopOpacity=".86"/>
      </linearGradient>
    </defs>

    {/* Offset transparent leaves and polished, angled edges. */}
    <path d="M128 77l40-35h278l20 21-13 56-37 23H174Z" stroke={s} fill={s} fillOpacity=".09" strokeOpacity=".62"/>
    <path d="M144 76l36-49h209l39 17 21 54-55 43H174Z" fill={p} fillOpacity=".055" stroke={p} opacity=".41"/>
    <path d={glass} fill="#05232e" fillOpacity=".74"/>
    <path d={glass} fill={paint('glass')} stroke={paint('rim')} strokeWidth={step*1.4}/>
    <path d="M178 35h250l-14 10H191l-28 23-32 13Zm251 0 30 30-12 3-33-23Z" fill={paint('crystal')} opacity=".42"/>
    <path d="M459 65l-14 46-31 24-16-11 33-18 16-38Z" fill={paint('edge')} opacity=".36"/>
    <path d="M130 81l39 54h245l-16-11H185Z" fill={paint('glass')}/>
    <path d="M163 68l28-23h223l33 23-16 38-33 18H185l-22-24Z" stroke={p} opacity=".4"/>
    <path d="M173 40l6-6h75m125 0h50l29 29m-17 51-27 21h-26" stroke={ink} strokeWidth={step*1.6}/>
    <path d="M185 41l11-7h49l-14 7ZM402 35l26 1-13 8Z" fill={ink} opacity=".48"/>
    <path d="M427 74l8 8-8 8-7-8Z" stroke={p}/>
    <path d="M427 78l4 4-4 4-4-4Z" fill={ink} className="pulse"/>
    {range(n).map(i => <circle cx={205+175*i/(n-1)} cy="118" r={i%4 ? .85 : 1.45} fill={i%4 ? p : ink} opacity={i%4 ? .45 : .85} key={i}/>)}
    <path d="M208 143h98l7-7m51 9h41l32-20h11" stroke={p} strokeOpacity=".56"/>
    <path d={trail} stroke={p} strokeWidth={step*1.4}/>
    <path d={trail} stroke={ink} strokeWidth={step*2.3} pathLength="100" strokeDasharray="7 93" className="flow"/>
    <ellipse cx="215" cy="35" rx="70" ry="10" fill={paint('halo')} opacity={glow}/>
    <circle cx="465" cy="99" r="3" fill={ink}/>

    {/* Three suspended chips viewed from above. */}
    <path d={orbit} stroke={p} opacity=".39"/>
    <ellipse cx="90" cy="91" rx="89" ry="87" fill={paint('halo')} opacity={glow*.77}/>
    <path d="M39 56h101v65l-50 29-51-29Z" fill={paint('beam')} opacity=".4"/>
    <path d="M24 98V66m25-12V33m81 10V20m24 83V52M61 122v29m64-26v26" stroke={p} strokeDasharray="2 4" opacity=".6"/>
    {[[24,66],[49,33],[130,20],[154,52],[61,151],[125,151]].map(([x,y]) =>
      <path key={x} d={`M${x} ${y-3}l2 3-2 3-2-3Z`} fill={ink} className="pulse"/>)}
    {[112,85,58].map((y,i) => <g key={y} transform={`translate(90 ${y})`}>
      <g className="rise" style={{ animationDelay: `${-i*.45/Math.max(.1,speed)}s` }}>
        <path d="M-55 0 0 29 55 0v10L0 40l-55-30Z" fill="#073341" stroke={s}/>
        <path d="M-55 0 0 29v11l-55-30Z" fill={paint('edge')} opacity=".58"/>
        <path d="M0 29 55 0v10L0 40Z" fill={paint('face')} opacity=".46"/>
        <path d="M-55 0 0-29 55 0 0 29Z" fill="#073f49"/>
        <path d="M-55 0 0-29 55 0 0 29Z" fill={paint('crystal')} stroke={ink} strokeOpacity=".87"/>
        <path d="M-55 0 0-29 45 0-5-22Zm0 0L0 29 55 0 0 23Z" fill={ink} opacity=".52"/>
        <path d="M-44 0 0-23 44 0 0 23Z" stroke={p}/>
        <path d="M-55 9 0 39 55 9M0 29v10" stroke={p} strokeWidth={step*1.5}/>
        <path d="M-43 11l13 7m3 2 4 2m38 4 21-11" stroke={ink} strokeWidth={step*2}/>
        {i===2 && <>
          <path d="M-33 0 0-17 33 0 0 17Z" fill={s} fillOpacity=".54" stroke={ink}/>
          <path d="M-16 1 0 9 16 1v6L0 15l-16-8Z" fill={paint('edge')}/>
          <path d="M-16 1 0-7 16 1 0 9Z" fill={ink}/>
          <ellipse cy="1" rx="42" ry="19" fill={paint('halo')} opacity={glow}/>
        </>}
      </g>
    </g>)}
    <path d="M12 122c8 17 49 19 89 12 42-7 70-25 72-41" stroke={p} strokeWidth={step*1.6}/>
    <path d="M12 122c8 17 49 19 89 12 42-7 70-25 72-41" stroke={ink} strokeWidth={step*2.5} pathLength="100" strokeDasharray="8 92" className="flow"/>
    <ellipse cx="37" cy="136" rx="23" ry="6" fill={paint('halo')} opacity={glow}/>
    <circle cx="37" cy="136" r="2" fill={ink}/>
  </g>;
}
