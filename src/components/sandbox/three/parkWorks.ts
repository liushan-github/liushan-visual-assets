import * as T from 'three';

type Point=[number,number];
type Part=[number,number,number,number,number,number,number,number,number];
const steel=0x858f94,graphite=0x3d454d,aluminium=0xb5b6b4,slate=0x445160;
export function step(p:Point,u:Point,a:number,b=0):Point {
  return [p[0]+a*u[0]-b*u[1],p[1]+a*u[1]+b*u[0]];
}
const finish=`
  varying vec3 p,n,tint;
  varying vec2 q,extent;
  varying float type;
  float seam(float a,float w) {
    float edge=abs(fract(a+.5)-.5);
    float dp=max(.001,fwidth(a));
    return (1.-smoothstep(w-.5*dp,w+.5*dp,edge))*(1.-smoothstep(.28,.72,dp));
  }
  void main(){
    vec3 eye=normalize(cameraPosition-p);
    vec2 st=q*extent;
    vec2 bevel=min(q,1.-q)*extent;
    float outer=1.-smoothstep(.005,.032,min(bevel.x,bevel.y));
    float weather=field(st*5.3)*.086+field(st*1.16)*.104-.095;
    float sun=insolation(p+.33*n);
    vec3 base=tint*(1.+weather);
    float gloss=.21;
    vec3 light=vec3(.0);
    if(type>.5&&type<1.5){
      // Concrete wall panels with drain streaks under the coping.
      vec2 grain=vec2(st.x*7.53,st.y*.19);
      base*=.89+.15*field(grain);
      base*=1.-.24*max(seam(st.x*.584,.009),seam(st.y*.339,.006));
      gloss=.035;
    } else if(type>1.5&&type<2.5){
      // Panel frames, cell ribbons and bus bars.
      vec2 tile=q*vec2(4.,2.);
      float rail=max(seam(tile.x,.018),seam(tile.y,.018));
      float bus=max(seam(tile.x*6.,.018),seam(tile.y*8.,.02));
      float grading=field(floor(tile*vec2(6.,8.)));
      float ribbon=.124*seam(tile.x*3.+.217,.011)+.054*seam(tile.y*4.+.217,.012);
      base=mix(vec3(.084,.134,.201)*(.832+.309*grading)+.174*bus+ribbon,vec3(.681,.684,.675),rail);
      light=vec3(.086,.154,.224)*(.44+.39*weather+pow(1.-abs(dot(n,eye)),3.));
      gloss=.71;
    } else if(type>2.5&&type<3.5){
      // The propeller, hub, circular grille and struts have independent
      // derivative filtering so their fine detail averages at a distance.
      if(n.y>.85) {
        vec2 point=(q-.5)*2.;
        float radius=length(point);
        float a=atan(point.y,point.x)/6.2831853;
        float blade=step(.446,fract(a*7.+radius*.61));
        float grill=max(seam(radius*8.,.052),seam(a*12.,.049));
        float cover=1.-smoothstep(.791,.93,radius);
        vec3 rotor=mix(vec3(.051,.066,.076),vec3(.204,.232,.243),blade);
        rotor=mix(rotor,vec3(.433,.446,.433),max(grill,1.-smoothstep(.142,.215,radius)));
        base=mix(base*.82,rotor,cover);
      }
    } else if(type>3.5&&type<4.5){
      float slat=seam(st.y*8.2,.197);
      float ridge=seam(st.x*1.26,.03);
      base*=.41+.45*slat+.25*ridge;
    } else if(type>4.5&&type<5.5){
      float rib=seam(st.x*.91,.026);
      base*=.87+.23*rib-.093*seam(st.x*.91+.041,.021);
      gloss=.28;
    } else if(type>5.5&&type<6.5){
      float grid=max(seam(st.x*2.27,.019),seam(st.y*2.27,.018));
      base*=1.-.28*grid;
      light+=vec3(.091,.121,.142)*pow(1.-abs(dot(n,eye)),1.62);
    } else if(type>6.5&&type<7.5){
      vec2 route=texture2D(roadMask,.5+p.xz/1024.).gb;
      if(route.y>.267 || (route.x>.514&&p.y<1.48)) discard;
      float tile=seam(st.x*1.4,.014);
      float grit=texture2D(wear,st/3.65).b;
      base*=.84+grit*.24-.44*tile;
      gloss=.085;
    } else if(type>7.5&&type<8.5){
      base*=.57+.47*field(vec2(st.x*.83,st.y*32.1));
      gloss=.082;
    } else if(type>8.5&&type<9.5){
      if(texture2D(roadMask,.5+p.xz/1024.).g>.514) discard;
      float grille=seam(st.x*14.,.164);
      base*=.37+.64*grille;
    }
    float rim=max(.0,dot(reflect(-eye,n),sunDir));
    vec3 bounce=vec3(.925,.643,.307)*(gloss*sun*pow(rim,18.));
    vec3 col=diffuseAt(base,n,sun)+light+bounce;
    if(pbrReady>.5 && nearMaterial(p)>.0){
      bool concrete=(type>.5&&type<1.5)||(type>6.5&&type<7.5);
      bool wood=type>7.5&&type<8.5;
      float sampleLayer=concrete?1.:wood?4.:type>8.5?2.:8.;
      PbrSurface metal=samplePbr(sampleLayer,st/(concrete?2.89:wood?1.1:1.72),p,n);
      metal.albedo*=clamp(base*base*1.82,vec3(.026),vec3(1.52));
      if(!concrete&&!wood){
        metal.roughness=clamp(metal.roughness,.233,.626);
        metal.metalness=clamp(metal.metalness,.375,.896);
      }
      vec3 treated=surveyLight(metal,eye,sun);
      if(type>1.5&&type<2.5){
        vec3 reflected=reflect(-eye,normalize(mix(n,metal.normal,.238)));
        vec3 sky=srgbPark(pbrReflection(reflected,.061));
        treated=mix(base*.63,sky*vec3(.434,.555,.686),.30+.425*pow(1.-abs(dot(n,eye)),3.));
        treated+=.36*light+.38*bounce;
      }
      col=mix(col,treated,.809*nearMaterial(p));
    }
    col+=outer*(.028+sun*.095)*vec3(.92,.864,.794);
    col*=1.-.19*(1.-smoothstep(.0,.085,bevel.y))*(1.-abs(n.y));
    gl_FragColor=vec4(air(col,p),1.);
  }`;

