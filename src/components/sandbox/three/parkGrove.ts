import * as T from 'three';
import { roadsideLeaves } from './parkLeaves';
import type { XYZ } from './model';

// Each quadrant holds a spray of leaves, not a tree silhouette. Branches
// occupy actual volumes in the canopy, including when seen from overhead.
function twigAtlas() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const g=canvas.getContext('2d')!;
  let seed=80217;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<4;i++) {
    g.save();
    g.translate((i%2)*512,Math.floor(i/2)*512);
    g.beginPath();g.rect(3,3,506,506);g.clip();
    function sprig(x:number,y:number,d:number,a:number,level:number) {
      const ux=Math.cos(a),uy=Math.sin(a);
      const bx=x+ux*d, by=y+uy*d;
      g.lineCap='round';
      g.lineWidth=.83+level*level*.585;
      g.strokeStyle='rgb(50,9,124)';
      g.beginPath();g.moveTo(x,y);g.lineTo(bx,by);g.stroke();
      if(level>0) {
        for(let j=0;j<4;j++) {
          const t=.31+j*.216;
          const next=a+(j===3?.21*rand()-.105:(.45+.65*rand())*(j%2===0?1:-1));
          sprig(x+t*d*ux,y+t*d*uy,d*(.51+.34*rand()),next,level-1);
        }
      } else {
        for(let j=0;j<19;j++) {
          const t=.1+.95*rand();
          const phi=a+(j%2===0?1:-1)*(.28+1.17*rand());
          const breadth=(2.31+rand()*5.152)*(i===2?.79:1.);
          const length=(2.21+rand()*1.38)*breadth;
          const shade=Math.floor(96+rand()*157);
          const tilt=Math.floor(32+rand()*200);
          g.save();
          g.translate(x+ux*d*t,y+uy*d*t);g.rotate(phi);
          g.fillStyle='rgb('+shade+',225,'+tilt+')';
          g.beginPath();
          g.moveTo(0,0);g.bezierCurveTo(length*.24,-breadth,length*.72,-breadth,length,0);
          g.bezierCurveTo(length*.74,breadth*.62,length*.29,breadth*1.2,0,0);
          g.fill();
          g.beginPath();g.moveTo(0,0);g.bezierCurveTo(length*.24,-breadth,length*.72,-breadth,length,0);
          g.fillStyle='rgb('+Math.floor(shade*.765)+',211,'+Math.floor(tilt*.78)+')';g.fill();
          g.beginPath();g.moveTo(0,0);g.lineTo(length*.91,0);
          g.lineWidth=.86;g.strokeStyle='rgb('+Math.min(255,shade+51)+',239,'+tilt+')';g.stroke();
          g.restore();
        }
      }
    }
    sprig(253,501,157,-1.63+rand()*.14,3);
    sprig(253,496,149,-1.67+rand()*.28,3);
    for(const sign of [-1,1]) sprig(253,443,115,-Math.PI*.5+sign*(.54+rand()*.38),2);
    g.restore();
  }
  const tex=new T.CanvasTexture(canvas);
  tex.anisotropy=4;
  return tex;
}

function crown() {
  const pos:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let k=0;k<21;k++) {
    const a=k*2.399963;
    const layer=k/20;
    const length=.72+.28*Math.abs(Math.sin(a*3.14));
    const height=.41+layer*.86;
    const bend=.21+layer*.62;
    const reach=length*(1.-.41*layer);
    const tilt=Math.sin(k*44.3)*.91;
    const x=Math.sin(a),z=Math.cos(a);
    const w=.49+.17*Math.abs(Math.cos(k));
    const start=pos.length/3;
    for(const j of [0,1]) for(const side of [-1,1]) {
      const wide=side*(j===0?.69:1.)*w;
      const radial=j*reach;
      pos.push(radial*x+wide*z*Math.cos(tilt),height+j*bend+wide*Math.sin(tilt),radial*z-wide*x*Math.cos(tilt));
      uv.push((k%2+(side<0?.006:.994))*.5,(Math.floor(k*.5)%2+.007+j*.986)*.5);
    }
    indices.push(start,start+1,start+2,start+1,start+3,start+2);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  return geometry;
}

