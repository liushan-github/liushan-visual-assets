import leafColor from '../../../assets/pbr/park-leaf-diff.jpg'
import leafNormal from '../../../assets/pbr/park-leaf-nor.jpg'
import leafCutout from '../../../assets/pbr/park-leaf-alpha.jpg'
import * as T from 'three'

export type Broadleaf={x:number,y:number,z:number,r:number,seed:number}

function randomSeries(seed:number) {
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}

// Generate a branch mask rather than a camera-facing image of an entire tree.
// R stores leaf transmission; G separates woody twigs and foliage; B encodes
// the direction of each leaflet. Mipmaps prefilter all three signals together.
function sprigs() {
  const canvas=document.createElement('canvas')
  const size=512
  canvas.width=canvas.height=size
  const g=canvas.getContext('2d')!
  g.scale(size/384,size/384)
  const random=randomSeries(937)
  function twig(x:number,y:number,dx:number,dy:number,depth:number) {
    g.lineWidth=.89+.54*depth*depth
    g.beginPath()
    g.moveTo(x,y)
    const elbow=(random()-.5)*.29
    g.quadraticCurveTo(x+.51*dx+dy*elbow,y+.51*dy-dx*elbow,x+dx,y+dy)
    g.strokeStyle='rgb(95,15,124)'
    g.stroke()
    if(depth>0) {
      for(let j=0;j<6;j++) {
        const f=.218+j*.155
        const turn=(j%2===1?1:-1)*(j===5?.12:.51+.693*random())
        const r=.375+.313*random()
        const a=r*Math.cos(turn),b=r*Math.sin(turn)
        twig(x+dx*f,y+dy*f,a*dx-b*dy,b*dx+a*dy,depth-1)
      }
    } else {
      for(let j=0;j<19;j++) {
        const f=random()*1.136
        const angle=Math.atan2(dy,dx)+(j%2===1?1:-1)*(.25+random()*.868)
        const length=4.22+random()*7.681,width=length*(.32+.283*random())
        const cx=x+dx*f+length*Math.cos(angle)
        const cy=y+dy*f+length*Math.sin(angle)
        const tone=Math.floor(116+134*random())
        g.beginPath()
        g.ellipse(cx,cy,length,width,angle,0,Math.PI*2)
        g.fillStyle='rgb('+tone+',233,'+Math.round(127+126*Math.cos(angle))+')'
        g.fill()
      }
    }
  }
  for(let i=-1;i<=1;i++)twig(191,377,99*i,-144+36*Math.abs(i),2)
  const target=new T.CanvasTexture(canvas)
  target.name='近景树木 · 小枝透光和叶片朝向'
  target.premultiplyAlpha=true
  return target
}

