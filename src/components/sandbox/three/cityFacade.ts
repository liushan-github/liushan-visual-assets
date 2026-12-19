// Physical façade shader, in the same world coordinates as the city blocks.
// The original atlas and its UVs remain available for the design view.
export const curtainWall = /* glsl */ `
  float reveal(float a,float b,float x,float blur) {
    return smoothstep(a-blur,a+blur,x)*(1.-smoothstep(b-blur,b+blur,x));
  }
  // A view ray through each group of adjacent windows hits a single suite.
  // Side dividers, drop ceiling, desk lights and the near blind occupy
  // different depth planes. This preserves parallax around a tower corner.
  vec3 office(vec2 panel, vec2 footprint, float bays, vec2 slope,
              float suite, float storey, float tintID, float openPlan) {
    vec3 entry=vec3(fract(panel.x/bays),fract(panel.y),0.);
    vec3 ray=vec3(-slope/vec2(bays,1.),1.);
    vec3 walls=step(vec3(0.),ray);
    vec3 dist=(walls-entry)/(ray+vec3(.00001));
    float t=min(dist.z,min(dist.x,dist.y));
    vec3 hit=entry+ray*t;
    float side=step(dist.x,min(dist.y,dist.z));
    float horizontal=step(dist.y,min(dist.x,dist.z));
    float ceiling=horizontal*step(0.,ray.y);
    float floorSlab=horizontal-ceiling;
    float px=clamp(max(footprint.x,footprint.y),.004,.15);
    float coordinate=mix(hit.x,hit.z,side);
    float backWall=1.-horizontal-side;
    float strip=fract(coordinate*3.+suite*2.);
    float divider=backWall*reveal(.04,.31,strip,px);
    float skylight=reveal(.15,.83,fract(hit.x*bays),px)*
      reveal(.305,.437,fract(hit.z*2.),px)*ceiling;
    float shelf=step(.56,suite)*reveal(.16,.51,hit.y,px)*reveal(.14,.77,coordinate,px);
    float corner=smoothstep(.01,.13,min(coordinate,1.-coordinate));
    float brightness=.163+.38*hit.y+.12*corner-.17*divider;
    brightness=mix(brightness,.139+.1*hit.z,floorSlab);
    brightness=mix(brightness,.481+1.41*skylight,ceiling);
    brightness*=1.-.48*side-.32*shelf;
    // Glowing downlights on the rear wall are masked by furniture.
    float spill=exp(-27.*pow(abs(strip-.48),2.))*smoothstep(.24,.92,hit.y);
    brightness+=backWall*spill*.38;
    vec2 desk=entry.xy+.34*ray.xy;
    float machine=fract((desk.x*bays+tintID)*(.86+.686*suite)+storey);
    float screen=reveal(.233,.519,machine,px)*reveal(.27,.392+.047*tintID,desk.y,px);
    float table=reveal(.13,.89,machine,px)*reveal(.225,.26,desk.y,.5*px);
    if(t>.34&&tintID+.7*suite>.34)brightness*=1.-.84*max(screen,table);
    // Half-lowered slats and textile curtains vary by room, not by pixel.
    float quantity=fract(suite*37.27);
    float shade=smoothstep(.12,.87,quantity)*.74;
    float blind=reveal(1.-shade,1.,entry.y+.045*ray.y,px*.45);
    float bands=cos(entry.y*87.964)*(1.-smoothstep(.025,.072,px));
    brightness=mix(brightness,.221+.069*bands,blind*.87);
    float curtain=1.-smoothstep(.02,.13,min(entry.x,1.-entry.x));
    brightness*=1.-.46*curtain;
    float lights=smoothstep(.52,.731,.59*suite+.41*storey);
    lights=mix(lights,smoothstep(.447,.68,.453*suite+.547*storey),openPlan);
    vec3 tungsten=mix(vec3(1.62,.568,.168),vec3(1.44,.806,.316),tintID);
    vec3 led=mix(vec3(.574,.71,.79),vec3(.791,.864,.819),suite);
    vec3 white=mix(tungsten,led,smoothstep(.61,.78,.57*storey+.43*fract(tintID*9.86))*(.78+.196*openPlan));
    return vec3(.009,.014,.021)+lights*brightness*white*mix(.696,1.42,suite);
  }

  // Approximate the reflected city with the same surveyed roof-height field
  // that drives the static sunlight. Fade fine reflections before minification.
  vec3 glazing(vec3 ray,float roughness,float lightValue,float facing,
               float storey,float detail,float paneID) {
    vec3 environment=cityReflection(ray,roughness);
    vec3 mirror=mix(vec3(.041,.067,.102),environment,.54+.26*facing);
    vec3 image=mirror;
    float cover=0.;
    for(int k=1;k<=9;k++) {
      float stepLength=.19+.143*float(k)+.05*float(k*k);
      vec3 probe=point+ray*stepLength;
      float top=texture2D(urban,probe.xz/226.+vec2(.5,.55)).g*8.;
      float seen=smoothstep(.18,.33,top)*smoothstep(-.02,.15,top-probe.y)
        *smoothstep(.0,.124,probe.y)*(1.-cover);
      vec2 uv=vec2(dot(probe.xz,vec2(.87,.49))*7.26,probe.y*6.35);
      float band=reveal(.087,.801,fract(uv.y),.053);
      float occupancy=step(.69,hash(floor(uv)+17.));
      vec3 window=vec3(.074,.122,.151)*(.63+.32*storey);
      window+=vec3(.246,.137,.059)*occupancy*band;
      image=mix(image,window*(.70+.29*band),seen);
      cover+=seen;
    }
    float gilded=pow(max(.0,dot(ray,sun)),93.);
    image+=vec3(2.69,1.052,.313)*gilded*(1.-cover)*lightValue;
    image=mix(mirror,image,detail);
    image*=.93+.139*paneID;
    return image;
  }

  vec3 facade(vec3 eye,vec3 n,float lit,float tone,float y,float high,vec3 concrete) {
    float floors=max(2.,floor(code/mix(.116,.149,high)+.5));
    vec2 tangent=normalize(vec2(-n.z,n.x));
    float along=dot(point.xz,tangent);
    float angle=clamp(abs(dot(n,eye)),.049,1.);
    float fresnel=.044+.89*pow(1.-angle,5.);
    float openPlan=smoothstep(.55,.85,high)*smoothstep(.12,.61,tone);
    float spacing=mix(7.72,10.9,openPlan)+tone*.81;
    vec2 grid=vec2(along*spacing,y*floors);
    vec2 screen=max(fwidth(grid),vec2(.001));
    float footprint=max(screen.x,screen.y);
    vec2 q=fract(grid);
    vec2 edge=min(q,1.-q);
    float bays=2.+floor(openPlan*2.+tone);
    float suite=hash(vec2(floor(grid.x/bays)+tone*126.,floor(grid.y)));
    float row=hash(vec2(floor(grid.y),tone*83.+17.));
    float id=hash(floor(grid)+tone*51.);
    float detail=1.-smoothstep(.082,.292,footprint);
    float readable=1.-smoothstep(.28,1.17,footprint);
    float cavity=.38+.27*tone;
    vec2 trim=mix(vec2(.115,.176),vec2(.027,.059),openPlan);
    vec2 frame=smoothstep(trim-screen*.55,trim+screen*.55,edge);
    float average=(1.-2.*trim.x)*(1.-2.*trim.y);
    float area=mix(average,frame.x*frame.y,readable);
    vec3 tintGlass=mix(vec3(.452,.842,.936),vec3(.973,.859,.695),tone);
    vec3 cladding=mix(concrete,vec3(.302,.353,.386),high*.89);
    vec3 panel=cityWall(cladding,n,eye,lit,vec2(along,point.y),openPlan);
    float darken=mix(.45,.99,smoothstep(.0,.62,q.y));
    panel*=mix(1.,darken+.21*smoothstep(.84,.99,q.y),readable);
    vec3 ray=reflect(-eye,n);
    vec3 pane=(.11+.42*fresnel)*tint(sky(ray))*(.21+.9*y)*tintGlass;
    vec3 low=mix(vec3(.891,.478,.218),vec3(.587,.698,.736),row);
    pane+=low*mix(.031,smoothstep(.63,.81,.65*suite+.35*row)*.216,readable);
    if(detail>.001) {
      vec2 delta=vec2(dot(eye.xz,tangent),eye.y)/max(.27,angle);
      vec3 inside=office(grid,screen,bays,delta,suite,row,tone,openPlan);
      // The outer laminated glass has a subtle bow, visible only as a
      // deflection in the reflected building, never in the frame geometry.
      vec3 bow=vec3(tangent.x*(q.x-.5),q.y-.5,tangent.y*(q.x-.5));
      vec3 warped=normalize(ray+bow*(.009+.019*id));
      vec3 reflected=glazing(warped,.128+.076*tone,lit,fresnel,row,detail,id);
      float occlusion=mix(cavity,1.,smoothstep(.026,.151,min(edge.x,edge.y)));
      float brass=.025*pow(max(.0,-n.x),6.)*y;
      float coating=mix(.247,.387,openPlan)+.46*fresnel;
      vec3 glass=inside*(1.-coating)+reflected*coating*tintGlass;
      // Sunset warms upper stories exposed above neighbouring rooftops.
      float skyline=smoothstep(.23,.99,y+.127*(suite-.5));
      float graze=pow(max(-n.x,0.),4.)*skyline;
      glass+=vec3(.63,.213,.062)*(brass+.469*graze);
      glass+=skyline*.066*vec3(.471,.718,.911)*(1.-tone);
      glass*=.928+.139*id;
      float divider=1.-smoothstep(.016-.5*screen.x,.016+.5*screen.x,abs(q.x-.5));
      float vent=1.-smoothstep(.017-.5*screen.y,.017+.5*screen.y,abs(q.y-.757));
      float join=max(divider*(1.-openPlan),vent*(.63+.37*row));
      glass=mix(glass*occlusion,panel*.76,.91*join);
      pane=mix(pane,glass,detail);
      if(high>.4)panel+=.078*reflected*(1.-q.x);
    }
    float strip=mod(floor(grid.y)+3.,6.);
    float mechanical=(1.-step(.55,strip))*openPlan*.28;
    vec3 spandrel=panel*vec3(.68,.747,.86)+pane*.112;
    vec3 outColor=mix(panel,pane,area*(1.-mechanical));
    float apron=reveal(.04,.173,q.y,.46*screen.y)*readable;
    outColor=mix(outColor,spandrel,apron*(.45+.47*openPlan));
    if(tone>.81 && high>.36)outColor+=primary*.064*apron;
    return outColor;
  }
`;
