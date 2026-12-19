import type { ReactNode } from 'react';
import type { FrameArt, FrameSpec } from './shared';

export const NEON_FRAMES = [
  {
    variant:'neon-warp', name:'跃迁翼舱', tags:['深空跃迁','光翼','太空','飞船'],
    description:'两组升力翼片沿面板上缘张开，分段引擎在底部收拢成一条明亮的航迹。',
    config:{title:'供能构成',subtitle:'POWER MIX',badge:'PWR',primaryColor:'#66F5FF',secondaryColor:'#2464FF',backgroundColor:'#031631',cornerSize:22},
    sample:'holo-pie',
  },
  {
    variant:'neon-quantum', name:'量子冰棱', tags:['量子晶格','棱镜','折射','紫晶'],
    description:'对角的晶簇切开紫色玻璃面，两束光线在晶体之间穿行。',
    config:{title:'节点分布',subtitle:'NODE DISTRIBUTION',badge:'QNT',primaryColor:'#EEADFF',secondaryColor:'#763CFF',backgroundColor:'#190D35',cornerSize:24},
    sample:'bubble-field',
  },
  {
    variant:'neon-biosphere', name:'叶脉光合', tags:['万物共生','森林','生态','叶片'],
    description:'透亮的叶片沿弧形轮廓生长，分叉脉络接入绿色光带，适合生态与能源数据。',
    config:{title:'分区碳汇',subtitle:'CARBON SINKS',badge:'CO₂',primaryColor:'#A8FF91',secondaryColor:'#00BA91',backgroundColor:'#042321',cornerSize:26},
    sample:'twin-columns',
  },
  {
    variant:'neon-fusion', name:'熔核反应舱', tags:['聚变熔芯','反应堆','合金','工业'],
    description:'合金扣件压住两侧的高温导管，炽热的散热鳍片排列在底部聚变核心两侧。',
    config:{title:'输出功率',subtitle:'POWER OUTPUT',badge:'CORE',primaryColor:'#FFE493',secondaryColor:'#FF6329',backgroundColor:'#291411',cornerSize:14},
    sample:'power-dial',
  },
  {
    variant:'neon-abyss', name:'蓝鲸回声', tags:['深海潜航','声呐','鲸鱼','海洋'],
    description:'鲸群穿过青蓝声呐波纹。细光沿海浪移动，圆角玻璃外沿映出水下光束。',
    config:{title:'海域波幅',subtitle:'WAVE AMPLITUDE',badge:'SEA',primaryColor:'#75FFEE',secondaryColor:'#1477FC',backgroundColor:'#031933',cornerSize:28},
    sample:'strata-wave',
  },
  {
    variant:'neon-velocity', name:'极速尾翼', tags:['极速赛道','赛车','赛旗','速度'],
    description:'斜切边框、电光红尾翼和方格旗帜组合出冲线动势，右侧速度标沿直轨逐级收窄。',
    config:{title:'车队进度',subtitle:'TEAM PROGRESS',badge:'LAP',primaryColor:'#FFA6BB',secondaryColor:'#FF174D',backgroundColor:'#260B1D',cornerSize:22},
    sample:'pace-lanes',
  },
  {
    variant:'neon-astrolabe', name:'黄道星盘', tags:['黄金星盘','天文','星座','时钟'],
    description:'黄铜弧尺环抱四角，星座与菱形光标沿细金线延伸，底部嵌入一枚罗盘星。',
    config:{title:'时段分布',subtitle:'HOURLY PROFILE',badge:'24H',primaryColor:'#FFE8AD',secondaryColor:'#C78940',backgroundColor:'#1E1922',cornerSize:28},
    sample:'polar-clock',
  },
  {
    variant:'neon-twin', name:'孪生云城', tags:['数字孪生','等距','楼群','方块'],
    description:'悬浮的方块楼群立在透视网格上，白银金属立柱沿面板边缘排布。',
    config:{title:'机柜占用',subtitle:'RACK USAGE',badge:'IDC',primaryColor:'#D4EEFF',secondaryColor:'#5093F7',backgroundColor:'#0C1E38',cornerSize:18},
    sample:'voxel-matrix',
  },
] as const satisfies readonly FrameSpec[];

export type NeonVariant = typeof NEON_FRAMES[number]['variant'];

