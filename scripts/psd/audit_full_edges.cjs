/** Compare every pixel in the 8x SVG render to the text-free Photoshop export.
 * Input is an audit_svg_zoom.cjs --save-svg directory. Run in a new folder
 * when checking candidates. Tiles have overscan and non-overlapping interiors.
 */
const fs = require('node:fs');
const path = require('node:path');
const { homedir } = require('node:os');
const { parseArgs } = require('node:util');
const { createHash } = require('node:crypto');
const { values, positionals } = parseArgs({
  allowPositionals:true,
  options:{
    source:{type:'string',default:'SVG放大核验'},
    out:{type:'string',default:'SVG放大核验/full'},
    workers:{type:'string',default:'1'},
    resume:{type:'boolean'},
    // While audit_svg_zoom runs in a fresh directory, a matching prior
    // catalog can provide the reference names and dimensions up front.
    catalog:{type:'string'},
    wait:{type:'boolean'},
  },
});
const bundled = path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || (fs.existsSync(bundled) ? bundled : 'playwright'));
const hash = data => createHash('sha256').update(data).digest('hex');

async function fullScan({width,height,raw,png}) {
  const scale=8, cell=40;
  const cols=Math.ceil(width/cell), rows=Math.ceil(height/cell);
  const count=rows*cols;
  const N=new Float64Array(count), rgb=new Float64Array(count), alpha=new Float64Array(count);
  const steps=new Float64Array(count), maxDelta=new Float64Array(count);
  const doc=new DOMParser().parseFromString(raw,'image/svg+xml');
  const svg=doc.documentElement;
  if (svg.localName!=='svg'||svg.querySelector('image,text,foreignObject,feImage,script')) throw Error('Unexpected SVG');
  // Keep the exact original definitions for every crop. Only the root
  // viewport changes. Reuse the immutable SVG body instead of serializing
  // every stop and mask once for each adjacent tile.
  const bodyBlob = new Blob([raw.slice(raw.indexOf('>')+1)]);
  function viewportBlob() {
    const start = new XMLSerializer().serializeToString(svg.cloneNode(false)).replace(/(?:\/>|><\/svg>)$/, '>');
    return new Blob([start,bodyBlob],{ type:'image/svg+xml' });
  }
  const ref=new Image();
  ref.src='data:image/png;base64,'+png;
  await ref.decode();
  if (ref.naturalWidth!==width||ref.naturalHeight!==height) throw Error('Reference size mismatch');
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  let tileCount=0, changed=0;
  // Track discontinuities tied to the old source pixel grid. Do not count
  // unbroken horizontal/vertical rules as steps.
  function seam(lum,i,stride,orthogonal) {
    const d=Math.abs(lum[i]-lum[i-stride]);
    if (d<15) return 0;
    const l=i-orthogonal*11, r=i+orthogonal*11;
    const a=Math.abs(lum[l]-lum[l-stride]), b=Math.abs(lum[r]-lum[r-stride]);
    return a<d*.35 && b<d*.35 ? Math.min(d,90) : 0;
  }
  for (let y=0;y<height;y+=240) for (let x=0;x<width;x+=560) {
    const w=Math.min(560,width-x), h=Math.min(240,height-y);
    const left=Math.max(x-6,0), top=Math.max(y-6,0);
    const W=(Math.min(x+w+6,width)-left)*scale,H=(Math.min(y+h+6,height)-top)*scale;
    canvas.width=W; canvas.height=H;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(ref,-left*scale,-top*scale,width*scale,height*scale);
    const a=ctx.getImageData(0,0,W,H).data;
    ctx.clearRect(0,0,W,H);
    svg.setAttribute('width',W);svg.setAttribute('height',H);
    svg.setAttribute('viewBox',[left,top,W/scale,H/scale].join(' '));
    const url=URL.createObjectURL(viewportBlob());
    try {
      const img=new Image();img.src=url;await img.decode();ctx.drawImage(img,0,0);
    } finally { URL.revokeObjectURL(url); }
    const b=ctx.getImageData(0,0,W,H).data, lum=new Uint8Array(W*H);
    for(let i=0,j=0;i<b.length;i+=4,j++)lum[j]=16+((b[i]+b[i+1]*2+b[i+2]-64)*b[i+3]/1020);
    const ox=(x-left)*scale, oy=(y-top)*scale;
    for(let sy=oy;sy<oy+h*scale;sy++){
      const row=(((sy/scale+top)/cell)|0)*cols;
      for(let sx=ox,j=sy*W+sx;sx<ox+w*scale;sx++,j++){
        const k=row+(((sx/scale+left)/cell)|0),i=j*4;
        N[k]++;
        const aa=a[i+3], ab=b[i+3];
        if(!aa&&!ab)continue;
        const dr=Math.abs((a[i]-8)*aa-(b[i]-8)*ab);
        const dg=Math.abs((a[i+1]-15)*aa-(b[i+1]-15)*ab);
        const db=Math.abs((a[i+2]-25)*aa-(b[i+2]-25)*ab);
        const d=(dr+dg+db)/765, da=Math.abs(aa-ab);
        rgb[k]+=d; alpha[k]+=da;
        maxDelta[k]=Math.max(maxDelta[k],d,da);
        if (d>4 || da>4) changed++;
        if(!(sx&7)&&sx>0&&sy>=11&&sy+11<H) steps[k]+=seam(lum,j,1,W);
        if(!(sy&7)&&sy>0&&sx>=11&&sx+11<W) steps[k]+=seam(lum,j,W,1);
      }
    }
    tileCount++;
  }
  canvas.width=canvas.height=1;
  const sum=series=>series.reduce((a,b)=>a+b,0);
  const pixels=sum(N), round=x=>+x.toFixed(5);
  if(pixels!==width*height*scale*scale) throw Error('Incomplete scan');
  const cells=Array.from(N,(n,i)=>[round(rgb[i]/n),round(alpha[i]/n),round(steps[i]/n),round(maxDelta[i])]);
  return {width,height,cell,cols,rows,tileCount,pixels,changed,darkMae:round(sum(rgb)/pixels),
    alphaMae:round(sum(alpha)/pixels),gridSteps:round(sum(steps)/pixels),cells};
}

