import * as T from 'three';
type P=[number,number];

// One texel covers half a metre. Red stores the tyre paths following each
// lane, green counts crossing ribbons, blue marks masonry and entry aprons.
export function trafficMap(plots:{outline:P[];height:number}[],roads:{axis:P[];width:number;deck:number}[]) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const g=canvas.getContext('2d')!;
  g.fillStyle='black';g.fillRect(0,0,2048,2048);
  g.translate(1024,1024);
  g.scale(2,2);
  g.lineCap='round';g.lineJoin='round';
  g.globalCompositeOperation='lighter';
  for(const {axis,width,deck} of roads) {
    if(deck<1) {
      g.beginPath();for(const p of axis)g.lineTo(...p);
      g.strokeStyle='#006300';g.lineWidth=width+2.22;g.stroke();
    }
    for(const side of [-1,1]) for(const tyre of [-.714,.714]) {
      g.beginPath();
      axis.forEach(([x,z],i)=>{
        const a=axis[Math.max(0,i-1)],b=axis[Math.min(axis.length-1,i+1)];
        const dx=b[0]-a[0],dz=b[1]-a[1];
        const offset=(width===2.8&&deck>0&&z<347?1.99:width*.228)*side+tyre;
        const shift=offset/Math.max(.001,Math.hypot(dx,dz));
        g.lineTo(x-dz*shift,z+dx*shift);
      });
      g.lineWidth=.72;g.strokeStyle='#760000';g.stroke();
      g.lineWidth=.28;g.strokeStyle='#6d0000';g.stroke();
    }
  }
  for(const {outline} of plots) {
    g.beginPath();for(const p of outline)g.lineTo(...p);g.closePath();
    g.strokeStyle='#0000d8';g.lineWidth=4.0;g.stroke();
  }
  // Lane wear is irrelevant under a building. Encode the height there, so
  // the glass can query its neighbouring volumes without another GPU map.
  g.globalCompositeOperation='source-over';
  for(const {outline,height} of plots) {
    g.beginPath();for(const p of outline)g.lineTo(...p);g.closePath();
    g.fillStyle='rgb('+Math.round(1.5*height)+',0,255)';g.fill();
  }
  const tex=new T.CanvasTexture(canvas);
  tex.flipY=false;
  return tex;
}

// Procedurally synthesised repeat texture with separate fine aggregate,
// straw and cement channels. Filter in texture space, not with screen grain.
export function weatheredSurfaces() {
  const n=512;
  let seed=27652;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++) {
    const k=i*4;
    data[k]=58+127*random()+41*random();
    data[k+1]=54+67*random();
    data[k+2]=68+79*random()+32*random();
    data[k+3]=255;
  }
  function stroke(x:number,z:number,dx:number,dz:number,ink:number,channel:number) {
    const length=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz)));
    for(let k=0;k<=length;k++) {
      const u=Math.floor(x+k*dx/length)&511,v=Math.floor(z+k*dz/length)&511;
      data[4*(u+v*n)+channel]=ink;
    }
  }
  for(let i=0;i<27031;i++) {
    const x=random()*n,z=random()*n;
    const dir=(random()-.5)*2.9+.34*Math.sin(x*.098+z*.0245);
    const length=2+12*random();
    stroke(x,z,Math.sin(dir)*length,Math.cos(dir)*length,53+198*random(),1);
    if(i%4===0)stroke(x,z,.24+random()*2.8,random()*2.1,56+121*random(),2);
  }
  for(let i=0;i<6;i++) {
    let x=random()*n,z=random()*n,a=random()*6.28;
    for(let j=0;j<16;j++) {
      a+=random()*.93-.465;
      const dx=Math.sin(a)*7.8,dz=Math.cos(a)*7.8;
      stroke(x,z,dx,dz,39+random()*42,0);
      x+=dx;z+=dz;
    }
  }
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
  tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.anisotropy=4;
  tex.needsUpdate=true;
  return tex;
}
