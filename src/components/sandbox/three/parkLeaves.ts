import * as T from 'three';
import type { XYZ } from './model';

// Leaf atlas from Poly Haven's Island Tree 01, CC0.
// https://polyhaven.com/a/island_tree_01
import diffuse from '../../../assets/pbr/park-leaf-diff.jpg';
import cutout from '../../../assets/pbr/park-leaf-alpha.jpg';
import relief from '../../../assets/pbr/park-leaf-nor.jpg';

const Y = new T.Vector3(0,1,0);
const v = (x:number,y:number,z:number)=>new T.Vector3(x,y,z);

// This prototype is shared by the close trees along the avenue. Each limb
// is a tapering polyline. The stems carry curved, independently oriented
// leaves, so the canopy still has volume when a camera passes through it.
function botanicalGeometry() {
  let seed=9921;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const p:number[]=[],uv:number[]=[],indices:number[]=[],normal:number[]=[],right:number[]=[];
  function point(q:T.Vector3,st:number[],n:T.Vector3,t:T.Vector3){
    p.push(q.x,q.y,q.z);uv.push(...st);normal.push(n.x,n.y,n.z);right.push(t.x,t.y,t.z);
  }
  function twig(a:T.Vector3,b:T.Vector3,w:number) {
    const axis=b.clone().sub(a).normalize();
    const lateral=axis.clone().cross(Y).normalize(),up=axis.clone().cross(lateral);
    const start=p.length/3;
    for(let j=0;j<=3;j++) {
      const angle=j*2.0943951;
      const n=lateral.clone().multiplyScalar(Math.sin(angle)).addScaledVector(up,Math.cos(angle));
      point(a.clone().addScaledVector(n,w),[-1,0],n,lateral);
      point(b.clone().addScaledVector(n,w*.518),[-1,0],n,lateral);
      if(j>0){
        const k=start+j*2;
        indices.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
  }
  function leaf(origin:T.Vector3,angle:number,incline:number,size:number) {
    // The original atlas packs five scans in the first row with different shapes.
    const bounds=[[.012,.151,.484,.998],[.157,.347,.594,.998],[.358,.486,.618,.998],[.508,.655,.624,.998],[.688,.822,.586,.998]];
    const [u0,u1,y0,y1]=bounds[Math.floor(rand()*bounds.length)];
    const tangent=v(Math.cos(angle),0,-Math.sin(angle));
    const axis=v(Math.sin(angle)*Math.cos(incline),Math.sin(incline),Math.cos(angle)*Math.cos(incline));
    const roll=(rand()-.5)*1.51;
    tangent.applyAxisAngle(axis,roll);
    const n=axis.clone().cross(tangent).normalize();
    const start=p.length/3;
    for(let i=0;i<3;i++) {
      const t=i*.5;
      const pt=origin.clone().addScaledVector(axis,t*size).addScaledVector(n,Math.sin(t*Math.PI)*size*.137);
      const norm=n.clone().addScaledVector(axis,t*.54-.27).normalize();
      for(const side of [-1,1])point(pt.clone().addScaledVector(tangent,side*.222*size),
        [side<0?u0:u1,y0+t*(y1-y0)],norm,tangent);
    }
    for(let i=0;i<2;i++) {
      const k=start+i*2;
      indices.push(k,k+1,k+2,k+1,k+3,k+2);
    }
  }
  for(let k=0;k<14;k++){
    const t=k/14;
    const az=k*2.39996;
    const forward=v(Math.sin(az),0,Math.cos(az));
    const a=v(.01,.41+t*.801,0);
    const rise=.194+.21*t+rand()*.155;
    const shoulder=a.clone().addScaledVector(forward,.265).addScaledVector(Y,rise*.51);
    const b=a.clone().addScaledVector(forward,(.63+.214*rand())*(1.-t*.44)).addScaledVector(Y,rise);
    twig(a,shoulder,.026);twig(shoulder,b,.017);
    for(let l=0;l<6;l++){
      const phi=az+(l%2?1:-1)*(.39+rand()*.853);
      const joint=shoulder.clone().lerp(b,.19+.161*l);
      const tip=joint.clone().addScaledVector(v(Math.sin(phi),.29+rand()*1.28,Math.cos(phi)),.19+.13*rand());
      twig(joint,tip,.0076);
      for(let j=0;j<9;j++) {
        const origin=joint.clone().lerp(tip,.184+.101*j);
        leaf(origin,phi+(j%2?1:-1)*(.38+rand()*1.37),rand()*1.931-.86,.085+.095*rand());
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('leafTangent',new T.Float32BufferAttribute(right,3));
  geo.setIndex(indices);
  return geo;
}

export function roadsideLeaves(root:T.Group,rows:XYZ[],source:T.InstancedMesh) {
  const close=rows.flatMap(([x,h,z],i)=>h>1.1&&Math.abs(x+44)<19&&z>4&&z<137?[i]:[]);
  const leafColor={value:null as T.Texture|null},leafOpacity={value:null as T.Texture|null};
  const leafNormal={value:null as T.Texture|null};
  const foliage=new T.InstancedMesh(botanicalGeometry(),new T.ShaderMaterial({
    uniforms:{leafColor,leafOpacity,leafNormal},
    alphaToCoverage:true,side:T.DoubleSide,
    vertexShader:`
      varying vec3 tint,n,t,world;
      varying vec2 st;
      attribute vec3 leafTangent;
      void main() {
        n=normalize(mat3(instanceMatrix)*normal);
        t=normalize(mat3(instanceMatrix)*leafTangent);
        tint=instanceColor;
        st=uv;
        world=(instanceMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 tint,n,t,world;
      varying vec2 st;
      uniform sampler2D leafColor,leafOpacity,leafNormal;
      void main() {
        vec3 N=normalize(n),V=normalize(cameraPosition-world);
        float sun=insolation(world);
        vec3 shade;
        float alpha=1.;
        if(st.x<0.) {
          shade=diffuseAt(vec3(.312,.238,.159),N,sun);
        } else {
          alpha=texture2D(leafOpacity,st).r;
          if(alpha<.21) discard;
          vec3 detail=texture2D(leafNormal,st).xyz*2.-1.;
          vec3 tangent=normalize(t-N*dot(t,N));
          N=normalize(N*detail.z+mat3(tangent,normalize(cross(N,tangent)),N)*vec3(detail.xy*.72,0.));
          if(dot(N,V)<.0)N=-N;
          vec3 base=texture2D(leafColor,st).rgb;
          base*=mix(vec3(1.),tint*vec3(4.43,3.34,6.09),.56);
          float normalLight=max(dot(N,sunDir),0.);
          float scatter=pow(max(0.,dot(-V,sunDir)),6.)*max(.0,-dot(N,sunDir));
          shade=diffuseAt(base,N,sun*.41);
          shade+=base*vec3(1.,.692,.345)*(scatter*.744+normalLight*.114)*sun;
        }
        gl_FragColor=vec4(air(shade,world),smoothstep(.19,.726,alpha));
      }`,
  }),close.length);
  const m=new T.Matrix4(),tint=new T.Color();
  close.forEach((id,k)=>{
    source.getMatrixAt(id,m);source.getColorAt(id,tint);
    foliage.setMatrixAt(k,m);foliage.setColorAt(k,tint);
  });
  const lod=new T.LOD();
  lod.position.set(-44,3,71);
  foliage.position.copy(lod.position).negate();
  foliage.name='实景·枝梢和近距叶片';
  foliage.userData.runtimeOnly=lod.userData.runtimeOnly=true;
  lod.addLevel(foliage,0);lod.addLevel(new T.Group(),154,.064);
  lod.visible=false;
  root.add(lod);
  let ready=false,requested=false,enabled=false;
  return (on:boolean,invalidate?:()=>void)=>{
    enabled=on;
    lod.visible=on&&ready;
    if(!on||requested)return;
    requested=true;
    const loader=new T.TextureLoader();
    let count=0;
    const load=(url:string)=>{
      const texture=loader.load(url,()=>{
        if(++count!==3)return;
        ready=true;lod.visible=enabled;invalidate?.();
      });
      texture.anisotropy=4;
      return texture;
    };
    leafColor.value=load(diffuse);leafOpacity.value=load(cutout);leafNormal.value=load(relief);
  };
}
