import { useId, type ReactNode } from 'react';
import type { DecorationConfig } from '../../types';
import { ornamentBox, ornamentSpec, type OrnamentVariant } from './catalog';
import { CornerHud, DataTicker, PrismTag } from './Signals';
import { HexBadge, LaurelCrest, RadarRing } from './Medals';
import { AuroraRibbon, Equalizer, FlowConduit, PulseDivider } from './Streams';
import { MountainRidge, OrbitBeacon, SkyDome, TitleWing, VectorFlag } from './Optics';
import { AegisCrest, AlarmBeacon, CloudPavilion, HelixStrand, JadeHourglass, RelaySatellite } from './Relics';
import type { ArtProps } from './shared';
import { Warp, Quantum, Biosphere, Fusion, Abyss, Velocity, Astrolabe, Twin } from './Neon';
import { Tempest, Loong, Glacier, Synth, Hivecore, Emerald } from './Showcase';

const artwork = {
  'art-tempest':Tempest, 'art-loong':Loong, 'art-glacier':Glacier,
  'art-synth':Synth, 'art-hivecore':Hivecore, 'art-emerald':Emerald,
  'art-warp':Warp, 'art-quantum':Quantum, 'art-biosphere':Biosphere, 'art-fusion':Fusion,
  'art-abyss':Abyss, 'art-velocity':Velocity, 'art-astrolabe':Astrolabe, 'art-twin':Twin,
  'aegis-crest':AegisCrest, 'cloud-pavilion':CloudPavilion, 'relay-satellite':RelaySatellite,
  'jade-hourglass':JadeHourglass, 'helix-strand':HelixStrand, 'alarm-beacon':AlarmBeacon,
  'orbit-beacon':OrbitBeacon, 'sky-dome':SkyDome, 'hex-badge':HexBadge, 'laurel-crest':LaurelCrest, 'radar-ring':RadarRing,
  'pulse-divider':PulseDivider,'aurora-ribbon':AuroraRibbon,'flow-conduit':FlowConduit,equalizer:Equalizer,'mountain-ridge':MountainRidge,
  'title-wing':TitleWing,'vector-flag':VectorFlag,'corner-hud':CornerHud,'data-ticker':DataTicker,'prism-tag':PrismTag,
} satisfies Record<OrnamentVariant, (a:ArtProps)=>ReactNode>;

const clamp = (value:number, low:number, high:number) => Number.isFinite(value) ? Math.min(high,Math.max(low,value)) : low;

// [center x, baseline center y, font size, available width]. Labels scale in
// viewBox units with the artwork, including after downloading the SVG.
type Slot = [number,number,number,number];
function slots(variant:OrnamentVariant):[Slot,Slot] {
  switch(variant) {
    case 'title-wing': return [[300,71,29,150],[300,99,11,155]];
    case 'vector-flag': return [[113,87,58,93],[267,87,28,155]];
    case 'art-loong': case 'art-emerald': return [[308,76,29,199],[308,106,14,199]];
    case 'art-quantum': case 'art-biosphere': case 'art-twin': return [[302,76,29,207],[302,105,14,207]];
    case 'relay-satellite': case 'alarm-beacon': return [[294,72,29,196],[294,102,14,198]];
    case 'corner-hud': case 'prism-tag': case 'data-ticker': return [[300,70,29,224],[300,99,14,218]];
    case 'radar-ring': return [[120,115,30,109],[120,140,14,98]];
    case 'hex-badge': case 'laurel-crest': return [[120,111,43,94],[120,141,12,98]];
    case 'art-tempest': case 'art-hivecore':
    case 'art-fusion': case 'art-astrolabe':
    case 'aegis-crest': case 'jade-hourglass':
    case 'orbit-beacon': case 'sky-dome':return [[120,116,23,115],[120,139,12,104]];
    default:return [[300,73,25,300],[300,99,14,296]];
  }
}

