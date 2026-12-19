import { useId } from 'react';
import type { Scene } from './scenes';
import { land } from './continents';

function Orbit({ id }: { id: string }) {
  return <>
    <defs>
      <radialGradient id={id+'ocean'} cx=".26" cy=".22" r=".8">
        <stop stopColor="#749ab4"/><stop offset=".28" stopColor="#315986"/>
        <stop offset=".72" stopColor="#112943"/><stop offset="1" stopColor="#061221"/>
      </radialGradient>
      <radialGradient id={id+'shade'} cx=".77" cy=".76" r=".77">
        <stop stopColor="#030816" stopOpacity=".98"/><stop offset=".74" stopColor="#000816" stopOpacity=".03"/>
        <stop offset="1" stopColor="#fff" stopOpacity=".35"/>
      </radialGradient>
      <radialGradient id={id+'air'}>
        <stop offset=".67" stopColor="#82d8ff" stopOpacity="0"/><stop offset=".81" stopColor="#88dfff" stopOpacity=".55"/>
        <stop offset=".86" stopColor="#3987ff" stopOpacity=".28"/><stop offset="1" stopColor="#102445" stopOpacity="0"/>
      </radialGradient>
      <clipPath id={id+'sphere'}><circle cx="320" cy="166" r="118"/></clipPath>
      <g id={id+'sat'}>
        <path d="M-34 -6h21V6h-21z M13 -6h21V6H13z" fill="#215098" stroke="#a5d7ff"/>
        <path d="M-27 -6V6M-20 -6V6M27 -6V6M20 -6V6M-34 0H34" stroke="#a5d7ff" strokeWidth=".8"/>
        <rect x="-7" y="-8" width="14" height="16" fill="currentColor" stroke="white"/>
        <path d="M-6 11A6 6 0 0 0 6 11ZM0 12V19" fill="#cedfff" stroke="#cedfff"/>
      </g>
    </defs>
    <g fill="none" stroke="currentColor">
      <ellipse cx="320" cy="166" rx="242" ry="72" transform="rotate(-19 320 166)" opacity=".45"/>
      <ellipse cx="320" cy="166" rx="212" ry="58" transform="rotate(22 320 166)" opacity=".6"/>
      <ellipse cx="320" cy="166" rx="233" ry="83" transform="rotate(22 320 166)" opacity=".45" strokeDasharray="5 6"/>
    </g>
    <circle cx="320" cy="166" r="144" fill={'url(#'+id+'air)'}/>
    <circle cx="320" cy="166" r="118" fill={'url(#'+id+'ocean)'} stroke="#baecff" strokeWidth="1.6"/>
    <g clipPath={'url(#'+id+'sphere)'}>
      <g transform="translate(-55 5) rotate(-16 375 161)">
        <path d={land} fill="#66abc0" fillOpacity=".45" stroke="#97deff"/>
        <path d={land} fill={'url(#'+id+'land)'}/>
      </g>
      <g transform="rotate(-25 320 166)" stroke="#aeebff" strokeWidth=".7" opacity=".44" fill="none">
        {[30,64,95,112].map(r=><ellipse key={r} cx="320" cy="166" rx={r} ry="118"/>)}
        {[69,95,127,166,205,237,263].map(y=><path key={y} d={`M200 ${y} Q320 ${y+32} 440 ${y}`}/>)}
      </g>
      <circle cx="320" cy="166" r="118" fill={'url(#'+id+'shade)'}/>
    </g>
    <g fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M78 166a242 72 0 0 0 484 0" transform="rotate(-19 320 166)"/>
      <path d="M108 166a212 58 0 0 0 424 0" transform="rotate(22 320 166)"/>
      <path d="M82 166a238 78 0 0 0 476 0" transform="rotate(-19 320 166)" opacity=".6" strokeDasharray="3 6"/>
    </g>
    <use href={'#'+id+'sat'} transform="translate(146 159) rotate(24) scale(.86)"/>
    <use href={'#'+id+'sat'} transform="translate(388 100) rotate(-12) scale(.78)"/>
    <use href={'#'+id+'sat'} transform="translate(477 231) rotate(30)"/>
  </>;
}

