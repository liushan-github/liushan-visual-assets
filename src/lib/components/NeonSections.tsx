import type { Brushes } from './SceneSections';
import { NEON_CHARTS } from '../neonCollections';

const designs = {
  warp:['折跃星门','航行状态监测','FLIGHT STATUS','立体星门从两侧收拢，流光沿着刻度航道汇入中央标题。'],
  quantum:['量子棱芯','算力资源池','COMPUTING POOL','折射晶体悬在截角玻璃板前，晶格与右侧粒子阵列遥相呼应。'],
  biosphere:['新芽光谱','生态环境指数','ECOLOGICAL INDEX','两片有透光叶脉的新芽从弧形底座展开，末端细线描出连绵林冠。'],
  fusion:['炽核转子','机组运行参数','TURBINE STATUS','带散热格栅的金属转子嵌入工业面板，金属叶片沿轴心旋转。'],
  abyss:['潮声回波','深海剖面扫描','OCEAN PROFILE','装载深度尺的声波沿曲线向右侧探头汇聚，适合画面右侧分区。'],
  velocity:['冲线旗阵','赛段实时排名','LAP RANKINGS','双层方格旗配合斜切尾翼，速度线沿着发光下沿向终点冲刺。'],
  astrolabe:['星芒月桂','观测窗口','OBSERVATION WINDOW','左右弯月锁住八角星，两排金色刻度从星光向中间延伸。'],
  twin:['立体沙盘','空间单元明细','SPATIAL UNITS','等距方块从网格平台逐层堆起，点线连接到标题右侧的投影网格。'],
};
export const NEON_SECTIONS=NEON_CHARTS.map(({family,collection,primaryColor,secondaryColor})=>{
  const [name,text,subtext,description]=designs[family];
  return {variant:('section-'+family) as `section-${typeof family}`, name,description,
    tags:[collection,text,'霓光幻境'],config:{text,subtext,primaryColor,secondaryColor,count:14,strokeWidth:1.25}};
});
type Variant=typeof NEON_SECTIONS[number]['variant'];
export function isNeonSection(variant:string):variant is Variant {
  return NEON_SECTIONS.some(s=>s.variant===variant);
}

