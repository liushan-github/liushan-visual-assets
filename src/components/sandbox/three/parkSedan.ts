import * as T from 'three';
import type {XYZ} from './model';

// A local +Z forward car body, lofted through rounded shoulders and a raked
// roof. Wheels and break lines sit outside the body rather than in a decal.
export function parkSedan(traffic:T.InstancedMesh) {
  const vertices:number[]=[],indices:number[]=[],surfaces:number[]=[];
  const shell:number[]=[];
  const panel=(a:XYZ,b:XYZ,c:XYZ,d:XYZ,s=0)=>{
    const i=surfaces.length;
    vertices.push(...a,...b,...c,...d);
    shell.push(0,0,0,0,0,0,0,0,0,0,0,0);
    surfaces.push(s,s,s,s);indices.push(i,i+1,i+2,i+2,i+3,i);
  };
  const stations=[
    [-2.124,.657,.791],[-2.023,.827,.854],[-1.74,.906,.884],
    [-1.531,.916,.909],[-.913,.923,1.299],[-.589,.924,1.384],
    [.071,.924,1.396],[.367,.921,1.319],[1.147,.921,.882],
    [1.53,.901,.839],[1.96,.832,.758],[2.123,.699,.678],
  ];
  function profile([z,w,h]:number[],side:number):XYZ[] {
    const q=w*side,waist=Math.min(h-.067,.816),cab=h>1.;
    return [
      [.94*q,.153,z],[q,.286,z],[q,waist-.157,z],[q*.986,waist,z],
      [q*(cab?.948:.959),waist+.043,z],
      [q*(cab?.78:.905),h-(cab?.089:.061),z],
      [q*(cab?.688:.791),h-.039,z],[q*.414,h-.007,z+.038*Math.sign(z)],[0,h,z+.051*Math.sign(z)],
    ];
  }
  for(const side of [-1,1]) {
    // Build a smooth shell in two directions. Shared longitudinal and
    // transverse tangents are also used on the paint and glass boundaries,
    // so an environment reflection no longer breaks at every profile.
    const rails=stations.map(s=>profile(s,side).map(q=>new T.Vector3(...q)));
    const longitudinal=rails[0].map((_,i)=>new T.CatmullRomCurve3(rails.map(row=>row[i]),false,'catmullrom',.365));
    const cuts=[0,1,2,3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8];
    const zcuts=[0,.5,1,1.5,2,3,3.33,3.67,4,4.5,5,6,6.5,7,7.333,7.667,8,8.5,9,9.5,10,10.5,11];
    const grid=zcuts.map(j=>{
      const curve=new T.CatmullRomCurve3(longitudinal.map(r=>r.getPoint(j/11)),false,'catmullrom',.321);
      return cuts.map(k=>curve.getPoint(k/8));
    });
    const normals=grid.map((row,j)=>row.map((p,k)=>{
      const tangent=(row[k+1]||p).clone().sub(row[k-1]||p).normalize();
      if(k===row.length-1)tangent.set(-side,0,0);
      const axis=(grid[j+1]?.[k]||p).clone().sub(grid[j-1]?.[k]||p).normalize();
      return tangent.cross(axis).normalize().multiplyScalar(side);
    }));
    for(let j=1;j<zcuts.length;j++)for(let k=0;k<cuts.length-1;k++){
      const l=zcuts[j],t=cuts[k];
      const glazing=(t>=4&&t<5&&l>3&&l<=8)||(t>=6&&((l>3&&l<=4)||(l>7&&l<=8)));
      const ids=[[j-1,k],[j-1,k+1],[j,k+1],[j,k]],i=surfaces.length;
      for(const [r,c] of ids){
        const p=grid[r][c];
        vertices.push(...p.toArray());
        surfaces.push(glazing?1:t===0?2:0);
        let n=normals[r][c];
        if(glazing&&t>=6) {
          const end=l>7?1:-1;
          n=new T.Vector3(.261*p.x,.862-.105*(p.y-1.129),(.513-.138*(p.y-1.113))*end).normalize();
        } else if(glazing) n=new T.Vector3(side,.274,.038*p.z).normalize();
        shell.push(n.x,n.y,n.z);
      }
      indices.push(i,i+1,i+2,i+2,i+3,i);
    }
    const x=.928*side;
    panel([x,.872,-.266],[x,.872,-.152],[.79*x,1.373,-.178],[.79*x,1.373,-.285],2);
    // A stalk, rounded cowl and separate reflective side mirror.
    panel([x*.928,.857,.846],[x*.94,.859,.706],[x*1.123,.92,.702],[x*1.096,.92,.789],2);
    const cap=new T.SphereGeometry(1,12,6),origin=surfaces.length;
    const cp=cap.getAttribute('position');
    for(let q=0;q<cp.count;q++) {
      const nx=cp.getX(q),ny=cp.getY(q),nz=cp.getZ(q);
      vertices.push(x*1.091+nx*.116,.939+ny*.057,.774+nz*.079);
      shell.push(nx*.678,ny*1.39,nz);
      surfaces.push(0);
    }
    for(const idx of cap.index!.array)indices.push(origin+idx);
    cap.dispose();
    panel([x*1.021,.911,.692],[x*1.179,.914,.692],[x*1.169,.97,.693],[x*1.022,.977,.695],5);
    for(const z of [-1.083,-.068]) {
      panel([x,.77,z-.156],[x,.77,z+.141],[x,.807,z+.161],[x,.807,z-.144],5);
    }
    panel([x,.276,-1.069],[x,.282,.993],[x,.302,.992],[x,.317,-1.011],5);
    panel([x*.924,.845,-1.456],[x*.942,.841,1.115],[x*.924,.879,1.099],[x*.88,.875,-1.425],5);
    for(const s of [-1,1]) {
      const z=2.124*s;
      const [a,b,c,d,,e,f,g,j]=profile(s===1?stations.at(-1)!:stations[0],side);
      panel(a,d,[0,d[1],z],[0,a[1],z]);
      panel(d,e,f,[0,d[1],z]);
      panel(f,g,j,[0,d[1],z]);
      panel(a,b,c,d,2);
      for(const k of [0,1]) {
        const y=.527+k*.081;
        panel([x*.402,y,z*1.002],[x*.824,y+.055,z*1.002],[x*.814,y+.112,z*1.002],[x*.424,y+.052,z*1.002],s>0?3:4);
      }
      panel([0,.196,z*1.001],[x*.617,.196,z*1.001],[x*.615,.339,z*1.001],[0,.327,z*1.001],2);
      if(s===1){
        panel([0,.289,2.14],[x*.409,.306,2.14],[x*.477,.679,2.127],[0,.632,2.138],7);
        panel([0,.637,2.149],[x*.474,.676,2.145],[x*.473,.699,2.14],[0,.659,2.14],5);
        panel([0,.293,2.148],[x*.423,.312,2.149],[x*.423,.331,2.148],[0,.318,2.148],5);
        panel([x*.41,.327,2.149],[x*.439,.334,2.149],[x*.483,.667,2.149],[x*.452,.669,2.149],5);
        panel([x*.665,.606,2.139],[x*.88,.569,1.954],[x*.876,.64,1.916],[x*.712,.661,2.115],3);
        panel([0,.194,2.137],[x*.737,.207,2.136],[x*.725,.243,2.136],[0,.221,2.137],2);
        panel([x*.429,.297,2.145],[x*.694,.318,2.145],[x*.724,.441,2.125],[x*.492,.48,2.137],2);
        panel([0,.513,2.172],[x*.083,.54,2.172],[x*.078,.601,2.17],[0,.605,2.17],5);
      }
      if(s<0){
        panel([0,.548,-2.151],[x*.337,.569,-2.151],[x*.363,.609,-2.147],[0,.584,-2.151],5);
        panel([0,.604,-2.149],[x*.471,.616,-2.149],[x*.553,.65,-2.147],[0,.634,-2.149],4);
        panel([x*.575,.536,-2.145],[x*.897,.557,-2.023],[x*.859,.654,-2.026],[x*.586,.641,-2.146],4);
        panel([x*.513,.213,-2.14],[x*.626,.231,-2.126],[x*.653,.299,-2.126],[x*.518,.293,-2.14],5);
        panel([0,.242,-2.138],[x*.707,.258,-2.131],[x*.707,.279,-2.131],[0,.263,-2.138],5);
        panel([0,.614,-2.154],[x*.071,.62,-2.154],[x*.068,.692,-2.154],[0,.691,-2.154],5);
      }
      panel([0,.363,z*1.022],[x*.248,.363,z*1.022],[x*.248,.506,z*1.022],[0,.506,z*1.022],8);
    }
    for(const z of [-1.36,1.326]) {
      const spoke=(i:number,r:number,w=1):XYZ=>[x*w,.317+r*Math.cos(i*Math.PI/10),z+r*Math.sin(i*Math.PI/10)];
      for(let i=0;i<20;i++) {
        panel(spoke(i,.322,.823),spoke(i+1,.322,.823),spoke(i+1,.322,1.014),spoke(i,.322,1.014),2);
        panel(spoke(i,.322,1.014),spoke(i+1,.322,1.014),spoke(i+1,.205,1.027),spoke(i,.205,1.027),2);
        panel(spoke(i,.205,1.027),spoke(i+1,.205,1.027),spoke(i+1,.058,1.034),spoke(i,.058,1.034),i%2?5:2);
      }
    }
  }
  const model=new T.BufferGeometry();
  model.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  model.setAttribute('surface',new T.Float32BufferAttribute(surfaces,1));
  model.setAttribute('shellNormal',new T.Float32BufferAttribute(shell,3));
  model.setIndex(indices);
  const cars=new T.InstancedMesh(model,new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      attribute float surface;
      attribute vec3 shellNormal;
      varying vec3 smoothBody;
      varying float skin,seed;
      varying vec3 world,local;
      void main(){
        seed=instanceColor.g;
        smoothBody=mat3(instanceMatrix)*shellNormal;
        skin=surface;
        local=position;
        local.y*=1.+max(.0,local.y-.8)*max(.0,seed-.87);
        world=(instanceMatrix*vec4(local,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 smoothBody;
      varying float skin,seed;
      varying vec3 world,local;
      void main(){
        vec3 n=dot(smoothBody,smoothBody)>.01?normalize(smoothBody):normalize(cross(dFdx(world),dFdy(world)));
        vec3 eye=normalize(cameraPosition-world);
        float light=insolation(world);
        vec3 ray=reflect(-eye,n);
        float fresnel=pow(1.-abs(dot(eye,n)),2.8);
        float glint=pow(max(dot(ray,sunDir),.0),91.);
        vec3 base=seed<.617?vec3(.172,.254,.326):seed<.724?vec3(.542,.202,.127):
          seed<.877?vec3(.225,.248,.266):seed<.971?vec3(.697,.693,.68):vec3(.911,.919,.88);
        vec3 paint=diffuseAt(base,n,light);
        if(pbrReady>.5&&skin<.5&&nearMaterial(world)>.0) {
          vec3 hood=n;
          PbrSurface enamel=PbrSurface(base*base,hood,.242,.91,.276);
          vec3 coat=surveyLight(enamel,eye,light);
          vec3 bodyRay=reflect(-eye,hood);
          vec3 mirror=srgbPark(pbrReflection(bodyRay,.089));
          float strength=.107+.274*pow(1.-abs(dot(hood,eye)),2.15);
          paint=mix(paint,mix(coat,mirror,strength),.843*nearMaterial(world));
        }
        vec3 sky=mix(vec3(.101,.12,.137),vec3(.497,.612,.715),smoothstep(.09,.7,ray.y));
        vec3 spec=vec3(.951,.669,.354)*glint*light;
        vec3 col=paint+.33*fresnel*sky+spec;
        if(skin<.5) {
          float lip=abs(abs(local.x)-(.61-.179*(local.z-.94)));
          float seam=1.-smoothstep(.008,.027+fwidth(local.x)*.35,lip);
          if(local.y>.71 && local.z>1.033)col*=1.-.184*seam;
          float arc=smoothstep(.38,.74,local.y) * (1.-smoothstep(.81,.856,local.y));
          col+=vec3(.12,.14,.16)*arc;
          if(abs(local.x)>.85&&local.y>.31&&local.y<.819){
            float reveal=min(abs(local.z+.211),abs(abs(local.z+.161)-1.179));
            float gap=1.-smoothstep(.002,.012+fwidth(local.z)*.493,reveal);
            col*=1.-.424*gap;
          }
        }
        if(skin>.5&&skin<1.5) {
          float uv=abs(local.x);
          float fade=smoothstep(.853,1.357,local.y);
          vec2 pad=max(abs(vec2(uv-.384,local.y-.968))-vec2(.078,.049),vec2(0.));
          float seat=1.-smoothstep(.049,.082,length(pad));
          vec3 normal=normalize(n+vec3(.131*local.x,.024*(local.y-1.22),-.014*local.z));
          vec3 glassRay=reflect(-eye,normal);
          vec3 canopy=clouds(glassRay);
          float shade=1.-smoothstep(.31,.731,glassRay.y+.13*field(glassRay.xz*21.));
          canopy=mix(canopy,vec3(.194,.274,.307),shade);
          if(pbrReady>.5&&nearMaterial(world)>.0){
            vec3 panoramic=srgbPark(pbrReflection(glassRay,.049));
            canopy=mix(canopy,panoramic,.948*nearMaterial(world));
          }
          // The rake and curvature of the windscreen bring foliage back into
          // the reflection at its edges, while the central pane shows the cab.
          float fringe=smoothstep(.223,.693,uv+.227*field(glassRay.xz*18.)-.172*fade);
          canopy=mix(canopy,vec3(.108,.143,.151)+.129*canopy,fringe*.76);
          col=mix(vec3(.047,.086,.104),canopy*vec3(.721,.737,.746),.407+fade*.546)+.72*spec;
          col*=1.-seat*.394;
          col*=1.-.378*smoothstep(.58,.664,uv);
          if(local.z>.2&&local.y>.99) {
            vec2 rim=max(vec2(uv,abs(local.y-1.232))-vec2(.097,.019),vec2(.0));
            float mirror=1.-smoothstep(.015,.027,length(rim));
            float mount=(1.-smoothstep(.007,.019,uv))*smoothstep(1.227,1.249,local.y);
            col*=1.-.58*max(mirror,mount);
          }
          if(local.z>1.09||local.z< -1.416)col*=.347;
          float seal=1.-smoothstep(.005,.027,abs(local.y-.877));
          if(local.z>.37&&uv<.724){
            float wiper=1.-smoothstep(.007,.021,abs(local.y-.921+.036*uv));
            col*=1.-.694*max(wiper,seal);
          }else if(local.z<-.935){
            float thin=1.-smoothstep(.029,.129,fwidth(local.y));
            float defrost=1.-smoothstep(.0,.204,abs(fract(local.y*16.)-.5));
            col*=1.-.119*defrost*thin;
          }
          if(abs(local.z)<.817&&uv>.683)col*=.71;
        }
        if(skin>1.5&&skin<2.5)col=vec3(.032,.036,.039)+sky*.057;
        if(skin>2.5&&skin<3.5) {
          float x=abs(local.x);
          float projector=length(vec2((x-.555)*.639,local.y-.631));
          float reflector=1.-smoothstep(.028,.068,projector);
          float strip=smoothstep(.622,.652,local.y-.142*(x-.501));
          float fin=.077*sin(x*189.);
          col=vec3(.569,.634,.657)+.38*sky+fin;
          col+=vec3(1.,.901,.731)*max(.69*strip,reflector*.973);
        }
        if(skin>3.5&&skin<4.5)col=vec3(1.,.106,.038);
        if(skin>4.5&&skin<5.5)col=sky*.631+vec3(.15,.16,.17);

        if(skin>6.5&&skin<7.5){
          float rib=step(.704,fract(local.y*16.1));
          col=vec3(.042,.055,.069)+.087*rib;
        }
        if(skin>7.5) {
          float frame=smoothstep(.187,.224,abs(local.x));
          vec2 cell=vec2(local.x*15.2,local.y*24.);
          float mark=step(.49,grainAt(floor(cell*vec2(2.,1.))))*(1.-smoothstep(.027,.061,abs(local.y-.434)));
          col=mix(vec3(.078,.154,.243)+.249*mark,vec3(.391,.434,.471),frame);
        }
        gl_FragColor=vec4(air(col,world),1.);
      }`,
  }),traffic.count);
  cars.instanceMatrix=traffic.instanceMatrix;
  cars.instanceColor=traffic.instanceColor;
  cars.frustumCulled=false;
  cars.name='实景·通勤车辆';
  cars.visible=false;
  cars.userData.runtimeOnly=true;
  // An instanced contact patch shares the vehicle transforms. The floor
  // stays visible through the falloff, especially near the wheel edges.
  const bodyShade=new T.InstancedMesh(new T.PlaneGeometry(3.71,6.24).rotateX(-Math.PI*.5),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 ground;
      void main(){
        ground=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x,.024,position.z,1.);
      }`,
    fragmentShader:`
      varying vec2 ground;
      void main(){
        vec2 d=abs(ground);
        float core=length(max(d-vec2(.673,1.569),vec2(.0)));
        float tread=length((d-vec2(.835,1.327))*vec2(1.4,.861));
        float ao=.856*exp(-4.957*core*core)+.416*exp(-10.27*tread*tread);
        gl_FragColor=vec4(.037,.047,.064,min(.896,ao));
      }`,
  }),traffic.count);
  bodyShade.instanceMatrix=traffic.instanceMatrix;
  bodyShade.name='车轮接地及底盘投影';
  bodyShade.frustumCulled=false;
  bodyShade.userData.runtimeOnly=true;
  bodyShade.renderOrder=-1;
  cars.add(bodyShade);
  return cars;
}
