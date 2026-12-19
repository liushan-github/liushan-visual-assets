import * as T from 'three'
import type { XYZ } from './model'

// Vehicle coordinates use metres. The forward axis is local +Z. The section
// heights describe the sill, shoulder, pillars, roof rails and crown in order.
type Station = [number, number, number, number]
const enum Finish {
  Paint=40, Window, Tire, Chrome, Daylight, Tail, Wheel, Grille, Plate, Shadow, Sunroof,
}

function coachwork(utility:boolean) {
  const pos:number[]=[], index:number[]=[], tag:number[]=[], uv:number[]=[]
  const panel=(surface:Finish,a:XYZ,b:XYZ,c:XYZ,d:XYZ)=>{
    const start=tag.length
    pos.push(...a,...b,...c,...d)
    tag.push(surface,surface,surface,surface)
    uv.push(0,0,0,1,1,1,1,0)
    index.push(start,start+1,start+2,start+2,start+3,start)
  }
  const sections:Station[]=utility ? [
    [-2.25,.759,.703,.793],[-2.19,.862,.881,1.52],[-1.77,.933,.918,1.703],
    [-1.12,.947,.929,1.747],[-.437,.948,.927,1.772],[.06,.941,.904,1.739],
    [.38,.943,.89,1.693],[1.17,.944,.878,1.055],[1.61,.937,.837,.972],
    [2.07,.871,.779,.881],[2.23,.759,.732,.806],
  ] : [
    [-2.264,.772,.686,.812],[-2.17,.892,.799,.914],[-1.71,.948,.858,.972],
    [-1.14,.958,.838,1.336],[-.576,.951,.801,1.461],[.073,.94,.792,1.467],
    [.397,.938,.777,1.416],[1.215,.938,.734,.884],[1.631,.912,.693,.799],
    [2.074,.815,.61,.704],[2.273,.697,.561,.628],
  ]
  for(const sign of [-1,1]) {
    function slice([z,width,belt,h]:Station):XYZ[] {
      const w=width*sign
      const angle=Math.min(1,(h-belt)*1.99)
      return [
        [.936*w,.136,z],[.99*w,.257,z],[w,belt*.82,z],[.987*w,belt,z],
        [.941*w,belt+.052,z],[(.92-angle*.165)*w,h-.076,z],[(.866-angle*.174)*w,h-.021,z],[0,h,z],
      ]
    }
    const start=utility?2:3
    for(let j=1;j<sections.length;j++) {
      const a=slice(sections[j-1]),b=slice(sections[j])
      for(let k=0;k<7;k++) {
        const window=j>=start&&j<=7
        const glass=window&&(k===4||k===6&&(j===start||j===7))
        let surface=glass?Finish.Window:k===0?Finish.Grille:k===3&&window?Finish.Chrome:Finish.Paint
        if(!utility&&k===6&&j===5)surface=Finish.Sunroof
        panel(surface,a[k],a[k+1],b[k+1],b[k])
      }
    }
    const z=sign*.954
    for(const offset of utility?[-1.189,-.327]:[-.218]) {
      const top=utility?1.659:1.367
      panel(Finish.Grille,[z*.98,.812,offset-.035],[z*.785,top,offset-.078],
        [z*.785,top,offset+.043],[z*.98,.812,offset+.06])
    }
    // Door cuts, chrome handles, wing mirror stalk, backs and tail pillars.
    for(const [k,v] of [[-.189,.947],[-1.391,.954],[.954,.933]]) {
      panel(Finish.Grille,[v*sign,.232,k],[v*sign,.76,k],[v*sign,.76,k+.014],[v*sign,.232,k+.016])
      if(k<0)panel(Finish.Chrome,[v*sign,.702,k+.068],[v*sign,.735,k+.056],
        [v*sign,.735,k+.23],[v*sign,.702,k+.21])
    }
    const dx=sign*1.107
    panel(Finish.Grille,[.89*sign,.832,.744],[.927*sign,.924,.78],[dx,.964,.804],[dx,.861,.748])
    panel(Finish.Paint,[.928*sign,.882,.728],[.961*sign,1.007,.756],[dx,1.012,.741],[dx,.891,.703])
    for(const end of [-1,1]) {
      const row=sections[end<0?0:sections.length-1]
      const a=slice(row),front=row[0]
      for(let k=0;k<6;k++)panel(k===0?Finish.Grille:Finish.Paint,a[k],a[k+1],[0,a[k+1][1],front],[0,a[k][1],front])
      panel(Finish.Paint,a[6],a[7],[0,row[3]-.037,front],[0,a[6][1],front])
      const tip=front+end*.013
      const y=end>0?(utility?.66:.503):.633
      panel(Finish.Grille,[0,.195,tip],[0,y-.041,tip],[.462*sign,y-.052,tip],[.362*sign,.215,tip])
      for(let i=0;i<4;i++) {
        const h=.246+.047*i
        panel(Finish.Chrome,[0,h,tip+.007*end],[0,h+.012,tip+.007*end],[sign*.381,h+.007,tip+.007*end],[sign*.378,h,tip+.007*end])
      }
      panel(Finish.Plate,[0,.257,tip+.019*end],[0,.381,tip+.019*end],
        [sign*.217,.381,tip+.019*end],[sign*.217,.257,tip+.019*end])
      panel(end>0?Finish.Daylight:Finish.Tail,[sign*.399,y,tip],[sign*.383,y+.057,tip],
        [sign*.701,y+.116,tip],[sign*.702,y+.016,tip])
      panel(end>0?Finish.Daylight:Finish.Tail,[sign*.701,y+.018,tip],[sign*.709,y+.105,tip],
        [sign*.87,y+.134,tip-.212*end],[sign*.87,y+.086,tip-.212*end])
    }
    for(const axle of [-1.379,1.435]) {
      const tire=utility?.353:.329
      const face=(i:number,r:number,side:number):XYZ=>[side*sign,tire+r*Math.cos(i*Math.PI/5),axle+r*Math.sin(i*Math.PI/5)]
      for(let i=0;i<10;i++) {
        panel(Finish.Tire,face(i,tire,.841),face(i+1,tire,.841),face(i+1,tire,.964),face(i,tire,.964))
        panel(Finish.Tire,face(i,tire,.964),face(i+1,tire,.964),face(i+1,tire*.709,.974),face(i,tire*.709,.974))
        panel(i%2?Finish.Wheel:Finish.Grille,face(i,tire*.709,.974),face(i+1,tire*.709,.974),
          face(i+1,.011,.995),face(i,.011,.995))
      }
    }
    if(utility)panel(Finish.Chrome,[.617*sign,1.67,-1.52],[.617*sign,1.754,-1.52],
      [.618*sign,1.783,.213],[.618*sign,1.686,.213])
  }
  panel(Finish.Shadow,[-1.45,.018,-2.79],[-1.45,.018,2.79],[1.45,.018,2.79],[1.45,.018,-2.79])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('dayTag',new T.Uint8BufferAttribute(tag,1))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function motorPool(vehicles:{centre:XYZ,front:XYZ}[],material:T.Material) {
  const root=new T.Group()
  root.userData.runtimeOnly=true
  const paint=[0xe7e8e7,0xc1b8ad,0xf4f4ec,0x536072,0x9da6ac,0x384358,0x182432,0x60342a,0x284250,0xb5babd]
  for(const utility of [false,true]) {
    const group=vehicles.filter((_,i)=>(i%4===1)===utility)
    const mesh=new T.InstancedMesh(coachwork(utility),material,group.length)
    mesh.name=utility?'实景 · SUV':'实景 · 轿车'
    mesh.userData.runtimeOnly=true
    for(const [i,{centre:p,front:q}] of group.entries()) {
      const angle=Math.atan2(q[0]-p[0],q[2]-p[2])
      const scale=.051+.002*Math.sin(i*70.08)
      const transform=new T.Matrix4().makeRotationY(angle)
      transform.scale(new T.Vector3(scale,scale,scale))
      transform.setPosition(p[0],p[1]-.009,p[2])
      mesh.setMatrixAt(i,transform)
      mesh.setColorAt(i,new T.Color(paint[(i*7+(utility?2:0))%paint.length]))
    }
    root.add(mesh)
  }
  return root
}

export const paintShader=/* glsl */ `
  vec3 vehicle(vec3 eye,vec3 n,float lit) {
    vec3 r=reflect(-eye,n);
    float edge=pow(max(0.,1.-abs(dot(n,eye))),4.);
    vec3 clearcoat=cityReflection(r,.166);
    clearcoat/=1.+.76*clearcoat;
    float gleam=pow(max(0.,dot(r,sun)),89.)*lit;
    vec3 tone=paint;
    vec3 coat=light(sqrt(tone),n,lit);
    if(code<40.5)return .76*coat+(.114+.374*edge)*clearcoat+gleam*vec3(1.64,.81,.233);
    if(code<41.5)return vec3(.007,.017,.029)+clearcoat*(.195+.65*edge)+gleam*vec3(.75,.42,.269);
    if(code<42.5)return vec3(.004,.005,.006);
    if(code<43.5)return clearcoat*.41+cityWall(vec3(.51),n,eye,lit,wallUv(point,n),2.);
    if(code<44.5)return vec3(3.44,3.35,2.972);
    if(code<45.5)return vec3(2.331,.064,.012);
    if(code<46.5)return cityWall(vec3(.728,.748,.761),n,eye,lit,wallUv(point,n),2.)+.17*clearcoat;
    if(code<47.5)return vec3(.006,.009,.017);
    if(code<48.5)return light(vec3(.314,.403,.626),n,lit);
    if(code<49.5) {
      vec2 p=abs(tile-.5);
      float ao=1.-smoothstep(.26,.486,max(p.x,p.y));
      if(ao<.015)discard;
      vec3 ground=light(vec3(.218,.227,.249),n,lit);
      return roadFinish(eye,n,lit,ground,false,false)*(1.-.852*ao);
    }
    return clearcoat*.159+vec3(.007,.009,.014);
  }
`
