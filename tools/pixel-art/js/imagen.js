const $=s=>document.querySelector(s);const CTS=window.CTS;
const ST={W:32,H:32,grid:[],pal:[],src:null,srcName:'',tool:'pen',sel:0,busy:false};
const SQ='T_34_M_WS_ICON_SQUARE';
function toast(m,k){const t=$('#toast');t.textContent=m;t.className='show '+(k||'');clearTimeout(toast._t);toast._t=setTimeout(()=>t.className='',3200)}
const hex2=n=>n.toString(16).padStart(2,'0').toUpperCase();
const colHex=c=>'#'+hex2(c[0])+hex2(c[1])+hex2(c[2]);
function download(name,bytes,mime){const b=new Blob([bytes],{type:mime||'application/octet-stream'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const safeName=s=>(s||'PixelArt').trim().replace(/[\\/:*?"<>|]+/g,'_').slice(0,80)||'PixelArt';
/* ---------- PNG RGB ---------- */
async function rgbPng(c){
  const W=c.width,H=c.height,px=c.getContext('2d').getImageData(0,0,W,H).data;
  const raw=new Uint8Array((W*3+1)*H);let o=0;
  for(let y=0;y<H;y++){raw[o++]=0;for(let x=0;x<W;x++){const i=(y*W+x)*4;raw[o++]=px[i];raw[o++]=px[i+1];raw[o++]=px[i+2]}}
  const df=await CTS.deflateRaw(raw);let a=1,b=0;for(let i=0;i<raw.length;i++){a=(a+raw[i])%65521;b=(b+a)%65521}
  const ad=new Uint8Array(4);new DataView(ad.buffer).setUint32(0,((b<<16)|a)>>>0);
  const z=CTS.concat([Uint8Array.of(0x78,0x9c),df,ad]);
  const chunk=(t,d)=>{const tt=CTS.utf8(t);const l=new Uint8Array(4);new DataView(l.buffer).setUint32(0,d.length);const cr=new Uint8Array(4);new DataView(cr.buffer).setUint32(0,CTS.crc32(CTS.concat([tt,d])));return CTS.concat([l,tt,d,cr])};
  const ih=new Uint8Array(13);const dv=new DataView(ih.buffer);dv.setUint32(0,W);dv.setUint32(4,H);ih[8]=8;ih[9]=2;
  return CTS.concat([Uint8Array.of(0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a),chunk('IHDR',ih),chunk('IDAT',z),chunk('IEND',new Uint8Array(0))]);
}
function artCanvas(scale,bg){
  const c=document.createElement('canvas');c.width=ST.W*scale;c.height=ST.H*scale;const g=c.getContext('2d');
  if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)}
  for(let y=0;y<ST.H;y++)for(let x=0;x<ST.W;x++){const k=ST.grid[y*ST.W+x];if(k>=0){g.fillStyle=colHex(ST.pal[k]);g.fillRect(x*scale,y*scale,scale,scale)}}
  return c}
async function coverPng(W,H){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#1d2b4f');gr.addColorStop(1,'#0f2b3b');g.fillStyle=gr;g.fillRect(0,0,W,H);
  const s=Math.min((W-12)/ST.W,(H-12)/ST.H);const a=artCanvas(Math.max(1,Math.round(s*4)),null);
  g.imageSmoothingEnabled=false;const w=ST.W*s,h=ST.H*s;g.drawImage(a,(W-w)/2,(H-h)/2,w,h);
  return rgbPng(c)}
/* ---------- cuantización (median cut) ---------- */
function medianCut(px,n){ // px: array [r,g,b]
  let boxes=[px.slice()];
  while(boxes.length<n){
    let bi=-1,br=-1,ch=0;
    boxes.forEach((b,i)=>{if(b.length<2)return;for(let c=0;c<3;c++){let mn=255,mx=0;for(const p of b){if(p[c]<mn)mn=p[c];if(p[c]>mx)mx=p[c]}if(mx-mn>br){br=mx-mn;bi=i;ch=c}}});
    if(bi<0||br<=0)break;
    const b=boxes[bi];b.sort((p,q)=>p[ch]-q[ch]);const m=b.length>>1;boxes.splice(bi,1,b.slice(0,m),b.slice(m));
  }
  return boxes.map(b=>{let r=0,g=0,bl=0;for(const p of b){r+=p[0];g+=p[1];bl+=p[2]}const k=b.length||1;return[Math.round(r/k),Math.round(g/k),Math.round(bl/k)]});
}
function nearest(pal,r,g,b){let bi=0,bd=1e9;for(let i=0;i<pal.length;i++){const p=pal[i];const d=(p[0]-r)**2+(p[1]-g)**2+(p[2]-b)**2;if(d<bd){bd=d;bi=i}}return bi}
function genFromSource(){
  const W=ST.W,H=ST.H;const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  const s=ST.src,iw=s.naturalWidth||s.width,ih=s.naturalHeight||s.height,fit=$('#fit').value;
  if(fit==='stretch')g.drawImage(s,0,0,W,H);else{const k=fit==='contain'?Math.min(W/iw,H/ih):Math.max(W/iw,H/ih);const w=iw*k,h=ih*k;g.drawImage(s,(W-w)/2,(H-h)/2,w,h)}
  const d=g.getImageData(0,0,W,H).data;const th=+$('#alpha').value;const all=[];const idx=[];
  for(let i=0;i<W*H;i++){if(d[i*4+3]>=th){all.push([d[i*4],d[i*4+1],d[i*4+2]]);idx.push(i)}}
  const seen=new Map();all.forEach(p=>seen.set(p.join(','),p));
  const N=+$('#ncol').value;let pal=seen.size<=N?[...seen.values()]:medianCut(all,N);
  if(!pal.length)pal=[[255,255,255]];
  const grid=new Array(W*H).fill(-1);idx.forEach((pi,j)=>{const p=all[j];grid[pi]=nearest(pal,p[0],p[1],p[2])});
  ST.grid=grid;ST.pal=pal;ST.sel=Math.min(ST.sel,pal.length-1);
}
function blank(){ST.grid=new Array(ST.W*ST.H).fill(-1);ST.pal=[[255,255,255],[0,0,0],[255,0,0],[0,170,255],[255,200,0],[60,200,90]];ST.sel=1;ST.src=null;ST.srcName=''}
/* ---------- geometría: rectángulos y franjas ---------- */
function rects(){
  const W=ST.W,H=ST.H,seen=new Uint8Array(W*H),out=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x;if(seen[i]||ST.grid[i]<0)continue;const c=ST.grid[i];
    let w=1;while(x+w<W&&!seen[i+w]&&ST.grid[i+w]===c)w++;
    let h=1;ok:while(y+h<H){for(let k=0;k<w;k++){const j=(y+h)*W+x+k;if(seen[j]||ST.grid[j]!==c)break ok}h++}
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)seen[(y+yy)*W+x+xx]=1;
    out.push({x,y,w,h,c})}
  return out}
function runs(){ // por fila: [x,w,c,...]
  const W=ST.W,rows=[];
  for(let y=0;y<ST.H;y++){const r=[];let x=0;while(x<W){const c=ST.grid[y*W+x];if(c<0){x++;continue}let w=1;while(x+w<W&&ST.grid[y*W+x+w]===c)w++;r.push(x,w,c);x+=w}rows.push(r)}
  return rows}