// Unit cuboids share geometry, with a small instance attribute for finish.
// Parts are grouped in world cells for frustum culling and distance LOD.
export class ParkWorks {
  readonly root=new T.Group();
  private batch=new Map<string,Part[]>();
  private plant:Part[]=[];
  roofShadow() {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1536;
    const g=canvas.getContext('2d')!;
    g.fillStyle='black';g.fillRect(0,0,1536,1536);
    g.translate(768,512);
    g.scale(2.4,2.4);
    for(const [x,,z,w,h,d,a] of this.plant) {
      g.save();g.translate(x,z);g.rotate(a);
      const length=Math.min(4,h*3.1);
      for(let k=0;k<4;k++) {
        const step=length*k/3;
        const sx=step*(Math.sin(a)+.306*Math.cos(a)),sz=step*(Math.cos(a)-.306*Math.sin(a));
        g.fillStyle=k===0?'#ce0000':'#8c0000';
        g.fillRect(sx-w*.5-.14,sz-d*.5-.14,w+.28,d+.28);
      }
      g.restore();
    }
    // Contact shadows follow both feed pipes, their saddles, and the rack.
    g.save();
    g.lineCap='round';
    for(const z of [273.46,273.0]){
      g.beginPath();g.moveTo(-143.45,269.42);g.lineTo(-143.43,z);g.lineTo(-124.09,z);
      for(const [w,c] of [[1.07,52],[.564,91],[.287,144]]){
        g.lineWidth=w;g.strokeStyle='rgb('+c+',0,0)';g.stroke();
      }
    }
    g.restore();
    const tex=new T.CanvasTexture(canvas);
    tex.flipY=false;
    return tex;
  }
  constructor() {
    this.root.name='实景·建筑节点与道路设施';
    this.root.visible=false;
    this.root.userData.runtimeOnly=true;
  }
  box(c:Point,y:number,width:number,h:number,depth:number,angle:number,tint:number,surface=0,near=true) {
    if(width<.001||h<.001||depth<.001)return;
    const id=near?Math.floor(c[0]/218)+','+Math.floor(c[1]/218):'wide';
    let parts=this.batch.get(id);
    if(!parts){parts=[];this.batch.set(id,parts);}
    const item:Part=[c[0],y+h*.5,c[1],width,h,depth,angle,tint,surface];
    parts.push(item);
    if(y>6&&width>.29&&depth>.28&&h<3.66)this.plant.push(item);
  }
  roadside(axis:Point[],width:number,y:number,bridge=false) {
    for(let i=1;i<axis.length;i++) {
      const a=axis[i-1],b=axis[i],dx=b[0]-a[0],dz=b[1]-a[1];
      if(Math.abs(a[0])>327||a[1]<-129||a[1]>460)continue;
      const length=Math.hypot(dx,dz);
      if(length<.073)continue;
      const u:Point=[dx/length,dz/length],angle=Math.atan2(dz,dx);
      for(const side of [-1,1]) {
        const p=(along:number,out:number)=>step(a,u,along,side*(width*.5+out));
        this.box(p(length*.5,.114),y-.124,length+.054,.267,.246,angle,0xa4a39b,7);
        if(width>3.2&&!bridge) {
          this.box(p(length*.5,.411),y-.063,length+.035,.135,.38,angle,0x898b87,7);
          if(i%2===0&&length>2.1) this.box(p(.82,-.217),y+.017,1.023,.041,.366,angle,graphite,9);
        }
        if(bridge) {
          this.box(p(length*.5,.227),y+.635,length+.097,.081,.084,angle,aluminium,7);
          this.box(p(length*.5,.227),y+.381,length+.097,.046,.05,angle,steel,7);
          const n=Math.max(1,Math.round(length/2.69));
          for(let k=0;k<n;k++)this.box(p((k+.5)*length/n,.227),y+.07,.085,.582,.095,angle,steel,7);
        }
      }
    }
  }
  arrow(c:Point,u:Point,y:number) {
    const angle=Math.atan2(u[1],u[0]);
    const ink=0xd0cdc1;
    this.box(c,y,.209,.012,2.781,angle+Math.PI/2,ink,0);
    for(const s of [-1,1]) {
      this.box(step(c,u,.841,s*.226),y+.007,1.17,.009,.191,angle-s*.443,ink);
    }
  }
  streetSeat(c:Point,u:Point,side:number,y:number) {
    const angle=Math.atan2(u[1],u[0]);
    const p=(a:number,b:number)=>step(c,u,a,b*side);
    for(let i=-1;i<=1;i++)this.box(p(0,.164*i),y+.422,1.832,.09,.133,angle,0xaa7d55,8);
    for(const s of [-1,1]) {
      this.box(p(.692*s,0),y,.111,.424,.411,angle,graphite);
      this.box(p(.692*s,.228),y+.344,.083,.536,.086,angle,graphite);
    }
    this.box(p(0,.261),y+.636,1.832,.186,.11,angle,0x9c7651,8);
  }
  mount(parent:T.Group) {
    const matrix=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color();
    for(const [id,parts] of this.batch) {
      const origin=new T.Vector3();
      const far=id==='wide';
      if(!far) {
        const [i,j]=id.split(',').map(Number);
        origin.set((i+.5)*218,20,(j+.5)*218);
      }
      const geometry=new T.BoxGeometry();
      const type=new T.InstancedBufferAttribute(new Float32Array(parts.length),1);
      geometry.setAttribute('skin',type);
      const mesh=new T.InstancedMesh(geometry,new T.ShaderMaterial({
        vertexShader:`
          varying vec3 p,n,tint;
          varying vec2 q,extent;
          varying float type;
          attribute float skin;
          void main() {
            vec4 w=instanceMatrix*vec4(position,1.);
            p=(modelMatrix*w).xyz;
            vec3 scale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
            n=normalize(mat3(instanceMatrix)*normal);
            tint=instanceColor;
            q=uv;
            extent=abs(normal.z)>.5?scale.xy:abs(normal.x)>.5?scale.zy:scale.xz;
            type=skin;
            gl_Position=projectionMatrix*modelViewMatrix*w;
          }`,
        fragmentShader:finish,
      }),parts.length);
      parts.forEach(([x,y,z,w,h,d,a,t,s],i)=>{
        matrix.makeRotationY(-a).scale(scale.set(w,h,d)).setPosition(x-origin.x,y-origin.y,z-origin.z);
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color.setHex(t,T.LinearSRGBColorSpace));
        type.setX(i,s);
      });
      mesh.userData.runtimeOnly=true;
      mesh.name='检修设备、建筑面层与市政设施 '+id;
      if(far) this.root.add(mesh);
      else {
        const lod=new T.LOD();
        lod.position.copy(origin);
        lod.addLevel(mesh,0);
        lod.addLevel(new T.Group(),473,.071);
        this.root.add(lod);
      }
    }
    parent.add(this.root);
    this.batch.clear();
  }

  facade(a:Point,b:Point,h:number,tone:number,style:number,front:boolean) {
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    if(len<4.7||h<4.1)return;
    const angle=Math.atan2(dz,dx),u:Point=[dx/len,dz/len];
    const w=Math.max(2,Math.round(len/(style===1?2.05:1.65))),pitch=len/w;
    const levels=Math.max(2,Math.round(h/3.0)),storey=h/levels;
    const stone=tone<.21?0xb38a70:tone<.45?0xc2b7a4:tone<.72?0x83929a:0x646f78;
    const tall=h>43, vertical=(tone<.25||tone>.65)&&w>3;
    const mid=len*.5;
    const pt=(s:number,t:number)=>step(a,u,s,t);
    const cap=style===1?.24:.36;
    this.box(pt(mid,-.12),h+cap-.032,len+.16,.108,.418,angle,aluminium,5);
    if(vertical||tall) {
      const every=tall?2:tone>.78?1:2;
      for(let j=0;j<=w;j+=every) {
        const start=front&&Math.abs(j*pitch-mid)<3.8?3.23:.419;
        const deep=tall?.351:.422;
        this.box(pt(j*pitch,deep*.486),start,tall?.117:.203,h-start-.12,deep,angle,stone,1,!tall);
        if(tall||tone<.25)this.box(pt(j*pitch,deep+.013),start,.079,h-start-.095,.041,angle,aluminium);
      }
    } else {
      for(let k=1;k<=levels;k++){
        const y=k*storey;
        const projecting=k%3===0||k===levels;
        this.box(pt(mid,.152),y-.301,len+.286,projecting?.256:.14,projecting?.501:.36,angle,stone,1,!projecting);
        if(projecting) this.box(pt(mid,.322),y-.06,len+.44,.064,.24,angle,aluminium);
      }
    }
    if(front&&len>10) {
      const entrance=Math.min(len*.42,7.1);
      this.box(pt(mid,2.319),2.808,entrance+.5,.116,.267,angle,slate,0,false);
      for(const side of [-1,1]) {
        const s=mid+side*Math.min(len*.379,5.56);
        this.box(pt(s,1.42),.105,1.446,.42,.812,angle,graphite,1);
        this.box(pt(s,1.42),.525,1.337,.225,.741,angle,0x50603a,8);
        this.box(pt(mid+.133*side,.248),1.119,.043,.62,.124,angle,aluminium,0);
        for(const offset of [-.762,.0,.762])
          this.box(pt(s+offset,2.84),.105,.139,.716,.139,angle,steel);
      }
      for(let i=0;i<7;i++) this.box(pt(mid,(i+1)*.288),3.112,entrance,.058,.057,angle,steel);
    }
  }

  machine(c:Point,u:Point,y:number,w:number,d:number,h:number,fan:boolean) {
    const a=Math.atan2(u[1],u[0]),p=(x:number,z:number)=>step(c,u,x,z);
    const top=y+h;
    this.plant.push([c[0],y,c[1],w,h,d,a,0,0]);
    if(!fan) {
      // Panel rails, four feet and two galvanized skids carry the module.
      for(const side of [-1,1]) {
        this.box(p(0,side*d*.344),y-.112,w-.158,.178,.134,a,graphite,1);
        this.box(p(0,side*(d*.5-.054)),top+.053,w-.056,.118,.049,a,aluminium,5);
        this.box(p(side*(w*.5-.061),0),top+.053,.047,.118,d-.085,a,aluminium,5);
        for(const sign of [-1,1])this.box(p(sign*w*.409,side*d*.344),y-.036,.099,h+.129,.135,a,steel,5);
      }
      this.box(c,top+.081,w-.09,.086,d-.114,a,slate,2,false);
      return;
    }
    this.box(c,top+.006,w+.085,.052,d+.066,a,steel,5);
    for(const s of [-1,1]) {
      const r=Math.min(w*.429,d*.869);
      this.box(p(s*w*.225,0),top+.061,r,.105,r,a,steel,3,false);
      this.box(p(0,s*(d*.5+.042)),y+.09,w-.12,h-.145,.097,a,steel,4);
      this.box(p(s*w*.5,0),y+.127,.081,h-.155,d-.192,a,aluminium,4);
    }
    const tray=p(-.07*w,.5*d+.36);
    this.box(tray,y+.19,w*.871,.294,.429,a,steel,5,false);
    for(const sign of [-1,1]) {
      const x=sign*w*.336;
      this.box(p(x,.5*d+.21),y+.151,.286,.221,.439,a,aluminium,5);
      this.box(p(x,.5*d+.429),y,.213,.213,.498,a,graphite);
    }
  }

  laboratory(center:Point) {
    // Raised elliptical roof light with radiating mullions and a vented hub.
    const glass=new T.SphereGeometry(1,48,12,0,Math.PI*2,0,Math.PI*.5);
    const lantern=new T.Mesh(glass,new T.ShaderMaterial({
      vertexShader:`
        varying vec3 p,n;
        varying vec2 param;
        void main(){
          p=(modelMatrix*vec4(position,1.)).xyz;
          n=normalize(normal/vec3(9.71,2.87,8.7));
          param=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 p,n;
        varying vec2 param;
        void main(){
          vec3 normal=normalize(n),eye=normalize(cameraPosition-p);
          vec3 ray=reflect(-eye,normal);
          vec2 uv=param*vec2(32.,8.);
          vec2 seams=abs(fract(uv+.5)-.5);
          vec2 profile=1.-smoothstep(vec2(.018,.043)-fwidth(uv)*.5,vec2(.018,.043)+fwidth(uv)*.5,seams);
          float rib=max(profile.x,profile.y);
          float sun=insolation(p);
          float fresnel=pow(1.-abs(dot(normal,eye)),2.);
          vec3 light=clouds(ray);
          if(pbrReady>.5)light=mix(light,srgbPark(pbrReflection(ray,.067)),nearMaterial(p)*.81);
          vec3 col=mix(vec3(.047,.123,.155),light*vec3(.607,.756,.821),.38+.529*fresnel);
          col*=.86+.14*field(floor(uv));
          col+=vec3(.832,.584,.247)*pow(max(.0,dot(ray,sunDir)),98.)*sun;
          col=mix(col,diffuseAt(vec3(.767,.758,.733),normal,sun),rib);
          gl_FragColor=vec4(air(col,p),1.);
        }`,
    }));
    lantern.scale.set(9.71,2.87,8.7);lantern.position.set(center[0],13.11,center[1]);
    lantern.name='西区中庭·放射肋采光顶';lantern.userData.runtimeOnly=true;
    this.root.add(lantern);
    this.box(center,15.875,1.851,.32,1.851,0,steel,4,false);
    this.box(center,16.194,2.07,.075,2.07,0,aluminium,5,false);
    for(let i=0;i<32;i++){
      const phase=i*Math.PI/16;
      const x=center[0]+9.83*Math.cos(phase),z=center[1]+8.86*Math.sin(phase);
      this.box([x,z],12.27,1.961,.793,.313,phase+Math.PI*.5,steel,4);
      this.box([x,z],13.081,1.987,.15,.333,phase+Math.PI*.5,aluminium);
    }

    // Laboratory exhaust banks, cable racks, service stairs and PV rails
    // follow the three skewed roof slabs on the lower west campus.
    const bank=(x:number,z:number,y:number,count:number)=>{
      for(let i=0;i<count;i++){
        const c:Point=[x+4.168*i,z];
        this.box(c,y,3.811,.26,2.419,0,graphite,1);
        this.box(c,y+.24,3.593,1.129,2.241,0,aluminium,4,false);
        this.machine(c,[1,0],y+.24,3.593,2.241,1.129,true);
        for(let k=-1;k<=1;k++){
          this.box([c[0]+k*1.688,z+1.197],y+.24,.097,1.143,.121,0,aluminium);
        }
      }
      const mid=x+(count-1)*2.084;
      for(const s of [-1,1]) this.box([mid,z+2.06+s*.15],y+.49,4.112*count,.214,.217,0,steel,5);
      for(let j=0;j<=count;j++)this.box([x-1.96+4.112*j,z+2.06],y,.193,.489,.793,0,graphite);
    };
    bank(-141.6,257.7,12.172,3);
    bank(-171.4,215.03,12.28,4);
    bank(-173.5,267.31,11.65,4);
    for(let i=0;i<4;i++) {
      const panel:Point=[-161.32,220.4+4.71*i];
      this.box(panel,12.71,16.54,.164,3.85,0,slate,2,false);
      for(let j=-2;j<=2;j++)this.box(step(panel,[1,0],j*3.612),12.23,.14,.52,3.571,0,graphite);
    }
    for(let j=0;j<3;j++){
      const c:Point=[-130.5,261.1+j*.317];
      this.box(c,12.524,21.28,.24,.226,0,j===1?aluminium:steel,5);
      this.box([-119.81-j*.311,266.04],12.514,.228,.247,10.047,0,steel,5);
    }
    this.box([-142.61,266.064],12.174,5.361,2.691,6.493,0,steel,1,false);
    this.box([-142.61,266.064],14.852,5.716,.165,6.921,0,aluminium,5);
    this.box([-142.61,269.341],12.586,4.856,1.918,.106,0,steel,4);
    this.box([-139.886,264.152],12.221,.116,2.184,1.189,0,graphite,5);
    this.box([-139.835,264.152],14.393,.11,.071,1.283,0,steel,5);
    this.box([-139.767,264.152],14.516,.392,.051,1.369,0,steel,5);
    for(const s of [-1,1]) {
      this.box([-139.835,264.152+s*.62],12.213,.087,2.208,.063,0,steel);
      this.box([-142.608+2.388*s,269.39],12.202,.114,2.576,.121,0,steel,5);
    }
    for(let k=-2;k<=2;k++)this.box([-142.608+k*1.139,266.064],15.013,.046,.038,6.897,0,steel,5);
    for(let i=0;i<4;i++)for(let k=0;k<3;k++) {
      const x=-119.82-.315*k,z=261.677+i*2.80;
      this.box([x,z],12.196,.139,.324,.106,0,graphite,5);
      this.box([x,z],12.759,.245,.019,.061,0,aluminium,5);
    }
    for(let k=0;k<3;k++) {
      const y=11.94,x=-157.4,z=253.94+k*3.713;
      this.box([x,z],y,12.34,.155,3.418,0,slate,2);
      for(const i of [-1,0,1])this.box([x+i*4.64,z],11.65,.211,.32,3.041,0,steel,1);
    }
    for(let j=0;j<9;j++){
      const z=252.1+j*4.76;
      this.box([-116.06,z],12.141,.078,1.194,.078,0,steel);
      this.box([-144.992,z],12.141,.078,1.194,.078,0,steel);
    }
    for(const y of [12.862,13.293])for(const x of [-116.06,-144.992])
      this.box([x,271.14],y,.067,.067,38.131,0,aluminium);
  }
  roof(c:Point,u:Point,h:number,w:number,d:number,tone:number) {
    const a=Math.atan2(u[1],u[0]);
    const p=(x:number,z:number)=>step(c,u,x,z);
    const height=1.92+tone*.543;
    const roomW=Math.min(w*.212,6.1),roomD=Math.min(3.43,d*.29);
    const room=p(-w*.22,d*.167);
    if(tone>.344) {
      this.box(room,h,roomW,height,roomD,a,slate,1,false);
      this.box(room,h+height,roomW+.348,.141,roomD+.281,a,aluminium,5,false);
      this.box(step(room,u,0,roomD*.5+.04),h+.251,roomW*.814,height-.554,.095,a,steel,4);
      this.box(step(room,u,roomW*.5,0),h+.06,.133,1.715,1.16,a,steel,1);
      this.box(step(room,u,-roomW*.213,0),h+height+.148,.893,.889,1.1,a,graphite,4);
    }
    const length=Math.min(w*.429,11.4);
    for(const s of [-1,1]) {
      this.box(p(.049*w,.012*d+s*.11),h+.118,length,.173,.174,a,s>0?aluminium:steel,5);
      this.box(p(.245*w+s*.115,-.071*d),h+.123,.176,.16,d*.212,a,aluminium,5);
    }
    const panels=Math.min(3,Math.floor((d*.36-1.24)/1.673));
    for(let i=0;i<panels;i++) {
      const pc=p(.201*w,1.62+i*1.783);
      const panelWidth=Math.min(w*.291,7.6);
      this.box(pc,h+.39,panelWidth,.096,1.612,a,slate,2,false);
      for (const s of [-1,1])this.box(step(pc,u,s*panelWidth*.357,0),h,.389,.41,1.133,a,steel);
    }
  }
}
