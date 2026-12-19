import type { MotionDrawingProps } from './types';
import type { ShowcaseLoaderVariant } from '../ShowcaseStates';

type Props = MotionDrawingProps & { variant: ShowcaseLoaderVariant };
const white='#F6FFFF', ink='#081329';
const spin='forward', counter='backward';

function positions(n:number) {
  return Array.from({length:n}, (_,i)=>({ index:i, angle:i*360/n, turn:'rotate('+(i*360/n)+')' }));
}

export function ShowcaseLoader({ uid, variant, primaryColor:a, secondaryColor:b, animated, animationSpeed, progress, determinate }:Props) {
  const circumference=2*Math.PI*58;
  const fill=(key:string)=>'url(#'+uid+'-'+key+')';
  const rim=fill('rim'), shine=fill('shine'), haze=fill('haze'), body=fill('body'), metal=fill('metal');
  const dur=(seconds:number)=>Number((seconds/animationSpeed).toFixed(4))+'s';
  const delay=(seconds:number)=>({animationDelay:dur(-seconds)});
  const flare=(x:number,y:number,r:number=6)=><g transform={'translate('+x+' '+y+') scale('+r/6+')'}>
    <circle r="14" fill={haze}/>
    <path d="M0-7Q.5-.5 10 0Q.5 .5 0 7Q-.5 .5-10 0Q-.5-.5 0-7" fill={white}/>
  </g>;
  function drawing() {
    switch (variant) {
      case 'ring-load-tempest': {
        const bolts='M-50 0L-44-20L-42-15L-30-34L-35-34L-14-45L-19-48L1-50L14-44L10-49L32-38L28-36L42-26L44-27L47-8';
        return <>
          <circle r="40" stroke={b} strokeWidth="10" opacity=".2"/>
          <circle r="34" stroke={a} strokeWidth="1.3" strokeDasharray="2.2 4.92"/>
          <g data-turn={counter}>
            {positions(12).map(({turn,index})=><g key={index} transform={turn}>
              <path d="M-8-42L-5-37H5L9-42L6-44H-5Z" fill={metal} stroke={a} strokeWidth=".5"/>
              <path d="M-4-40H4" stroke={white} strokeWidth="1.2"/>
            </g>)}
          </g>
          <g data-turn={spin}>
            {[0,180].map(angle=><g key={angle} transform={'rotate('+angle+')'}>
              <path d={bolts} stroke={b} strokeWidth="7" opacity=".4"/>
              <path d={bolts} stroke={a} strokeWidth="2.5"/>
              <path d={bolts} stroke={white} strokeWidth=".9"/>
              {flare(42,-26,7)}
            </g>)}
          </g>
          {!determinate&&<g data-flash="">
            <circle r="33" fill={haze}/>
            <path d="M3-24L-18 3H-5L-11 24L17-6H5L15-24Z" fill={rim} stroke={white} strokeWidth="1.5"/>
            <path d="M2-16L-10 0H1L-4 12" stroke={white} strokeWidth="1.8"/>
          </g>}
        </>;
      }
      case 'ring-load-loong':
        return <>
          <circle r="50" stroke={b} strokeWidth="1.25" opacity=".45"/>
          <g data-turn={counter}>
            <circle r="49" stroke={rim} strokeWidth="1.7" strokeDasharray="24 9 8 9"/>
            {positions(6).map(({index,turn})=><path key={index} transform={turn} d="M-4-49L0-53L4-49L0-45Z" fill={metal} stroke={a}/>)}
          </g>
          <g data-turn={spin}>
            {[0,180].map(angle=><g key={angle} transform={'rotate('+angle+')'}>
              <path d="M-14 9C-46 10-53-25-22-39Q-2-47 19-36L21-23Q4-36-13-30C-43-21-34 8-14 9Z" fill={metal} stroke={a} strokeWidth="1.25"/>
              {positions(8).map(({index})=><path key={index} transform={'rotate('+(-74+index*11)+')'} d="M-6-41Q3-37-4-30M-1-42Q9-36 2-30" stroke={a} strokeWidth=".95"/>)}
              <path d="M18-28Q5-34 3-47Q9-40 19-40L15-49L31-39L27-45L39-35L39-27L46-20L43-12L33-12L29-21L21-20L14-14L13-21L6-18L10-27Z" fill={metal} stroke={a} strokeWidth="1.35"/>
              <path d="M24-31L35-29L33-24L28-25Z" fill={ink}/>
              <circle cx="32" cy="-27" r="1.6" fill={white}/>
              <path d="M43-19Q55-4 40 1Q31 2 34-5M29-16Q23-11 14-12" stroke={a} strokeWidth="1.3"/>
              <circle cx="34" cy="8" r="5" fill={body} stroke={a}/>{flare(34,8,4)}
            </g>)}
          </g>
          {!determinate&&<g data-flash=""><circle r="11" fill={body} stroke={a} strokeWidth="1.4"/>{flare(-3,-4,4)}</g>}
        </>;
      case 'ring-load-glacier':
        return <>
          <g data-turn={counter}>
            <circle r="48" stroke={rim} strokeWidth="1.4" strokeDasharray="1.8 4.48"/>
            {positions(6).map(({turn,index})=><g key={index} transform={turn}>
              <path d="M-4-46L0-54L4-46L0-43Z" fill={shine}/>
              <path d="M-9-47L-5-51M9-47L5-51" stroke={a}/>
            </g>)}
          </g>
          <g data-turn={spin}>
            {positions(6).map(({turn,index})=><g key={index} transform={turn}>
              <g data-flash="" style={delay(index*.25)}>
                <path d="M-7-29L0-44L7-29L0-9Z" fill={metal} stroke={a} strokeWidth="1.3"/>
                <path d="M0-43V-10L-6-29Z" fill={white} opacity=".9"/>
                <path d="M-4-17L-16-26L-14-32L-6-24M4-17L16-26L14-32L6-24" stroke={rim} strokeWidth="2.2"/>
                <path d="M-6-32L-10-37M6-32L10-37" stroke={a} strokeWidth="1.8"/>
              </g>
              {index%2===0&&flare(0,-40,4)}
            </g>)}
            <path d="M0-12L10-6V6L0 12L-10 6V-6Z" fill={body} stroke={white} strokeWidth="1.5"/>
          </g>
        </>;
      case 'ring-load-synth':
        return <>
          <circle r="40" fill={ink} stroke={rim} strokeWidth="1.4"/>
          <g data-turn="dial">
            {positions(48).map(({index,turn})=><g key={index} transform={turn}>
              <rect x="-1.65" y={-47-index%4*2.3} width="3.3" height={5+index%4*2.3} rx="1.6"
                fill={index%4===0?a:shine} data-beat="" style={delay((index*17%48)/48*.95)}/>
            </g>)}
          </g>
          <circle r="34" fill={haze} opacity=".9"/>
          <path d="M-27 6A27 27 0 0 1 27 6Z" fill={rim}/>
          {Array.from({length:5},(_,i)=><path key={i} d={'M-28 '+(-10+i*4)+'H28'} stroke={ink} strokeWidth={1+i*.48}/>)}
          <path d="M-34 8H34M-15 8L-29 20M-7 8L-17 32M0 8V35M15 8L29 20M7 8L17 32" stroke={a} strokeWidth="1.2"/>
          <path d="M-32 14H32M-29 20H29M-23 26H23M-16 32H16" stroke={shine} strokeWidth="1.3" data-beat=""/>
          {flare(-27,8,5)}
        </>;
      case 'ring-load-hivecore':
        return <>
          <g data-turn={counter}>
            <circle r="52" stroke={shine} strokeWidth="2" strokeDasharray="38 8 5 3.45"/>
            <circle r="27" stroke={b} strokeWidth="1.4" strokeDasharray="6 4.6"/>
          </g>
          {positions(12).map(({turn,index})=><g key={index} transform={turn}>
            <g data-cell="" style={delay(2.4-index*.2)} opacity={.25+index*.06}>
              <path d="M-9-44L0-49L9-44V-34L0-29L-9-34Z" fill={metal} stroke={a} strokeWidth="1.2"/>
              <path d="M-6-42L0-45.5L6-42V-36L0-32.5L-6-36Z" fill={ink} stroke={a}/>
              <path d="M-3-40.5L0-42L3-40.5V-37.5L0-36L-3-37.5Z" fill={a}/>
            </g>
          </g>)}
          <g data-turn={spin}>
            <circle r="22" stroke={a} strokeWidth="3.8" strokeDasharray="16 7"/>
            {flare(0,-23,5)}
          </g>
          {!determinate&&<g data-flash="">
            <path d="M-12-7L0-14L12-7V7L0 14L-12 7Z" fill={metal} stroke={a}/>
            <path d="M-12-7L0 0L12-7M0 0V14" stroke={ink} strokeWidth="2"/>
          </g>}
        </>;
      case 'ring-load-emerald': {
        const orbit=(angle:number,front:boolean)=><g transform={'rotate('+angle+')'}>
          <path d={front?'M-53 0A53 17 0 0 0 53 0':'M-53 0A53 17 0 0 1 53 0'} stroke={shine} strokeWidth="1.65"/>
          <g clipPath={fill(front?'near':'far')}>
            <g transform="scale(1 .321)">
              <g data-turn={angle>0?spin:counter}>
                <g transform="translate(44 29)">
                  {/* Undo the rotation before reversing the orbit's vertical compression. */}
                  <g data-turn={angle>0?'unspin':'uncounter'}>
                    <g transform="scale(1 3.115)">
                      <circle r="11" fill={haze}/>
                      <circle r="4.5" fill={body} stroke={white}/>
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>;
        return <>
          <g data-turn="dial"><circle r="47" stroke={rim} strokeWidth="1" strokeDasharray="2 5.4"/>
            {flare(-18,-44,4)}{flare(19,44,4)}</g>
          {orbit(38,false)}{orbit(-26,false)}
          <circle r="29" fill={body} stroke={rim} strokeWidth="1.5"/>
          <path d="M-24-14Q-14-26 0-25M-26-7Q7-15 22-15M-20 18Q-2 12 27 8" stroke={a} strokeWidth="1.2" opacity=".6"/>
          {orbit(38,true)}{orbit(-26,true)}
        </>;
      }
    }
  }
  return <svg xmlns="http://www.w3.org/2000/svg" data-showcase-loader={variant} id={uid}
    viewBox="0 0 124 124" width="100%" height="100%" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={uid+'-rim'} x2="0" y2="1">
        <stop stopColor={white}/><stop offset=".28" stopColor={a}/><stop offset=".78" stopColor={b}/><stop offset="1" stopColor={a}/>
      </linearGradient>
      <linearGradient id={uid+'-shine'}>
        <stop stopColor={b}/><stop offset=".19" stopColor={a}/><stop offset=".42" stopColor={white}/>
        <stop offset=".62" stopColor={a}/><stop offset="1" stopColor={b}/>
      </linearGradient>
      <linearGradient id={uid+'-metal'} x2=".24" y2="1">
        <stop stopColor={a}/><stop offset=".26" stopColor={white}/><stop offset=".43" stopColor={b}/>
        <stop offset=".72" stopColor={ink}/><stop offset="1" stopColor={a}/>
      </linearGradient>
      <radialGradient id={uid+'-body'} cx=".32" cy=".27" r=".78">
        <stop stopColor={white}/><stop offset=".2" stopColor={a}/><stop offset=".55" stopColor={b}/>
        <stop offset=".9" stopColor={ink}/><stop offset="1" stopColor={a}/>
      </radialGradient>
      <radialGradient id={uid+'-haze'}>
        <stop stopColor={a} stopOpacity=".89"/><stop offset=".42" stopColor={b} stopOpacity=".56"/><stop offset="1" stopColor={b} stopOpacity="0"/>
      </radialGradient>
      {variant==='ring-load-emerald'&&<>
        <clipPath id={uid+'-near'}><rect x="-62" y="0" width="124" height="62"/></clipPath>
        <clipPath id={uid+'-far'}><rect x="-62" y="-62" width="124" height="62"/></clipPath>
      </>}
    </defs>
    {animated&&<style>{`
      @media (prefers-reduced-motion:no-preference) {
        #${uid} [data-turn] { transform-origin:0 0;animation:${uid}-spin ${dur(3)} linear infinite }
        #${uid} [data-turn=backward] { animation-direction:reverse;animation-duration:${dur(5)} }
        #${uid} [data-turn=unspin] { animation-direction:reverse }
        #${uid} [data-turn=uncounter] { animation-duration:${dur(5)} }
        #${uid} [data-turn=dial] { animation-duration:${dur(12)} }
        #${uid} [data-flash] { animation:${uid}-flash ${dur(1.5)} ease-in-out infinite }
        #${uid} [data-beat] { transform-box:fill-box;transform-origin:bottom;animation:${uid}-beat ${dur(.95)} ease-in-out infinite }
        #${uid} [data-cell] { animation:${uid}-cell ${dur(2.4)} ease-in-out infinite }
      }
      @keyframes ${uid}-spin { to { transform:rotate(1turn) } }
      @keyframes ${uid}-flash { 0%,100% { opacity:1 } 50% {opacity:.55} }
      @keyframes ${uid}-cell { 0%,100% {opacity:1} 35%,80% {opacity:.16} }
      @keyframes ${uid}-beat { 0%,100% {transform:scaleY(1)} 30% {transform:scaleY(.22)} 72% {transform:scaleY(.7)} }
    `}</style>}
    <g transform="translate(62 62)">
      <circle r="55" fill={haze} opacity=".38"/>
      {drawing()}
      {determinate&&<>
        <circle r="58" stroke={a} strokeWidth="3" opacity=".16"/>
        {progress>0&&<circle r="58" stroke={rim} strokeWidth="3" transform="rotate(-90)"
          strokeDasharray={(progress*circumference/100)+' '+circumference} strokeLinecap="butt"/>}
        <circle r="19" fill={ink}/>
        <circle r="18" stroke={rim} strokeWidth="1.5"/>
        <text textAnchor="middle" y=".4" dominantBaseline="central" fontFamily="Arial, sans-serif"
          fontSize={progress%1 ? 10.5 : 12} fontWeight="bold" fill={white}>{Number(progress.toFixed(1))}%</text>
      </>}
    </g>
  </svg>;
}

