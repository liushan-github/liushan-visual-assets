import type { Brushes } from './SceneSections';
import { SHOWCASE_HEADERS } from './ShowcaseHeaders';

const names = {
  tempest: ['电荷脉冲', '电流波动监测', 'GRID PULSE', '闪电芯片从六角触点放电，右端的跳变波形接入底部导线。'],
  loong: ['鎏金如意', '文旅运行概况', 'TOURISM OVERVIEW', '如意云头与双重金边托住文字，玉珠和祥云在两侧对称展开。'],
  glacier: ['六棱冰花', '冰层厚度变化', 'ICE THICKNESS', '旋转雪花嵌入六棱冰片，半透明冰峰沿底部延伸。'],
  synth: ['黑胶频谱', '现场音频分布', 'AUDIO SPECTRUM', '黑胶唱片在双轨霓虹光带上转动，远端频谱按节奏跳闪。'],
  hivecore: ['蜂巢警戒', '设备安全监测', 'SAFETY MONITOR', '六角警戒蜂巢与斜纹色带锁定机械面板，侧面指示灯依次点亮。'],
  emerald: ['掠影星轨', '卫星轨道参数', 'ORBITAL DATA', '星群轨迹从左下方掠过，向右侧翡翠行星的光环汇聚。'],
};
export const SHOWCASE_SECTIONS=SHOWCASE_HEADERS.map(({variant,config,tags})=>{
  const [name,text,subtext,description]=names[variant];
  return {variant:('section-'+variant) as `section-${typeof variant}`,name,description,tags:[tags[0],text,...tags.slice(1)],
    config:{text,subtext,primaryColor:config.primaryColor,secondaryColor:config.secondaryColor,count:14,strokeWidth:1.25}};
});
type Variant=typeof SHOWCASE_SECTIONS[number]['variant'];
export function isShowcaseSection(variant:string):variant is Variant {
  return SHOWCASE_SECTIONS.some(item=>item.variant===variant);
}

