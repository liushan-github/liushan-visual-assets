import { type ReactNode, useId } from 'react';
import type { HeaderFrameConfig } from '../types';
import { dur, getGlowFilter } from '../utils/color';
import { ScenicHeader } from './ScenicHeaders';
import { NEON_HEADERS, NeonHeader } from './NeonHeaders';

import { SHOWCASE_HEADERS, ShowcaseHeader } from './ShowcaseHeaders';

export { NEON_HEADERS, SHOWCASE_HEADERS };

function preset(
  title: string, subtitle: string,
  primaryColor: string, secondaryColor: string, backgroundColor: string,
  height = 92, titleSize = 26,
): Partial<HeaderFrameConfig> {
  return {
    title, subtitle, primaryColor, secondaryColor, backgroundColor, height, titleSize,
    showStatus: false, showTime: false, leftText: '', rightText: '', statusText: 'ONLINE',
  };
}

export const ADVANCED_HEADERS = [
  ...SHOWCASE_HEADERS,
  ...NEON_HEADERS,
  {
    variant: 'harbor-span', name: '跨海长虹', tags: ['大桥', '交通', '滨江', '建筑'],
    description: '两座斜拉桥横跨江面，塔顶航标和车流光带映入水中。',
    config: preset('湾区交通运行中心', 'BAY AREA TRANSIT', '#89F9FF', '#217BFF', '#041930', 100, 28),
  },
  {
    variant: 'fire-plume', name: '赤焰凤翎', tags: ['凤凰', '羽翼', '庆典', '赛事'],
    description: '层叠的火色长羽向两端舒展，金色羽轴在中央汇入火焰徽记。',
    config: preset('赛事数据指挥中心', 'LIVE SPORTS ARENA', '#FFDE85', '#FA3947', '#240B21', 98, 27),
  },
  {
    variant: 'iris-array', name: '光圈双瞳', tags: ['镜头', '光圈', '视觉', '机械'],
    description: '两组精密光学镜头嵌入金属滑轨，快门叶片与校准刻度反向旋转。',
    config: preset('机器视觉检测平台', 'MACHINE VISION', '#B9E5FF', '#7652FF', '#100F32', 100, 28),
  },
  {
    variant: 'wind-valley', name: '风光绿谷', tags: ['风电', '光伏', '新能源', '风机'],
    description: '风机沿着绿色山脊错落排布，脚下的光伏板以透视网格汇向远方。',
    config: preset('风光储能调度平台', 'RENEWABLE ENERGY', '#B5FFD8', '#00C398', '#03251F', 102, 27),
  },
  {
    variant: 'palace-gold', name: '金阙云檐', tags: ['古建', '国风', '宫殿', '文旅'],
    description: '两重飞檐配合斗拱与金色柱廊，云纹和菱花边饰勾勒古城夜景。',
    config: preset('古城文旅全景分析', 'CULTURAL HERITAGE', '#FFF1B5', '#E59045', '#301521', 100, 27),
  },
  {
    variant: 'polar-range', name: '冰川极夜', tags: ['山峰', '极光', '雪山', '生态'],
    description: '星空与极光下的冰峰由明暗切面构成，远近山脉在谷底衔接成一线。',
    config: preset('自然资源监测中心', 'EARTH OBSERVATORY', '#A4FCFF', '#496BFF', '#051636', 104, 28),
  },
  {
    variant: 'cloud-aisle', name: '算力深廊', tags: ['机房', '机柜', '服务器', '数据中心'],
    description: '机柜按透视深度依次展开，指示灯、机架与地面导光槽构成数据中心通道。',
    config: preset('云端算力运维中心', 'CLOUD OPERATIONS', '#85FFED', '#1575FA', '#041832', 100, 27),
  },
  {
    variant: 'express-rail', name: '银梭快线', tags: ['列车', '高铁', '站台', '轨道'],
    description: '左侧流线型列车驶入站台，右侧穹顶桁架与透视铁轨呼应。',
    config: preset('轨道交通调度平台', 'RAILWAY OPERATIONS', '#BCEDFF', '#1671E5', '#061C38', 98, 27),
  },
  {
    variant: 'aurora-crown', name: '极光晶冠', tags: ['折翼', '晶面', '城市'],
    description: '多层晶面在两侧折起，中央用一道冰蓝亮边和悬浮晶石收口。',
    config: preset('城市运行指挥中心', 'CITY OPERATIONS CENTER', '#63F7FF', '#2864FE', '#031632', 94, 27),
  },
  {
    variant: 'solar-eclipse', name: '日冕环轨', tags: ['环形', '星球', '轨道'],
    description: '日冕从水平线后升起，弧形刻度、环轨和两颗卫星呼应。',
    config: preset('星地协同监测平台', 'ORBITAL OBSERVATORY', '#FFD28A', '#FF6749', '#210D18', 100),
  },
  {
    variant: 'vector-drive', name: '矢量引擎', tags: ['速度', '箭羽', '交通'],
    description: '透视箭羽沿着双层轨道向内汇集，切面和短光带构成速度感。',
    config: preset('智慧交通调度中心', 'TRAFFIC CONTROL', '#39FFDA', '#119DF7', '#021B23', 86, 27),
  },
  {
    variant: 'tidal-glass', name: '潮汐流光', tags: ['流线', '波浪', '海洋'],
    description: '两道半透明波带在标题下交汇，柔光沿曲线掠过水面。',
    config: preset('海洋环境监测中心', 'OCEAN INTELLIGENCE', '#62ECFF', '#5569FF', '#051834', 96),
  },
  {
    variant: 'atlas-grid', name: '星图经纬', tags: ['地球', '经纬线', '航线'],
    description: '弧面经纬网铺在地平线上，航线跨越节点连接两侧。',
    config: preset('全球物流态势感知', 'GLOBAL LOGISTICS', '#77ECFF', '#4382FF', '#03172D', 96),
  },
  {
    variant: 'ion-circuit', name: '离子回路', tags: ['芯片', '电路', '算力'],
    description: '带有焊盘的多层线路接入中心芯片，两侧走线交替点亮。',
    config: preset('智能算力调度平台', 'COMPUTE NETWORK', '#8CFDF4', '#009C96', '#051C24', 90),
  },
  {
    variant: 'split-matrix', name: '数据折屏', tags: ['左对齐', '非对称', '矩阵'],
    description: '左侧标题由斜切玻璃片托起，右侧由细条、点阵和折线构成。',
    config: preset('工业设备智控中心', 'INDUSTRIAL CONTROL', '#8FD9FF', '#7471FF', '#121331', 88),
  },
  {
    variant: 'pulse-wave', name: '脉冲声场', tags: ['声波', '频谱', '通信'],
    description: '疏密变化的频谱两翼与一条连续的脉冲曲线组成通信仪表。',
    config: preset('通信网络态势监测', 'SIGNAL MONITOR', '#EFACFF', '#7942FF', '#1C0931', 94),
  },
  {
    variant: 'skyline', name: '云端城影', tags: ['城市', '天际线', '楼宇'],
    description: '两岸楼群和灯塔在中央留出天际线，地面倒映点点灯光。',
    config: preset('数字孪生城市大脑', 'DIGITAL CITY', '#7EF5FF', '#2489FA', '#05142B', 100, 27),
  },
  {
    variant: 'golden-arc', name: '金弧礼序', tags: ['放射', '典礼', '几何'],
    description: '双层金弧衬托中央菱形徽饰，细密放射线形成扇面。',
    config: preset('集团经营全景分析', 'BUSINESS OVERVIEW', '#FFE2A2', '#E89237', '#2B1712', 96),
  },
  {
    variant: 'flight-deck', name: '航电仪表', tags: ['仪表', '标尺', '航空'],
    description: '双侧航姿仪、水平标尺和三角指示针组合成飞行仪表盘。',
    config: preset('低空飞行管控平台', 'FLIGHT OPERATIONS', '#B1FFAE', '#27BEB8', '#071C20', 92),
  },
  {
    variant: 'prism-array', name: '棱镜列阵', tags: ['棱镜', '立体', '光学'],
    description: '错落的三棱镜折射出两束光，半透明晶格在标题两侧展开。',
    config: preset('创新产业发展中心', 'INNOVATION HUB', '#B8C9FF', '#7546FE', '#130F32', 98),
  },
] as const;

