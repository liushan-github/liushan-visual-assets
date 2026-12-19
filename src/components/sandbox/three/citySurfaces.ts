// The model uses a low evening sun. PBR textures store linear albedo,
// normals, AO and roughness; the directional energy includes inverse Lambert.
export const materials = /* glsl */ `
  float nearSurface() {
    return 1.-smoothstep(43.,99.,distance(cameraPosition,point));
  }
  vec3 cityReflection(vec3 ray,float roughness) {
    vec3 distant=tint(sky(ray))*.51;
    if(pbrReady<.5 || nearSurface()<.002)return distant;
    vec3 probe=pbrReflection(ray,roughness);
    probe/=1.+.41*max(probe.r,max(probe.g,probe.b));
    return mix(distant,probe*vec3(1.31,1.16,1.06),.74*nearSurface());
  }
  vec2 wallUv(vec3 p,vec3 n) {
    if(abs(n.y)>.65)return p.xz;
    return abs(n.x)>abs(n.z)?p.zy:p.xy;
  }
  vec3 evaluateCity(PbrSurface s,vec3 eye,float lit) {
    vec3 sunColor=vec3(10.85,4.98,2.33)*lit;
    vec3 ambient=mix(vec3(.092,.151,.219),vec3(.175,.229,.31),max(s.normal.y,0.));
    vec3 litSurface=pbrLighting(s,eye,sun,sunColor,ambient);
    // Preserve the diffuse response when the camera looks into the
    // grazing sun. Limit only the specular lobe of rough dielectrics.
    float polish=1.-smoothstep(.36,.77,s.roughness);
    vec3 diffuse=s.albedo*(ambient*s.ao+.312*sunColor*max(0.,dot(s.normal,sun)));
    vec3 glint=max(vec3(0.),litSurface-diffuse);
    glint/=1.+max(glint.r,max(glint.g,glint.b))*(8.6-6.7*polish);
    vec3 matte=min(litSurface,diffuse)+glint*(.41+.49*polish);
    return mix(matte,litSurface,.56*s.metalness);
  }
  vec3 cityWall(vec3 base,vec3 n,vec3 eye,float lit,vec2 uv,float metal) {
    vec3 fallback=light(base,n,lit);
    if(pbrReady<.5 || nearSurface()<.001)return fallback;
    bool steel=metal>.48;
    PbrSurface s=samplePbr(metal>1.5?8.:steel?2.:1.,uv*(steel?2.42:3.43),point,n);
    float textureLum=dot(s.albedo,vec3(.2126,.7152,.0722));
    vec3 finish=tint(base)*clamp(textureLum*(metal>1.5?2.2:steel?13.:2.26),.57,1.66);
    s.albedo=mix(finish,s.albedo,steel?.128:.183);
    s.metalness=steel?.481:.035;
    s.roughness=clamp(s.roughness,.31,steel?.61:.926);
    s.normal=normalize(mix(n,s.normal,.73));
    vec3 physical=evaluateCity(s,eye,lit);
    return mix(fallback,physical,.86*nearSurface());
  }

  vec3 roadFinish(vec3 eye,vec3 n,float lit,vec3 plain,bool stripe,bool amber) {
    if(pbrReady<.5||nearSurface()<.001)return plain;
    vec2 p=point.xz;
    vec2 uv=mat2(.872,.489,-.489,.872)*p;
    float slab=grain(uv*3.14);
    // A second, rotated sample breaks the repeating asphalt crack pattern.
    PbrSurface s=samplePbr(0.,uv*2.22,point,n);
    PbrSurface t=samplePbr(0.,vec2(-uv.y,uv.x)*1.537+.35,point,n);
    float m=smoothstep(.24,.76,slab);
    s.albedo=mix(s.albedo,t.albedo,m);
    s.normal=normalize(mix(s.normal,t.normal,m));
    s.roughness=mix(s.roughness,t.roughness,m);
    s.ao=mix(s.ao,t.ao,m);
    float grit=grain(p*93.48);
    float track=0.;
    float dust=0.;
    if(tile.y>.5 && code<12.) {
      float lane=abs(tile.x)+.009*grain(vec2(tile.y*2.3,1.));
      float wheel=abs(abs(fract(lane*2.)-.5)-.206);
      track=1.-smoothstep(.016,.183,wheel);
      dust=smoothstep(.83,.98,lane)+.41*(1.-smoothstep(.012,.146,lane));
    }
    float stain=.71+.32*grain(uv*.97)+.24*(slab-.5);
    s.albedo*=vec3(.437,.483,.578)*stain*(1.-.184*track+.29*dust);
    s.roughness=clamp(.445+.395*s.roughness-.075*track+.031*slab,.617,.873);
    if(stripe) {
      float gritWeight=.58*grit+.27*slab+.15*grain(p*29.);
      float coverage=.34+.581*smoothstep(.294,.484,gritWeight);
      if(amber&&tile.y>.5) {
        float blur=.45*fwidth(tile.x);
        float split=smoothstep(.009-blur,.009+blur,abs(tile.x));
        coverage*=mix(split,.83,smoothstep(.012,.09,blur));
      }
      vec3 paintColor=amber?vec3(.688,.386,.066):vec3(.499,.478,.403);
      float dirt=clamp(.57+dot(s.albedo,vec3(2.31)),.42,1.16);
      s.albedo=mix(s.albedo,paintColor*dirt,coverage);
      s.roughness=mix(s.roughness,.571,coverage);
    }
    vec3 asphalt=evaluateCity(s,eye,lit);
    if(!stripe)asphalt*=.842+.145*slab;
    else asphalt*=1.16;
    return mix(plain,asphalt,nearSurface()*.933);
  }

  vec3 urbanGarden(vec3 eye,vec3 n,float lit,float boundary,vec3 base) {
    vec3 original=light(base,n,lit);
    if(pbrReady<.5 || nearSurface()<.001)return original;
    vec2 p=mat2(.847,.531,-.531,.847)*point.xz;
    float dry=grain(p*.763);
    float stains=grain(p*4.859);
    float border=boundary+.24*(stains-.5)+.087*(grain(p*41.)-.5);
    float stone=smoothstep(.412,.585,border);
    PbrSurface turf=samplePbr(3.,p*2.31,point,n);
    PbrSurface paving=samplePbr(5.,p*3.481,point,n);
    turf.albedo*=mix(vec3(.185,.441,.352),vec3(.391,.561,.494),dry);
    paving.albedo*=vec3(.746,.938,1.142)*(.73+.36*stains);
    turf.roughness=.89;
    paving.roughness=clamp(paving.roughness,.494,.84);
    PbrSurface plot=PbrSurface(mix(turf.albedo,paving.albedo,stone),
      normalize(mix(turf.normal,paving.normal,stone)),
      mix(turf.roughness,paving.roughness,stone),mix(turf.ao,paving.ao,stone),.0);
    vec3 finished=evaluateCity(plot,eye,lit);
    return mix(original,finished,.948*nearSurface());
  }
  vec3 barkFinish(vec3 eye,vec3 n,float lit) {
    vec3 original=light(vec3(.251,.187,.146),n,lit);
    if(pbrReady<.5||nearSurface()<.001)return original;
    PbrSurface s=samplePbr(4.,wallUv(point,n)*vec2(12.,5.),point,n);
    s.albedo*=vec3(.46,.43,.41);
    return mix(original,evaluateCity(s,eye,lit),nearSurface());
  }
`
