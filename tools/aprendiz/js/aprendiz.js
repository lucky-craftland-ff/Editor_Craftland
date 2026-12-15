const KEY='cts_estado_v1';
const $=s=>document.querySelector(s);
const FOUND=new Map();
let current=null;
function log(msg,k){const d=document.createElement('div');d.className=k||'';d.textContent=new Date().toLocaleTimeString()+'  '+msg;$('#log').append(d);$('#log').scrollTop=1e9}
function readStore(){try{const t=localStorage.getItem(KEY);return t?JSON.parse(t):{}}catch(e){return{}}}
function loadCustom(){const o=readStore();CTS.CUSTOM=o.custom||{};return CTS.CUSTOM}
function writeCustom(){
  try{const o=readStore();o.custom=CTS.CUSTOM;localStorage.setItem(KEY,JSON.stringify(o));return true}
  catch(e){log('No se pudo guardar: '+e.message,'e');return false}
}
function stateOf(n){if(CTS.CUSTOM&&CTS.CUSTOM[n])return'cus';if(CTS.BLOCKS&&CTS.BLOCKS[n])return'int';return'new'}
function status(){$('#st').innerHTML='Conectado al Taller · <b>'+Object.keys(CTS.CUSTOM||{}).length+'</b> aprendidos · '+Object.keys(CTS.BLOCKS||{}).length+' integrados';$('#ncus').textContent=Object.keys(CTS.CUSTOM||{}).length}
function walkNames(graph,out){
  const D=v=>{const o={};for(const[k,e]of v[1])o[k]=e;return o};
  (function w(v){
    if(v[0]==='o'){const d=D(v);if(d.typeName&&d.id&&d.Enabled&&d.typeName[0]==='s')out[d.typeName[1]]=(out[d.typeName[1]]||0)+1;for(const[,e]of v[1])w(e)}
    else if(v[0]==='a')v[1].forEach(w);
  })(graph);
}
const QUEUE=[];
function graphsFromTop(top){const e=top.find(([k])=>k==='graphs'||k==='graph');if(!e)return[];return e[1][0]==='a'?e[1][1]:[e[1]]}
function graphsOfBytes(name,data){
  if(/(^|\/)ProjectData_slot_\d+\.bytes$/.test(name)){
    const f1=CTS.fields(data).find(x=>x.f===1);if(!f1)return[];const gz=CTS.fields(f1.pl).find(x=>x.f===1);if(!gz)return[];
    return graphsFromTop(CTS.parseGraph(CTS.gunzip(gz.pl)));
  }
  const t=CTS.readTemplateRaw(data,null);
  if(t.graphBytes)return graphsFromTop(CTS.parseGraph(t.graphBytes));
  return[];
}
function takeGraphs(gs,label){
  let n=0;
  for(const g of gs){
    const counts={};walkNames(g,counts);
    const tmp={};const saved=CTS.CUSTOM;CTS.CUSTOM={};
    try{CTS.learnBlocks(g,tmp,label)}finally{CTS.CUSTOM=saved}
    for(const nm in counts){
      const f=FOUND.get(nm)||{name:nm,def:tmp[nm]||null,count:0,source:label};
      f.count+=counts[nm];if(!f.def&&tmp[nm])f.def=tmp[nm];FOUND.set(nm,f);n++;
    }
  }
  return n;
}
function scan(bytes,label){
  const isZip=bytes[0]===0x50&&bytes[1]===0x4B;
  if(!isZip){
    try{const n=takeGraphs(graphsOfBytes(label,bytes),label);log(label+': '+n+' referencias','o')}catch(e){log(label+': no se pudo leer ('+e.message+')','e')}
    return;
  }
  let ents;try{ents=CTS.zipRead(bytes)}catch(e){log(label+': zip inválido ('+e.message+')','e');return}
  let files=0,graphs=0;
  for(const e of ents){
    if(!e.data||!e.data.length||/\/$/.test(e.name))continue;
    if(e.data[0]===0x50&&e.data[1]===0x4B&&e.data[2]===3){QUEUE.push({label:label+' › '+e.name,bytes:e.data});log('En espera: '+label+' › '+e.name,'w');continue}
    if(/\.(png|jpe?g|json|meta|txt|md|webp)$/i.test(e.name))continue;
    try{const gs=graphsOfBytes(e.name,e.data);if(gs.length){files++;graphs+=gs.length;takeGraphs(gs,label+' › '+e.name)}}catch(err){}
  }
  log(label+': '+files+' archivo(s) con scripts, '+graphs+' gráfico(s)','o');
}
function renderQueue(){
  const q=$('#queue');q.innerHTML='';$('#nq').textContent=QUEUE.length?'('+QUEUE.length+')':'';
  if(!QUEUE.length){q.textContent='Nada en espera.';return}
  QUEUE.forEach((it,i)=>{const r=document.createElement('div');r.className='bar';const t=document.createElement('span');t.textContent=it.label;t.style.flex='1';const b=document.createElement('button');b.textContent='Leer';b.onclick=()=>{QUEUE.splice(QUEUE.indexOf(it),1);scan(it.bytes,it.label);renderQueue();render()};r.append(t,b);q.append(r)});
}
async function ingest(file){scan(new Uint8Array(await file.arrayBuffer()),file.name)}
function rows(){
  const q=$('#q').value.toLowerCase(),fl=$('#flt').value;
  return [...FOUND.values()].filter(f=>(!q||f.name.toLowerCase().includes(q))&&(fl==='all'||stateOf(f.name)===fl)).sort((a,b)=>a.name.localeCompare(b.name));
}
function render(){
  const tb=$('#tb tbody');tb.innerHTML='';
  for(const f of rows()){
    const st=stateOf(f.name),d=f.def||(CTS.CUSTOM&&CTS.CUSTOM[f.name])||(CTS.BLOCKS&&CTS.BLOCKS[f.name])||{};
    const tr=document.createElement('tr');if(current===f.name)tr.className='sel';
    const lab={new:'Nuevo',int:'Ya existe',cus:'Ya aprendido'}[st];
    tr.innerHTML='<td><input type="checkbox" data-n="'+f.name.replace(/"/g,'&quot;')+'"'+(st==='new'?' checked':'')+(st==='new'?'':' disabled')+'></td><td></td><td>'+(d.kind||'?')+'</td><td><span class="tag t-'+st+'">'+lab+'</span></td><td>'+f.count+'</td>';
    tr.children[1].textContent=f.name;
    tr.onclick=e=>{if(e.target.tagName==='INPUT')return;select(f.name)};
    tb.append(tr);
  }
  status();
}
function defOf(n){return (CTS.CUSTOM&&CTS.CUSTOM[n])||(FOUND.get(n)&&FOUND.get(n).def)||(CTS.BLOCKS&&CTS.BLOCKS[n])||null}
function select(n){current=n;const d=defOf(n);$('#cur').textContent=n+' · '+({new:'nuevo',int:'integrado',cus:'aprendido'}[stateOf(n)]);$('#code').value=d?JSON.stringify(d,null,2):'(sin definición)';$('#code').readOnly=stateOf(n)==='int';render()}
function learnNames(names){
  let k=0;CTS.CUSTOM=CTS.CUSTOM||{};
  for(const n of names){if(stateOf(n)!=='new'){log(n+': ya existe, se omite','w');continue}const d=defOf(n);if(!d){log(n+': sin definición','e');continue}CTS.CUSTOM[n]=Object.assign({},d,{src:'aprendiz'});k++;log('Aprendido '+n,'o')}
  if(k&&writeCustom())log(k+' bloque(s) guardados en el Taller','o');
  render();
}
$('#learn').onclick=()=>{const ns=[...document.querySelectorAll('#tb input:checked')].map(i=>i.dataset.n);if(!ns.length){log('Nada marcado','w');return}learnNames(ns)};
$('#selnew').onclick=()=>{document.querySelectorAll('#tb input:not(:disabled)').forEach(i=>i.checked=true)};
$('#selnone').onclick=()=>{document.querySelectorAll('#tb input').forEach(i=>i.checked=false)};
$('#q').oninput=render;$('#flt').onchange=render;$('#qall').onclick=()=>{while(QUEUE.length){const it=QUEUE.shift();scan(it.bytes,it.label)}renderQueue();render()};$('#clog').onclick=()=>$('#log').innerHTML='';
$('#apply').onclick=()=>{if(!current)return;let d;try{d=JSON.parse($('#code').value)}catch(e){log('JSON inválido: '+e.message,'e');return}
  if(stateOf(current)==='int'){log('Los integrados no se editan','w');return}
  if(stateOf(current)==='cus'){CTS.CUSTOM[current]=d;writeCustom();log('Editado '+current,'o')}else{const f=FOUND.get(current);if(f)f.def=d;log('Edición lista (aún sin aprender): '+current,'o')}render()};
$('#del').onclick=()=>{if(!current||stateOf(current)!=='cus')return;delete CTS.CUSTOM[current];writeCustom();log('Olvidado '+current,'w');render()};
$('#wipe').onclick=()=>{if(!confirm('¿Olvidar todos los bloques aprendidos?'))return;CTS.CUSTOM={};writeCustom();log('Todos olvidados','w');render()};
$('#exp').onclick=()=>{const b=new Blob([JSON.stringify(CTS.CUSTOM||{},null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='mis-bloques.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)};
$('#impb').onclick=()=>$('#imp').click();
$('#imp').onchange=async()=>{const f=$('#imp').files[0];if(!f)return;try{const o=JSON.parse(await f.text());let k=0;for(const n in o){if(stateOf(n)==='new'||stateOf(n)==='cus'){CTS.CUSTOM[n]=o[n];k++}}writeCustom();log('Importados '+k+' bloque(s)','o')}catch(e){log('JSON inválido','e')}render()};
async function handle(files){for(const f of files)await ingest(f);const nuevos=[...FOUND.keys()].filter(n=>stateOf(n)==='new');log(nuevos.length+' nuevo(s) entre '+FOUND.size+' bloque(s) distintos');if($('#auto').checked&&nuevos.length)learnNames(nuevos);renderQueue();render()}
$('#file').onchange=e=>handle([...e.target.files]);
['dragover','drop'].forEach(ev=>addEventListener(ev,e=>{e.preventDefault();$('#drop').classList.toggle('on',ev==='dragover');if(ev==='drop')handle([...e.dataTransfer.files])}));
addEventListener('storage',e=>{if(e.key===KEY){loadCustom();render();log('Cambios del Taller recibidos')}});
loadCustom();render();log('Listo. Conectado a '+KEY);
window.APR={FOUND,learnNames,ingest,handle};

function publishable(){const o=Object.assign({},CTS.REPO_LEARNED||{});for(const n in CTS.CUSTOM){const d=CTS.CUSTOM[n];if(d&&d.src==='aprendiz'){const c=Object.assign({},d);delete c.src;o[n]=c}}return o}
function pubInfo(){const p=publishable(),rep=Object.keys(CTS.REPO_LEARNED||{}).length,nuevos=Object.keys(p).length-rep;$('#pubinfo').textContent=rep+' ya publicados · '+Math.max(0,nuevos)+' pendientes de publicar'}
$('#dl').onclick=()=>{const b=new Blob([JSON.stringify(publishable(),null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='bloques-aprendidos.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
$('#pub').onclick=async()=>{
  const tok=$('#tok').value.trim();if(!tok){log('Falta el token de GitHub','w');return}
  let owner,repo;if(location.hostname.endsWith('.github.io')){owner=location.hostname.split('.')[0];repo=location.pathname.split('/').filter(Boolean)[0]}
  if(!owner||!repo){const v=prompt('Repositorio (usuario/repositorio)','');if(!v||!v.includes('/'))return;[owner,repo]=v.trim().split('/')}
  const api='https://api.github.com/repos/'+owner+'/'+repo+'/contents/data/bloques-aprendidos.json',h={Authorization:'Bearer '+tok,Accept:'application/vnd.github+json'};
  try{
    let sha;const g=await fetch(api,{headers:h});if(g.ok)sha=(await g.json()).sha;else if(g.status!==404){log('No se pudo leer el archivo ('+g.status+')','e');return}
    const body=JSON.stringify(publishable(),null,1),content=btoa(unescape(encodeURIComponent(body)));
    const r=await fetch(api,{method:'PUT',headers:h,body:JSON.stringify({message:'Actualizar bloques aprendidos',content,sha})});
    if(r.ok){log('Publicado: los usuarios lo verán cuando el sitio se actualice','o');CTS.REPO_LEARNED=JSON.parse(body);pubInfo()}else log('GitHub respondió '+r.status+': '+((await r.json().catch(()=>({}))).message||''),'e');
  }catch(e){log('No se pudo publicar: '+e.message,'e')}
};
CTS.ready&&CTS.ready.then(()=>{loadCustom();status();render();pubInfo()});
pubInfo();