export function drawShowcaseSection(variant:Variant,b:Brushes){
  const {w,id,n,pen,hair,p,s,glass,face,wire,light,pulse,spin,travel,pair,repeat,flare}=b;
  const c=w/2,white='#F8FDFF',dark='#050A1B',reach=Math.min(w*.23,103);
  const gold=`url(#${id}-gold)`, sphere=`url(#${id}-sphere)`;
  const defs=<defs>
    <linearGradient id={id+'-gold'} x1=".25" x2=".62" y2="1">
      <stop stopColor={white}/><stop offset=".26" stopColor={p}/><stop offset=".47" stopColor={s}/>
      <stop offset=".59" stopColor={dark}/><stop offset=".78" stopColor={p}/><stop offset="1" stopColor={white}/>
    </linearGradient>
    <radialGradient id={id+'-sphere'} cx=".7" cy=".75" r=".87">
      <stop stopColor={dark}/><stop offset=".28" stopColor={dark}/><stop offset=".61" stopColor={s}/>
      <stop offset=".88" stopColor={p}/><stop offset="1" stopColor={white}/>
    </radialGradient>
  </defs>;
  switch(variant){
    case 'section-tempest':{
      const rail=`M3 14L29 44H${w-reach-11}l13 7H${w-12}l8 -9`;
      const bolt=`M${w-reach} 32h${reach*.13}l${reach*.09} -12 ${reach*.06} 20 ${reach*.12} -30 ${reach*.1} 23 ${reach*.08} -12 ${reach*.09} 8H${w-3}`;
      return {left:58,right:reach,mid:25,art:<>{defs}
        <path d={rail+`V7H38Z`} fill={glass}/>
        <path d={rail} fill="none" stroke={wire} strokeWidth={pen}/>{travel(rail)}
        <path d={`M26 7L36 3H${c}l6 4ZM25 46H${w*.51}l-9 3H37Z`} fill={face}/>
        <path d={bolt} fill="none" stroke={s} strokeWidth="4" opacity=".6"/>
        <path d={bolt} fill="none" stroke={white} strokeWidth={pen} style={pulse(2,1.2)}/>
        {repeat(n,i=><path key={i} d={`M${w-reach+i*(reach-5)/n} 46v-3`} stroke={p} strokeWidth={pen} style={pulse(i)}/>)}
        <g transform="translate(28 28)">
          <path d="M-25 -9L0 -26 25 -9V10L0 26 -25 10Z" fill={gold} stroke={p} strokeWidth={hair}/>
          <circle r="21" fill={dark}/><circle r="18" stroke={p} strokeDasharray="11 3 1 4" strokeWidth={pen} fill={light} style={spin(0,0,9)}/>
          <path d="M-2 -20H12L1 -4H13L-11 22 -5 3H-13Z" fill={face} stroke={white} strokeWidth={hair}/>
          {flare(1,-4,18,5)}
        </g>
      </>};
    }
    case 'section-loong':{
      const rail=`M2 27Q8 27 9 22Q9 17 17 16Q20 5 32 5H${c}`;
      const r=Math.min(1,w/255);
      return {left:58*r,right:58*r,mid:28,align:'center' as const,art:<>{defs}
        <path d={`M9 28L30 6H${w-30}L${w-9} 28 ${w-30} 50H30Z`} fill="#370C17"/>
        {pair(<>
          <path d={rail+'V51H32Q20 51 17 40Q9 39 9 34Q8 29 2 29Z'} fill={glass}/>
          <path d={rail+'M2 29Q8 29 9 34Q9 39 17 40Q20 51 32 51H'+c} fill="none" stroke={gold} strokeWidth={pen}/>
          <path d={`M28 9H${c-16}l7 -4H${c}M28 47H${c-16}l7 4H${c}`} stroke={p} strokeWidth={hair} fill="none"/>
          {travel(rail,7,46)}
          <g transform={`translate(3 28) scale(${r})`}>
            <path d="M3 0Q15 -1 17 -10C19 -22 42 -24 42 -11Q39 -4 34 -10Q40 -14 34 -15C25 -19 19 -8 24 -6Q34 0 24 6C19 8 25 19 34 15Q40 14 34 10Q39 4 42 11C42 24 19 22 17 10Q15 1 3 0Z" fill={gold} stroke={p} strokeWidth={hair}/>
            <path d="M33 0Q44 0 49 -6L54 0 49 6Q44 0 33 0" fill={face}/>
            <circle cx="30" r="7" fill={sphere} stroke={p} strokeWidth={pen}/>
            {flare(28,-3,12,6)}
          </g>
        </>)}
        {repeat(n,i=><path key={i} d={`M${c+(i-n/2)*6} 4l2 -2 2 2 -2 2Z`} fill={p} style={pulse(i,4)}/>)}
        {flare(c,50,39,8)}
      </>};
    }
    case 'section-glacier':{
      const rail=`M14 40L32 51H${w-reach+2}L${w} 44`;
      return {left:59,right:reach+2,mid:26,art:<>{defs}
        <path d={rail+`L${w-11} 13H${w*.58}L${w*.56} 6H37Z`} fill={glass}/>
        <path d={rail} stroke={wire} fill="none" strokeWidth={pen}/>{travel(rail)}
        <path d={`M23 44L${w*.42} 49H65Z`} fill={gold}/>
        <g transform={`translate(${w-reach} 0) scale(${reach/105} 1)`}>
          <path d="M0 51L13 27 24 30 53 6 65 20 80 14 104 44Z" fill={face}/>
          <path d="M0 51L13 27 24 30 8 42 53 6 43 28 50 25 41 46 18 50ZM68 33L80 14 81 35 88 33 95 43Z" fill={p}/>
          <path d="M53 6L63 29 58 26 63 45 51 46ZM24 30L13 27 11 36 15 34 19 39Z" fill={s}/>
          <path d="M0 51L13 27 24 30 53 6 65 20 80 14 104 44" fill="none" stroke={white} strokeWidth={hair}/>
          {flare(53,7,15,7)}
        </g>
        <g transform="translate(28 28)">
          <path d="M0 -26L24 -14 24 13 0 26 -24 13 -24 -14Z" fill={sphere} stroke={white} strokeWidth={hair}/>
          <circle r="24" fill={dark} opacity=".56"/>
          <g style={spin(0,0,16)}>
            {repeat(6,i=><path key={i} d="M0 0V-22M-6 -17L0 -12 6 -17M-7 -10L0 -5 7 -10" fill="none" transform={`rotate(${i*60})`} stroke={p} strokeWidth={pen*1.6} strokeLinecap="round"/>)}
          </g>
          <circle r="5" fill={face} stroke={white} strokeWidth={hair}/>{flare(0,0,23,9)}
        </g>
      </>};
    }
    case 'section-synth':{
      const rail=`M3 52H${w-30}L${w-2} 8`;
      return {left:62,right:reach+4,mid:27,art:<>{defs}
        <path d={rail+`H27Z`} fill={glass}/>
        <path d={rail} fill="none" stroke={p} strokeWidth={pen}/>{travel(rail,2,48)}
        <path d={`M31 8H${w*.6}L${w*.64} 3H${w-9}M24 46H${w-37}l16 -21`} stroke={s} fill="none" strokeWidth={pen*2}/>
        {repeat(n,i=>{
          const h=5+27*Math.sin(i*.65)**2*(1-i/n*.77);
          return <rect key={i} x={w-reach+(reach-31)*i/n} y={27-.5*h} width={(reach-31)*.69/n} rx=".9" height={h} fill={face} style={pulse(i,.84)}/>;
        })}
        <g transform="translate(28 28)">
          <circle r="26" fill={dark} stroke={p} strokeWidth={pen}/>
          <g style={spin(0,0,5)}>
            {repeat(6,i=><circle key={i} r={11+i*2.4} fill="none" stroke={i%2?p:s} strokeWidth={hair}/>)}
            <path d="M0 0L-24 -6A25 25 0 0 1 -11 -22ZM0 0L24 6A25 25 0 0 1 11 22Z" fill={face} opacity=".79"/>
            <circle r="10" fill={gold}/><circle r="4" fill={dark}/>
          </g>
          <path d="M19 -24V2L8 11" stroke={white} fill="none" strokeWidth="2.4"/>
          <rect x="4" y="8" width="9" height="5" rx="2" fill={p} transform="rotate(-32 8 11)"/>{flare(18,-23,12,6)}
        </g>
      </>};
    }
    case 'section-hivecore':{
      const rail=`M0 10H${w-18}L${w-3} 24V50H46L32 43H2Z`;
      return {left:62,right:reach,mid:28,art:<>{defs}
        <path d={rail} fill={dark} stroke={wire} strokeWidth={pen}/>
        <path d={rail} fill={glass}/>{travel(rail)}
        <path d={`M36 5H${c}l9 6H36ZM45 48H${w-14}l-9 6H54Z`} fill={gold}/>
        {repeat(n,i=><g key={i} transform={`translate(${w-reach+i*(reach-29)/n} 16) skewX(-24)`} style={pulse(i)}>
          <rect x="9" width={(reach-29)*.74/n} height="24" fill={p}/>
        </g>)}
        <path d="M3 15L28 1 53 15V40L28 54 3 40Z" fill={gold} stroke={p} strokeWidth={hair}/>
        <path d="M8 18L28 6 48 18V37L28 49 8 37Z" fill={dark} stroke={dark} strokeWidth={pen}/>
        {repeat(7,i=><path key={i} transform={`translate(28 28) rotate(${i*60}) translate(0 ${i===6?0:-12})`} d="M0 -6L5 -3V3L0 6 -5 3V-3Z" fill={i===6?white:face} style={pulse(i)}/>)}
        {flare(28,28,20,6)}
      </>};
    }
    case 'section-emerald':{
      const d=`M4 33Q${w*.28} 56 ${w-84} 46Q${w-36} 42 ${w-12} 18`;
      return {left:reach,right:77,mid:25,align:'right' as const,art:<>{defs}
        <path d={d+`Q${w-40} -4 ${w*.33} 5L10 29Z`} fill={glass} transform={`translate(${w}) scale(-1 1)`} opacity=".74"/>
        <path d={d} fill="none" stroke={wire} strokeWidth={pen}/>{travel(d)}
        <path d={`M4 40Q${w*.4} 62 ${w-70} 48T${w-18} 12`} fill="none" stroke={s} strokeWidth={hair}/>
        {repeat(n,i=><circle key={i} cx={9+i*(reach-16)/n} cy={9+i*19%25} r={i%4?.74:1.96} fill={p} style={pulse(i)}/>)}
        <g transform={`translate(${w-37} 28) rotate(-23)`}>
          <ellipse rx="36" ry="7" stroke={p} strokeWidth={hair} fill="none"/>
          <circle r="22.5" fill={sphere} stroke={p} strokeWidth={hair}/>
          <path d="M-36 0A36 7 0 0 0 36 0M-31 2A31 8 0 0 0 31 2" fill="none" stroke={p} strokeWidth={pen}/>
          <path d="M-21 -7Q1 0 21 -7M-17 -14Q-5 -8 17 -14" stroke={p} strokeWidth={hair} fill="none" opacity=".58"/>
          {flare(-30,4,22,7)}
        </g>
      </>};
    }
  }
}
