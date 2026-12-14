/* ---------- interfaz ---------- */
const cv=$('#cv'),g=cv.getContext('2d');let zoom=10;
function draw(){
  const W=ST.W,H=ST.H;zoom=Math.max(2,Math.floor(Math.min(720/W,520/H)));cv.width=W*zoom;cv.height=H*zoom;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=ST.grid[y*W+x];
    if(k<0){g.fillStyle=((x+y)&1)?'#2a323c':'#232a33';g.fillRect(x*zoom,y*zoom,zoom,zoom)}else{g.fillStyle=colHex(ST.pal[k]);g.fillRect(x*zoom,y*zoom,zoom,zoom)}}
  if($('#grid').checked&&zoom>=6){g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();for(let x=0;x<=W;x++){g.moveTo(x*zoom+.5,0);g.lineTo(x*zoom+.5,H*zoom)}for(let y=0;y<=H;y++){g.moveTo(0,y*zoom+.5);g.lineTo(W*zoom,y*zoom+.5)}g.stroke()}
  stats();palette()}
function stats(){
  const rs=rects(),used=new Set(ST.grid.filter(v=>v>=0)),px_=ST.grid.filter(v=>v>=0).length,rn=runs().reduce((a,r)=>a+r.length/3,0);
  const total=rs.length+2;const ok=total<=200;
  $('#stats').innerHTML=`<div><b>${ST.W}×${ST.H}</b> · ${px_} píxeles · ${used.size} colores</div>
  <div class="${ok?'ok':'bad'}">HUD: <b>${total}</b> widgets de 200 ${ok?'✓':'✗ (demasiados)'}</div>
  <div>Fn con script: <b>${rn}</b> franjas creadas en ejecución</div>`;
  $('#bhud').disabled=!ok}
function palette(){
  const pl=$('#pal');pl.innerHTML='';
  ST.pal.forEach((c,i)=>{const b=document.createElement('button');b.className='sw'+(i===ST.sel&&ST.tool!=='erase'?' on':'');b.style.background=colHex(c);b.title=colHex(c);b.onclick=()=>{ST.sel=i;if(ST.tool==='erase')setTool('pen');$('#colpick').value=colHex(c).toLowerCase();palette()};pl.append(b)});
  const a=document.createElement('button');a.className='sw add';a.textContent='+';a.title='Añadir color';a.onclick=()=>{ST.pal.push([255,255,255]);ST.sel=ST.pal.length-1;draw()};pl.append(a);
  $('#colpick').value=colHex(ST.pal[ST.sel]||[255,255,255]).toLowerCase()}
function setTool(t){ST.tool=t;document.querySelectorAll('.tool').forEach(b=>b.classList.toggle('on',b.dataset.t===t));palette()}
function cell(e){const r=cv.getBoundingClientRect();const x=Math.floor((e.clientX-r.left)*cv.width/r.width/zoom),y=Math.floor((e.clientY-r.top)*cv.height/r.height/zoom);return(x>=0&&y>=0&&x<ST.W&&y<ST.H)?[x,y]:null}
function paintAt(e){const c=cell(e);if(!c)return;const i=c[1]*ST.W+c[0];
  if(ST.tool==='pick'){const k=ST.grid[i];if(k>=0){ST.sel=k;setTool('pen')}return}
  if(ST.tool==='fill'){fill(c[0],c[1]);return}
  const v=ST.tool==='erase'?-1:ST.sel;if(ST.grid[i]!==v){ST.grid[i]=v;draw()}}
