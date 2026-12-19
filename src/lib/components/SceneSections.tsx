import type { CSSProperties, ReactNode } from 'react';

export const SCENE_SECTIONS = [
  {
    variant: 'section-sentinel', name: '晶盾蜂巢', tags: ['盾牌', '蜂窝', '安全'],
    description: '双层晶盾与斜切金属面板相扣，末端的六边形网格依次点亮。',
    config: { text: '安全防护态势', subtext: 'SECURITY CENTER', primaryColor: '#74F8FF', secondaryColor: '#1E76FF', count: 14 },
  },
  {
    variant: 'section-suspension', name: '金索长桥', tags: ['居中', '桥梁', '交通'],
    description: '桥塔、悬索与金色倒影在标题两侧展开，光点沿桥面缓缓移动。',
    config: { text: '桥隧运行监测', subtext: 'BRIDGE MONITOR', primaryColor: '#FFE5A2', secondaryColor: '#F89130', count: 15 },
  },
  {
    variant: 'section-helix', name: '双链螺旋', tags: ['生命科学', '医疗', '基因'],
    description: '折射出冷光的十字徽记配合交错双链，适合展示医疗和健康指标。',
    config: { text: '医疗资源分布', subtext: 'HEALTHCARE', primaryColor: '#76FFE4', secondaryColor: '#1A9CDB', count: 20 },
  },
  {
    variant: 'section-terrace', name: '立体楼群', tags: ['城市', '楼宇', '园区'],
    description: '等距投影楼群立在发光地块上，远处的建筑轮廓与灯光在右侧延展。',
    config: { text: '园区资产总览', subtext: 'CAMPUS ASSETS', primaryColor: '#93DFFF', secondaryColor: '#7165F4', count: 16 },
  },
  {
    variant: 'section-tide', name: '碧海流珠', tags: ['右对齐', '水滴', '水务'],
    description: '玻璃水滴悬在同心涟漪上方，左侧翻卷的海浪以细密弧线衔接标题。',
    config: { text: '水资源调度', subtext: 'WATER SUPPLY', primaryColor: '#7AFAFF', secondaryColor: '#007FEA', count: 13 },
  },
  {
    variant: 'section-aperture', name: '光圈胶片', tags: ['视频', '镜头', '影像'],
    description: '镜头叶片围拢蓝紫色高光，胶片齿孔与取景角框勾勒出影像标题栏。',
    config: { text: '视频巡检', subtext: 'VISUAL INSPECTION', primaryColor: '#FFA2BC', secondaryColor: '#C64EFA', count: 14 },
  },
  {
    variant: 'section-lotus', name: '玉莲云纹', tags: ['居中', '新中式', '文旅'],
    description: '对称莲瓣配以回卷祥云和垂珠，适合文旅、展馆和文化专题。',
    config: { text: '文旅客流分析', subtext: 'CULTURE & TRAVEL', primaryColor: '#FFE2A1', secondaryColor: '#19BFAD', count: 10 },
  },
  {
    variant: 'section-airmail', name: '折纸航迹', tags: ['右对齐', '航运', '物流'],
    description: '银蓝色纸飞机从折叠信封中升起，点划航迹连接沿途站点。',
    config: { text: '物流配送进度', subtext: 'PARCEL ROUTES', primaryColor: '#91EDFF', secondaryColor: '#4982FF', count: 11 },
  },
] as const;

type SceneVariant = (typeof SCENE_SECTIONS)[number]['variant'];
export type Brushes = {
  id: string; w: number; n: number; pen: number; hair: number;
  p: string; s: string; glass: string; face: string; wire: string; light: string; glow: string;
  repeat: (size: number, draw: (i: number) => ReactNode) => ReactNode;
  pulse: (index?: number, period?: number) => CSSProperties | undefined;
  spin: (x: number, y: number, seconds: number) => CSSProperties | undefined;
  travel: (path: string, seconds?: number, length?: number) => ReactNode;
  pair: (art: ReactNode) => ReactNode;
  flare: (x: number, y: number, rx: number, ry: number) => ReactNode;
};

