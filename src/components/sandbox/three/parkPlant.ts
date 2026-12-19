import * as T from 'three';
import type { XYZ } from './model';

const zinc = 0xc1c2be, steel = 0x85919a, iron = 0x474f59;
const pipeJacket=0xa8afa8, valve=0x9d4027, black=0x16212a;
const point=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

// Detailed mechanical plant for the close view. All pipe bends, brackets,
// fan rings, motor covers, protective cages and ladders share one draw.
export class ParkPlant {
  private vertices:number[]=[];
  private index:number[]=[];
  private normal:number[]=[];
  private albedo:number[]=[];
  private texcoord:number[]=[];
  private role:number[]=[];
  private add(mesh:T.BufferGeometry,tint:number,role=0) {
    const count=this.vertices.length/3;
    const p=mesh.getAttribute('position'),n=mesh.getAttribute('normal'),uv=mesh.getAttribute('uv');
    for(let k=0;k<p.count;k++){
      this.vertices.push(p.getX(k),p.getY(k),p.getZ(k));
      this.normal.push(n.getX(k),n.getY(k),n.getZ(k));
      this.albedo.push((tint>>16)/255,((tint>>8)&255)/255,(tint&255)/255);
      this.texcoord.push(uv.getX(k),uv.getY(k));this.role.push(role);
    }
    const indices=mesh.getIndex();
    if(indices)for(let j=0;j<indices.count;j++)this.index.push(count+indices.getX(j));
    else for(let j=0;j<p.count;j++)this.index.push(count+j);
    mesh.dispose();
  }
  private stem(a:XYZ,b:XYZ,r:number,c:number,segments=8,role=0){
    const start=point(...a),end=point(...b),axis=end.clone().sub(start).normalize();
    const geometry=new T.CylinderGeometry(r,r,start.distanceTo(end),segments,1,false);
    geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(point(0,1,0),axis));
    geometry.translate(...start.lerp(end,.5).toArray());
    this.add(geometry,c,role);
  }
  private rail(coords:XYZ[],r:number,c:number,segments=24){
    const curve=new T.CatmullRomCurve3(coords.map(x=>point(...x)));
    this.add(new T.TubeGeometry(curve,segments,r,8,false),c);
  }
  private ring(c:XYZ,r:number,w:number,tint:number,segments=24){
    const ring=new T.TorusGeometry(r,w,4,segments);
    ring.rotateX(Math.PI*.5).translate(...c);
    this.add(ring,tint);
  }

  // The access rack is mounted on the front of the service room, with
  // insulated return and feed lines running up through flanged elbows.
  lab() {
    const slab=12.176;
    for(let i=0;i<2;i++){
      const x=-143.853+i*.569,z=273.46-i*.46;
      this.rail([[x,14.83,269.52],[x,13.43,269.52],[x,13.10,269.55],[x,12.89,269.694],
        [x,12.841,269.96],[x,12.841,z-.46],[x+.058,12.841,z-.16],[x+.27,12.841,z],
        [-139.179,12.841,z],[-130.311,12.841,z],[-124.38,12.841,z],
        [-124.165,12.841,z-.21],[-124.087,12.66,z-.29],[-124.087,12.286,z-.29]],.137,pipeJacket,52);
      for(const y of [13.2,13.85,14.63])
        this.stem([x,y,269.52],[x,y+.083,269.52],.162,steel,12);
      for(let j=0;j<13;j++){
        const sx=-142.82+j*1.26;
        this.stem([sx,12.841,z],[sx+.054,12.841,z],.156,steel,12);
        if(j%3===0){
          this.stem([sx,slab,z],[sx,12.797,z],.075,iron);
          this.stem([sx,slab,z],[sx,slab+.091,z],.176,steel);
        }
      }
      this.stem([x,14.799,269.52],[x,14.799,269.13],.141,steel,14);
      this.stem([x,14.799,269.352],[x,14.799,269.398],.195,zinc,14);
      const vx=-135.94+1.42*i;
      for(const s of [-1,1])
        this.stem([vx+.306*s,12.841,z],[vx+.381*s,12.841,z],.217,iron,18);
      this.stem([vx,12.84,z],[vx,13.204,z],.101,steel);
      this.stem([vx,13.20,z],[vx,13.427,z],.042,zinc);
      this.ring([vx,13.427,z],.217,.026,valve);
      for(const a of [0,1.047,2.094]){
        const dx=.217*Math.cos(a),dz=.217*Math.sin(a);
        this.stem([vx-dx,13.427,z-dz],[vx+dx,13.427,z+dz],.013,valve,5);
      }
    }
    for(const s of [-1,1]){
      const x=-145.738;
      const z=267.4+s*.378;
      this.rail([[x,slab+.214,z],[x,14.846,z],[x,15.482,z],[x+.048,15.594,z],[x+.19,15.646,z],
        [x+.341,15.602,z],[x+.409,15.414,z],[x+.409,15.06,z]],.041,zinc);
    }
    for(let j=0;j<9;j++){
      const y=12.468+.281*j;
      this.stem([-145.738,y,267.032],[-145.738,y,267.768],.027,steel,6);
    }

    // Service steps and brackets terminate at the raised access door.
    for(let i=0;i<2;i++){
      const edge=-139.652+i*.236;
      this.add(new T.BoxGeometry(.278,.071,1.351).translate(edge,12.256-.064*i,264.16),steel);
      for(let j=0;j<8;j++)this.stem([edge-.105,12.289-.064*i,263.544+j*.172],
        [edge+.105,12.289-.064*i,263.544+j*.172],.016,iron,5);
    }
    this.stem([-139.787,13.142,264.494],[-139.787,13.142,264.89],.026,steel);
    this.stem([-139.787,13.142,264.498],[-139.836,13.142,264.498],.039,zinc);
    // Cable tray in front of the pipe rail.
    this.rail([[-143.52,12.28,269.512],[-143.46,12.28,272.31],[-143.35,12.28,272.52],
      [-143.11,12.28,272.589],[-124.118,12.28,272.589],[-123.98,12.28,272.36],[-123.921,12.28,269.27]],.073,iron,49);
    // Center of each paired unit follows the lab roof's measured footprint.
    const fans=(x:number,z:number,y:number,w:number,r:number)=>{
      for(const sign of [-1,1]){
        const cx=x+sign*w*.225;
        this.stem([cx,y,z],[cx,y+.093,z],r,black,24);
        this.ring([cx,y+.122,z],r,.047,steel,36);
        for(let k=0;k<7;k++){
          const blade=new T.BoxGeometry(.271*r,.052,r*.695);
          blade.translate(.073,0,r*.39).rotateZ(-.264).rotateY(k*Math.PI*2/7).translate(cx,y+.132,z);
          this.add(blade,0x454b4e);
        }
        this.stem([cx,y+.072,z],[cx,y+.208,z],r*.201,iron,16);
        for(let k=1;k<=7;k++)this.ring([cx,y+.201,z],r*k/7,.0094,k===7?zinc:steel,28);
        for(let k=0;k<4;k++){
          const a=k*Math.PI*.25,dx=r*Math.cos(a),dz=r*Math.sin(a);
          this.stem([cx-dx,y+.215,z-dz],[cx+dx,y+.215,z+dz],.014,zinc,4);
        }
      }
    };
    for(let j=0;j<3;j++)fans(-141.6+4.168*j,257.7,13.722,3.593,.631);
    for(let j=0;j<4;j++) fans(-173.5+4.168*j,267.31,13.191,3.593,.631);
    return fans;
  }

  light(x:number,y:number,z:number,u:number,v:number) {
    this.stem([x,y,z],[x,y+.304,z],.247,iron,12);
    this.stem([x,y+.32,z],[x,y+1.098,z],.148,steel,10);
    const h=y+5.39;
    this.rail([[x,y+.333,z],[x,h-.93,z],[x,h-.312,z],[x+.042*u,h-.138,z+.042*v],
      [x+.21*u,h-.056,z+.21*v],[x+.487*u,h,z+.487*v],[x+1.38*u,h,z+1.38*v]],.103,steel,17);
    this.stem([x+1.19*u,h-.111,z+1.19*v],[x+1.19*u,h+.078,z+1.19*v],.349,0x323c44,12);
    this.stem([x+1.19*u,h-.222,z+1.19*v],[x+1.19*u,h-.083,z+1.19*v],.373,0xffce87,14,1);
  }

  // Raised soil, spreading buttress roots and clusters of long bent blades
  // soften the transition between the avenue trunks and the lawn.
  verge(rows:XYZ[]){
    let seed=563;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(const [x,h,z] of rows){
      if(Math.abs(x+43)>24||z<10||z>126||h<1.3)continue;
      this.stem([x,-.198,z],[x,-.126,z],.751,0x4d3524,14,2);
      this.ring([x,-.145,z],.762,.037,0x42372a,16);
      this.add(new T.CylinderGeometry(.106,.242,.422,8).translate(x,.065,z),0x4a3729,2);
      for(let i=0;i<6;i++) {
        const angle=i*1.047+rand()*.456,dx=Math.cos(angle),dz=Math.sin(angle);
        this.stem([x,.137,z],[x+.508*dx,-.17,z+.508*dz],.067,0x423224,6,2);
      }
      for(let i=0;i<26;i++){
        const a=i*2.39996+z;
        const length=.352+rand()*.356;
        const u=x+Math.cos(a)*length,v=z+Math.sin(a)*length;
        const spread=.17+rand()*.171;
        for(let j=0;j<8;j++){
          const angle=j*.7854+rand()*.72;
          const dx=Math.cos(angle),dz=Math.sin(angle);
          const r=spread*(.24+.63*rand()),h=spread*(1.41+rand()*.859)-r;
          const k=this.vertices.length/3;
          const shade=rand();
          for(let m=0;m<3;m++){
            const reach=m*.5,side=.019*(1.-reach*.87);
            for(const s of [-1,1]){
              this.vertices.push(u+dx*reach*reach*r+dz*s*side,
                -.143+h*(reach*1.42-reach*reach*.42),v+dz*reach*reach*r-dx*s*side);
              this.normal.push(-dx,.27+reach*.61,-dz);
              this.albedo.push(.123+shade*.269,.158+.203*reach+shade*.21,.062+shade*.074);
              this.texcoord.push(.5+s*.5,reach);this.role.push(3);
            }
          }
          this.index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4);
        }
      }
    }
  }

  install(parent:T.Group) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(this.normal,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.albedo,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.texcoord,2));
    g.setAttribute('emitter',new T.Float32BufferAttribute(this.role,1));
    g.setIndex(this.index);
    this.index.length=this.vertices.length=this.normal.length=this.albedo.length=this.texcoord.length=this.role.length=0;
    const parts=new T.Mesh(g,new T.ShaderMaterial({
      vertexColors:true,
      vertexShader:`
        varying vec3 shade,world,N;
        varying vec2 st;
        varying float lamp;
        attribute float emitter;
        void main(){
          shade=color;
          world=position;
          N=normal;
          st=uv;
          lamp=emitter;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 shade,world,N;
        varying vec2 st;
        varying float lamp;
        void main(){
          vec3 n=normalize(N);
          float sun=insolation(world+.11*n);
          vec3 V=normalize(cameraPosition-world);
          vec3 paint=diffuseAt(shade,n,sun)+.11*pow(1.-abs(dot(n,V)),2.);
          if(pbrReady>.5&&nearMaterial(world)>.0&&lamp<.5){
            PbrSurface mat=samplePbr(8.,st*.758,world,n);
            mat.albedo*=shade*shade*1.523;
            mat.roughness=mix(mat.roughness,.433,.42);
            mat.metalness=clamp(mat.metalness,.52,.82);
            paint=mix(paint,surveyLight(mat,V,sun),.83*nearMaterial(world));
          }
          if(lamp>.5&&lamp<1.5)paint=shade;
          if(lamp>2.5)paint=diffuseAt(shade,n,.24*sun)+shade*sun*.274;
          gl_FragColor=vec4(air(paint,world),1.);
        }`,
    }));
    parts.name='实景·检修设备、路灯和树池';
    parts.userData.runtimeOnly=true;
    parent.add(parts);
  }
}