// Assemble the measured leaf albedo and tangent-space normals into small
// sprigs. Both sheets use the same cutout and branch transforms. The first
// frame can use the procedural texture while the offline JPEGs are decoded.
export function leafSheets(refresh?:()=>void) {
  const base=sprigs()
  const vectors=new T.CanvasTexture(base.image)
  vectors.premultiplyAlpha=true
  const ready={value:0}
  let disposed=false
  base.addEventListener('dispose',()=>{disposed=true})
  async function decode(src:string) {
    const image=new Image()
    image.src=src
    await image.decode()
    return image
  }
  function canvas(size:number) {
    const c=document.createElement('canvas')
    c.width=c.height=size
    return c.getContext('2d',{willReadFrequently:true})!
  }
  Promise.all([decode(leafColor),decode(leafNormal),decode(leafCutout)]).then(([diff,nor,alpha])=>{
    if(disposed)return
    const mask=canvas(1024)
    mask.drawImage(alpha,0,0)
    const opacity=mask.getImageData(0,0,1024,1024).data
    const atlas=(source:HTMLImageElement)=>{
      const sheet=canvas(1024)
      sheet.drawImage(source,0,0)
      const pixels=sheet.getImageData(0,0,1024,1024)
      for(let k=0;k<opacity.length;k+=4)pixels.data[k+3]=opacity[k]
      sheet.putImageData(pixels,0,0)
      return sheet.canvas
    }
    const albedo=atlas(diff),normal=atlas(nor)
    const geometry=canvas(512),colors=canvas(512)
    const rng=randomSeries(72343)
    function sprout(x:number,y:number,d:number,angle:number,level:number) {
      const u=Math.cos(angle)*d,v=Math.sin(angle)*d
      for(const ctx of [colors,geometry]) {
        ctx.lineWidth=.612+.487*level*level
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.quadraticCurveTo(x+.48*u-.08*v,y+.48*v+.08*u,x+u,y+v)
        ctx.strokeStyle=ctx===geometry?'#8080ff':'#594637'
        ctx.stroke()
      }
      if(level) {
        for(let j=0;j<5;j++) {
          const f=.184+.195*j
          const turn=(j===4?.17:.441+rng()*.821)*(j%2===0?1:-1)
          sprout(x+u*f,y+v*f,d*(.42+.313*rng()),angle+turn,level-1)
        }
        return
      }
      for(let j=0;j<13;j++) {
        const f=.11+.074*j
        const spin=angle+Math.PI*.5+(j%2===0?1:-1)*(.17+.85*rng())
        const size=16+25*rng(),leaf=Math.floor(rng()*8)
        const a=(leaf%5)*205,b=leaf>4?512:0
        for(const ctx of [colors,geometry]) {
          ctx.save()
          ctx.translate(x+f*u,y+f*v)
          ctx.rotate(spin)
          ctx.drawImage(ctx===colors?albedo:normal,a,b,202,505,-.205*size,-.914*size,.412*size,size)
          ctx.restore()
        }
      }
    }
    for(let k=-1;k<=1;k++)sprout(257,504,162-32*Math.abs(k),k*.691-Math.PI*.5,3)
    base.image=colors.canvas
    vectors.image=geometry.canvas
    base.needsUpdate=vectors.needsUpdate=true
    ready.value=1
    refresh?.()
  }).catch(()=>{/* Keep the procedural first frame if a JPEG fails to decode. */})
  return {sprays:{value:base},leafNormals:{value:vectors},leafReady:ready}
}