export function drawNeonSection(variant:Variant,b:Brushes) {
  const {w,id,p,s,pen,hair,n,glass,light,wire,face,glow,pulse,spin,travel,flare,repeat,pair}=b;
  const c=w/2,end=Math.min(w*.24,115),white='#F6FEFF',ink='#051326';
  const chrome='url(#'+id+'-chrome)',lens='url(#'+id+'-lens)';
  const defs=<defs>
    <linearGradient id={id+'-chrome'} x1=".09" x2=".63" y2="1">
      <stop stopColor={white}/><stop offset=".22" stopColor={p}/><stop offset=".38" stopColor={s}/>
      <stop offset=".51" stopColor={ink}/><stop offset=".74" stopColor={p}/><stop offset="1" stopColor={white}/>
    </linearGradient>
    <radialGradient id={id+'-lens'} cx=".44" cy=".36" r=".7">
      <stop stopColor="white"/><stop offset=".26" stopColor={p}/><stop offset=".56" stopColor={s}/>
      <stop offset=".83" stopColor={ink}/><stop offset="1" stopColor={p}/>
    </radialGradient>
    <pattern id={id+'-grid'} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="skewX(-19)">
      <path d="M0 0h7v7H0ZM7 7h7v7H7Z" fill={white}/>
    </pattern>
  </defs>;
  const star=<path d="M0 -19 3 -4 13 -11 5 -2 20 0 4 3 11 12 2 6 0 19 -3 5 -12 12 -5 2 -20 0 -5 -2 -13 -11 -2 -5Z" fill={chrome} stroke={p} strokeWidth={hair}/>;
  switch(variant) {
    case 'section-warp': {
      const reach=Math.min(115,w*.22), trace='M1 14H20L43 46H'+(c-11)+'l11 6';
      return {left:reach+5,right:reach+5,mid:25,align:'center' as const,art:<>{defs}
        {pair(<>
          <path d={'M1 7H'+reach+'l12 9H'+c+'V49H40Z'} fill={glass} opacity=".75"/>
          <path d="M1 4H20L54 42 40 39Z" fill={chrome}/>
          <path d="M2 19L27 35 46 54 14 42Z" fill={face} stroke={p} strokeWidth={hair}/>
          <path d={'M31 5H'+(reach-4)+'l10 7H'+(reach-14)+'Z'} fill={wire}/>
          <path d={trace} fill="none" stroke={wire} strokeWidth={pen}/>{travel(trace)}
          <g transform={'translate('+reach+' 26) scale(.36 1)'}>
            <ellipse rx="32" ry="26" fill={light}/>
            <circle r="20" fill={ink} stroke={chrome} strokeWidth="3"/>
            <g style={spin(0,0,4)}>{repeat(n,i=><path key={i} d="M0 -16v-6" transform={'rotate('+360*i/n+')'} stroke={p} strokeWidth="3"/>)}</g>
            <ellipse ry="13" rx="9" fill={lens}/>
          </g>
          {repeat(n,i=><path key={i} d={'M'+(reach-5)+' 26L'+(6+i*17/n)+' '+(5+40*i/n)} stroke={p} opacity=".48" strokeWidth=".7" style={pulse(i)}/>)}
          {flare(reach,26,28,8)}
        </>)}
        <path d={'M'+(c-15)+' 46l15 8 15-8Z'} fill={chrome}/>{flare(c,47,36,5)}
      </>};
    }
    case 'section-quantum': {
      const d='M21 49H'+(w-end)+'l9-7H'+(w-20)+'l16-16';
      return {left:61,right:end,mid:26,art:<>{defs}
        <path d={d+'V7H38Z'} fill={glass} stroke={wire} strokeWidth={hair}/>
        <path d={'M30 4H'+(w*.5)+'l9 4H30Z'} fill={chrome}/>
        {travel(d)}
        <g transform="translate(28 27)">
          <circle r="26" fill={light}/>
          <path d="M-23 -7 0 -25 24 -5 6 23 -20 16Z" fill={ink} stroke={p} strokeWidth={hair}/>
          <path d="M-22 -8 0 -24 23 -5 5 23 -6 18Z" fill={face}/>
          <path d="M-22 -8 -7 -4 5 23 -15 4Z" fill={s}/>
          <path d="M0 -24 -7 -4 10 2 23 -5Z" fill={p}/>
          <path d="M-7 -4 0 -24 1 -7 10 2Z" fill={white}/>
          <path d="M-7 -4 10 2 5 23Z" fill={p} opacity=".65"/>
          <path d="M23 -5 10 2 5 23Z" fill={s}/>
          <path d="M-22 -8 -7 -4 10 2 23 -5M0 -24 -7 -4 5 23" fill="none" stroke={white} strokeWidth={hair}/>
          {flare(-7,-4,16,8)}
        </g>
        {repeat(n,i=><g key={i} transform={'translate('+(w-15-i*(end-23)/n)+' '+(19+8*Math.sin(i*.81))+') rotate(45)'} style={pulse(i)}>
          <rect x="-3" y="-3" width="6" height="6" fill={i%2?s:p}/><rect x="4" y="4" width="4" height="4" fill={face}/>
        </g>)}
      </>};
    }
    case 'section-biosphere': {
      const d='M3 41Q26 55 73 48T'+(w-end)+' 45Q'+(w-26)+' 51 '+(w-2)+' 28';
      const leaf=<>
        <path d="M0 0Q-12 -23 23 -30Q26 0 0 0" fill={face} stroke={p} strokeWidth={hair}/>
        <path d="M1 -1Q17 -21 23 -30Q25 0 1 -1" fill={s}/>
        <path d="M0 0L21 -27M5 -6V-18M8 -10L18 -13M12 -16V-23" fill="none" stroke={white} strokeWidth={hair}/>
      </>;
      return {left:59,right:end+6,mid:26,art:<>{defs}
        <path d={d+'L'+(w-13)+' 9H60Q0 -3 3 41'} fill={glass}/>
        <path d={d} stroke={wire} strokeWidth={pen} fill="none"/>{travel(d)}
        <ellipse cx="26" cy="44" rx="24" ry="6" fill={light} stroke={p} strokeWidth={hair}/>
        <g transform="translate(26 40)"><g transform="scale(1 1.18)">{leaf}</g>
          <g transform="translate(0 3) scale(-.95 .82)">{leaf}</g></g>{flare(26,42,32,8)}
        {repeat(n,i=><g key={i} transform={'translate('+(w-end+i*(end-14)/n)+' '+(43-12*Math.pow(i/n,3))+') scale('+Math.min(1,(end-14)/n/7)+' '+(.42+.42*Math.sin(i*.5)**2)+')'}>
          <path d="M0 -33L-6 -18H-3L-8 -10H-5L-10 -4H-1V0H1V-4H10L5 -10H8L3 -18H6Z" fill={face}/>
          <circle cy="-33" r="2" fill={p} style={pulse(i)}/>
        </g>)}
      </>};
    }
    case 'section-fusion': {
      const trace='M27 50H'+(w-end-10)+'l7-5H'+(w-11)+'l10-13';
      return {left:64,right:end+6,mid:26,art:<>{defs}
        <path d={trace+'V11H'+(w-end)+'l-8-6H28Z'} fill={glass} stroke={s} strokeWidth={pen}/>{travel(trace)}
        <path d={'M35 6H'+(w*.47)+'l-7 5H40Z'} fill={chrome}/>
        <path d={'M'+(w-end)+' 16h'+(end-8)+'l-10 22h-'+(end-8)+'Z'} fill={ink}/>
        {repeat(n,i=><path key={i} d={'M'+(w-end+4+i*(end-18)/n)+' 18l-9 18'} stroke={i%4?p:s} strokeWidth={(end-18)/n*.6} style={pulse(i)}/>)}
        <g transform="translate(29 27)">
          <circle r="26" fill={chrome}/><circle r="23" fill={ink}/>
          <g style={spin(0,0,8)}>{repeat(12,i=><path key={i} transform={'rotate('+30*i+')'} d="M2 -21L10 -19 3 -9 -1 -9Z" fill={chrome}/>)}</g>
          <circle r="11" fill={lens} stroke={p} strokeWidth={hair} style={{filter:glow}}/>
          <path d="M2 -9 -6 1H-1L-3 9 6 -2H1Z" fill={white}/>
        </g>{flare(41,45,21,5)}
      </>};
    }
    case 'section-abyss': {
      const x=w-27;
      return {left:end+6,right:61,mid:25,align:'right' as const,art:<>{defs}
        <g transform={'translate('+w+' 0) scale(-1 1)'}>
          <path d={'M22 5H'+(w*.51)+'Q'+(w-62)+' 0 '+(w-5)+' 34L'+(w-2)+' 46H26Z'} fill={glass}/>
        </g>
        {repeat(n,i=>{
          const f=i/n;
          const d='M3 '+(42-18*f)+'C'+(end*.45)+' '+(8+39*f)+' '+(end*.66)+' '+(54-34*f)+' '+end+' '+(45+5*f)+'Q'+c+' '+(41+14*f)+' '+x+' 45';
          return <path key={i} d={d} stroke={i%2?p:s} fill="none" strokeWidth={hair} opacity={.38+.51*f} style={pulse(i,3)}/>;
        })}
        <g transform={'translate('+x+' 27)'}>
          <circle r="25" fill={lens}/><circle r="21" fill={ink} stroke={p}/>
          <g style={spin(0,0,7)}><circle r="18" fill="none" stroke={p} strokeWidth="3" pathLength="100" strokeDasharray="1.4 2.6"/></g>
          <path d="M-16 -4Q0 -17 13 -3L18 -9 17 2 10 1Q-4 18 -16 -4" fill={face}/>
          <path d="M-14 0Q-4 6 10 1Q1 10 -10 5Z" fill={white}/><circle cx="-8" cy="-3" r="1.4" fill={ink}/>
          <path d="M-3 0L6 12 8 3Z" fill={p}/>
        </g>{flare(x-7,6,18,6)}
      </>};
    }
    case 'section-velocity': {
      const d='M8 47H'+(w-40)+'l36-32';
      return {left:68,right:end+5,mid:25,art:<>{defs}
        <path d={d+'H'+(w-end)+'l-11-8H33Z'} fill={glass} stroke={wire} strokeWidth={hair}/>
        <path d={'M4 51H'+(w*.47)+'l-14 4H0Z'} fill={chrome}/>
        <path d="M3 43L24 3H67L43 43Z" fill={s}/>
        <path d="M3 43L24 3H67L43 43Z" fill={'url(#'+id+'-grid)'}/>
        <path d="M47 45L71 4H78L54 45ZM3 38L22 4H16L2 28Z" fill={chrome}/>
        {repeat(n,i=><path key={i} d={'M'+(w-24-i*(end-25)/n)+' 22l-12 17'} stroke={i%4?p:s} strokeWidth={hair*1.4} opacity={1-i/n} style={pulse(i)}/>)}
        <path d={d} fill="none" stroke={s} strokeWidth={pen}/>{travel(d,1.8,190)}{flare(44,47,47,5)}
      </>};
    }
    case 'section-astrolabe': {
      const rim=Math.min(end,110);
      return {left:rim,right:rim,align:'center' as const,mid:26,art:<>{defs}
        <path d={'M32 9H'+(w-32)+'V47H32Z'} fill={glass} opacity=".4"/>
        {pair(<>
          <path d={'M24 10Q'+rim+' 3 '+(c-9)+' 5L'+c+' 2M22 43Q'+end+' 53 '+(c-10)+' 49L'+c+' 54'} stroke={p} strokeWidth={hair} fill="none"/>
          <path d="M33 6A22 22 0 1 0 37 48A24 24 0 0 1 33 6Z" fill={chrome}/>
          <g transform="translate(30 27)"><g style={spin(0,0,40)}>{star}</g><circle r="5" fill={lens}/></g>
          {repeat(n,i=><path key={i} d={'M'+(46+i*(rim-41)/n)+' 37v-'+(i%3===0?16:8)} stroke={i%2?p:s} strokeWidth={hair} opacity={1-i/n} style={pulse(i)}/>)}
          {flare(30,27,16,9)}
        </>)}
        <path d={'M'+(c-9)+' 49l9-3 9 3 -9 6Z'} fill={chrome}/>{flare(c,50,28,7)}
      </>};
    }
    case 'section-twin': {
      const block=(x:number,y:number,k:number)=><g transform={'translate('+x+' '+y+') scale('+k+')'}>
        <path d="M0 -10L17 0 0 10 -17 0Z" fill={p} stroke={white} strokeWidth={hair}/>
        <path d="M-17 0L0 10V28L-17 18Z" fill={s}/><path d="M17 0L0 10V28L17 18Z" fill={face}/>
        <path d="M-15 4L-2 11V24L-15 17ZM3 12L14 6M3 16L14 10M3 20L14 14" stroke={p} strokeWidth={hair} fill="none"/>
      </g>;
      const d='M29 51H'+(w-end)+'l11-8H'+(w-4);
      return {left:66,right:end,mid:26,art:<>{defs}
        <path d={d+'V11H'+(w*.65)+'l-9-6H43Z'} stroke={wire} fill={glass} strokeWidth={hair}/>{travel(d)}
        <path d="M2 39L29 25 60 39 31 55Z" fill={lens} stroke={p} strokeWidth={hair}/>
        {block(16,22,.78)}{block(44,23,.78)}{block(31,12,.83)}{flare(30,10,22,7)}
        {repeat(n,i=><path key={i} transform={'translate('+(w-13-i*(end-16)/n)+' '+(23+(i%2)*8)+')'}
          d="M-7 0L0 -4 7 0 0 4Z" fill={i%3?p:s} opacity={1-i/n} style={pulse(i)}/>)}
      </>};
    }
  }
}