async function run(){
  const dir=values.source, out=values.out;
  const report=JSON.parse(fs.readFileSync(values.catalog||path.join(dir,'report.json')));
  const tasks=report.results.filter(e=>!positionals.length||positionals.includes(e.id));
  const workers=Number(values.workers);
  if(!tasks.length || !(workers>=1&&workers<=3)) throw Error('Invalid selection or concurrency');
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  const summary=[];
  try{
    await Promise.all(Array.from({length:workers},async(_,index)=>{
      const context=await browser.newContext({offline:true});
      let page=await context.newPage();
      for(let i=index;i<tasks.length;i+=workers){
        const {id,reference,size:[width,height]}=tasks[i];
        if(values.wait){
          const expires=Date.now()+300000;
          while(!fs.existsSync(path.join(dir,id,'index.html'))){
            if(Date.now()>expires)throw Error('Timed out waiting for '+id);
            await new Promise(resolve=>setTimeout(resolve,500));
          }
        }
        const raw=fs.readFileSync(path.join(dir,id,id+'.svg'),'utf8');
        const png=fs.readFileSync(path.resolve(__dirname,'../../Photoshop无字切图',reference)).toString('base64');
        const digest=hash(raw+png), file=path.join(out,id+'.json');
        let data=values.resume&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
        if(!data||data.digest!==digest){
          for (let attempt=0;attempt<2;attempt++){
            try{
              data={id,digest,...await page.evaluate(fullScan,{width,height,raw,png})};
              break;
            }catch(error){
              if(attempt) throw error;
              await page.close().catch(()=>{});page=await context.newPage();
            }
          }
          fs.writeFileSync(file,JSON.stringify(data));
        }
        const {cells,...stats}=data;
        summary.push(stats);
        console.log(summary.length+'/'+tasks.length,id,data.darkMae,data.gridSteps);
        if((i-index)% (workers*16)===workers*15){await page.close();page=await context.newPage();}
      }
      await context.close();
    }));
  }finally{await browser.close();}
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary.sort((a,b)=>a.id.localeCompare(b.id)),null,2));
}
run().catch(e=>{console.error(e);process.exitCode=1});