// A tapered trunk and eleven diverging boughs carry smaller radial sprigs.
// Neighbouring specimens share one mesh but have different proportions,
// leaf colour, rotation and ground contact.
function treeMesh(lod:number) {
  const points:number[]=[],uv:number[]=[],surface:number[]=[],indices:number[]=[]
  const random=randomSeries(767)
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
  function face(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,tag:number) {
    const j=surface.length
    for(const p of [a,b,c,d]) {
      points.push(p.x,p.y,p.z)
      surface.push(tag)
    }
    uv.push(0,0,0,1,1,1,1,0)
    indices.push(j,j+1,j+2,j,j+2,j+3)
  }
  const column=(a:T.Vector3,b:T.Vector3,lo:number,hi:number,n:number)=>{
    const axis=b.clone().sub(a).normalize()
    const left=v(0,0,1).cross(axis).normalize()
    const up=axis.clone().cross(left)
    const delta=(j:number)=>left.clone().multiplyScalar(Math.cos(2*Math.PI*j/n))
      .addScaledVector(up,Math.sin(2*Math.PI*j/n))
    for(let j=0;j<n;j++) {
      const p=delta(j),q=delta(j+1)
      face(a.clone().addScaledVector(p,lo),b.clone().addScaledVector(p,hi),
        b.clone().addScaledVector(q,hi),a.clone().addScaledVector(q,lo),30)
    }
  }
  const foot=v(.013,.718,.046)
  if(lod===0) {
    column(v(0,0,0),foot,.076,.056,6)
    column(foot,v(-.034,1.855,.005),.056,.029,5)
  } else if(lod===1)column(v(0,0,0),v(.04,1.486,.019),.077,.025,3)
  const boughs=lod===0?11:lod===1?7:4
  for(let j=0;j<boughs;j++) {
    const yaw=2.399963*j
    const reach=.647-.373*j/boughs+.116*random()
    const origin=v(0,.716+1.19*j/boughs,0)
    const tip=origin.clone().add(v(reach*Math.cos(yaw),.355+.231*random(),reach*Math.sin(yaw)))
    if(lod===0)column(origin,tip,.024,.012,3)
    const sprays=lod===0?6:lod===1?4:2
    for(let k=0;k<sprays;k++) {
      const root=tip.clone().lerp(origin,.06+.42*random())
      const phi=yaw+(random()-.5)*3.814
      const theta=.18+random()*1.431
      const x=Math.cos(phi),z=Math.sin(phi)
      const forward=v(Math.sin(theta)*x,Math.cos(theta),Math.sin(theta)*z)
      const right=v(-z,0,x).applyAxisAngle(forward,k*1.431)
      const length=.57+.485*random()+.14*lod
      const peak=root.clone().addScaledVector(forward,length)
      const half=.514*length
      face(root.clone().addScaledVector(right,-half),peak.clone().addScaledVector(right,-half),
        peak.clone().addScaledVector(right,half),root.clone().addScaledVector(right,half),34)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('dayTag',new T.Uint8BufferAttribute(surface,1))
  geo.setIndex(indices)
  return geo
}

function stand(trees:Broadleaf[],material:T.Material,lod:number) {
  const mesh=new T.InstancedMesh(treeMesh(lod),material,trees.length)
  mesh.name='实景 · 乔木、树枝与绿篱'
  mesh.userData.runtimeOnly=true
  for(const [i,{x,y,z,r,seed}] of trees.entries()) {
    const a=Math.sin(seed*6.99)*.5+.5
    const b=Math.cos(seed*41.)*.5+.5
    const height=y+r*(1.104+.392*b)
    const matrix=new T.Matrix4().makeRotationY(seed)
    matrix.scale(new T.Vector3(r*(.73+.29*b),height*.374,r*(.78+.20*a)))
    matrix.setPosition(x,.009,z)
    mesh.setMatrixAt(i,matrix)
    mesh.setColorAt(i,new T.Color(a,b,.342+.415*b))
  }
  return mesh
}

export function avenue(trees:Broadleaf[],material:T.Material) {
  const street=new T.Group()
  const hero=(p:Broadleaf)=>p.r>.104 && Math.hypot(p.x,p.z)<10.8
  street.add(stand(trees.filter(hero),material,0),stand(trees.filter(p=>!hero(p)),material,1))
  const lod=new T.LOD()
  lod.userData.runtimeOnly=true
  lod.addLevel(street,0)
  lod.addLevel(stand(trees,material,2),66,.078)
  return lod
}

export const leafShader=/* glsl */ `
  uniform sampler2D leafNormals;
  uniform float leafReady;
  vec3 twigLight(vec3 eye,float lit) {
    vec4 mask=texture2D(sprays,tile);
    if(mask.a<.299)discard;
    vec3 sampleLeaf=mask.rgb/max(mask.a,.003);
    float hue=paint.r*.69+.31*paint.g;
    if(leafReady>.5) {
      vec3 g=texture2D(leafNormals,tile).rgb/max(mask.a,.003);
      vec3 shade=tint(sampleLeaf)*mix(vec3(.812,1.31,1.522),vec3(1.036,1.127,.802),hue);
      vec3 n=normalize(vec3(g.x-.49,.31+.41*tile.y,.408-g.y));
      float ndl=max(0.,dot(n,sun));
      float backlit=pow(max(dot(-eye,sun),.0),4.);
      float depth=.391+.59*tile.y;
      vec3 diffuse=shade*(vec3(.261,.351,.389)+vec3(3.21,1.426,.526)*lit*ndl);
      vec3 scattered=shade*vec3(.749,.398,.155)*lit*(.26+backlit);
      return (diffuse+scattered)*depth;
    }
    vec3 leaf=mix(vec3(.152,.339,.201),vec3(.464,.51,.235),hue);
    vec3 woody=mix(vec3(.23,.196,.178),leaf,smoothstep(.21,.68,sampleLeaf.g));
    float sunSide=clamp(tile.y*.61+sampleLeaf.b*.62,0.,1.);
    float transmission=pow(max(0.,dot(-sun,eye)),3.);
    vec3 n=normalize(vec3(sampleLeaf.b-.52,.42+tile.y, .612-sunSide));
    float intensity=.497+.981*sampleLeaf.r;
    vec3 indirect=tint(woody)*vec3(.16,.184,.238)*(.521+.83*tile.y);
    vec3 direct=light(woody,n,lit)*(.54+.361*sunSide)*intensity;
    vec3 rim=vec3(.173,.107,.029)*lit*transmission*smoothstep(.38,.871,sampleLeaf.r);
    return indirect+direct+rim;
  }
`