function Label({slot, value, small, color, italic}:{
  slot:Slot;value:string;small?:boolean;color:string;italic?:boolean;
}) {
  if (!value) return null;
  const [x,y,size,width]=slot;
  const tracking = small ? .115 : .018;
  // Estimate advance conservatively for mixed CJK, latin letters and digits.
  let advance=0;
  for (const char of value) {
    const em = /[^\x00-\x7F]/.test(char) ? 1 : /[MW%@]/.test(char) ? .95 : /[ .,:|]/.test(char) ? .36 : .66;
    advance += tracking + em;
  }
  const fontSize=Math.min(size,width/advance);
  return <text x={x} y={y} textAnchor="middle" dominantBaseline="central"
    fontFamily="Inter, Arial, PingFang SC, Microsoft YaHei, sans-serif" fontStyle={italic?'italic':'normal'}
    fontWeight={small?600:750} letterSpacing={fontSize*tracking} fontSize={fontSize} fill={color}>{value}</text>;
}

export function Ornament({variant,config,className,children}:{
  variant:OrnamentVariant; config:DecorationConfig; className:string; children?:ReactNode;
}) {
  const uid='dv-o-'+variant+(config.showText===false?'-bare-':'-')+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const spec=ornamentSpec(variant)!;
  const Art=artwork[variant];
  const {width,height}=ornamentBox(variant);
  const scale=clamp(config.scale,.4,2);
  const attrs:ArtProps={
    uid, p:config.primaryColor, s:config.secondaryColor, ink:'#F2FCFF',
    n:Math.round(clamp(config.count,4,48)), step:clamp(config.strokeWidth,.5,3),
    glow:clamp(config.glowIntensity/100,0,1), speed:clamp(config.animationSpeed,.1,4),
    reverse:config.reverse, animated:config.animated && config.animationSpeed>0,
  };
  const plain=typeof children==='string'||typeof children==='number';
  const custom=children!=null && !plain;
  const text=plain?String(children):String(config.text??'');
  const subtext=String(config.subtext??'');
  const labeled=!custom && config.showText!==false && !!(text||subtext);
  const [first,second]=slots(variant);
  const solo=text&&!subtext;
  if (variant!=='vector-flag' && (!text||!subtext)) {
    first[1]=second[1]=Math.round(height/2);
  }
  const plate=!spec.config.text && labeled;
  const tagW=first[3]+20;
  const tagH=solo?first[2]+12:second[1]-first[1]+first[2]+12;
  const tagY=solo?first[1]:(first[1]+second[1])/2;
  return <div className={`dv-ornament ${className}`} data-group={spec.group}
    style={{width:'100%',maxWidth:width*scale,aspectRatio:`${width} / ${height}`,position:'relative',flexShrink:1}}>
    <svg xmlns="http://www.w3.org/2000/svg" data-ornament={variant} role="img"
      aria-label={labeled?[text,subtext].filter(Boolean).join(' '):spec.name}
      width={Math.round(width*scale)} height={Math.round(height*scale)} viewBox={`0 0 ${width} ${height}`}
      fill="none" style={{display:'block',width:'100%',height:'100%'}}>
      <Art {...attrs}/>
      {labeled && <g>
        {plate && <rect x={(width-tagW)/2} y={tagY-tagH/2} width={tagW} height={tagH}
          rx="5" stroke={attrs.p} strokeOpacity=".6" fill="#031327" fillOpacity=".88"/>}
        <Label value={text} slot={first} color={variant==='laurel-crest'?attrs.p:attrs.ink} italic={variant==='vector-flag'}/>
        <Label value={subtext} slot={second} color={variant==='vector-flag'?attrs.ink:attrs.p} small={variant!=='vector-flag'}/>
      </g>}
    </svg>
    {custom && <div style={{position:'absolute',top:((first[1]+second[1])/2)/height*100+'%',left:first[0]/width*100+'%',
        transform:'translate(-50%,-50%)',textAlign:'center'}}>{children}</div>}
  </div>;
}