// The scene is drawn in the same 56-unit space as the label. Scale long
// landscapes independently, without changing the aspect ratio of small icons.
export function drawSceneSection(variant: SceneVariant, b: Brushes): {
  art: ReactNode; left: number; right: number; align?: 'right' | 'center'; mid?: number;
} {
  const { w, id, n, pen, hair, p, s, glass, face, wire, light, glow, repeat, pulse, spin, travel, pair, flare } = b;
  const ink = '#08172E';
  const white = '#F8FEFF';
  const mid = w / 2;
  const rim = 'url(#'+id+'-rim)';
  const gloss = 'url(#'+id+'-gloss)';
  const optics = <defs>
    <linearGradient id={id+'-rim'} x1=".18" y1="0" x2=".73" y2="1">
      <stop stopColor={s}/><stop offset=".21" stopColor={p}/><stop offset=".34" stopColor={white}/>
      <stop offset=".53" stopColor={p}/><stop offset=".69" stopColor={s}/>
      <stop offset=".85" stopColor={ink}/><stop offset="1" stopColor={p}/>
    </linearGradient>
    <radialGradient id={id+'-gloss'} cx=".36" cy=".26" r=".78">
      <stop stopColor={white}/><stop offset=".25" stopColor={p}/><stop offset=".52" stopColor={s}/>
      <stop offset=".81" stopColor={ink}/><stop offset=".92" stopColor={s}/><stop offset="1" stopColor={p}/>
    </radialGradient>
  </defs>;
  switch (variant) {
    case 'section-sentinel': {
      const span = Math.min(116,w*.21);
      const columns = Math.min(Math.ceil(n/2),Math.floor(span/10));
      const edge = `M28 48H${w-span-11}l9-6H${w-14}l12-12`;
      return {left:59, right:span+6, mid:26, art:<>
        {optics}
        <path d={edge+`V16L${w-15} 9H${w*.42}l-8-4H28Z`} fill={glass}/>
        <path d={`M35 5H${w*.42-8}l8 4H${w-15}l12 7`} stroke={wire} strokeWidth={hair} fill="none"/>
        <path d={`M43 44H${w-span-14}l8-5H${w-19}l-9 6H${w-span}l-8 6H56Z`} fill={glass}/>
        <path d={edge} stroke={wire} strokeWidth={pen} fill="none"/>
        {travel(edge)}
        {repeat(columns,i=><g key={i} transform={`translate(${w-15-i*10} 26)`}>
          {repeat(i%2?3:2,j=><path key={j} transform={`translate(0 ${(j-(i%2?1:.5))*10.6})`}
            d="M-5.6 0-2.8-4.8H2.8L5.6 0 2.8 4.8H-2.8Z" stroke={p} strokeWidth={hair*.66}
            fill={j===1?p:s} fillOpacity={(i+j)%4===1 ? .76 : .14} opacity={.91-.74*i/columns} style={pulse(i+j,3.3)}/>)}
        </g>)}
        <path d="M2 11 27 2 52 11C51 32 44 44 27 54 10 44 3 32 2 11Z" fill={rim} stroke={p} strokeWidth={hair}/>
        <path d="M5 13 27 5 49 13Q47 38 27 50 7 38 5 13Z" fill={ink}/>
        <path d="M9 15 27 8 45 15Q43 35 27 46 11 35 9 15Z" fill={face} stroke={p} strokeWidth={hair}/>
        <path d="M27 8 45 15Q43 35 27 46Z" fill={s} fillOpacity=".8"/>
        <path d="M9 15 27 8 45 15 27 24Z" fill={white} fillOpacity=".16"/>
        <path d="M6 19Q8 38 27 50 M10 15L27 8 44 15" stroke={white} strokeWidth={hair} fill="none"/>
        <path d="M15 25 23 33 39 17 24 37Z" fill={ink} fillOpacity=".7"/>
        <path d="M15 24 23 28 39 17 23 34Z" fill="white" style={{filter:glow}}/>
        {flare(27,7,20,6)}{flare(42,48,28,5)}
      </>};
    }
    case 'section-suspension': {
      const span = Math.min(157,w*.24);
      const tower = Math.min(74,.52*span);
      const cables = Math.max(6,Math.min(n,Math.floor(span/5)));
      const line = `M1 43Q${span*.5} 40 ${span} 44H${mid}`;
      return {left:span+2,right:span+2,align:'center',mid:25,art:<>
        {optics}
        <ellipse cx={mid} cy="41" rx={mid} ry="14" fill={light} opacity=".52"/>
        {pair(<>
          <path d={`M0 33Q${tower*.5} 29 ${tower} 8Q${tower} 38 ${span} 41V43H0Z`} fill={face} opacity=".14"/>
          {repeat(Math.ceil(cables/2),i=><circle key={i} cx={span*(2*i+1)/(cables+1)} cy={8+i*13%16}
            r={i%3 ? .5 : .85} fill={p} style={pulse(i,4)}/>)}
          <g transform={`translate(${tower} 0)`}>
            <path d="M-5 49-2 5 1 3 4 49Z" fill={rim}/>
            <path d="M1 3 4 49H1Z" fill={p}/>
            <path d="M-3 14H2M-4 36H3" stroke={white} strokeWidth={hair}/>
            {flare(0,6,14,8)}
          </g>
          <path d={`M0 33Q${tower*.5} 29 ${tower} 8Q${tower} 38 ${span} 41M0 36Q${tower*.5} 33 ${tower} 11Q${tower+6} 40 ${span} 43`}
            stroke={p} fill="none" strokeWidth={hair}/>
          {repeat(cables,i=>{
            const f=(i+.5)/cables;
            const x=f*span;
            const u=x<tower ? x/tower : Math.sqrt((x-tower)/(span-tower));
            const y=x<tower?33-8*u-17*u*u:8+60*u-27*u*u;
            const road=43-6*f+7*f*f;
            return <g key={i}>
              <path d={`M${x} ${y}V${road}`} stroke={p} strokeWidth={hair*.78} opacity=".75"/>
              <path d={`M${x} 47v${1+(i*17)%7}`} stroke={s} strokeWidth={pen*1.9} strokeDasharray="1.5 1" opacity=".48"/>
              <circle cx={x} cy={road} r=".98" fill={white} style={pulse(i,3.8)}/>
            </g>;
          })}
          <path d={line+'v3H0Z'} fill={glass}/>
          <path d={line} fill="none" stroke={wire} strokeWidth={pen}/>
          {travel(line,5.2,115)}
          <path d={`M0 48H${span*.6}M${tower*.44} 52H${span*.83}M${span} 49H${mid-13}`}
            fill="none" stroke={wire} strokeWidth={hair} opacity=".53"/>
        </>)}
        {flare(mid,44,56,7)}
      </>};
    }
    case 'section-helix': {
      const span = Math.min(152,w*.28);
      const len = Math.min(n,Math.floor(span/4));
      const helix = (flip:number)=>`M0 27 C16 ${27-21*flip} 34 ${27-21*flip} 50 27 S84 ${27+21*flip} 100 27`;
      return {left:53,right:span+6,mid:27,art:<>
        {optics}
        <rect x="20" y="7" width={w-20} height="41" rx="20" fill={glass} fillOpacity=".64"/>
        <path d={`M25 49H${w-span-18}q10 0 18-9M21 7H${w*.48}`} fill="none" stroke={wire} strokeWidth={hair}/>
        <g transform={`translate(${w-span-2} 0) scale(${span/100} 1)`}>
          {repeat(len,i=>{
            const f=(i+.5)/len;
            const d=(f%0.5)*2;
            const dy=d*(1-d)*63;
            return <g key={i} opacity={.5+.38*Math.sin(f*Math.PI)}>
              <path d={`M${100*f} ${27-dy}V${27+dy}`} stroke={p} strokeWidth={hair}/>
              <circle cx={100*f} cy={27+(i%2?dy:-dy)} r="1.35" fill={white} style={pulse(i)}/>
            </g>;
          })}
          <path d={helix(1)} stroke={s} strokeWidth={pen*2} fill="none"/>
          <path d={helix(-1)} stroke={p} strokeWidth={pen*1.4} fill="none"/>
          {travel(helix(1),3.7,127)}
        </g>
        {flare(w-span*.52,27,13,7)}
        <circle cx="25" cy="28" r="23" fill={ink} stroke={p} strokeWidth={hair}/>
        <circle cx="25" cy="28" r="21" fill={light} stroke={s} strokeWidth={pen} strokeDasharray="39 5 15 7" style={spin(25,28,15)}/>
        <path d="M19 12H31V22H41V34H31V44H19V34H9V22H19Z" fill={rim} stroke={p} strokeWidth={hair}/>
        <path d="M22 15H28V25H38V31H28V41H22V31H12V25H22Z" fill={p}/>
        <path d="M19 12H31L28 15 22 15 22 25 12 25 9 22H19Z" fill={white}/>
        <path d="M9 34 12 31H22V41L19 44V34ZM28 31H38L41 34H31Z" fill={s}/>
        {flare(25,27,13,10)}
      </>};
    }
    case 'section-terrace': {
      const span=Math.min(w*.23,122);
      const towers=Math.min(n,Math.floor(span/5));
      const base=`M31 51H${w*.48}l12-5H${w-2}`;
      const tower=(x:number,y:number,h:number,tint:string)=>(
        <g transform={`translate(${x} ${y})`}>
          <path d={`M-7 0V${-h}l7-3.6 7 3.6V0L0 3.6Z`} fill={ink} stroke={p} strokeWidth={hair*.7}/>
          <path d={`M-7 0V${-h}l7 3.6V3.6Z`} fill={tint} opacity=".65"/>
          <path d={`M7 0V${-h}l-7 3.6V3.6Z`} fill={face} opacity=".36"/>
          <path d={`M-7 ${-h}l7-3.6 7 3.6-7 3.6Z`} fill={p}/>
          <path d={`M-7 ${-h}l7 3.6 7-3.6M0 ${-h+3.6}V3.6`} stroke={white} fill="none" strokeWidth={hair}/>
          {repeat(Math.floor(h/4)-1,i=><path key={i} d={`M-5 ${-h+5+i*4}l3 1.5M2 ${-h+6.5+i*4}l3-1.5`}
            stroke={white} strokeWidth={hair} opacity=".76" style={i%3===1?pulse(i,3.4):undefined}/>)}
        </g>
      );
      return {left:64,right:span+4,mid:26,art:<>
        <path d={base+'V8H31Z'} fill={glass}/>
        <path d={base} stroke={wire} strokeWidth={pen} fill="none"/>
        {travel(base)}
        <path d={`M59 6H${w*.38}l13 4H${w-span}`} fill="none" stroke={wire} strokeWidth={hair}/>
        <g transform={`translate(${w-span} 0)`}>
          {repeat(towers,i=>{
            const h=9+(i*41%21)+4*Math.sin(i*1.73);
            const width=span/towers;
            return <g key={i} transform={`translate(${i*width} ${44-h})`} opacity={.3+.7*i/towers}>
              <path d={`M0 ${h}V1l${width*.44}-1h${width*.45}V${h}Z`} stroke={p} strokeWidth={hair*.5} fill={face} fillOpacity=".48"/>
              <path d={`M1 3v${h-4}M${width*.53} 4v${h-5}`} stroke={white} strokeDasharray="1 2" strokeWidth={hair*.84}/>
              {i%3===0&&<><path d={`M${width/2} 0v-5`} stroke={p} strokeWidth={hair}/>
                <circle cx={width/2} cy="-5" r="1.15" fill={p} style={pulse(i,2.3)}/></>}
            </g>;
          })}
        </g>
        <path d="M3 39 30 27 57 39 30 54Z" fill={s} stroke={p} strokeWidth={hair}/>
        <path d="M3 36 30 24 57 36 30 50Z" fill={ink} stroke={p} strokeWidth={pen}/>
        <path d="M6 36 30 25 54 36 30 48Z" fill={light}/>
        {tower(30,34,27,p)}{tower(17,36,15,s)}{tower(43,36,19,p)}{tower(30,42,13,s)}
        {flare(30,4,19,5)}{flare(57,36,11,5)}
      </>};
    }
    case 'section-tide': {
      const span = Math.min(148,w*.24);
      const tail = `M2 39C${w*.23} 59 ${w*.54} 39 ${w-29} 48`;
      const crest = 'M0 43C28 44 23 9 61 10 39 16 57 40 100 41';
      return {left:span+2,right:56,align:'right',mid:25,art:<>
        {optics}
        <g transform={`translate(${w} 0) scale(-1 1)`}>
          <path d={`M28 5Q${mid} 15 ${w} 3V45H28Z`} fill={glass}/>
        </g>
        <path d={tail} stroke={wire} strokeWidth={hair} fill="none"/>
        {travel(tail,6.7,125)}
        <g transform={`scale(${span/100} 1)`}>
          <path d={crest+'Q51 55 0 43Z'} fill={face} opacity=".8"/>
          <path d="M0 36C30 28 14 5 61 10Q29 14 0 43Z" fill={s} fillOpacity=".7"/>
          <path d="M0 44C32 40 27 18 48 16 37 32 74 47 100 41Q41 53 0 44Z" fill={s} opacity=".58"/>
          {repeat(n,i=>{
            const k=i/(n-1);
            return <path key={i} d={`M0 ${42+k*5}C${27+22*k} 42 ${26+2*k} ${12+30*k} ${56-16*k} ${11+25*k}Q${30+7*k} ${19+28*k} 98 ${41+3*k}`}
              stroke={p} strokeWidth={hair*.65} strokeOpacity={.82-.6*k} fill="none"/>;
          })}
          <path d={crest} stroke={white} strokeWidth={hair} fill="none"/>
          {travel(crest,4)}
          {repeat(7,i=><circle key={i} cx={10+i*11} cy={5+i*17%18} r={i%3===1?1.5:.86} fill={p} style={pulse(i,3.5)}/>)}
        </g>
        <g transform={`translate(${w-28} 0)`}>
          <ellipse cy="43" rx="27" ry="12" fill={light}/>
          {[9,16,25].map((r,i)=><ellipse key={r} cy="43" rx={r} ry={r*.27} fill="none" stroke={p}
            strokeWidth={hair} style={pulse(i*2,2.8)}/>)}
          <path d="M0 3C-3 10-15 18-15 26A15 15 0 0 0 15 26C15 18 4 10 0 3Z" fill={gloss} stroke={p} strokeWidth={hair}/>
          <path d="M-12 28Q-14 22-5 15Q-11 23-10 29ZM-8 35Q5 43 11 29Q7 40-8 35Z" fill={white}/>
          <path d="M-13 28Q-6 22 1 27T13 26Q13 39 0 39Q-11 38-13 28Z" fill={p} opacity=".38"/>
          {flare(0,43,23,6)}
        </g>
      </>};
    }
    case 'section-aperture': {
      const edge=`M53 4H${w-11}l8 8V44l-8 8H53L31 30Z`;
      const slots=Math.max(n,Math.floor((w-75)/12));
      const step=(w-76)/slots;
      return {left:63,right:29,art:<>
        {optics}
        <path d={edge} fill={glass} stroke={wire} strokeWidth={hair}/>
        <path d={`M29 10H${w-9}V46H29Z`} fill={ink} opacity=".56"/>
        {repeat(slots,i=><g key={i} opacity={.37+.41*Math.sin(Math.PI*i/slots)}>
          {[6,47].map(y=><rect key={y} x={56+step*i} width={step*.59} height="3" rx=".7" y={y} fill={p}/>)}
        </g>)}
        <path d={`M${w-29} 14h14v10m0 8v10h-14`} stroke={p} strokeWidth={pen} fill="none"/>
        <circle cx={w-23} cy="28" r="2.65" fill={p} style={pulse(0,1.75)}/>
        <circle cx="28" cy="28" r="25" fill={rim} stroke={p} strokeWidth={hair}/>
        <circle cx="28" cy="28" r="22.8" fill={ink}/>
        <g style={spin(28,28,27)}>
          {repeat(7,i=><g key={i} transform={`rotate(${i*360/7} 28 28)`}>
            <path d="M28 7A21 21 0 0 1 44.42 14.91L31 19.5 18.8 19.5Z" fill={face} stroke={ink} strokeWidth=".55"/>
            <path d="M28 7 19 19.5 23 19.5Z" fill={white} opacity=".57"/>
          </g>)}
        </g>
        <circle cx="28" cy="28" r="11.5" fill={ink} stroke={s} strokeWidth={hair}/>
        <circle cx="28" cy="28" r="10.1" fill={gloss} stroke={ink} strokeWidth={pen}/>
        <circle cx="28" cy="28" r="7.9" fill={ink} fillOpacity=".68"/>
        <path d="M25 23 33 28 25 33Z" fill="white" style={{filter:glow}}/>
        {flare(14,10,14,6)}
        {travel(`M54 52H${w-10}l7-7`,4,90)}
      </>};
    }
    case 'section-lotus': {
      const side=Math.min(w*.23,118);
      const x=side*.59;
      const size=Math.min(1,(side-4)/71);
      const shore=`M3 42Q${x} 49 ${side} 43L${side+9} 47H${mid-6}`;
      return {left:side+3,right:side+3,align:'center',mid:26,art:<>
        {optics}
        <ellipse cx={mid} cy="31" rx={mid} ry="24" fill={light} opacity=".55"/>
        {pair(<>
          <path d={shore} fill="none" stroke={wire} strokeWidth={hair}/>
          {travel(shore,7,92)}
          <path d={`M${side*.51} 11H${side-7}l7-4H${mid-11}l4-3H${mid}`} stroke={p} strokeWidth={hair} opacity=".63" fill="none"/>
          <path d={`M${side-4} 10H${side+3}v4h-4V7m9 3h16`} stroke={p} strokeWidth={hair} fill="none"/>
          <g transform={`translate(${x} 41) scale(${size})`}>
            <path d="M-17-2C-39-1-17-24-33-26c-8-1-9 12 0 9 3-1 1-4-1-3M-15-1Q-35-12-43-6" fill="none" stroke={p} strokeWidth={hair}/>
            {[-65,65,-34,34,0].map((a,i)=><g key={a} transform={`rotate(${a}) scale(1 ${i<2 ? .83 : 1})`}>
              <path d="M0 0Q-15-13 0-34Q15-13 0 0Z" stroke={p} strokeWidth={hair} fill={i===4?rim:face}/>
              <path d="M0-3Q-7-13 0-30Z" fill={white} fillOpacity=".47"/>
              <path d="M0-3Q9-12 0-30Z" fill={s} fillOpacity=".72"/>
            </g>)}
            <path d="M-28-4Q-15-10 0 0Q15-10 28-4Q0 6-28-4Z" stroke={p} strokeWidth={hair} fill={s}/>
            {flare(0,-3,25,11)}
          </g>
          {repeat(n,i=><circle key={i} cx={side+(mid-side-11)*i/n} cy="50" r={i%4===0?1.05:.56}
            fill={p} style={pulse(i,3.4)}/>)}
        </>)}
        <path d={`M${mid} 42l7 5-7 6-7-6Z`} fill={rim} stroke={p} strokeWidth={hair}/>
        {flare(mid,47,17,4)}
      </>};
    }
    case 'section-airmail': {
      const span=Math.min(154,w*.27);
      const route='M0 41C23 40 48 28 41 18 30 1 14 32 40 36 64 41 72 20 100 19';
      const rail=`M${span*.66} 48H${w-37}l17-9`;
      return {left:span+5,right:60,align:'right',mid:26,art:<>
        {optics}
        <g transform={`translate(${w} 0) scale(-1 1)`}>
          <path d={`M4 37L40 6H${w-span-6}l-16 7H${w-8}l13 23L${w-span} 48H37Z`} fill={glass}/>
        </g>
        <path d={rail} stroke={wire} strokeWidth={pen} fill="none"/>
        {travel(rail,4)}
        <g transform={`scale(${span/100} 1)`}>
          {repeat(n,i=><path key={i} d={`M${2+96*i/n} 8v39`} stroke={p} strokeWidth={hair} opacity=".3" strokeDasharray="1 6"/>)}
          <path d={route} fill="none" stroke={p} strokeWidth={pen} strokeDasharray="3 3"/>
          {travel(route,4,89)}
        </g>
        {[[10,40],[34,14],[62,33],[95,19]].map(([x,y],i)=><g key={i}>
          <circle cx={x*span/100} cy={y} r="4.1" fill={ink} stroke={s} strokeWidth={hair}/>
          <circle cx={x*span/100} cy={y} r="2.2" fill={p} style={pulse(i,2.8)}/>
        </g>)}
        <g transform={`translate(${w-60} 0)`}>
          <path d="M4 47 21 35 40 42 52 27 49 47 36 53H0Z" fill={face} opacity=".64"/>
          <path d="M5 46 26 37 35 39 49 31 49 42 36 49Z" fill={s} stroke={p} strokeWidth={hair}/>
          <path d="M6 47 24 42 34 44 49 37" fill="none" stroke={white} strokeWidth={hair}/>
          <path d="M3 21 57 4 39 41 26 31 19 38 17 26Z" fill={rim} stroke={p} strokeWidth={hair}/>
          <path d="M17 26 57 4 22 28 19 38Z" fill={s}/>
          <path d="M22 28 26 31 19 38Z" fill={ink}/>
          <path d="M3 21 57 4 17 26Z" fill={white} opacity=".69"/>
          <path d="M22 28 57 4 38 40Z" fill={face}/>
          <path d="M3 21 57 4 22 28" stroke={white} strokeWidth={hair} fill="none"/>
          {flare(21,28,12,5)}
        </g>
      </>};
    }
  }
}