export type AdvancedHeaderVariant = typeof ADVANCED_HEADERS[number]['variant'];

interface ArtworkProps {
  width: number;
  titleWidth: number;
  config: HeaderFrameConfig;
  variant: AdvancedHeaderVariant;
}

// Keep both the art and its cut-outs in the same coordinate system as the live title.
// Lettering, slots and the clock stay in the HTML layer above this SVG.
export function AdvancedHeaderArtwork({ width, titleWidth, config, variant }: ArtworkProps) {
  const id = 'dv-h-' + variant + '-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const {
    primaryColor: p, secondaryColor: s, backgroundColor: bg, animated, animationSpeed, strokeWidth: sw,
  } = config;
  const glow = Math.max(0, Math.min(1, config.glowIntensity / 100));
  const w = Math.max(350, width * 100 / Math.max(60, config.height));
  const c = w / 2;
  const title = w * titleWidth / width;
  const l = (w - title) / 2;
  const rim = .72 * sw;
  const url = (name: string) => 'url(#' + id + '-' + name + ')';
  const both = (children: ReactNode) => <>
    <g>{children}</g><g transform={`translate(${w} 0) scale(-1 1)`}>{children}</g>
  </>;
  const flow = (d: string, length = 48, seconds = 4.2, delay = 0) => animated && (
    <path d={d} pathLength={1000} fill="none" stroke="#FFF" strokeWidth={sw * 1.05}
      strokeDasharray={`${length} ${1000 - length}`} strokeLinecap="round" opacity=".9"
      style={{
        animation: `dv-dash-flow ${dur(seconds, animationSpeed)} linear infinite`,
        animationDelay: dur(-delay, animationSpeed),
        filter: getGlowFilter(p, config.glowIntensity * .68),
      }}/>
  );
  const star = (x: number, y: number, r: number) => (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <ellipse rx="4.7" ry="1.6" fill={url('glint')} opacity={glow} />
      <path d="M-2 0 Q-.14 -.07 0 -1 Q.14 -.07 2 0 Q.14 .07 0 1 Q-.14 .07 -2 0" fill="white" />
    </g>
  );
  const glowLine = (x: number, y: number, radius: number) => (
    <g transform={`translate(${x} ${y})`} opacity={glow}>
      <ellipse rx={radius} ry="15" fill={url('pool')} />
      <ellipse rx={radius * .74} ry="2.6" fill={url('glint')} />
      <ellipse rx={radius * .36} ry=".85" fill={url('glint')} />
    </g>
  );
  const diamond = (x: number, y: number, r: number) => (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <path d="M-1 0 0 -1 1 0 0 1Z" fill={p}/>
      <path d="M-1 0 0 -1 0 0Z" fill="white"/>
      <path d="M1 0 0 0 0 1Z" fill={s}/>
    </g>
  );

  function design() {
    switch (variant) {
      case 'tempest': case 'loong': case 'glacier':
      case 'synth': case 'hivecore': case 'emerald':
        return <ShowcaseHeader {...{variant,config,id,w,l,c,sw,glow,url,flow,star,glowLine}}/>;
      case 'warp': case 'quantum': case 'biosphere': case 'fusion':
      case 'abyss': case 'velocity': case 'astrolabe': case 'twin':
        return <NeonHeader {...{variant,config,id,w,l,c,sw,glow,url,flow,star,glowLine}}/>;
      case 'aurora-crown': {
        const a = l * .76;
        const rail = `M0 27 L${a * .48} 30 L${a} 45 L${l} 78 H${c - 48} L${c - 34} 84 H${c}`;
        return <>
          <path d={`M0 5 H${w} V26 L${w - l} 78 H${l} L0 26Z`} fill={url('panel')} />
          <path d={`M${a} 5 H${w - a} L${w - l} 78 H${l}Z`} fill={url('well')} />
          {both(<>
            <path d={`M0 9 L${a} 24 L${l} 75 L${a * .75} 37Z`} fill={url('foil')}/>
            <path d={`M0 9 L${a * .75} 37 L${a} 24Z`} fill={s} opacity=".56"/>
            <path d={`M${a} 24 L${l} 75 L${a * .75} 37Z`} fill={url('edge')} opacity=".88"/>
            <path d={`M0 9 L${a} 24 L${l} 75`} stroke={url('edge')} strokeWidth={rim}/>
            <path d={`M0 27 L${a} 45 L${l} 78 L${a * .78} 56Z`} fill={url('foil')} opacity=".77" />
            <path d={`M${a * .2} 47 L${a * .83} 62 L${l - 5} 84 L${a} 72Z`} fill={url('edge')} opacity=".48"/>
            <path d={`M${a * .32} 6 H${a} L${l + 10} 37 M0 37 L${a * .66} 53 L${l} 87 H${c - 54}`}
              stroke={url('edge')} opacity=".75" strokeWidth={sw * .48}/>
            <path d={rail} stroke={url('edge')} strokeWidth={sw * 1.3} />
            <path d={`M${l} 78 H${c - 48} L${c - 34} 84 H${c} V90 H${c - 39} L${c - 50} 84Z`} fill={s} opacity=".54"/>
            {l > 80 && Array.from({ length: 5 }, (_, i) => (
              <path key={i} d={`M${a * .82 - i * 8} 9 h4 l4 5 h-4Z`} fill={p} opacity={.88 - i * .14}/>
            ))}
            {flow(rail, 38)}
            {star(l + 3, 78, 4.2)}
          </>)}
          {glowLine(c, 84, title * .48)}
          <path d={`M${c - 13} 84 l13 -6 13 6 -13 10Z`} fill={bg} stroke={p} strokeWidth={rim}/>
          {diamond(c, 85, 5.6)}
        </>;
      }
      case 'solar-eclipse': {
        const radius = Math.min(c * .93, title * .62 + 26);
        // Flatten the top of both orbits to clear the corners of the title.
        const orbit = (r: number, top: number) => {
          const shoulder = r * (w < 500 ? .88 : .74);
          return `M${c - r} 104 C${c - r} 45 ${c - shoulder} ${top} ${c} ${top} S${c + r} 45 ${c + r} 104`;
        };
        const crest = orbit(radius, 7);
        const rail = `M0 75 H${w}`;
        return <>
          <path d={`M${c * .03} 73 a${c * .97} 17 0 0 1 ${w * .97} 0`}
            stroke={url('span')} strokeWidth={rim} />
          <path d={`${crest}Z`} fill={url('planet')} />
          <path d={crest} stroke={p} strokeWidth={sw * .7} opacity=".68"/>
          <path d={orbit(radius + 12, 2)}
            stroke={p} strokeWidth="3.2" strokeDasharray="1.4 5" opacity=".68" />
          <ellipse cx={c} cy="74" rx={radius * 1.07} ry="16" fill={url('pool')} opacity={glow}/>
          <path d={`M${c * .03} 73 a${c * .97} 17 0 0 0 ${w * .97} 0`}
            stroke={url('span')} strokeWidth={rim} />
          <path d={`M0 75 H${w} V100 H0Z`} fill={url('horizon')} />
          <path d={rail} stroke={url('span')} strokeWidth={sw}/>
          {both(<>
            <path d={`M0 68 H${l * .54} L${l * .54 + 5} 63 H${l * .91}`} stroke={p} opacity=".55" strokeWidth={rim}/>
            <ellipse cx={l * .61} cy="28" rx="8" ry="8" fill={url('planet')} stroke={s} strokeWidth={rim} />
            <ellipse cx={l * .61} cy="28" rx="15" ry="3.8" stroke={p} strokeWidth={sw * .56}
              transform={`rotate(-24 ${l * .61} 28)`} />
            {star(l * .28, 48, 3.3)}
            {l > 100 && <path d={`M${l * .17} 83 H${l * .9}`} stroke={p} strokeDasharray="2 4" opacity=".64" />}
          </>)}
          {flow(rail, 58, 6)}
          {glowLine(c, 75, c * .72)}
          {star(c, 75, 6)}
        </>;
      }
      case 'vector-drive': {
        const scale = Math.min(1, l / 156);
        const rail = `M0 73 H${l * .57} L${l} 82 H${c}`;
        return <>
          <path d={`M0 15 H${w} V73 H${w - l * .57} L${w - l} 82 H${l} L${l * .57} 73 H0Z`} fill={url('panel')}/>
          <path d={`M${l} 12 H${w - l} M${l} 17 H${w - l}`} stroke={url('span')} strokeWidth={rim} opacity=".6"/>
          {both(<>
            <path d={`M0 23 H${l * .5} L${l * .72} 46 H0Z`} fill={url('edge')} opacity=".24"/>
            <path d={`M0 43 H${l * .66} L${l * .58} 54 H0Z`} fill={url('edge')} />
            <path d={`M0 56 H${l * .43} M0 36 H${l * .36}`} stroke={s} strokeWidth={sw} />
            <g transform={`translate(${l} 47) scale(${scale} ${Math.sqrt(scale)})`}>
              {[0, 1, 2, 3].map(i => <g key={i} transform={`translate(${-i * 26} 0) scale(${1 - i * .08})`}>
                <path d="M-36 -35 H-19 L2 0 -19 31 H-36 L-13 0Z" fill={i ? s : p} opacity={1 - i * .2} />
                <path d="M-36 -35 H-19 L2 0 H-13Z" fill="#FFF" opacity={.47 - i * .13}/>
                <path d="M-36 31 L-13 0 H2Z" fill={bg} opacity=".53"/>
                <path d="M-19 -35 L2 0 -19 31" stroke={p} strokeWidth={rim}/>
              </g>)}
              <path d="M-110 -29 h-19 M-125 -25 h-16 M-114 23 h-30" stroke={p} />
            </g>
            <path d={rail} stroke={url('edge')} strokeWidth={sw}/>
            <path d={`M0 78 H${l * .52} L${l} 88 H${l + 49}`} stroke={s} strokeWidth={rim} opacity=".82" />
            {flow(rail, 82, 2.6)}
            {star(l + 20, 82, 4)}
          </>)}
        </>;
      }
      case 'tidal-glass': {
        const strand = (i: number) => `M0 ${28 + 5 * i}
          C${l * .48} ${10 + 4 * i} ${l * .53} ${54 + 4 * i} ${l} ${66 + i * 2}
          Q${l + title * .22} ${84 + i} ${c} ${81 + i}
          T${w - l} ${66 + 2 * i}
          C${w - l * .56} ${49 + i * 2} ${w - l * .49} ${8 + i * 3} ${w} ${32 + 3 * i}`;
        const wave = strand(0);
        const tide = `M0 11 C${l * .72} 74 ${l} 82 ${c} 76 S${w - l * .43} 45 ${w} 57`;
        return <>
          <path d={`M0 0 H${w} V56 Q${c} 115 0 49Z`} fill={url('well')} />
          <path d={`${wave} V53 C${w - l * .35} 27 ${w - l * .8} 99 ${c} 88 S${l * .36} 28 0 73Z`} fill={url('foil')} opacity=".72"/>
          <path d={`${tide} V76 C${w - l * .38} 52 ${c * 1.28} 105 ${c} 84 S${c * .16} 84 0 40Z`} fill={url('mist')}/>
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d={strand(i)} stroke={i % 3 === 0 ? p : s} opacity={.55 - i * .063} strokeWidth={rim * .52} />
          ))}
          <path d={wave} stroke={url('span')} strokeWidth={sw * 1.35}/>
          <path d={tide} stroke={url('span')} strokeWidth={rim}/>
          {flow(wave, 62, 7)}
          {flow(tide, 32, 5, 2)}
          {glowLine(c, 81, c * .56)}
          {star(c, 81, 4.5)}
        </>;
      }
      case 'atlas-grid': {
        const rise = (x: number) => 72 + 24 * ((x - c) / c) ** 2;
        const horizon = `M0 96 Q${c} 48 ${w} 96`;
        return <>
          <path d={`${horizon} V100 H0Z`} fill={url('horizon')} />
          <path d={`M0 0 H${w} V96 Q${c} 48 0 96Z`} fill={url('well')} opacity=".74"/>
          {Array.from({ length: 37 }, (_, i) => {
            const x = i / 36 * w;
            return <path key={i} d={`M${x} ${rise(x)} L${c + (x - c) * 1.36} 110`}
              stroke={p} strokeOpacity=".56" strokeWidth=".65"/>;
          })}
          {[3, 8, 15, 24].map(v => <path key={v} d={horizon} transform={`translate(0 ${v})`}
            stroke={s} strokeWidth="1" opacity=".85"/>)}
          <path d={horizon} stroke={url('span')} strokeWidth={sw}/>
          {[0, 1].map(side => {
            const apex = l * (side ? .76 : .38);
            const fly = `M0 62 Q${apex} ${side ? -34 : -20} ${l * .98} ${rise(l * .98)}`;
            return <g key={side} transform={side ? `translate(${w} 0) scale(-1 1)` : undefined}>
              <path d={fly} stroke={url('edge')} strokeWidth={rim} />
              <path d={`M0 39 Q${l * .6} -2 ${l * .79} 74`} stroke={p} strokeDasharray="3 4" opacity=".67" />
              {[.15, .48, .82].map((v, i) => <g key={i} transform={`translate(${v * l} ${rise(v * l)})`}>
                <ellipse rx="10" ry="3" stroke={p} strokeWidth={rim} />
                <path d={`M0 0 v${-22 - i * 7}`} stroke={p} strokeWidth="1" />
                {diamond(0, -23 - i * 7, i === 1 ? 4 : 2.7)}
              </g>)}
              {flow(fly, 58, side ? 4 : 3)}
              {star(l * .98, rise(l * .98), 5)}
            </g>;
          })}
          {glowLine(c, 72, c * .62)}
        </>;
      }
      case 'ion-circuit': {
        const socket = `M${l + 18} 8 H${w - l - 18} l18 15 V67 l-18 16 H${l + 18} l-18 -16 V23Z`;
        return <>
          <rect width={w} height="100" fill={url('pcb')} />
          <path d={socket} fill={bg} stroke={s} strokeWidth={sw} />
          <path d={socket} fill={url('panel')} />
          {both(<>
            {[11, 23, 35, 47, 59, 71, 83].map((y, i) => {
              const x = l * (.07 + (i * 3 % 5) * .08);
              const v = 27 + i * 6;
              const turn = l * (.56 + Math.abs(3 - i) * .075);
              const d = `M${x} ${y} H${turn - l * .16} L${turn} ${v} H${l}`;
              return <g key={i}>
                <path d={d} stroke={i % 2 ? p : s} strokeWidth={rim} opacity={i === 3 ? 1 : .76}/>
                <circle cx={x} cy={y} r="3" fill={bg} stroke={p} strokeWidth={rim} />
                <circle cx={x} cy={y} r="1.1" fill={p}/>
                <rect x={l - Math.min(8, l * .16)} y={v - 1.1} width={Math.min(8,l * .16)} height="2.2" fill={p}/>
                {i % 3 === 0 && flow(d, 96, 2.3 + i * .26, i * .3)}
              </g>;
            })}
            <path d={`M${l + 40} 8 h-22 l-18 15 M${l} 66 l18 17 h22`} stroke={p} strokeWidth={sw * 2}/>
            <path d={`M${l + 34} 88 H${c - 18} l6 5 H${c}`} stroke={s} strokeWidth={rim}/>
            <path d={`M${l + 25} 16 H${c - 4}`} stroke={p} strokeWidth="3" strokeDasharray="1 6" opacity=".44"/>
            {star(l + 21, 83, 3)}
          </>)}
          {diamond(c, 93, 4)}
        </>;
      }
      case 'split-matrix': {
        const end = title;
        const rest = w - end;
        const edge = Math.min(38, rest * .38);
        const wire = `M0 84 H${end - 8} l${edge} -34 H${w}`;
        return <>
          <path d={`M0 5 H${end + edge} L${end - 8} 84 H0Z`} fill={bg}/>
          <path d={`M0 5 H${end + edge} L${end - 8} 84 H0Z`} fill={url('mist')} />
          <path d={`M0 5 H${end + edge} L${end - 8} 84 H0`} stroke={s} strokeWidth={sw}/>
          <path d={`M${end + edge} 5 L${end - 8} 84 L${end + edge * .67} 50 H${w} V34 H${end + edge * 1.3}Z`}
            fill={url('foil')} />
          <path d={`M0 11 V58 L6 52 V5 Z M0 65 L6 59 V84 H0Z`} fill={p} />
          <path d={`M${end + edge + 5} 5 H${w} V30 H${end + edge * 1.45}Z`} fill={url('pcb')}/>
          <path d={wire} stroke={p} strokeWidth={sw} />
          <path d={`M0 90 H${end - 5} l${edge} -34 H${w - 26} l-13 15 H${end + rest * .5}`}
            stroke={s} strokeWidth={rim}/>
          <path d={`M${w - 2} 73 h-27 l15 -17 h12Z M${w - 36} 73 h-7 l15 -17 h7Z`} fill={p} />
          {Array.from({ length: Math.max(0, Math.min(35, Math.floor((rest - 87) / 8))) }, (_, i) => (
            <path key={i} d={`M${w - i * 8} 35 l-7 12 h-4 l7 -12Z`} fill={p} opacity={.88 - i * .022}/>
          ))}
          {flow(wire, 55, 4)}
          {star(end + edge - 8, 50, 5)}
          {glowLine(end * .5, 84, end * .48)}
        </>;
      }
      case 'pulse-wave': {
        const n = Math.min(80, Math.max(9, Math.floor(l / 6)));
        const d = `M0 48 H${l * .19} L${l * .24} 35 L${l * .3} 66 L${l * .39} 10 L${l * .47} 84
          L${l * .52} 45 L${l * .66} 48 l${l * .05} -12 L${l * .77} 48 H${l}`;
        return <>
          <ellipse cx={c} cy="50" rx={c} ry="49" fill={url('pool')} opacity=".35"/>
          {both(<>
            {Array.from({ length: n }, (_, i) => {
              const x = (i + .5) / n;
              const peak = Math.sin(x * Math.PI);
              const value = 2 + (12 + 8 * Math.sin(8 * x) + 19 * Math.cos(20 * x) ** 2) * peak;
              return <path key={i} d={`M${x * l} ${48 - value} v${2 * value}`}
                stroke={i % 3 ? s : p} opacity={.38 + peak * .36} strokeWidth={Math.min(3.4, l / n * .58)} />;
            })}
            <path d={d} stroke={p} strokeWidth={sw * 1.18} strokeLinejoin="round" />
            <path d={`M0 91 H${l * .87} L${l + 6} 79 H${c}`} stroke={url('edge')} strokeWidth={rim}/>
            <path d={`M${l + 11} 85 H${c - 5}`} stroke={s} strokeWidth="2.5" strokeDasharray="4 3" />
            <circle cx={l} cy="48" r="6" stroke={p} opacity=".56" />
            {star(l, 48, 4)}
            {flow(d, 120, 3)}
          </>)}
        </>;
      }
      case 'skyline': {
        const scale = Math.min(1, l / 140);
        const rail = `M0 79 H${w}`;
        return <>
          <path d={`M0 0 H${w} V79 H0Z`} fill={url('well')}/>
          <path d={`M0 79 H${w} V100 H0Z`} fill={url('horizon')} opacity=".62"/>
          {[0, 1].map(side => {
            const n = Math.max(5, Math.min(40, Math.floor(l / 13)));
            const pitch = l / n;
            const tower = l * (side ? .69 : .38);
            return <g key={side} transform={side ? `translate(${w} 0) scale(-1 1)` : undefined}>
              {Array.from({ length: n }, (_, i) => {
                const x = i * pitch;
                const h = (11 + (i * (side ? 23 : 37) + side * 8) % 33) * (.55 + scale * .45);
                return <g key={i}>
                  <rect x={x} y={79 - h} width={pitch - 1} height={h} fill={url('tower')}/>
                  <path d={`M${x} 78 v${1 - h} h${pitch - 1}`} stroke={p} opacity=".65" strokeWidth={rim * .74}/>
                  <path d={`M${x + pitch * .4} ${83 - h} v${h - 6} M${x + pitch * .69} ${85 - h} v${h - 8}`}
                    stroke={p} opacity={i % 3 ? .43 : .84} strokeDasharray="2 3" strokeWidth={pitch * .16}/>
                  <rect x={x + 1} y="80" width={pitch * .64} height={h * .42} fill={s} opacity=".18" />
                </g>;
              })}
              <g transform={`translate(${tower} 79) scale(${scale})`}>
                <path d="M-16 0 L-7 -32 L-4 -49 H4 L7 -32 L16 0 H8 L0 -24 L-8 0Z" fill={bg} stroke={p} strokeWidth={rim}/>
                <path d="M0 -73 V-20" stroke={p} strokeWidth={sw} />
                <path d="M-9 -44 L-3 -52 H3 L9 -44 L4 -38 H-4Z M-12 -25 L0 -30 L12 -25 -1 -21Z" fill={url('foil')} stroke={p}/>
                {star(0, -70, 3.2)}
              </g>
              <path d={`M0 56 L${tower} ${79 - 23 * scale} Q${l * .8} 80 ${c} 79`} stroke={p} opacity=".49" strokeWidth={rim}/>
            </g>;
          })}
          <path d={rail} stroke={url('span')} strokeWidth={sw} />
          {glowLine(c, 79, title * .66)}
          {flow(rail, 40, 6.5)}
        </>;
      }
      case 'golden-arc': {
        const bow = `M0 8 Q${l * .9} 68 ${c} 88`;
        return <>
          <path d={`M0 2 H${w} Q${w - l * .9} 63 ${c} 88 Q${l * .9} 63 0 2Z`} fill={url('panel')} />
          {both(<>
            {Array.from({ length: 23 }, (_, i) => {
              const t = i / 22;
              return <path key={i} d={`M${l * .09 + t * l * .9} ${24 + 48 * t} L${l * (.31 + t * .75)} ${6 + 42 * t * t}`}
                stroke={i % 4 === 0 ? p : s} strokeWidth={i % 4 === 0 ? rim : rim * .5} opacity={.34 + .52 * t} />;
            })}
            <path d={bow} stroke={url('edge')} strokeWidth={sw * 1.18}/>
            <path d={`M0 16 Q${l * .82} 74 ${c} 92 M0 2 Q${l * .74} 58 ${c} 83`}
              stroke={p} strokeWidth={sw * .46} opacity=".75"/>
            <path d={`M0 12 Q${l * .82} 70 ${c} 90`} stroke={s} strokeWidth="2.7" opacity=".74"/>
            <path d={`M${l} 15 H${c - 15} L${c - 7} 8`} stroke={url('edge')} strokeWidth={rim}/>
            {diamond(l, 15, 3)}
            {flow(bow, 44, 6)}
          </>)}
          <path d={`M${c - 18} 88 l18 -8 18 8 -18 9Z`} fill={bg} stroke={p} strokeWidth={rim}/>
          {diamond(c, 8, 5)}
          {diamond(c, 88, 6)}
          {star(c, 88, 3)}
        </>;
      }
      case 'flight-deck': {
        const scale = Math.min(1, l / 105);
        const target = Math.min(l - 48 * scale, l * .51);
        const guide = `M0 46 H${l - 9} L${l + 16} 78 H${c}`;
        return <>
          <path d={`M${l} 14 H${w - l} L${w - l + 10} 46 L${w - l - 16} 78 H${l + 16} L${l - 10} 46Z`} fill={url('panel')} />
          {both(<>
            <path d={guide} stroke={url('edge')} strokeWidth={sw}/>
            <path d={`M${l} 38 L${l + 20} 11 H${c - 10} M0 51 H${l * .76}`} stroke={p} strokeWidth={rim} opacity=".64"/>
            <path d={`M${l + 28} 85 H${c - 12}`} stroke={p} strokeWidth="5" strokeDasharray="1 5" opacity=".67"/>
            <path d={`M${l + 28} 85 H${c - 12}`} stroke={p} strokeWidth="9" strokeDasharray="1 29"/>
            {flow(guide, 28, 3.5)}
            <g transform={`translate(${target} 48) scale(${scale})`}>
              <circle r="39" fill={bg} stroke={s} strokeWidth={sw}/>
              <circle r="35" stroke={p} strokeDasharray="1 3" strokeWidth="4" />
              <circle r="26" fill={url('planet')} stroke={s} strokeWidth={rim}/>
              <circle r="43" stroke={p} strokeDasharray="51 16.55" strokeWidth="1.4" transform="rotate(12)"/>
              <path d="M-28 -11 H-9 M9 -11 H28 M-28 10 H-9 M9 10 H28 M-19 -18 H19 M-18 19 H18" stroke={p} opacity=".45" strokeWidth={rim}/>
              <path d="M-51 0 H-8 l8 5 8 -5 H51 M0 -8 V0 M0 11 V16" stroke={p} strokeWidth={sw}/>
              <path d="M-5 -28 H5 L0 -20Z" fill={p} />
              {star(0, 0, 3.4)}
            </g>
          </>)}
          <path d={`M${c - 6} 7 h12 l-6 8Z M${c - 7} 90 h14 l-7 -8Z`} fill={p}/>
        </>;
      }
      case 'prism-array': {
        const line = `M0 49 L${l * .55} 58 L${l + 6} 77 H${c}`;
        const scale = Math.min(1, l / 153);
        return <>
          <path d={`M0 50 L${l} 7 H${w - l} L${w} 50 L${w - l} 77 H${l}Z`} fill={url('well')}/>
          {both(<>
            <path d={`M0 28 L${l * .62} 46 L${l} 16 H${c}`} stroke={url('edge')} strokeWidth={rim} />
            <path d={`M0 54 L${l * .6} 65 L${l + 14} 85 H${c - 42}`} stroke={s} strokeWidth={rim}/>
            <path d={line} stroke={p} strokeWidth={sw} />
            {flow(line, 54, 3.2)}
            {[3, 2, 1, 0].map(i => <g key={i}
              transform={`translate(${l - (i * 34 + 26) * scale} ${i % 2 ? 58 : 45}) scale(${scale * (1 - i * .16)}) rotate(${i % 2 ? -11 : 13})`}>
              <path d="M0 -41 L24 -4 -3 43 -26 5Z" fill={bg} stroke={p} strokeWidth={rim}/>
              <path d="M0 -41 L24 -4 1 10Z" fill={p}/>
              <path d="M0 -41 L-26 5 1 10Z" fill={s}/>
              <path d="M0 -41 L-5 -7 -26 5Z" fill={p} opacity=".66"/>
              <path d="M-26 5 L1 10 -3 43Z" fill={url('foil')}/>
              <path d="M1 10 L24 -4 -3 43Z" fill={s} opacity=".83"/>
              <path d="M0 -41 L1 10 24 -4 M-26 5 L1 10 -3 43" stroke="#FFF" strokeOpacity=".9" strokeWidth={rim}/>
              {star(1, 10, 4)}
            </g>)}
          </>)}
          {glowLine(c, 77, title * .45)}
        </>;
      }
      default:
        return <ScenicHeader {...{variant,config,id,w,l,c,sw,glow,url,flow,star,glowLine}}/>;
    }
  }

  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true"
      viewBox={`0 0 ${w} 100`} preserveAspectRatio="none" fill="none" data-header-variant={variant}>
      <defs>
        <linearGradient id={id + '-panel'} x2="0" y2="1">
          <stop stopColor={bg} stopOpacity=".84" />
          <stop offset=".52" stopColor={bg} stopOpacity=".98" />
          <stop offset="1" stopColor={s} stopOpacity=".63" />
        </linearGradient>
        <linearGradient id={id + '-edge'} gradientUnits="userSpaceOnUse" x2={l}>
          <stop stopColor={s} stopOpacity=".17"/>
          <stop offset=".38" stopColor={s}/>
          <stop offset=".89" stopColor={p}/>
          <stop offset="1" stopColor={p}/>
        </linearGradient>
        <linearGradient id={id + '-span'} gradientUnits="userSpaceOnUse" x2={w}>
          <stop stopColor={s} stopOpacity=".68"/>
          <stop offset=".28" stopColor={p}/>
          <stop offset=".5" stopColor="#FFF" />
          <stop offset=".72" stopColor={p}/>
          <stop offset="1" stopColor={s} stopOpacity=".68"/>
        </linearGradient>
        <linearGradient id={id + '-foil'} x2="0" y2="1">
          <stop stopColor="#FFF" stopOpacity=".96"/>
          <stop offset=".19" stopColor={p} stopOpacity=".93"/>
          <stop offset=".51" stopColor={s} />
          <stop offset="1" stopColor={bg} stopOpacity=".28"/>
        </linearGradient>
        <linearGradient id={id + '-horizon'} x2="0" y2="1">
          <stop stopColor={p} stopOpacity=".38"/>
          <stop offset=".34" stopColor={s} stopOpacity=".38"/>
          <stop offset="1" stopColor={bg} stopOpacity="0"/>
        </linearGradient>
        <linearGradient id={id + '-tower'} x2="0" y2="1">
          <stop stopColor={s} stopOpacity=".66"/>
          <stop offset=".78" stopColor={bg} />
          <stop offset="1" stopColor={s}/>
        </linearGradient>
        <linearGradient id={id + '-mist'} x2="1" y2=".25">
          <stop stopColor={p} stopOpacity=".42"/>
          <stop offset=".68" stopColor={s} stopOpacity=".16"/>
          <stop offset="1" stopColor={p} stopOpacity=".89"/>
        </linearGradient>
        <radialGradient id={id + '-well'} cx=".5" cy="1" r=".8">
          <stop stopColor={p} stopOpacity=".49"/>
          <stop offset=".5" stopColor={s} stopOpacity=".23"/>
          <stop offset="1" stopColor={bg} stopOpacity=".21"/>
        </radialGradient>
        <radialGradient id={id + '-planet'} cy=".77" r=".78">
          <stop stopColor={bg} stopOpacity=".95"/>
          <stop offset=".65" stopColor={bg}/>
          <stop offset=".94" stopColor={s} stopOpacity=".75"/>
          <stop offset="1" stopColor={p}/>
        </radialGradient>
        <radialGradient id={id + '-pool'}>
          <stop stopColor={p} stopOpacity=".86"/>
          <stop offset=".58" stopColor={s} stopOpacity=".41"/>
          <stop offset="1" stopColor={s} stopOpacity="0"/>
        </radialGradient>
        <radialGradient id={id + '-glint'}>
          <stop stopColor="white"/>
          <stop offset=".25" stopColor={p} stopOpacity=".88"/>
          <stop offset="1" stopColor={p} stopOpacity="0"/>
        </radialGradient>
        <pattern id={id + '-pcb'} patternUnits="userSpaceOnUse" width="8" height="8">
          <rect x="3" y="3" width="1.5" height="1.5" fill={p} opacity=".29" />
        </pattern>
      </defs>
      {design()}
    </svg>
  );
}