function Servers({ id }: { id: string }) {
  return <>
    <defs>
      <linearGradient id={id+'top'} x2="1" y2=".85">
        <stop stopColor="var(--screen-secondary)"/><stop offset="1" stopColor="#333180"/>
      </linearGradient>
      <linearGradient id={id+'front'} x2="0" y2="1">
        <stop stopColor="#5348a6"/><stop offset=".65" stopColor="#122d56"/><stop offset="1" stopColor="#0a0e25"/>
      </linearGradient>
      <pattern id={id+'mesh'} width="64" height="32" patternUnits="userSpaceOnUse">
        <path d="m0 16 32-16 32 16-32 16z" stroke="#8bbfff" strokeOpacity=".18" fill="none"/>
      </pattern>
      <g id={id+'rack'}>
        <path d="m0 0 38 19v57L0 57Z" fill={'url(#'+id+'front)'} stroke="#7572df"/>
        <path d="m38 19 38-19v57L38 76Z" fill="#17163d" stroke="#6768bc"/>
        <path d="m0 0 38-19L76 0 38 19Z" fill={'url(#'+id+'top)'} stroke="#bde3ff"/>
        <path d="m10 0 28-14L66 0 38 14Z" fill="none" stroke="#bde3ff" opacity=".58"/>
        {Array.from({length:6}, (_,i)=><g key={i} transform={`translate(0 ${i*8+7})`}>
          <path d="m4 0 30 15m8 0L72 0" fill="none" stroke="#080e28" strokeWidth="5"/>
          <path d="m6 1 4 2m4 2 4 2m4 2 4 2" stroke="#55d7ff" strokeWidth="2" opacity={i%3?.9:.42}/>
          <path d="m44 14 16-8" stroke="currentColor" strokeWidth="2"/>
          <circle cx="67" cy="3" r="1.4" fill="white"/>
        </g>)}
      </g>
    </defs>
    <rect y="28" width="640" height="292" fill={'url(#'+id+'mesh)'}/>
    <path d="M320 40 596 178 320 316 44 178Z" fill="#343184" fillOpacity=".25" stroke="currentColor" strokeDasharray="7 5"/>
    {[false,true].map(flip => <g key={String(flip)} transform={flip ? 'translate(640 0) scale(-1 1)' : undefined}>
      <path d="M236 102 312 140 M164 136 244 176 164 216 M126 164 192 197 263 161 M235 253 306 214" fill="none" stroke="#5ce0ff" strokeWidth="2"/>
      <use href={'#'+id+'rack'} x="191" y="67"/>
      <use href={'#'+id+'rack'} x="113" y="104"/>
      <use href={'#'+id+'rack'} x="149" y="168"/>
      <use href={'#'+id+'rack'} x="218" y="211"/>
    </g>)}
    {[4,3,2,1,0].map(i=><g key={i} transform={`translate(0 ${i*15})`}>
      <path d="m224 128 96-48 96 48v12l-96 48-96-48Z" fill={'url(#'+id+'front)'} stroke="currentColor"/>
      <path d="m224 128 96-48 96 48-96 48Z" fill={'url(#'+id+'top)'} stroke="#b4f3ff" strokeWidth="2"/>
      <path d="m228 135 92 46 92-46" stroke={i%2?'#69faff':'#dbadff'} strokeWidth="3" fill="none"/>
    </g>)}
    <path d="m252 128 68-34 68 34-68 34Z" fill="#191346" stroke="#50d6ff" strokeWidth="2"/>
    <path d="m266 128 54-27 54 27-54 27Z" fill="currentColor" fillOpacity=".25" stroke="white"/>
    <text x="320" y="140" textAnchor="middle" fill="white" fontWeight="800" fontSize="32" letterSpacing="2">AI</text>
  </>;
}

function World({ id }: { id: string }) {
  return <>
    <g stroke="currentColor" strokeWidth=".6" opacity=".23" fill="none">
      {Array.from({length:9},(_,i)=><path key={i} d={`M0 ${i*36}H640`}/>)}
      {Array.from({length:17},(_,i)=><path key={i} d={`M${i*40} 0q${(i-8)*-7} 160 0 320`}/>)}
    </g>
    <path d={land} fill="currentColor" fillOpacity=".08" stroke="currentColor" strokeOpacity=".55"/>
    <path d={land} fill={'url(#'+id+'land)'}/>
    {['M147 134Q210 33 314 112','M314 112Q407 36 461 170','M461 170Q290 -22 147 134',
      'M461 170Q532 133 540 217','M314 112Q361 141 337 206','M147 134Q221 120 205 207'].map((d,i)=>
      <g key={d} fill="none" stroke={i%2?'#ffbf75':'#ff9aac'}>
        <path d={d} opacity=".55" strokeWidth="1.4"/>
        <path d={d} className="cockpit-stream" strokeWidth="2.3" strokeDasharray="38 962" pathLength={1000}/>
      </g>)}
    {[[540,217],[337,206],[205,207],[503,112],[109,91],[398,92],[352,149],[195,92]].map(([x,y])=>
      <g key={x}><circle cx={x} cy={y} r="4" fill="#fff1db"/><circle cx={x} cy={y} r="9" fill="none" stroke="currentColor"/></g>)}
  </>;
}

export function SceneArt({ scene, name }: { scene: Scene; name: string }) {
  const id = 'scene-' + useId().replace(/[^a-zA-Z0-9_-]/g,'');
  if (scene.image) return <img src={scene.image} alt={scene.alt} draggable="false"/>;
  return <svg role="img" aria-label={scene.alt} viewBox="0 0 640 320" className="cockpit-vector">
    <defs>
      <pattern id={id+'land'} width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="2.5" cy="2.5" r="1.55" fill="currentColor" opacity=".8"/>
      </pattern>
      <pattern id={id+'stars'} width="121" height="82" patternUnits="userSpaceOnUse">
        <path d="M7 31h2m86-11h1M80 47h1M53 68h2m-22-53h1M99 76h2" stroke="white" strokeWidth="1.7" opacity=".7"/>
        <path d="M18 11h1m22 37h2M112 36h1M78 19h2M14 70h2" stroke="currentColor" strokeWidth="1.6"/>
      </pattern>
    </defs>
    <rect width="640" height="320" fill={'url(#'+id+'stars)'} opacity={name==='aerospace-ops'?1:.36}/>
    {name==='aerospace-ops' ? <Orbit id={id}/> : name==='ai-compute' ? <Servers id={id}/> : <World id={id}/>}
  </svg>;
}