function fill(x,y){const W=ST.W,t=ST.grid[y*W+x],v=ST.sel;if(t===v)return;const st=[[x,y]];while(st.length){const[a,b]=st.pop();if(a<0||b<0||a>=W||b>=ST.H||ST.grid[b*W+a]!==t)continue;ST.grid[b*W+a]=v;st.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])}draw()}
let down=false;cv.addEventListener('pointerdown',e=>{down=true;cv.setPointerCapture(e.pointerId);paintAt(e)});cv.addEventListener('pointermove',e=>{if(down&&ST.tool!=='fill'&&ST.tool!=='pick')paintAt(e)});cv.addEventListener('pointerup',()=>down=false);
function regen(){if(ST.src){genFromSource();draw()}else{draw()}}
function setSize(w,h){ST.W=Math.max(2,Math.min(128,w));ST.H=Math.max(2,Math.min(128,h));$('#w').value=ST.W;$('#h').value=ST.H}
async function loadFile(f){
  if(!f||!/^image\//.test(f.type)){toast('Eso no es una imagen','err');return}
  const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no();i.src=URL.createObjectURL(f)}).catch(()=>null);
  if(!img){toast('No se pudo leer la imagen','err');return}
  ST.src=img;ST.srcName=f.name;const ratio=img.naturalHeight/img.naturalWidth;const w=+$('#w').value||32;setSize(w,Math.max(2,Math.round(w*ratio)));
  if(!$('#name').value||$('#name').dataset.auto)$('#name').value=f.name.replace(/\.[^.]+$/,'').slice(0,40),$('#name').dataset.auto='1';
  genFromSource();draw()}
$('#file').onchange=e=>loadFile(e.target.files[0]);
addEventListener('paste',e=>{const it=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));if(it)loadFile(it.getAsFile())});
['dragover','drop'].forEach(ev=>addEventListener(ev,e=>{e.preventDefault();if(ev==='drop'&&e.dataTransfer.files[0])loadFile(e.dataTransfer.files[0])}));
$('#w').oninput=()=>{const w=+$('#w').value;if(!(w>=2))return;let h=+$('#h').value;if($('#lock').checked&&ST.src)h=Math.max(2,Math.round(w*ST.src.naturalHeight/ST.src.naturalWidth));setSize(w,h);regen()};
$('#h').oninput=()=>{const h=+$('#h').value;if(!(h>=2))return;let w=+$('#w').value;if($('#lock').checked&&ST.src)w=Math.max(2,Math.round(h*ST.src.naturalWidth/ST.src.naturalHeight));setSize(w,h);regen()};
['fit','alpha','ncol'].forEach(i=>$('#'+i).oninput=()=>{$('#ncv').textContent=$('#ncol').value;$('#acv').textContent=$('#alpha').value;regen()});
$('#grid').onchange=draw;
$('#colpick').oninput=e=>{const v=e.target.value;ST.pal[ST.sel]=[parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16)];draw()};
document.querySelectorAll('.tool').forEach(b=>b.onclick=()=>setTool(b.dataset.t));
$('#blank').onclick=()=>{if(ST.grid.some(v=>v>=0)&&!confirm('Se borrará el dibujo actual. ¿Continuar?'))return;setSize(+$('#w').value||32,+$('#h').value||32);blank();draw()};
$('#fitbtn').onclick=()=>{if(!ST.src){toast('Esto solo funciona con una imagen cargada','err');return}
  let w=ST.W;const r=ST.src.naturalHeight/ST.src.naturalWidth;while(w>2){setSize(w,Math.max(2,Math.round(w*r)));genFromSource();if(rects().length+2<=200)break;w--}draw();toast(`Ajustado a ${ST.W}×${ST.H}`,'ok')};
$('#bhud').onclick=()=>run('hud');$('#bfn').onclick=()=>run('fn');$('#bhs').onclick=()=>run('hs');
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(HELP+'\n'+fnCode());toast('Código de la Fn copiado','ok')}catch(e){toast('No se pudo copiar','err')}};
$('#name').oninput=()=>{delete $('#name').dataset.auto};
window.PX={ST,rects,runs,fnCode,hudWidgets,hudWithScriptCode,genFromSource,draw,blank,setSize,buildHud,buildScript,HELP};
blank();draw();