export function NeonMark({variant,p,s}:{variant: NeonVariant; p:string; s:string}) {
  switch (variant) {
    case 'neon-warp': return <>
      <path d="M1 21 13 1 25 21 13 16Z" fill={s} stroke={p}/>
      <path d="M1 21 13 1 9 14Z M15 10 25 21 17 16Z" fill={p}/>
      <path d="M13 6 16 16 13 24 10 16Z" fill="white"/><path d="M13 12V24L16 16Z" fill={p}/>
    </>;
    case 'neon-quantum': return <>
      <path d="M1 12 7 8 13 3 19 9 25 10 21 20 13 25 4 21Z" fill={s} stroke={p}/>
      <path d="M1 12 7 14 13 25Z M25 10 21 20 13 25 19 13Z M13 1 18 8 13 16 8 8Z" fill={p}/>
      <path d="M8 8 13 1 13 16Z M7 14 1 12 4 10Z M19 13 25 10 22 9Z" fill="white"/>
    </>;
    case 'neon-biosphere':return <>
      <path d="M4 21C-1 14 5 4 23 2Q23 25 4 21Z" fill={s} stroke={p}/>
      <path d="M4 21Q-2 6 23 2Q16 7 4 21Z" fill={p}/>
      <path d="M2 25Q12 10 21 4M8 17l9-3M11 13l1-6" stroke="white" strokeWidth="1.5"/>
    </>;
    case 'neon-fusion':return <>
      <path d="M13 1 24 7V19L13 25 2 19V7Z" fill={s} stroke={p}/>
      <circle cx="13" cy="13" r="9" stroke={p} strokeWidth="2" strokeDasharray="5.2 1.87"/>
      <path d="M15 4 7 15h5l-1 7 8-12h-5Z" fill="white"/>
    </>;
    case 'neon-abyss':return <>
      <path d="M1 19Q6 4 23 4C12 10 19 22 25 19Q16 27 1 19" fill={s} stroke={p}/>
      <path d="M1 19Q7 17 10 11Q14 5 23 4Q11 5 7 12Z M10 20Q12 18 14 12Q16 20 23 20Z" fill={p}/>
      <circle cx="21" cy="11" r="2" fill="white"/>
    </>;
    case 'neon-velocity':return <>
      <path d="M1 4H25L17 20H1L8 8Z" fill={s}/>
      <path d="M1 4H14L5 22H1L8 8Z M20 4H24L15 22H11Z" fill={p}/>
      <path d="M16 4H19L10 22H7Z" fill="#fff"/>
    </>;
    case 'neon-astrolabe':return <>
      <circle cx="13" cy="13" r="9" stroke={p} strokeWidth="1.7"/>
      <path d="M13 0 16 10 26 13 16 16 13 26 10 16 0 13 10 10Z" fill={p}/>
      <path d="M13 0V13L10 10ZM26 13H13L16 10ZM13 26V13L16 16ZM0 13H13L10 16Z" fill={s}/>
      <circle cx="13" cy="13" r="2" fill="#fff"/>
    </>;
    case 'neon-twin':return <>
      {[13,6,20].map((x,i)=><g key={x} transform={`translate(${x} ${i===0?1:10})`}>
        <path d="M0 0 6 3 0 6 -6 3Z" fill="#fff"/>
        <path d="M0 6 6 3V11L0 14Z" fill={s}/><path d="M0 6 -6 3V11L0 14Z" fill={p}/>
      </g>)}
    </>;
  }
}