export function createGrove(root:T.Group,rows:XYZ[],rand:()=>number) {
  const atlas:{value:T.CanvasTexture|null}={value:null};
  const foliage=new T.InstancedMesh(crown(),new T.ShaderMaterial({
    uniforms:{twigs:atlas},
    side:T.DoubleSide,alphaToCoverage:true,
    vertexShader:`
      varying vec3 leaf,world,normalRay;
      varying vec2 mapUV;
      void main(){
        float variation=instanceMatrix[3].x*8.41+instanceMatrix[3].z;
        vec3 p=position;
        p.xz*=1.+.089*cos(variation+p.y*7.);
        p.y+=.121*sin(variation+p.z*11.);
        leaf=instanceColor;
        mapUV=uv;
        normalRay=mat3(instanceMatrix)*(p-vec3(0.,1.075,0.));
        world=(instanceMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 leaf,world,normalRay;
      varying vec2 mapUV;
      uniform sampler2D twigs,solarMap;
      void main(){
        vec4 spray=texture2D(twigs,mapUV);
        float distanceToEye=length(world-cameraPosition);
        vec3 face=normalize(cross(dFdx(world),dFdy(world)));
        float grazing=abs(dot(face,normalize(cameraPosition-world)));
        float threshold=mix(.421,.24,smoothstep(22.,157.,distanceToEye));
        if(grazing<.152) discard;
        if(spray.a<threshold-.12) discard;
        vec3 norm=normalize(normalRay);
        vec3 view=normalize(cameraPosition-world);
        float sun=insolation(world);
        float tip=clamp(norm.y*.5+.5,0.,1.);
        float diffuse=max(.0,dot(norm,sunDir)+spray.b*.42-.13);
        float back=pow(max(0.,dot(-view,sunDir)),6.)*(1.-abs(dot(norm,view))*.81);
        vec3 base=mix(vec3(.189,.119,.071),leaf,smoothstep(.16,.51,spray.g));
        base*=.67+tip*.49;
        float light=(.284*diffuse+.224*back)*sun*(.34+1.05*spray.b);
        vec3 col=base+vec3(1.,.719,.276)*light;
        float ao=texture2D(solarMap,.5+world.xz/1024.).r;
        col*=.371+.73*spray.r-.102*ao;
        gl_FragColor=vec4(air(col,world),smoothstep(threshold-.121,threshold+.174,spray.a)*smoothstep(.152,.236,grazing));
      }`,
  }),rows.length);
  const trunks=new T.InstancedMesh(
    new T.CylinderGeometry(.072,.158,1,6,1,true),
    new T.ShaderMaterial({
      vertexShader:`
        varying vec3 world;
        varying vec2 bark;
        void main(){
          world=(instanceMatrix*vec4(position,1.)).xyz;
          bark=vec2(uv.x*19.,world.y*2.19);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        varying vec3 world;
        varying vec2 bark;
        void main(){
          vec3 n=normalize(cross(dFdx(world),dFdy(world)));
          float knots=field(bark)+.47*field(bark*3.1);
          vec3 wood=mix(vec3(.177,.127,.098),vec3(.401,.308,.197),knots*.75);
          vec3 col=diffuseAt(wood,n,insolation(world)*.39);
          if(pbrReady>.5&&nearMaterial(world)>.0) {
            PbrSurface barkMat=samplePbr(4.,bark*vec2(.054,.233),world,n);
            barkMat.albedo*=vec3(.375,.337,.301);
            col=mix(col,surveyLight(barkMat,normalize(cameraPosition-world),insolation(world)*.412),.93*nearMaterial(world));
          }
          gl_FragColor=vec4(air(col,world),1.);
        }`,
    }),rows.length
  );
  const matrix=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color();
  rows.forEach(([x,h,z],i)=>{
    const spread=h*(.857+.451*rand()),height=h*(.892+.24*rand());
    const tint=rand();
    color.setRGB(.103+.109*tint,.164+.124*tint,.083+.043*tint);
    if(rand()>.874) color.setRGB(.312,.207+.056*tint,.087);
    const shrub=h<1.06&&z<140;
    const crownRadius=shrub?spread*1.948+.264:spread;
    if(shrub)color.setRGB(.192+.153*tint,.248+.104*tint,.091+.042*tint);
    matrix.makeRotationY(x+z).scale(scale.set(crownRadius,shrub?height*.679:height,crownRadius*(.92+rand()*.176))).setPosition(x,shrub?-.279:.034,z);
    foliage.setMatrixAt(i,matrix);foliage.setColorAt(i,color);
    const r=Math.min(1,h*.34);
    matrix.makeRotationZ((rand()-.5)*.107).scale(scale.set(r,shrub?.345:height*1.27+.269,r)).setPosition(x,shrub?-.096:height*.635-.134,z);
    trunks.setMatrixAt(i,matrix);
  });
  foliage.name='实景·乔木枝叶';trunks.name='实景·行道树干';
  foliage.userData.runtimeOnly=trunks.userData.runtimeOnly=true;
  foliage.visible=trunks.visible=false;
  root.add(foliage,trunks);
  const detail=roadsideLeaves(root,rows,foliage);
  return {rows,show(lit:boolean,invalidate?:()=>void) {
    detail(lit,invalidate);
    if(lit&&!atlas.value) atlas.value=twigAtlas();
    foliage.visible=trunks.visible=lit;
  }};
}
