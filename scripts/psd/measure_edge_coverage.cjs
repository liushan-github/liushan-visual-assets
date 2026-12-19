/** Locate high contrast and low opacity discrepancies in previously exported vectors.
 * A per-cell four-channel residual map is used during fitting only.
 */
const {playwright, photoshop}=require('./audit_svg_zoom.cjs');
const fs=require('node:fs'),path=require('node:path');
async function sample({raw,reference,width,height}){
  const scale=2;
  const el=document.createElement('canvas');
  el.width=width*scale;el.height=height*scale;
  const ctx=el.getContext('2d',{willReadFrequently:true});
  const url=URL.createObjectURL(new Blob([raw.replace(/width="[\d.]+" height="[\d.]+"/,
      'width="'+el.width+'" height="'+el.height+'"')],{type:'image/svg+xml'}));
  async function data(url){
    const im=new Image();im.src=url;await im.decode();
    ctx.clearRect(0,0,el.width,el.height);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(im,0,0,el.width,el.height);
    return ctx.getImageData(0,0,el.width,el.height).data;
  }
  try{
    const a=await data('data:image/png;base64,'+reference),b=await data(url);
    el.width=width;el.height=height;
    const img=ctx.createImageData(width,height);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const j=4*(y*width+x);
      let peak=0;
      for(const dy of [0,1])for(const dx of [0,1]){
        const i=((y*2+dy)*width*2+x*2+dx)*4;
        for(let c=0;c<3;c++){
          const d=a[i+c]*a[i+3]/255-b[i+c]*b[i+3]/255;
          peak=Math.max(peak,Math.abs(d),Math.abs(d-a[i+3]+b[i+3]));
        }
        peak=Math.max(peak,Math.abs(a[i+3]-b[i+3]));
      }
      img.data[j]=Math.round(peak);img.data[j+3]=255;
    }
    ctx.putImageData(img,0,0);
    return el.toDataURL().split(',')[1];
  }finally{URL.revokeObjectURL(url)}
}
async function run(){
 const [dir,out,items]=process.argv.slice(2);
 const ids=new Set(Object.keys(JSON.parse(fs.readFileSync(items))));
 fs.mkdirSync(out,{recursive:true});
 const browser=await playwright().chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
 try{
  const page=await browser.newPage({offline:true});
  const meta=JSON.parse(fs.readFileSync(path.join(dir,'report.json')));
  for(const {id,reference,size:[width,height]} of meta.results)if(ids.has(id)){
    const raw=fs.readFileSync(path.join(dir,id,id+'.svg'),'utf8');
    const png=fs.readFileSync(path.join(photoshop,reference)).toString('base64');
    const outMap=await page.evaluate(sample,{raw,reference:png,width,height});
    fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(outMap,'base64'));
    ids.delete(id);console.log(id);
  }
  if(ids.size)throw Error('Missing reference artwork');
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