// The chart and its hit targets stay outside the edge embellishments. The
// inner contour is recomputed at viewport size instead of stretching one path.
export function NeonArt(a: FrameArt) {
  const {variant,w,h,c,sw,p,s,bg,fill,head,id,url,flow,spark,glow}=a;
  const x=w/2, y=h/2;
  const k=Math.min(1,w/272,h/164);
  const hair=Math.max(.42,sw*.48);
  const side=(children:ReactNode)=><>{children}<g transform={`translate(${w} 0) scale(-1 1)`}>{children}</g></>;
  const corners=(children:ReactNode)=>side(<>{children}<g transform={`translate(0 ${h}) scale(1 -1)`}>{children}</g></>);
  const glint=(cx:number,cy:number,rx:number,ry=7)=><ellipse {...{cx,cy,rx,ry}} fill={url('light')} opacity={glow}/>;
  const metallic=url('metal'),facet=url('facet'),shine=url('shine'),edge=url('edge');
  const shell=(outline:string,contents?:ReactNode)=><>
    <defs>
      <clipPath id={id+'-perimeter'}><path d={outline}/></clipPath>
      <linearGradient id={id+'-metal'} x2=".05" y2="1">
        <stop stopColor="#fff"/><stop offset=".14" stopColor={p}/><stop offset=".4" stopColor={s}/>
        <stop offset=".58" stopColor={bg}/><stop offset=".85" stopColor={s}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <linearGradient id={id+'-band'} x2="1" y2=".12">
        <stop stopColor={s} stopOpacity=".61"/><stop offset=".4" stopColor={s} stopOpacity=".13"/>
        <stop offset=".69" stopColor={p} stopOpacity=".18"/><stop offset="1" stopColor={s} stopOpacity=".22"/>
      </linearGradient>
      <linearGradient id={id+'-spoke'}>
        <stop stopColor={p}/><stop offset=".17" stopColor="#fff"/><stop offset=".45" stopColor={s}/>
        <stop offset=".7" stopColor={bg}/><stop offset="1" stopColor={p}/>
      </linearGradient>
    </defs>
    <path d={outline} fill={fill}/>
    <path d={outline} fill={url('pane')} stroke={edge} strokeWidth={sw}/>
    <g clipPath={url('perimeter')}>
      {head>0&&<rect width={w} height={head} fill={url('band')}/>}
      {contents}
    </g>
  </>;
  const cut=Math.min(c,29*k)*(variant==='neon-astrolabe' && head ? .62 : 1),r=cut+4;
  const chamfer=`M${r} 4H${w-r}L${w-4} ${r}V${h-r}L${w-r} ${h-4}H${r}L4 ${h-r}V${r}Z`;
  const round=`M${r} 4H${w-r}q${cut} 0 ${cut} ${cut}V${h-r}q0 ${cut} ${-cut} ${cut}H${r}q${-cut} 0 ${-cut} ${-cut}V${r}Q4 4 ${r} 4Z`;
  switch(variant) {
    case 'neon-warp': {
      const shoulder=`M3 ${r+2}L${r} 3H${x-28*k}l${6*k} ${5*k}h${44*k}l${6*k} ${-5*k}H${w-r}L${w-3} ${r+2}`;
      const seam=`M4 ${head-3}H${w*.46}l6 4H${w*.79}l6 -4H${w-4}`;
      return <>
        {shell(chamfer,<>
          {head>0&&<>
            <path d={`M0 0H${w*.72}L${w*.46} ${head}H0Z`} fill={bg} opacity=".58"/>
            <path d={`M0 ${head-3}H${w*.46}L${w*.64} 5H${w*.76}L${w*.54} ${head+1}H0Z`} fill={s} opacity=".32"/>
          </>}
        </>)}
        <path d={shoulder} stroke={p} strokeWidth={sw}/>{flow(shoulder,4.3,75)}
        {side(<>
          <path d={`M2 ${r}L${r} 2H${x*.81}L${r+12*k} 10 9 ${r+6*k} 3 ${y}Z`} fill={facet}/>
          <path d={`M2 ${r}L${r} 2H${x*.81}L${r+2} 6Z M4 ${r+3}L9 ${r+6*k} 3 ${y}Z`} fill={s}/>
          <path d={`M2 ${r}L${r+2} 6H${x*.55}`} stroke="#fff" strokeWidth={hair}/>
          <g transform={`translate(0 ${h}) scale(${k} ${-k})`}>
            <path d="M2 72 10 44 10 24 36 7 127 6 44 1 22 1 2 21Z" fill={metallic}/>
            <path d="M3 25 24 3 75 5 23 8Z" fill={p}/>
            <path d="M3 37 26 10 46 8 14 18Z M2 61 2 41 18 22 9 43Z" fill={facet}/>
            <path d="M6 30 25 11 50 9M2 61 9 43" stroke="white" strokeWidth={hair}/>
            <path d="M42 11 117 9M8 56V80" stroke={p} strokeWidth={sw} strokeDasharray="2 3"/>
          </g>
          <g transform={`translate(${x} ${h-6}) scale(${k})`}>
            <path d="M-80 1 -31 -4 -12 -4 -6 1H0V4H-34Z" fill={metallic}/>
            {[0,1,2].map(i=><path key={i} d="M-13 -2h5l4 5h-5Z" transform={`translate(${-8*i} 0)`} fill={p}/>)}
          </g>
          {spark(r+2,6,2.9*k)}
        </>)}
        {head>0&&<>
          <path d={seam} stroke={p} strokeWidth={hair}/>{flow(seam,5.2,66)}
          <path d={`M5 ${head-7}H${w*.17}l24 4H4Z`} fill={facet}/>
          {glint(w*.46,head-3,55*k)}
        </>}
        {spark(x,h-5,3*k)}
      </>;
    }
    case 'neon-quantum': {
      const stone=<g transform={`scale(${k})`}>
        <path d="M1 5 12 1 94 3 42 9 10 18 4 56Z" fill={facet}/>
        <path d="M12 1 77 3 23 5 10 18Z M1 5 10 18 4 56Z" fill={s}/>
        <path d="M1 5 12 1 10 18Z M14 16 26 8 51 10Z" fill={p}/>
        <path d="M1 5 10 18 12 1M1 5 23 5 94 3M4 56 5 11 23 5 10 18" stroke="white" strokeWidth={hair}/>
        <path d="M51 10 74 9 107 4 81 12Z M11 19 24 14 10 31Z M6 45 12 29 5 68Z" fill={facet}/>
        {spark(12,4,4)}
      </g>;
      const bend=`M5 ${head}H${w*.55}l11 -5H${w-5}`;
      const count=Math.min(10,Math.floor(w/44));
      return <>
        {shell(`M10 4H${w-r}L${w-4} ${r}V${h-10}L${w-10} ${h-4}H${r}L4 ${h-r}V10Z`,<>
          {head>0&&<g transform={`translate(${w*.68} ${head/2}) skewX(-31)`}>
            {Array.from({length:count},(_,i)=><g key={i} transform={`translate(${(i-count/2)*18*k} 0)`} opacity={.16+.14*(i%3)}>
              <path d={`M0 ${-head/2}V${head/2}L${18*k} 0Z`} fill={i%2?s:p}/>
              <path d={`M0 ${head/2}H${18*k}V0Z`} fill={facet}/>
            </g>)}
          </g>}
          <path d={`M0 ${h-8}L${w*.44} ${h*.5} ${w*.29} ${h} M${w} 0L${w*.87} ${h} ${w} ${h*.68}`} fill={facet} opacity=".09"/>
        </>)}
        {stone}<g transform={`translate(${w} ${h}) rotate(180)`}>{stone}</g>
        <path d={`M${w*.48} 3H${w-r}L${w-3} ${r}V${y}M3 ${y}V${h-r}L${r} ${h-3}H${x}`} stroke={p} strokeWidth={sw}/>
        {head>0&&<>
          <path d={bend} stroke={p} strokeWidth={hair}/>
          <path d={`M7 ${head}H${w*.55}L${w*.45} ${head-4}H${w*.16}Z`} fill={facet}/>
          {flow(bend,4.3,77)}{spark(w*.55,head,4*k)}
        </>}
        {flow(`M4 ${h*.52}V${h-r}L${r} ${h-3}H${w-22}`,4,83)}
      </>;
    }
    case 'neon-biosphere': {
      const vine=`M3 ${y}V${r}Q3 3 ${r} 3H${w*.5}`;
      const bed=`M7 ${h-14}Q${x*.6} ${h+2} ${x} ${h-9}T${w-5} ${h-13}`;
      const leaf=<g>
        <path d="M0 0Q10 -15 33 -9Q15 7 0 0Z" fill={facet} stroke={p} strokeWidth={hair}/>
        <path d="M0 0Q15 7 33 -9Q14 -4 0 0Z" fill={s}/>
        <path d="M0 0Q15 -4 33 -9M8 -2 13 -7M14 -3 19 -2M18 -5 21 -8" stroke="white" strokeWidth={hair*.76} opacity=".9"/>
      </g>;
      const sprig=<g transform={`scale(${k})`}>
        <path d="M4 2V35Q9 8 44 3Z" fill={s} fillOpacity=".35"/>
        <g transform="translate(8 18) rotate(-9)">{leaf}</g>
        <g transform="translate(10 15) rotate(109) scale(.78 .77)">{leaf}</g>
        <g transform="translate(24 8) rotate(14) scale(.94 .66)">{leaf}</g>
        <g transform="translate(6 4) rotate(81) scale(.5 .68)">{leaf}</g>
        <path d="M4 46Q6 15 33 9T94 4M7 20Q20 -1 73 4" stroke={p} strokeWidth={hair}/>
        {spark(9,16,3)}
      </g>;
      const seam=`M4 ${head}C${w*.34} ${head-8} ${w*.47} ${head+7} ${w*.61} ${head-1}S${w*.9} ${head-9} ${w-4} ${head-4}`;
      return <>
        {shell(round,<>
          {head>0&&<g transform={`translate(${w*.66} ${head*.78}) scale(${Math.min(k,w/380)})`} opacity=".5">
            <g transform="rotate(-51) scale(1.23)">{leaf}</g>
            <g transform="rotate(-128) scale(.84 .96)">{leaf}</g>
            <g transform="rotate(-8) scale(1.15 1.4)">{leaf}</g>
            <path d="M-23 10Q-4 -4 0 0Q20 -18 62 -15" stroke={p}/>
          </g>}
          <path d={bed+`V${h}H7Z`} fill={url('band')}/>
          {side(<path d={`M6 ${h*.43}Q18 ${h*.7} 5 ${h-9}Z`} fill={s} opacity=".23"/>)}
        </>)}
        <path d={vine} stroke={p} strokeWidth={sw}/>{flow(vine,7,80)}
        <path d={bed} stroke={shine} strokeWidth={sw}/>{flow(bed,7.2,55)}
        <path d={`M4 ${h-r}Q4 ${h-4} ${r} ${h-4}H${w-r}Q${w-4} ${h-4} ${w-4} ${h-r}V${y}`} stroke={p} strokeWidth={hair}/>
        {head>0&&<>
          <path d={seam} stroke={p} strokeWidth={hair}/>
          <path d={seam+`L${w} ${head}H6Z`} fill={shine} opacity=".41"/>
          {flow(seam,6,100)}{glint(w*.69,head-6,42*k)}
        </>}
        {sprig}<g transform={`translate(${w} ${h}) rotate(180)`}>{sprig}</g>
      </>;
    }
    case 'neon-fusion': {
      const vent=`M4 ${r}V${h-r}`;
      const line=`M3 ${head}H${x-30*k}l${5*k} 4h${50*k}l${5*k} -4H${w-3}`;
      const bolt=<g transform={`scale(${k})`}>
        <path d="M2 16 16 2H69L58 10H22L11 21V39L2 49Z" fill={metallic} stroke={p} strokeWidth={hair}/>
        <path d="M2 16 16 2H69L48 6H21L5 21V43L2 49Z" fill={bg} opacity=".76"/>
        <path d="M9 18 19 8M32 5H62M6 25V39" stroke={s} strokeWidth="2" strokeDasharray="4 2"/>
        <circle cx="18" cy="10" r="3.4" fill={bg} stroke={p}/>
        <path d="M16 12 20 8" stroke={p} strokeWidth="1.3"/>
      </g>;
      return <>
        {shell(chamfer,<>
          {head>0&&<path d={`M${w*.52} 2L${w*.61} ${head-3}H${w-2}V2Z`} fill={bg} opacity=".56"/>}
          {side(<path d={`M4 4h11v${h-8}H4Z`} fill={bg} opacity=".68"/>)}
        </>)}
        {side(<>
          <path d={vent} stroke={s} strokeWidth={sw*3.5} opacity=".42"/>
          <path d={vent} stroke={p} strokeWidth={hair}/>{flow(vent,3.6,82)}
          <g transform={`translate(0 ${y}) scale(${k})`}>
            <path d="M2 -28 11 -18V18L2 28Z" stroke={s} fill={bg}/>
            <path d="M6 -17v35" stroke={p} strokeWidth="3" strokeDasharray="3 3"/>
          </g>
          {Array.from({length:12},(_,i)=><path key={i}
            d={`M${x-(26+i*8)*k} ${h-4}l${-5*k} ${-6*k}h${5*k}l${5*k} ${6*k}Z`}
            fill={i%4===3?p:s} opacity={1-i*.05}/>)}
          <path d={`M${r} 4H${x-6*k}`} stroke={metallic} strokeWidth={sw*2}/>
        </>)}
        {corners(bolt)}
        {head>0&&<>
          <path d={line} stroke={s} strokeWidth={sw*2}/>
          <path d={line} stroke={p} strokeWidth={hair}/>{flow(line,3.4,53)}
          <g transform={`translate(${x} ${head}) scale(${k})`}>
            <path d="M-27 -2H27L22 4H-22Z" fill={metallic}/>
            <path d="M-17 0H17" stroke={p} strokeWidth="2.5" strokeDasharray="3 2"/>
            {spark(0,0,4)}
          </g>
        </>}
        <g transform={`translate(${x} ${h-2}) scale(${k})`}>
          <path d="M-30 0 -24 -7H-15L-9 -14H9L15 -7H24L30 0Z" fill={bg} stroke={p} strokeWidth={hair}/>
          <path d="M-13 0A13 13 0 0 1 13 0" stroke={s} strokeWidth="2" strokeDasharray="3 2"/>
          <path d="M-8 0A8 8 0 0 1 8 0Z" fill={s} stroke={p} strokeWidth="1.6"/>
          {spark(0,-4,7)}
        </g>
      </>;
    }
    case 'neon-abyss': {
      const wave=(t:number)=>`M0 ${h-9-6*t}C${w*.37} ${h+4-22*t} ${w*.53} ${h-28+30*t} ${w} ${h-10-7*t}`;
      const crest=`M2 ${head-2}Q${x} ${head+8} ${w-2} ${head-4}`;
      const whale=<g>
        <path d="M-39 -4C-25 -13 -10 -13 -5 -9L-12 -16Q-1 -16 3 -8Q24 4 33 -4Q36 -14 47 -14Q45 -8 39 -4Q50 -2 50 6Q39 9 33 0Q18 9 -3 7Q-15 18 -24 16L-15 6C-27 6 -37 3 -39 -4Z" fill={facet}/>
        <path d="M-39 -4Q-10 9 33 0Q14 8 -3 7L-12 4Q-33 7 -39 -4Z" fill="#E1FAFF"/>
        <circle cx="-24" cy="-3" r="1.55" fill={bg}/>
        <path d="M-15 7 -9 2 -2 4 -23 16Z" fill={s}/>
      </g>;
      return <>
        {shell(round,<>
          {Array.from({length:8},(_,i)=><path key={i} d={`M${w*(.54+.043*i)} 0l${-w*.2} ${h*.62}L${w*(.55+.043*i)} 0Z`}
            fill={facet} opacity={.08+.023*(i%3)}/>)}
          {head>0&&<>
            <g transform={`translate(${w*.645} ${head*.48}) scale(${Math.min(1.14,w/402,head/44)})`}>
              {[19,26,33,40,47,54].map((rad,i)=><circle key={i} r={rad} stroke={p} strokeWidth={hair} strokeDasharray={i%2?'2 3':undefined} opacity=".28"/>)}
              <g transform="rotate(-8)">{whale}</g>
              <g transform="translate(44 12) scale(.43) rotate(-13)">{whale}</g>
            </g>
            <path d={crest} stroke={p} strokeWidth={hair}/>{flow(crest,6.5,85)}
          </>}
          <path d={wave(.12)+`V${h}H0Z`} fill={facet} opacity=".65"/>
          {Array.from({length:7},(_,i)=><path key={i} d={wave(i/6)} stroke={i%2?s:p} strokeWidth={hair} opacity=".76"/>)}
          {flow(wave(0),5.4,110)}{flow(wave(1),6.8,65)}
        </>)}
        {side(<>
          <path d={`M3 ${y}V${r}Q3 3 ${r} 3H${x}`} stroke={p} strokeWidth={sw} opacity=".76"/>
          <path d={`M8 ${y*.76}V${r}Q8 8 ${r} 8H${x*.46}`} stroke={p} strokeWidth={hair}/>
          {[0,1,2,3,4].map(i=><circle key={i} cx={8+i%2*2} cy={h-(22+i*10)*k} r={(1.2+i%3*.55)*k} stroke={p} strokeWidth={hair} opacity=".68"/>)}
        </>)}
        {glint(x,5,Math.min(x*.78,102))}{spark(w-r,4,3*k)}
      </>;
    }
    case 'neon-velocity': {
      const track=`M4 ${h-r}V${r+8}L${r+4} 4H${w-14}L${w-4} 14V${h-r-6}L${w-r} ${h-4}H14L4 ${h-14}Z`;
      const seam=`M2 ${head}H${x*.86}l14 -6H${w-2}`;
      const road=`M24 ${h-5}H${w-r}L${w-4} ${h-r-6}V${y}`;
      return <>
        <defs>
          <pattern id={id+'-race'} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="skewX(-28) rotate(-6)">
            <path d="M0 0h8v8H0ZM8 8h8v8H8Z" fill="#fff"/>
          </pattern>
        </defs>
        {shell(track,<>
          {head>0&&<>
            <path d={`M${x*.83} 0H${w}V${head-6}H${x*.86}L${w*.63} 8Z`} fill={s} opacity=".43"/>
            <path d={`M${w*.59} 0H${w*.87}L${w*.66} ${head}H${x}Z`} fill={url('race')} opacity=".37"/>
            <path d={`M${w*.77} 2H${w}V${head}H${w*.68}Z`} fill={bg} opacity=".78"/>
            <path d={seam} stroke={s} strokeWidth={sw*2.3}/>
            <path d={seam} stroke={p} strokeWidth={hair}/>{flow(seam,2.5,80)}
          </>}
          <path d={`M4 ${y}V${h}H${w*.51}L5 ${h-8}Z`} fill={s} opacity=".51"/>
          <path d={`M4 ${y}H11V${h-4}H4Z`} fill={url('race')} opacity=".48"/>
        </>)}
        <g transform={`scale(${k})`}>
          <path d="M1 55 1 27 20 1H127L81 8H26L6 36Z" fill={metallic}/>
          <path d="M1 40 24 3H118L55 6H24L2 52Z" fill={s}/>
          <path d="M1 34 21 2H85" stroke="white" strokeWidth={hair}/>
          <path d="M2 65 10 41V83L2 123Z" fill={facet}/>
        </g>
        <g transform={`translate(${w} ${h}) scale(${k})`}>
          <path d="M-1 -73 -1 -24 -19 -1H-143L-78 -10H-31L-10 -36Z" fill={metallic}/>
          <path d="M-2 -26 -19 -3H-121L-21 -7 -2 -47Z" fill={s}/>
          {Array.from({length:6},(_,i)=><path key={i} transform={`translate(${-i*11} 0)`} d="M-39 -11h8l-5 8h-8Z" fill={p}/>)}
        </g>
        {Array.from({length:7},(_,i)=><path key={i} transform={`translate(${w-9} ${y+(i-3)*9*k}) scale(${k})`} d="M0 0 7 -3V3L0 6Z" opacity={1-i*.1} fill={i%3===0?p:s}/>)}
        <path d={road} stroke={p} strokeWidth={hair}/>{flow(road,2.1,96)}
        <path d={`M${x*.42} ${h-9}H${w*.73}M${x} 5H${w-16}`} stroke={shine} strokeWidth={sw}/>
        {spark(w-r,h-4,3*k)}
      </>;
    }
    case 'neon-astrolabe': {
      const ring=`M5 ${r}Q${r} ${r} ${r} 5H${w-r}Q${w-r} ${r} ${w-5} ${r}V${h-r}Q${w-r} ${h-r} ${w-r} ${h-5}H${r}Q${r} ${h-r} 5 ${h-r}Z`;
      const star=<g>
        <path d="M-12 0 -3 -3 0 -14 3 -3 12 0 3 3 0 14 -3 3Z" fill={p}/>
        <path d="M0 -14V0L-3 -3ZM12 0H0L3 -3ZM0 14V0L3 3ZM-12 0H0L-3 3Z" fill={s}/>
        {spark(0,0,3)}
      </g>;
      const seam=`M6 ${head-3}Q${x} ${head+4} ${w-6} ${head-3}`;
      return <>
        {shell(ring,<>
          {head>0&&<>
            <g transform={`translate(${w*.635} ${head/2}) scale(${Math.min(k,w/386)})`}>
              <path d="M-71 4 -32 -14 0 9 17 0 53 6 32 -13 -32 -14 17 0" stroke={p} opacity=".45" strokeWidth={hair}/>
              {spark(-32,-14,2.7)}{spark(32,-13,2.2)}{spark(0,9,2.4)}
              <g transform="translate(17 0) scale(.72)">{star}</g>
            </g>
            <path d={seam} stroke={p} strokeWidth={hair} opacity=".85"/>
            <path d={`M12 ${head+1}H${w-12}`} stroke={s} strokeWidth={sw} strokeDasharray="1 4"/>
            {flow(seam,8,57)}
          </>}
        </>)}
        {corners(<g>
          <path d={`M${x} 2H2V${y}M${x*.72} 8H${r+5}Q${r+5} ${r+5} 8 ${r+5}V${y*.72}`} stroke={p} strokeWidth={hair} opacity=".7"/>
          <g transform={`translate(2 2) scale(${r/34})`}>
            {[21,26,32,36].map((rad,i)=><path key={i} d={`M${rad} 0A${rad} ${rad} 0 0 1 0 ${rad}`}
              stroke={i%2?p:s} strokeWidth={i===1?6:sw} strokeDasharray={i===1?'1 2.4':undefined}/>)}
            <path d="M4 4H36L4 9V36L1 4Z" fill={facet}/>
            <g transform="translate(12 12) rotate(-45) scale(.7)">{star}</g>
          </g>
        </g>)}
        {side(<>
          <path d={`M${x*.39} ${h-8}H${x-14*k}L${x} ${h-15*k}L${x-20*k} ${h-5}H${x*.54}Z`} fill={metallic}/>
          <path d={`M2 ${y}l5 -11 5 11 -5 11Z`} fill={bg} stroke={s}/>
          <path d={`M3 ${y}l4 -6 4 6 -4 6Z`} fill={facet}/>
        </>)}
        <g transform={`translate(${x} ${h-9*k}) scale(${k*.62})`}>
          <circle r="11" fill={bg} stroke={p} strokeWidth={sw}/>{star}
        </g>
        {glint(x,h-8*k,42*k)}
        {flow(`M${r} 5H${w-r}`,7.6,49)}
      </>;
    }
    case 'neon-twin': {
      const tower=(dx:number,dy:number,size:number,height:number)=>{
        const half=size/2;
        return <g transform={`translate(${dx} ${dy})`}>
          <path d={`M0 0L${-size} ${-half}v${-height}l${size} ${half}Z`} fill={s} fillOpacity=".84"/>
          <path d={`M0 0L${size} ${-half}v${-height}l${-size} ${half}Z`} fill={p} fillOpacity=".62"/>
          <path d={`M0 ${-height}l${size} ${-half} ${-size} ${-half} ${-size} ${half}Z`} fill={p}/>
          <path d={`M0 0V${-height}l${-size} ${-half}M0 ${-height}l${size} ${-half}`} stroke="#fff" strokeWidth={hair}/>
          {height>9&&<path d={`M${-size*.6} ${-height}v${height*.7}`} stroke={p} strokeDasharray="1 2" strokeWidth={size*.49}/>}
        </g>;
      };
      const rim=`M4 ${r}L${r} 4H${w-7}V${h-r}L${w-r} ${h-4}H4Z`;
      const line=`M4 ${head-4}H${x*.72}l10 5H${w-12}`;
      return <>
        <defs>
          <pattern id={id+'-iso'} width="28" height="14" patternUnits="userSpaceOnUse">
            <path d="M0 0 28 14M28 0 0 14" stroke={p} strokeWidth={hair} opacity=".35"/>
          </pattern>
        </defs>
        {shell(rim,<>
          {head>0&&<>
            <path d={`M${x*.73} 0H${w}V${head}H${x}Z`} fill={url('iso')}/>
            <g transform={`translate(${w*.635} ${head-4}) scale(${Math.min(k,w/385,head/55)})`}>
              {tower(-26,-8,9,14)}{tower(14,-9,9,24)}
              {tower(-7,-8,11,33)}{tower(28,-2,8,11)}{tower(7,0,10,15)}
              {spark(-7,-48,3)}
            </g>
            <path d={line} stroke={p} strokeWidth={sw}/>{flow(line,5,62)}
            <path d={`M4 ${head-4}H${x*.72}l10 5H4Z`} fill={facet}/>
          </>}
          <path d={`M0 ${h-17}H${w}V${h}H0Z`} fill={url('iso')}/>
        </>)}
        <path d={`M2 ${r}L${r} 2H${w-6}M2 ${h-2}H${w-r}L${w-4} ${h-r}V${y}`} stroke={p} strokeWidth={hair}/>
        <path d={`M2 ${r}L${r} 2H${x*.72}L${r+4} 8 9 ${r+2} 3 ${y}Z`} fill={metallic}/>
        {side(<>
          <path d={`M8 ${h-17}H${x*.4}l15 8H${x}V${h-4}H9Z`} fill={facet} opacity=".51"/>
          <path d={`M8 ${y*.79}V${y*1.48}`} stroke={p} strokeWidth="3" strokeDasharray="1 5"/>
          <g transform={`translate(0 ${h}) scale(${k})`}>
            {tower(12,-5,10,26)}{tower(31,-3,8,13)}{tower(49,-2,7,6)}
          </g>
        </>)}
        {spark(r,4,3*k)}{glint(x,h-7,82*k)}
        {flow(`M6 ${r}L${r} 4H${w-7}`,5.6,70)}
      </>;
    }
    default:return null;
  }
}
