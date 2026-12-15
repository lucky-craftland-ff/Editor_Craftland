try{const r=parseInt(localStorage.getItem('cts_rows'),10);if(r>0&&window.CTS&&CTS.LAYOUT)CTS.LAYOUT.rows=r}catch(e){}
(function(G){
const CTS=G.CTS;const {fields,ld,vi,concat,unutf8,gzip,gunzip,parseGraph,serGraph,zipRead,zipWrite}=CTS;
const D=v=>{const o={};for(const[k,e]of v[1])o[k]=e;return o};
const gget=(g,k)=>{const r=g[1].find(x=>x[0]===k);return r&&r[1]};
const TYPE_NAMES={11:'global',14:'player',15:'team'};
function md5(u8){
  const K=new Uint32Array(64),S=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];
  for(let i=0;i<64;i++)K[i]=Math.floor(Math.abs(Math.sin(i+1))*4294967296)>>>0;
  const n=u8.length,pl=((n+8)>>6)+1,buf=new Uint8Array(pl*64);buf.set(u8);buf[n]=0x80;
  const dv=new DataView(buf.buffer);dv.setUint32(pl*64-8,(n<<3)>>>0,true);dv.setUint32(pl*64-4,Math.floor(n/536870912)>>>0,true);
  let a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;const M=new Uint32Array(16);
  for(let o=0;o<pl*64;o+=64){
    for(let i=0;i<16;i++)M[i]=dv.getUint32(o+i*4,true);
    let A=a0,B=b0,C=c0,Dd=d0;
    for(let i=0;i<64;i++){let F,g;
      if(i<16){F=(B&C)|(~B&Dd);g=i}else if(i<32){F=(Dd&B)|(~Dd&C);g=(5*i+1)&15}else if(i<48){F=B^C^Dd;g=(3*i+5)&15}else{F=C^(B|~Dd);g=(7*i)&15}
      F=(F+A+K[i]+M[g])>>>0;A=Dd;Dd=C;C=B;const s=S[(i>>4)*4+(i&3)];B=(B+((F<<s)|(F>>>(32-s))))>>>0}
    a0=(a0+A)>>>0;b0=(b0+B)>>>0;c0=(c0+C)>>>0;d0=(d0+Dd)>>>0}
  const out=new Uint8Array(16),ov=new DataView(out.buffer);ov.setUint32(0,a0,true);ov.setUint32(4,b0,true);ov.setUint32(8,c0,true);ov.setUint32(12,d0,true);return out;
}
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
function normalizeCmp(){return G.CTSApp&&G.CTSApp.normalizeForCompare}
function hasByteEnc(g){return JSON.stringify(g,(k,x)=>typeof x==='bigint'?String(x):x).includes('"x10"')}
function keepIdsOf(g){
  const keep={fns:{},gvars:{}};
  const gd=gget(g,'graphVarDefines');if(gd)for(const v of gd[1]){const d=D(v);if(d.varName&&d.id)keep.gvars[d.varName[1]]=d.id[1]}
  const ct=gget(g,'contents');if(ct)for(const n of ct[1]){const d=D(n);if(/^DefFunc/.test(d.typeName&&d.typeName[1]||'')&&d.values){const v0=D(d.values[1][0]);if(v0.value&&v0.value[0]==='o'){const f=D(v0.value);if(f.funcName&&f.id)keep.fns[f.funcName[1]]=f.id[1]}}}
  return keep;
}
function widgetIdMap(roots){const m={};const w=n=>{m[n.path.join('/')]=n.id;n.kids.forEach(w)};roots.forEach(w);return m}
function widgetPathMap(roots){const m={};const w=n=>{m[n.id]=n.path.join('/');n.kids.forEach(w)};roots.forEach(w);return m}
const Map_={};
Map_.md5=md5;
Map_.open=async function(bytes,fileName){
  const ents=zipRead(bytes);
  const pdE=ents.find(e=>/(^|\/)ProjectData_slot_\d+\.bytes$/.test(e.name));
  if(!pdE)throw new Error('No encuentro ProjectData_slot_N.bytes: no parece un mapa de Craftland');
  const m=/^(.*)ProjectData_slot_(\d+)\.bytes$/.exec(pdE.name);const prefix=m[1],slot=m[2];
  const find=n=>ents.find(e=>e.name===prefix+n.replace('#',slot));
  const metaE=find('ProjectData_slot_#.meta'),uldE=find('UserLevelData_#.bytes');
  const M={fileName:fileName||'mapa.zip',ents,prefix,slot,pd:pdE.data,meta:metaE&&metaE.data,uld:uldE&&uldE.data,drafts:{},applied:{},cache:{},dirtyGraphs:new Set(),dirtyHuds:new Set()};
  M.pdF=fields(M.pd);
  const f1=M.pdF.find(x=>x.f===1);M.f1inner=fields(f1.pl);
  const gz=M.f1inner.find(x=>x.f===1).pl;M.gzOrig=gz;
  M.top=parseGraph(gunzip(gz));
  M.graphs=M.top.find(([k])=>k==='graphs')[1][1];
  M.gid=g=>gget(g,'id')[1];
  M.byId={};M.graphs.forEach(g=>M.byId[M.gid(g)]=g);
  M.bind=[];
  if(M.meta){for(const x of fields(M.meta).filter(x=>x.f===87)){for(const s of fields(x.pl)){if(s.f!==2)continue;const q={};fields(s.pl).forEach(y=>q[y.f]=y);if(q[2]&&q[3])M.bind.push({type:Number(q[1]?q[1].pl:0),name:unutf8(q[2].pl),gid:unutf8(q[3].pl)})}}}
  M.mapName='';if(M.meta){const f2=fields(M.meta).find(x=>x.f===2);if(f2&&f2.w===2)M.mapName=unutf8(f2.pl)}
  M.entNames={};
  try{const f2=fields(M.uld).find(x=>x.f===2);for(const e of fields(f2.pl).filter(x=>x.f===3)){const q=fields(e.pl);const id=q.find(x=>x.f===1);if(!id)continue;let nm='';for(const c of q.filter(x=>x.f===4)){const s=fields(c.pl).find(x=>x.f===7&&x.w===2);if(s){nm=unutf8(s.pl);break}}M.entNames[unutf8(id.pl)]=nm}}catch(e){}
  M.huds=[];
  const f4=M.pdF.find(x=>x.f===4);
  if(f4)for(const t of fields(f4.pl)){
    const dec=CTS.decodeTree(ld(12,t.pl));const meta=dec.meta;CTS.layout(dec.roots);
    const text=CTS.widgetsToText(dec.roots,meta);
    M.huds.push({hudId:meta.hudId,name:meta.treeName,meta,roots:dec.roots,orig:t.raw,text,baseText:text,errors:[]});
  }
  M.hudByNum=id=>M.huds.find(h=>h.hudId===id);
  return M;
};
Map_.list=function(M){
  const out=[];const seen=new Set();
  const labelCount={};
  const isCl=id=>{const g=M.byId[id];if(!g)return false;const d=g[1].find(([k])=>k==='declare');return !!d&&Number(d[1][1])===CTS.CLIENT_DECLARE};
  const push=(rec)=>{rec.client=isCl(rec.gid);if(rec.client)rec.label=(rec.label||'')+' · Cliente';const k=rec.kind;labelCount[k]=(labelCount[k]||0)+1;rec.n=labelCount[k];out.push(rec);seen.add(rec.gid)};
  for(const b of M.bind){
    if(!M.byId[b.gid]||seen.has(b.gid))continue;
    let mm;
    if((mm=/^HudID-(\d+)$/.exec(b.name))){const h=M.hudByNum(+mm[1]);push({gid:b.gid,kind:'hud',hudId:+mm[1],label:'HUD «'+(h?h.name:'?')+'» (id '+mm[1]+')'});}
    else if(b.name==='forType'&&TYPE_NAMES[b.type]){const k=TYPE_NAMES[b.type];push({gid:b.gid,kind:k,type:b.type,label:{global:'Script Global',team:'Script del Equipo',player:'Script del Jugador'}[k]});}
    else if(/^\d{8,}$/.test(b.name)){const nm=M.entNames[b.name];push({gid:b.gid,kind:'object',label:'Objeto «'+(nm||b.name)+'»'});}
    else push({gid:b.gid,kind:'type',type:b.type,label:'Tipo '+b.type+' ('+b.name+')'});
  }
  for(const g of M.graphs){const id=M.gid(g);if(!seen.has(id))push({gid:id,kind:'other',label:'Script sin enlace ('+id.slice(0,11)+'…)'})}
  for(const r of out){if(['global','team','player'].includes(r.kind)&&labelCount[r.kind]>1)r.label+=' ('+r.n+' de '+labelCount[r.kind]+')'}
  return out;
};
function hudRoots(M,rec){const h=rec.kind==='hud'?M.hudByNum(rec.hudId):null;return h?h.roots:null}
Map_.code=function(M,gid){
  if(M.cache[gid])return M.cache[gid];
  const g=M.byId[gid];const rec=Map_.list(M).find(r=>r.gid===gid)||{kind:'other'};
  const roots=hudRoots(M,rec);
  const h=rec.kind==='hud'?M.hudByNum(rec.hudId):null;
  const origRoots=h?CTS.decodeTree(ld(12,fields(h.orig)[0].pl)).roots:null;if(origRoots)CTS.layout(origRoots);
  const widgetPath=origRoots?widgetPathMap(origRoots):undefined;
  const enc=hasByteEnc(g)?'byte':'l';
  let dec;try{dec=CTS.decompileGraph(g,{widgetPath})}catch(e){dec={text:'# No se pudo descompilar este script: '+e.message+'\n',unknown:[],failed:true}}
  const rcmp=(roots,r)=>r;
  let level='bad',msg='';
  if(!dec.failed){
    const pr=CTS.parseProgram(dec.text);
    if(pr.errors.length){msg='El código descompilado tiene errores de sintaxis';}
    else{const cp=CTS.compileProgram(pr.items,{enc,graphId:gid,widgets:origRoots?widgetIdMap(origRoots):null,keep:keepIdsOf(g)});
      if(cp.errors.length)msg=cp.errors[0].msg;
      else{const A=G.CTSApp;const f=A&&A.fidelity?A.fidelityWith(g,cp):{level:'tags',msg:''};level=f.level;msg=f.msg}}
  }
  const r={text:dec.text,unknown:dec.unknown||[],level,msg,enc,failed:!!dec.failed};M.cache[gid]=r;return r;
};
Map_.current=function(M,gid){return M.drafts[gid]!==undefined?M.drafts[gid]:(M.applied[gid]!==undefined?M.applied[gid]:Map_.code(M,gid).text)};
Map_.compile=function(M,gid,text){
  const g=M.byId[gid];const rec=Map_.list(M).find(r=>r.gid===gid)||{kind:'other'};
  const h=rec.kind==='hud'?M.hudByNum(rec.hudId):null;
  const pr=CTS.parseProgram(text);
  const cp=CTS.compileProgram(pr.items,{enc:Map_.code(M,gid).enc,graphId:gid,widgets:h&&h.roots?widgetIdMap(h.roots):null,keep:keepIdsOf(g)});
  return{errors:[...pr.errors,...cp.errors,...(rec.client?clientBanErrors(text,cp.contents):[])],warnings:cp.warnings,cp};
};
Map_.apply=function(M,gid,text){
  const r=Map_.compile(M,gid,text);if(r.errors.length)return r;
  const g=M.byId[gid];
  const set=(k,v)=>{const e=g[1].find(x=>x[0]===k);if(e)e[1]=v;else g[1].push([k,v])};
  set('contents',['a',r.cp.contents]);set('graphVarDefines',['a',r.cp.gdefs]);
  set('lastEditTime',['s',String(Math.floor(Date.now()/1000))]);
  M.applied[gid]=text;delete M.drafts[gid];M.dirtyGraphs.add(gid);return r;
};
Map_.addClient=function(M,gid){
  const base=M.bind.find(b=>b.gid===gid);if(!base||!M.byId[gid])return null;
  const prefix=gid.replace(/[0-9a-fA-F-]{36}$/,'')||'GR_';const cgid=prefix+CTS.uuid();
  const cg=['o',[['id',['s',cgid]],['declare',['i',CTS.CLIENT_DECLARE]],['lastEditTime',['s',String(Math.floor(Date.now()/1000))]],['graphVarDefines',['a',[]]],['contents',['a',[]]],['canvas',['o',[['positionX',['f',-1200]],['positionY',['f',-300]],['scale',['f',0.2]]]]]]];
  M.graphs.push(cg);M.byId[cgid]=cg;M.bind.push({type:base.type,name:base.name,gid:cgid,added:true,after:gid});
  M.cache[cgid]={text:'',unknown:[],level:'exact',msg:'',enc:Map_.code(M,gid).enc,failed:false};
  M.dirtyGraphs.add(cgid);M.bindDirty=true;return cgid;
};
Map_.newGraph=function(M,declare){
  const gid='GR_'+CTS.uuid();
  const g=['o',[['id',['s',gid]],['declare',['i',declare]],['lastEditTime',['s',String(Math.floor(Date.now()/1000))]],['graphVarDefines',['a',[]]],['contents',['a',[]]],['canvas',['o',[['positionX',['f',-1200]],['positionY',['f',-300]],['scale',['f',0.2]]]]]]];
  M.graphs.push(g);M.byId[gid]=g;return gid;
};
Map_.addScript=function(M,kind,hudId){
  const spec=kind==='hud'?{type:22,name:'HudID-'+hudId}:{type:{global:11,team:15,player:14}[kind],name:'forType'};
  if(!spec.type||(kind==='hud'&&!M.hudByNum(hudId)))return null;
  const gid=Map_.newGraph(M,0);
  M.bind.push({type:spec.type,name:spec.name,gid,added:true});
  M.cache[gid]={text:'',unknown:[],level:'exact',msg:'',enc:M.graphs.length>1&&hasByteEnc(M.graphs[0])?'byte':'l',failed:false};
  M.dirtyGraphs.add(gid);M.bindDirty=true;return gid;
};
Map_.addHud=function(M,name){
  const id=Math.max(0,...M.huds.map(h=>h.hudId))+1;
  const text='hud name="HUD" id='+id+' size=1048x590 treename="'+String(name||'Nuevo HUD').replace(/"/g,'')+'"\ncontainer Box pos=0,0 size=100,100\n';
  const pw=CTS.parseWidgets(text);CTS.layout(pw.roots);
  const h={hudId:id,name:pw.meta.treeName,meta:Object.assign({},pw.meta,{nextId:1}),roots:pw.roots,orig:null,text,baseText:'',errors:[],pw,dirty:true,added:true};
  M.huds.push(h);M.dirtyHuds.add(id);return h;
};
Map_.pending=function(M){return Object.keys(M.drafts).filter(gid=>M.drafts[gid]!==(M.applied[gid]!==undefined?M.applied[gid]:Map_.code(M,gid).text))};
Map_.setHudText=function(M,hudId,text){
  const h=M.hudByNum(hudId);h.text=text;
  const pw=CTS.parseWidgets(text);const errs=pw.errors||[];h.errors=errs;
  if(pw.roots&&pw.roots.length&&!errs.some(e=>e.level==='error')){CTS.layout(pw.roots);h.roots=pw.roots;h.pw=pw;if(pw.meta&&pw.meta.treeName)h.name=pw.meta.treeName}
  h.dirty=h.text!==h.baseText;if(h.dirty)M.dirtyHuds.add(hudId);else M.dirtyHuds.delete(hudId);
  return errs;
};
Map_.renameHud=function(M,hudId,name){
  const h=M.hudByNum(hudId),n=String(name||'').replace(/["\n]/g,'').trim();if(!h||!n)return false;
  const first=h.text.split('\n')[0];const nf=first.replace(/\s+treename="[^"]*"/,'')+' treename="'+n+'"';
  Map_.setHudText(M,hudId,nf+h.text.slice(first.length));h.name=n;return true;
};
Map_.applyAll=function(M){
  const bad=[];for(const gid of Map_.pending(M)){const r=Map_.apply(M,gid,M.drafts[gid]);if(r.errors.length)bad.push({gid,errors:r.errors})}
  return bad;
};
Map_.save=async function(M,targetSlot){
  targetSlot=Number(targetSlot==null?M.slot:targetSlot);
  if(!Number.isInteger(targetSlot)||targetSlot<1||targetSlot>99)throw new Error('La ranura debe ser un número entero entre 1 y 99');
  const bad=Map_.applyAll(M);if(bad.length)throw Object.assign(new Error('Hay scripts con errores'),{bad});
  for(const h of M.huds){if(h.errors&&h.errors.some(e=>e.level==='error'))throw new Error('El HUD «'+h.name+'» tiene errores en la interfaz')}
  let f1raw=M.pdF.find(x=>x.f===1).raw;
  if(M.dirtyGraphs.size){
    const gzNew=await gzip(serGraph(M.top));
    const inner=concat(M.f1inner.map(x=>x.f===1?ld(1,gzNew):x.raw));f1raw=ld(1,inner);
  }
  let f4raw=null;
  if(M.dirtyHuds.size){
    const trees=M.huds.map(h=>{
      if(!M.dirtyHuds.has(h.hudId))return h.orig;
      const meta=Object.assign({},h.meta,h.pw&&h.pw.meta?h.pw.meta:{});meta.hudId=h.hudId;meta.nextId=h.meta.nextId;
      const enc=CTS.encodeTree(h.roots,meta);
      const tree=fields(fields(enc.bytes)[0].pl)[0].pl;return ld(1,tree);
    });
    f4raw=ld(4,concat(trees));
  }
  const pd=concat([...M.pdF.map(x=>x.f===1?f1raw:(x.f===4&&f4raw)?f4raw:x.raw),...(f4raw&&!M.pdF.some(x=>x.f===4)?[f4raw]:[])]);
  let meta=M.meta;
  if(meta&&M.bindDirty){
    const added=M.bind.filter(b=>b.added);let done=false;
    meta=concat(fields(meta).map(x=>{
      if(x.f!==87||done)return x.raw;
      const subs=fields(x.pl);if(!subs.some(s=>s.f===2))return x.raw;done=true;
      const ents=added.map(b=>ld(2,concat([...(b.type?[vi(1,b.type)]:[]),ld(2,CTS.utf8(b.name)),ld(3,CTS.utf8(b.gid))])));
      return ld(87,concat([...subs.map(q=>q.raw),...ents]));
    }));
  }
  if(meta){
    const pieces=fields(meta).map(x=>x.f===15?vi(15,pd.length):x.f===20?ld(20,md5(pd)):x.raw);meta=concat(pieces);
  }
  const outEnts=M.ents.map(e=>{
    let name=e.name.replace(/(_slot_)\d+/,'$1'+targetSlot)
      .replace(/((?:UserLevelData_C|UserLevelData|SceneReview)_)\d+(?=\.bytes$)/,'$1'+targetSlot);
    let data=e.data;
    if(e.name===M.prefix+'ProjectData_slot_'+M.slot+'.bytes')data=pd;
    if(meta&&e.name===M.prefix+'ProjectData_slot_'+M.slot+'.meta')data=meta;
    if(/\.json$/i.test(name)){
      try{const t=new TextDecoder().decode(data).replace(/("MJNLFOEDNDI"\s*:\s*)\d+/,'$1'+targetSlot);data=new TextEncoder().encode(t)}catch(_){ }
    }
    return{name,data,dir:e.dir};
  });
  return zipWrite(outEnts,true);
};
G.CTS.Map=Map_;
})(typeof window!=='undefined'?window:globalThis);


(function(G){
const CTS=G.CTS;const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(k==='class')e.className=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}for(const x of c.flat())e.append(x&&x.nodeType?x:document.createTextNode(x??''));return e};
const STORE='cts_estado_v1';
const SCRIPT_SIZE=[264,172],HUD_SIZE=[172,100];
const STARTERS={
 'fn-ret':`# Fn con retorno: devuelve un valor (tipo después de ->)\nfn MiFuncion(a: Int, b: Int) -> Int:\n    var resultado: Int = a + b\n    return resultado\n`,
 'fn-sin':`# Fn sin retorno: ejecuta instrucciones\nfn MiProceso(texto: String):\n    PrintString(texto)\n    wait(500)\n`,
 'ev-awake':`# Secuencia que empieza con el evento "Al iniciar"\non awake:\n    wait_frame()\n    PrintString("Hola desde el script")\n`,
 'ev-press':`# Secuencia que empieza con "Al pulsar un botón del HUD"\n# (en un HUD puedes escribir la ruta del widget: on press("Box/Boton", jugador))\non press(0, jugador):\n    PrintString("¡Botón pulsado!")\n`,
 'ev-custom':`# Secuencia que empieza con un evento personalizado\non custom("pon-aquí-el-uid-del-evento", a, b):\n    PrintString("Evento recibido")\n`,
 'bloque':`# Secuencia que empieza con cualquier bloque del catálogo\n# (usa «start Nombre(args):» seguido de las instrucciones)\nstart OnUpdate():\n    pass\n`,
};
const DEFAULT_HUD_WIDGETS=`hud name="MI HUD" id=2 size=1048x590
container Box pos=0,0 size=100,100
    image Fondo pos=0,0 size=340,550 color=#1E1E2E sprite=T_34_M_WS_ICON_SQUARE
    label Titulo pos=0,240 size=300,40 text="Hola Craftland" font=26 align=center color=#FFFFFF
    button Boton pos=0,0 size=200,60 color=#FFFFFF01
        label Texto pos=0,0 size=200,60 text="Tócame" font=22 align=center color=#FFFFFF
`;
const PANEL_WIDGETS="hud name=\"Panel Hacker\" id=28 size=1048x590\ncontainer Box pos=0,0 size=100,100\n    container Slot1 pos=0,0 size=10,10\n        image Arriba pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Abajo pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Izq pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Der pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Linea pos=0,0 size=100,2 color=#FF2A2ACC sprite=T_34_M_WS_ICON_SQUARE\n    container Slot2 pos=0,0 size=10,10\n        image Arriba pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Abajo pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Izq pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Der pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Linea pos=0,0 size=100,2 color=#FF2A2ACC sprite=T_34_M_WS_ICON_SQUARE\n    container Slot3 pos=0,0 size=10,10\n        image Arriba pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Abajo pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Izq pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Der pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Linea pos=0,0 size=100,2 color=#FF2A2ACC sprite=T_34_M_WS_ICON_SQUARE\n    container Slot4 pos=0,0 size=10,10\n        image Arriba pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Abajo pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Izq pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Der pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Linea pos=0,0 size=100,2 color=#FF2A2ACC sprite=T_34_M_WS_ICON_SQUARE\n    container Slot5 pos=0,0 size=10,10\n        image Arriba pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Abajo pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Izq pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Der pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Linea pos=0,0 size=100,2 color=#FF2A2ACC sprite=T_34_M_WS_ICON_SQUARE\n    container Slot6 pos=0,0 size=10,10\n        image Arriba pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Abajo pos=0,0 size=100,3 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Izq pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Der pos=0,0 size=3,100 color=#FF2A2AFF sprite=T_34_M_WS_ICON_SQUARE\n        image Linea pos=0,0 size=100,2 color=#FF2A2ACC sprite=T_34_M_WS_ICON_SQUARE\n    container Controles pos=0,0 size=10,10\n        button BtnIniciar pos=400,-260 size=200,50 color=#F1C40FFF\n            label T pos=0,0 size=200,50 text=\"INICIAR\" font=20 align=center color=#000000\n        button BtnSigno pos=400,-160 size=200,40 color=#2B3566FF\n            label T pos=0,0 size=200,40 text=\"Sentido de la línea\" font=15 align=center color=#FFFFFF\n        label SignoVal pos=250,-160 size=60,30 text=\"1\" font=18 align=center color=#FFFF00\n        label Debug pos=-120,-275 size=760,50 text=\"\" font=13 align=left color=#FFFF00\n";
const PANEL_CLIENT="# ===== PANEL HACKER (Script Cliente) =====\n# NOTA: WorldToScreenPoint devuelve directamente coordenadas del HUD (origen en el centro, y hacia arriba;\n# el HUD mide 750 de alto y 750 x ancho/alto de pantalla de ancho). No hace falta convertir.\n# Se inicia con el botón INICIAR (igual que tu versión: el dueño llega como parámetro «Dueño»).\n# Botón «Sentido de la línea»: cambia el signo del ángulo (1 / -1).\n# Línea de depuración (amarillo, abajo): valores crudos. Quita el texto de Debug al terminar.\n\nfn `Widget por Ruta`(Hud: any, Yo: any, Ruta: String) -> HudWidget:\n    return GetWidgetFromCustomHudByString(Yo, Hud, Ruta)\n\nfn `Poner Imagen`(Hud: any, Yo: any, Ruta: String, X: Int, Y: Int, Ancho: Int, Alto: Int):\n    var W: any = `Widget por Ruta`(Hud, Yo, Ruta)\n    set(W, \"HudImageWidget\", \"HudWidget.AnchorPosition\", vec3(X, Y, 0))\n    set(W, \"HudImageWidget\", \"HudWidget.Size\", vec2(Ancho, Alto))\n\nfn `Mostrar Slot`(Hud: any, Yo: any, Slot: Int, Visible: Bool):\n    var W: any = `Widget por Ruta`(Hud, Yo, \"Box/Slot\" + ToString(Slot))\n    set(W, \"HudEmptyWidget\", \"HudWidget.ActiveSelf\", Visible)\n\nfn `Poner Texto`(Hud: any, Yo: any, Ruta: String, Texto: String):\n    set(`Widget por Ruta`(Hud, Yo, Ruta), \"HudLabelWidget\", \"HudLabelWidget.Text\", Texto)\n\nfn `Leer Entero`(Hud: any, Yo: any, Ruta: String, Defecto: Int) -> Int:\n    var Ok: Bool, V: Int = String2Int(get(`Widget por Ruta`(Hud, Yo, Ruta), \"HudLabelWidget\", \"HudLabelWidget.Text\"))\n    var R: Int = Defecto\n    if Ok:\n        R = V\n    return R\n\nfn `Script del Clien`(Dueño: any):\n    # ---------- CONFIGURACIÓN ----------\n    var MAX_SLOTS: Int = 6\n    var ALTURA_ENEMIGO: Float = 1.8\n    var FIJO_X: Int = 0\n    var FIJO_Y: Int = 350\n    var GROSOR: Int = 3\n    var DEBUG: Bool = true\n    # -----------------------------------\n    var Hud: any = ThisEntity()\n    var Yo: any = Dueño\n    var Prueba: Float = Atan2(1, 0)\n    var Factor: Float = 1.0\n    if Abs(Prueba) < 3.2:\n        Factor = 57.2958\n    var YPrimero: Bool = Abs(Prueba) > 0.01\n    while true:\n        var Res: Vector2 = GetRenderResolution()\n        var ResX: Float = Vector2GetX(Res)\n        var ResY: Float = Vector2GetY(Res)\n        var Signo: Int = `Leer Entero`(Hud, Yo, \"Box/Controles/SignoVal\", 1)\n        var MiEquipo: any = get(Yo, \"Player\", \"Player.HostTeamEntity\")\n        var Lista: List = AllPlayers()\n        var Usados: Int = 0\n        for Indice in range(0, ArrayLength(Lista), 1):\n            var Enemigo: any = ArrayElementByIndex(Lista, Indice)\n            var SuEquipo: any = get(Enemigo, \"Player\", \"Player.HostTeamEntity\")\n            if Enemigo != Yo and SuEquipo != MiEquipo and Usados < MAX_SLOTS:\n                var Pies: Vector3 = get(Enemigo, \"Player\", \"Player.DirectPositionVec3\")\n                var Cabeza: Vector3 = VectorAdd(Pies, vec3(0, ALTURA_ENEMIGO, 0))\n                var OkPies: Bool, PosPies: Vector2 = WorldToScreenPoint(Pies)\n                var OkCab: Bool, PosCab: Vector2 = WorldToScreenPoint(Cabeza)\n                if OkPies and OkCab:\n                    Usados += 1\n                    var PX: Int = Round(Vector2GetX(PosPies))\n                    var PY: Int = Round(Vector2GetY(PosPies))\n                    var CX: Int = Round(Vector2GetX(PosCab))\n                    var CY: Int = Round(Vector2GetY(PosCab))\n                    var Alto: Int = CY - PY\n                    if Alto < 0:\n                        Alto = 0 - Alto\n                    var Ancho: Int = Alto / 2\n                    var MedioX: Int = (PX + CX) / 2\n                    var MedioY: Int = (PY + CY) / 2\n                    var Techo: Int = MedioY + (Alto / 2)\n                    if CY > PY:\n                        Techo = CY\n                    else:\n                        Techo = PY\n                    var Piso: Int = MedioY - (Alto / 2)\n                    var Base: String = \"Box/Slot\" + ToString(Usados) + \"/\"\n                    `Mostrar Slot`(Hud, Yo, Usados, true)\n                    `Poner Imagen`(Hud, Yo, Base + \"Arriba\", MedioX, Techo, Ancho, GROSOR)\n                    `Poner Imagen`(Hud, Yo, Base + \"Abajo\", MedioX, Piso, Ancho, GROSOR)\n                    `Poner Imagen`(Hud, Yo, Base + \"Izq\", MedioX - (Ancho / 2), MedioY, GROSOR, Alto)\n                    `Poner Imagen`(Hud, Yo, Base + \"Der\", MedioX + (Ancho / 2), MedioY, GROSOR, Alto)\n                    # Línea: una punta fija en (FIJO_X, FIJO_Y), la otra en el techo de la caja\n                    var DX: Int = MedioX - FIJO_X\n                    var DY: Int = Techo - FIJO_Y\n                    var Largo: Float = Sqrt((DX * DX) + (DY * DY))\n                    var Ang: Float = 0.0\n                    if YPrimero:\n                        Ang = Atan2(DY, DX)\n                    else:\n                        Ang = Atan2(DX, DY)\n                    var Grados: Float = Ang * Factor * Signo\n                    var L: any = `Widget por Ruta`(Hud, Yo, Base + \"Linea\")\n                    set(L, \"HudImageWidget\", \"HudWidget.AnchorPosition\", vec3((FIJO_X + MedioX) / 2, (FIJO_Y + Techo) / 2, 0))\n                    set(L, \"HudImageWidget\", \"HudWidget.Size\", vec2(Largo, 2))\n                    set(L, \"HudImageWidget\", \"HudWidget.Angle\", Grados)\n                    if DEBUG and Usados == 1:\n                        `Poner Texto`(Hud, Yo, \"Box/Controles/Debug\", \"Res \" + ToString(Round(ResX)) + \"x\" + ToString(Round(ResY)) + \" pies \" + ToString(Round(Vector2GetX(PosPies))) + \",\" + ToString(Round(Vector2GetY(PosPies))) + \" cab \" + ToString(Round(Vector2GetX(PosCab))) + \",\" + ToString(Round(Vector2GetY(PosCab))) + \" HUD \" + ToString(MedioX) + \",\" + ToString(MedioY) + \" atan \" + ToString(Round(Prueba * 100.0)))\n        for K in range(Usados + 1, MAX_SLOTS + 1, 1):\n            `Mostrar Slot`(Hud, Yo, K, false)\n        wait_frame()\n\non press(\"Box/Controles/BtnIniciar\", jugador):\n    var H0: any = ThisEntity()\n    set(`Widget por Ruta`(H0, jugador, \"Box/Controles/BtnIniciar\"), \"HudButtonWidget\", \"HudWidget.ActiveSelf\", false)\n    `Script del Clien`(jugador)\n\n\non press(\"Box/Controles/BtnSigno\", jugador):\n    var H2: any = ThisEntity()\n    var S2: Int = 0 - `Leer Entero`(H2, jugador, \"Box/Controles/SignoVal\", 1)\n    `Poner Texto`(H2, jugador, \"Box/Controles/SignoVal\", ToString(S2))\n";
const DEFAULT_HUD_CODE=`# Script del HUD. Los widgets se nombran por su ruta.\non press("Box/Boton", jugador):\n    set(W("Box/Titulo"), "HudLabelWidget", "HudLabelWidget.Text", "¡Funciona!")\n\nfn W(ruta: String) -> any:\n    return GetWidgetFromCustomHudByString(GetEntityOwner(ThisEntity()), ThisEntity(), ruta)\n`;
let S={tab:'script',script:{name:'Mi plantilla',desc:'',code:STARTERS['fn-ret'],cover:null,coverMode:'cover',mode:'code'},hud:{name:'Mi HUD',widgets:DEFAULT_HUD_WIDGETS,code:DEFAULT_HUD_CODE,cover:null,coverMode:'cover',mode:'code',sub:'ui',meta:{}},custom:{},enc:{script:'byte',hud:'l'}};
const HIST_MAX=10;
const hid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const HDB={
  db:null,
  open(){return this.db||(this.db=new Promise((ok,no)=>{try{const r=indexedDB.open('cte_hud_hist',1);r.onupgradeneeded=()=>r.result.createObjectStore('h',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}}))},
  async tx(mode,fn){const d=await this.open();return new Promise((ok,no)=>{const t=d.transaction('h',mode),st=t.objectStore('h');const q=fn(st);t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)})},
  async list(){try{const a=await this.tx('readonly',st=>st.getAll());return (a||[]).sort((x,y)=>y.t-x.t)}catch(e){return[]}},
  async put(r){try{await this.tx('readwrite',st=>st.put(r));const a=await this.list();for(const x of a.slice(HIST_MAX))await this.del(x.id)}catch(e){}},
  async del(id){try{await this.tx('readwrite',st=>st.delete(id))}catch(e){}},
  async clear(){try{await this.tx('readwrite',st=>st.clear())}catch(e){}}
};
function snapHud(){
  const h=S.hud;if(!h._hid)h._hid=hid();
  const vacio=h.widgets===DEFAULT_HUD_WIDGETS&&h.code===DEFAULT_HUD_CODE&&!(h.clientCode||'').trim();
  if(vacio)return null;
  try{return {id:h._hid,t:Date.now(),name:h.name||'HUD',hud:structuredClone(h),enc:S.enc.hud,useSafe:!!S.useSafe}}catch(e){return null}
}
function archiveHud(){const r=snapHud();if(r)HDB.put(r)}
function save(){try{const o=JSON.parse(JSON.stringify(S,(k,v)=>v instanceof Uint8Array?{__u8:Array.from(v)}:v));localStorage.setItem(STORE,JSON.stringify(o))}catch(e){}}
function load(){try{const t=localStorage.getItem(STORE);if(!t)return;const o=JSON.parse(t,(k,v)=>v&&v.__u8?Uint8Array.from(v.__u8):v);S=Object.assign(S,o);S.script=Object.assign({mode:'code',coverMode:'cover'},o.script);S.hud=Object.assign({mode:'code',coverMode:'cover',sub:'ui'},o.hud)}catch(e){}CTS.CUSTOM=S.custom||{}}
function toast(msg,kind){const t=el('div',{class:'toast '+(kind||'')},msg);$('#toasts').append(t);setTimeout(()=>t.classList.add('out'),3200);setTimeout(()=>t.remove(),3800)}
function download(name,bytes,mime){const b=new Blob([bytes],{type:mime||'application/octet-stream'});const a=el('a',{href:URL.createObjectURL(b),download:name});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const safeName=s=>(s||'plantilla').trim().replace(/[\\/:*?"<>|]+/g,'_').slice(0,80)||'plantilla';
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
async function fileToPng(file,W,H,mode){
  const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('No se pudo leer la imagen'));i.src=URL.createObjectURL(file)});
  return drawPng(img,img.naturalWidth,img.naturalHeight,W,H,mode);
}
async function drawPng(img,iw,ih,W,H,mode){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#10151a';g.fillRect(0,0,W,H);
  let s=mode==='contain'?Math.min(W/iw,H/ih):Math.max(W/iw,H/ih);if(mode==='stretch'){g.drawImage(img,0,0,W,H)}else{const w=iw*s,h=ih*s;g.drawImage(img,(W-w)/2,(H-h)/2,w,h)}
  return rgbPng(c);
}
async function defaultCover(name,W,H,hud){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,hud?'#1d2b4f':'#2b1f4a');gr.addColorStop(1,hud?'#0f6b6b':'#a1365f');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,255,255,.10)';for(let i=0;i<6;i++)g.fillRect(8+i*30,H-26-(i%3)*10,22,8+(i%3)*10);
  g.fillStyle='#fff';g.font='bold '+Math.round(H/9)+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  let t=name||'Plantilla';while(g.measureText(t).width>W-16&&t.length>3)t=t.slice(0,-2);g.fillText(t,W/2,H/2);
  return rgbPng(c);
}
function bytesToUrl(u8){return URL.createObjectURL(new Blob([u8],{type:'image/png'}))}
function compileScript(code,opts){const pr=CTS.parseProgram(code);const cp=CTS.compileProgram(pr.items,opts);return{errors:[...pr.errors,...cp.errors],warnings:cp.warnings,cp}}
function widgetIdMap(roots){const m={};(function w(n){m[n.path.join('/')]=n.id;n.kids.forEach(w)})(roots[0]);for(let i=1;i<roots.length;i++)(function w(n){m[n.path.join('/')]=n.id;n.kids.forEach(w)})(roots[i]);return m}
function clientBanErrors(text,contents){
  const out=[];const bad=new Set(CTS.CLIENT_BANNED||[]);const hits=new Set();
  (function w(x){if(x[0]==='o'){for(const[k,e]of x[1]){if(k==='typeName'&&e[0]==='s'&&bad.has(e[1]))hits.add(e[1]);w(e)}}else if(x[0]==='a')x[1].forEach(w)})(['a',contents]);
  const ls=String(text).split('\n');
  if(hits.has('ForEach')){const ln=ls.findIndex(l=>/^\s*foreach\b/.test(l))+1||1;out.push({line:ln,level:'error',msg:'«Bucle de cada elemento» (foreach) no existe en el Script Cliente; usa while o for.'})}
  if(hits.has('GetEntityOwner')){const ln=ls.findIndex(l=>/GetEntityOwner/.test(l))+1||1;out.push({line:ln,level:'error',msg:'«Obtener propietario» (GetEntityOwner) no funciona en el Script Cliente; recibe al dueño como parámetro de la Fn (p. ej. Dueño) desde un botón.'})}
  return out;
}
function hudCodeEff(){return S.hud.code||''}
function checkHud(){
  const pw=CTS.parseWidgets(S.hud.widgets);const out={errors:[...pw.errors.filter(e=>e.level==='error')],warnings:pw.errors.filter(e=>e.level==='warning'),pw,cp:null,ui:true};
  let ids=null;if(pw.roots&&pw.roots.length&&!out.errors.length){CTS.layout(pw.roots);ids=widgetIdMap(pw.roots)}
  const r=compileScript(hudCodeEff(),{enc:S.enc.hud,widgets:ids,graphId:'GR_'+CTS.uuid()});
  out.cp=r.cp;out.codeErrors=r.errors;out.codeWarnings=r.warnings;out.ids=ids;
  out.clientErrors=[];out.clientWarnings=[];
  if((S.hud.clientCode||'').trim()){if(/^\s*(on |fn |var |set\(|[A-Za-z`])/m.test((S.hud.code||'').replace(/^\s*#.*$/mg,''))&&!/^fn `Script del Bloqu`/m.test(S.hud.code||''))out.codeWarnings.push({line:1,level:'warn',msg:'Con un HUD creado desde «Script Cliente», el Script del Bloque queda inutilizable: pasa esa lógica al Script Cliente.'});const em=e=>!/plantilla est[aá] vac/i.test(e.msg||'');out.codeErrors=out.codeErrors.filter(em);out.codeWarnings=out.codeWarnings.filter(em);const rc=compileScript(S.hud.clientCode,{enc:S.enc.hud,widgets:ids,graphId:'GR_'+CTS.uuid()});
    out.clientErrors=[...rc.errors,...clientBanErrors(S.hud.clientCode,rc.cp.contents)];out.clientWarnings=rc.warnings;out.ccp=rc.cp}
  return out;
}
async function buildScript(){
  const r=compileScript(S.script.code,{enc:S.enc.script});
  if(r.errors.length)return{errors:r.errors};
  const cover=S.script.cover||await defaultCover(S.script.name,SCRIPT_SIZE[0],SCRIPT_SIZE[1],false);
  const gid='BT_'+CTS.uuid(),guid=CTS.uuid();
  const graph=['o',[['id',['s',gid]],['declare',['i',0]],['lastEditTime',['s','']],['graphVarDefines',['a',r.cp.gdefs||[]]],['contents',['a',r.cp.contents]]]];
  const top=[['version',['i',1]],['graph',graph],['name',['s','']],['description',['s','']]];
  const td=await CTS.buildTemplateData({kind:'script',guid,name:S.script.name,desc:S.script.desc,cover,graphTop:top,nblocks:CTS.countTypeNames(graph)});
  const zip=await CTS.zipTemplate('script',guid,td,cover);return{zip,errors:[],warnings:r.warnings,guid};
}
async function buildHud(){
  const c=checkHud();if(S.hud.noScript){if(c.errors.length)return{errors:c.errors};const meta0=Object.assign({},c.pw.meta,{name:S.hud.name||c.pw.meta.name});meta0.nextId=S.hud.meta&&S.hud.meta.nextId;const enc0=CTS.encodeTree(c.pw.roots,meta0);const cover0=S.hud.cover||await defaultCover(S.hud.name,HUD_SIZE[0],HUD_SIZE[1],true);const guid0=CTS.uuid();
    const td0=await CTS.buildTemplateData({kind:'hud',noScript:true,guid:guid0,name:S.hud.name,cover:cover0,treeBytes:enc0.bytes,nwidgets:enc0.flat.length});return{zip:await CTS.zipTemplate('hud',guid0,td0,cover0),errors:[],warnings:c.warnings,guid:guid0}}
  if(c.errors.length||c.codeErrors.length||c.clientErrors.length)return{errors:[...c.errors,...c.codeErrors.map(e=>({...e,where:'script'})),...c.clientErrors.map(e=>({...e,where:'client'}))]};
  const meta=Object.assign({},c.pw.meta,{name:S.hud.name||c.pw.meta.name});meta.nextId=S.hud.meta&&S.hud.meta.nextId;
  const enc=CTS.encodeTree(c.pw.roots,meta);
  const gid='GR_'+CTS.uuid();
  const r2=compileScript(hudCodeEff(),{enc:S.enc.hud,widgets:c.ids,graphId:gid});
  const graph=['o',[['id',['s',gid]],['declare',['i',0]],['lastEditTime',['s',String(Math.floor(Date.now()/1000))]],['graphVarDefines',['a',r2.cp.gdefs]],['contents',['a',r2.cp.contents]],['canvas',['o',[['positionX',['f',-1200]],['positionY',['f',-300]],['scale',['f',0.2]]]]]]];
  let graphs=[graph],graphIds=[gid],rcw=[],gidMain=gid;
  if((S.hud.clientCode||'').trim()){
    const cgid='GR_'+CTS.uuid();const rc=compileScript(S.hud.clientCode,{enc:S.enc.hud,widgets:c.ids,graphId:cgid});
    const cg=['o',[['id',['s',cgid]],['declare',['i',CTS.CLIENT_DECLARE]],['lastEditTime',['s',String(Math.floor(Date.now()/1000))]],['graphVarDefines',['a',rc.cp.gdefs]],['contents',['a',rc.cp.contents]],['canvas',['o',[['positionX',['f',-1200]],['positionY',['f',-300]],['scale',['f',0.2]]]]]]];
    graphs=[cg,graph];graphIds=[cgid,gid];rcw=rc.warnings;
    if(!r2.cp.contents.length){graphs=[cg];graphIds=[cgid];gidMain=cgid}}
  const top=[['version',['i',1]],['graphs',['a',graphs]]];
  const cover=S.hud.cover||await defaultCover(S.hud.name,HUD_SIZE[0],HUD_SIZE[1],true);
  const guid=CTS.uuid();
  const td=await CTS.buildTemplateData({kind:'hud',guid,name:S.hud.name,cover,graphTop:top,treeBytes:enc.bytes,hudId:meta.hudId||2,nxt:enc.nxt,nwidgets:enc.flat.length,graphId:gidMain,graphIds});
  const zip=await CTS.zipTemplate('hud',guid,td,cover);return{zip,errors:[],warnings:[...c.warnings,...r2.warnings,...c.clientWarnings,...rcw],guid};
}
function learnBlocks(graph){
  const added=[];const D=v=>{const o={};for(const[k,e]of v[1])o[k]=e;return o};
  (function w(v){
    if(v[0]==='o'){const d=D(v);if(d.typeName&&d.id&&d.Enabled&&d.typeName[0]==='s'){const tn=d.typeName[1];if(!CTS.blockDef(tn)){
        const vals=d.values?d.values[1]:[];const params=vals.map((a,i)=>{const ad=D(a);const vt=ad.valueType?ad.valueType[1]:'any';if(!ad.value)return{n:'p'+(i+1),vt,k:'empty',alts:[vt]};const x=ad.value;
          const k=x[0]==='o'?(D(x).typeName?'node':D(x).varName?'outvar':'node'):x[0]==='s'?'rawstr':x[0]==='b'?'rawbool':x[0]==='x7'?'vec3':x[0]==='x10'?'raw1':'rawint';return{n:'p'+(i+1),vt,k,alts:[vt]}});
        const nb=d.bodies?d.bodies[1].length:-1;CTS.CUSTOM=CTS.CUSTOM||{};CTS.CUSTOM[tn]={kind:nb===-1?'expr':'action',ret:'any',bodies:nb,hasValues:!!d.values,params,variadic:false,top:false,n:1,cat:'Aprendidos',desc:'Aprendido al importar una plantilla.'};added.push(tn)}}
      for(const[k,e]of v[1])w(e)}else if(v[0]==='a')v[1].forEach(w);
  })(graph);
  if(added.length){S.custom=CTS.CUSTOM;save()}return added;
}
function normalizeForCompare(v,map,strip){
  const ID=/^(FC|GR|BT)_[0-9a-f-]{36}$/;
  const go=x=>{
    if(x[0]==='s'){if(ID.test(x[1])){if(!map.has(x[1]))map.set(x[1],'#'+map.size);return['s',map.get(x[1])]}return x}
    if(x[0]==='o')return['o',x[1].filter(([k])=>k!=='positionX'&&k!=='positionY'&&k!=='isVarNameModified').map(([k,e])=>[k,(strip&&(k==='valueType'||k==='varName'))?['s','*']:go(e)])];
    if(x[0]==='a')return['a',x[1].map(go)];if(x[0]==='l')return['l',String(x[1])];return x};
  return go(v);
}
function fidelity(graph,code,enc,graphId){
  const pr=CTS.parseProgram(code);if(pr.errors.length)return{level:'bad',msg:'El código descompilado tiene errores de sintaxis'};
  const cp=CTS.compileProgram(pr.items,{enc,graphId});if(cp.errors.length)return{level:'bad',msg:cp.errors[0].msg};
  const orig=graph[1].find(([k])=>k==='contents')[1][1];
  const cmp=(strip)=>{const m1=new Map(),m2=new Map();const a=orig.map(n=>JSON.stringify(normalizeForCompare(n,m1,strip),(k,x)=>typeof x==='bigint'?String(x):x));const b=cp.contents.map(n=>JSON.stringify(normalizeForCompare(n,m2,strip),(k,x)=>typeof x==='bigint'?String(x):x));return a.length===b.length&&a.every((x,i)=>x===b[i])};
  if(cmp(false))return{level:'exact',msg:'Importación exacta: al exportar se obtiene el mismo contenido.'};
  if(cmp(true))return{level:'tags',msg:'Importación fiel en lógica; solo pueden cambiar etiquetas de tipo o nombres repetidos.'};
  return{level:'bad',msg:'Esta plantilla usa construcciones que no se reconstruyen idénticas. Puedes editarla, pero usa «Modo seguro» si necesitas el original intacto.'};
}
function fidelityWith(graph,cp){
  const orig=graph[1].find(([k])=>k==='contents')[1][1];
  const cmp=(strip)=>{const m1=new Map(),m2=new Map();const a=orig.map(n=>JSON.stringify(normalizeForCompare(n,m1,strip),(k,x)=>typeof x==='bigint'?String(x):x));const b=cp.contents.map(n=>JSON.stringify(normalizeForCompare(n,m2,strip),(k,x)=>typeof x==='bigint'?String(x):x));return a.length===b.length&&a.every((x,i)=>x===b[i])};
  if(cmp(false))return{level:'exact',msg:'exacto'};if(cmp(true))return{level:'tags',msg:'fiel'};return{level:'bad',msg:'no idéntico'};
}
async function importZip(file){
  const bytes=new Uint8Array(await file.arrayBuffer());let ts;
  try{ts=(bytes[0]===0x50&&bytes[1]===0x4B)?CTS.readTemplates(bytes):[CTS.readTemplateRaw(bytes,null)]}catch(e){toast('No se pudo leer el archivo: '+e.message,'err');return}
  if(!ts.length){toast('El .zip no contiene plantillas (TemplateData.bytes)','err');return}
  let t=ts[0];
  if(ts.length>1){t=await pickTemplate(ts)||null;if(!t)return}
  if(t.kind==='object'){toast('«'+(t.name||'plantilla')+'» es una plantilla de OBJETOS (bloques/mapa), no un HUD ni un script: el Taller no la edita','err');return}
  loadTemplate(t);
}
function pickTemplate(ts){
  return new Promise(res=>{
    const dlg=el('div',{class:'modal'},el('div',{class:'dlg'},el('h3',{},'Elige una plantilla ('+ts.length+')'),
      el('div',{class:'pick'},ts.map(t=>el('button',{class:'row',onclick:()=>{dlg.remove();res(t)}},el('span',{class:'pill '+t.kind},t.kind==='hud'?'HUD':t.kind==='object'?'Objetos':'Script'),el('b',{},t.name||'(sin nombre)'),el('small',{},t.guid.slice(0,8))))),
      el('div',{class:'btns'},el('button',{class:'ghost',onclick:()=>{dlg.remove();res(null)}},'Cancelar'))));
    document.body.append(dlg);
  });
}
function loadHudSinScript(t){
  const decoded=CTS.decodeTree(t.f12);decoded.meta.name=t.name;CTS.layout(decoded.roots);
  S.hud=Object.assign(S.hud,{_hid:hid(),name:t.name,widgets:CTS.widgetsToText(decoded.roots,decoded.meta),code:'# (sin script de HUD)\n',clientCode:'',cover:t.cover,meta:{nextId:decoded.meta.nextId},safe:null,noScript:true});S.useSafe=false;S.enc.hud=S.enc.hud||'l';S.tab='hud';
  save();if(G.CTSRender)G.CTSRender();toast('HUD sin script importado: se exportará también sin script (puedes cambiarlo con la casilla «HUD sin script»)','ok');
}
function loadTemplate(t){
  if(t.kind==='hud')archiveHud();
  if(t.kind==='hud'&&!t.graphBytes)return loadHudSinScript(t);
  const top=CTS.parseGraph(t.graphBytes);
  const gk=top.find(([k])=>k==='graphs'||k==='graph')[1];const glist=gk[0]==='a'?gk[1]:[gk];
  const declOf=g=>{const d=g[1].find(([k])=>k==='declare');return d?Number(d[1][1]):0};
  const cgraph=glist.find(g=>declOf(g)===CTS.CLIENT_DECLARE);const graph=glist.find(g=>declOf(g)!==CTS.CLIENT_DECLARE)||glist[0];const soloCliente=t.kind==='hud'&&!!cgraph&&cgraph===graph;
  const added=learnBlocks(graph);
  const hasByte=JSON.stringify(graph,(k,x)=>typeof x==='bigint'?String(x):x).includes('"x10"');
  const enc=hasByte?'byte':'l';
  let widgetPath=null,decoded=null;
  if(t.kind==='hud'&&t.f12){decoded=CTS.decodeTree(t.f12);decoded.meta.name=t.name;CTS.layout(decoded.roots);widgetPath={};const walk=n=>{widgetPath[n.id]=n.path.join('/');n.kids.forEach(walk)};decoded.roots.forEach(walk)}
  const dec=CTS.decompileGraph(graph,{widgetPath});
  const gid=graph[1].find(([k])=>k==='id')[1][1];
  let fid=fidelity(graph,dec.text,enc,gid);
  let cdec=null;
  if(cgraph&&t.kind==='hud'&&cgraph!==graph){added.push(...learnBlocks(cgraph));cdec=CTS.decompileGraph(cgraph,{widgetPath});
    const cf=fidelity(cgraph,cdec.text,enc,cgraph[1].find(([k])=>k==='id')[1][1]);if(cf.level!=='exact'&&cf.level!=='tags'&&(fid.level==='exact'||fid.level==='tags'))fid=cf;
    if(cdec.unknown)dec.unknown=[...dec.unknown,...cdec.unknown]}
  const coverBytes=t.cover;
  if(t.kind==='hud'){
    S.hud=Object.assign(S.hud,{_hid:hid(),name:t.name,widgets:CTS.widgetsToText(decoded.roots,decoded.meta),code:soloCliente?'# (sin script de HUD)\n':dec.text,clientCode:soloCliente?dec.text:(cdec?cdec.text:''),soloCliente,cover:coverBytes,meta:{nextId:decoded.meta.nextId},noScript:false,useSafe:fid.level==='bad',safe:{graphTop:top,f12:t.f12,f4:t.f4,fid:fid.level}});S.enc.hud=enc;S.tab='hud';
  }else{
    S.script=Object.assign(S.script,{name:t.name,desc:t.desc,code:dec.text,cover:coverBytes,safe:{graphTop:top,fid:fid.level}});S.enc.script=enc;S.tab='script';
  }
  save();if(G.CTSRender)G.CTSRender();
  const msgs=[fid.msg];if(added.length)msgs.push('Bloques nuevos aprendidos: '+added.join(', '));if(dec.unknown.length)msgs.push('Bloques desconocidos: '+dec.unknown.join(', '));
  if(t.kind==='hud'&&fid.level==='bad')msgs.push('Se activó el «Modo seguro» para conservar el script original; se desactiva solo si editas el script');toast(msgs.join(' · '),fid.level==='bad'?'warn':'ok');
}
function extractTemplate(t){
  if(t.kind==='object')throw new Error('es una plantilla de objetos');
  const out={kind:t.kind,name:t.name||'',widgets:'',code:'',clientCode:''};let widgetPath=null;
  if(t.f12){const d=CTS.decodeTree(t.f12);d.meta.name=t.name;CTS.layout(d.roots);widgetPath={};const walk=n=>{widgetPath[n.id]=n.path.join('/');n.kids.forEach(walk)};d.roots.forEach(walk);out.widgets=CTS.widgetsToText(d.roots,d.meta)}
  if(t.graphBytes){
    const top=CTS.parseGraph(t.graphBytes);const gk=top.find(([k])=>k==='graphs'||k==='graph')[1];const glist=gk[0]==='a'?gk[1]:[gk];
    const declOf=g=>{const d=g[1].find(([k])=>k==='declare');return d?Number(d[1][1]):0};
    for(const g of glist){learnBlocks(g);const dec=CTS.decompileGraph(g,{widgetPath});if(declOf(g)===CTS.CLIENT_DECLARE)out.clientCode+=dec.text;else out.code+=dec.text}
  }
  return out;
}
async function templatesFromBytes(bytes){return(bytes[0]===0x50&&bytes[1]===0x4B)?CTS.readTemplates(bytes):[CTS.readTemplateRaw(bytes,null)]}
function pickSaved(host,kinds,onPick){
  const T={hud:'HUDs',script:'Scripts'};let cur=kinds[0];
  const box=el('div',{class:'ps-box'});const list=el('div',{class:'ps-list'});
  const back=el('div',{class:'ps-back',style:'position:absolute;inset:0;z-index:2147483000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center'},box);
  back.addEventListener('pointerdown',e=>{if(e.target===back)back.remove()});
  box.style.cssText='background:#1c1c26;color:#eee;width:min(92%,34em);max-height:86%;display:flex;flex-direction:column;border-radius:.5em;padding:1em;font-size:16px';
  list.style.cssText='overflow:auto;flex:1;min-height:6em;display:grid;grid-template-columns:repeat(auto-fill,minmax(9em,1fr));gap:.6em;margin:.6em 0';
  const done=async(bytes)=>{try{let ts=await templatesFromBytes(bytes);ts=ts.filter(x=>x.kind!=='object');if(!ts.length){toast('No hay HUD ni script en ese archivo','err');return}let t=ts[0];if(ts.length>1){t=await pickTemplate(ts);if(!t)return}back.remove();onPick(extractTemplate(t))}catch(e){toast('No se pudo leer: '+e.message,'err')}};
  const show=async()=>{
    list.innerHTML='';list.append(el('div',{style:'opacity:.7;grid-column:1/-1'},'Cargando…'));
    let items=[],fail=false;try{items=window.CTS_LIBRARY_API?await CTS_LIBRARY_API.list(cur):[]}catch(e){fail=true}
    list.innerHTML='';if(!items.length)list.append(el('div',{style:'opacity:.8;grid-column:1/-1'},fail?'No se pudo conectar con la biblioteca. ':'No hay plantillas guardadas aquí.',fail?el('button',{style:'margin-left:.5em',onclick:show},'Reintentar'):null));
    items.forEach(it=>list.append(el('div',{style:'display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;background:#2a2a38;border:1px solid #444;border-radius:.4em;color:#eee;padding:.4em;text-align:center;cursor:pointer;min-width:0;height:auto',onclick:async()=>{try{await done(await CTS_LIBRARY_API.bytes(cur,it.item))}catch(e){toast('No se pudo cargar: '+e.message,'err')}}},it.cover?el('img',{src:it.cover,style:'width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:.3em;display:block;margin-bottom:.3em'}):el('div',{style:'height:4em;opacity:.5'},'Sin portada'),el('div',{style:'display:block;width:100%;font-size:.85em;line-height:1.25;word-break:break-word;overflow-wrap:anywhere;writing-mode:horizontal-tb;white-space:normal'},it.name))));
  };
  const tabs=el('div',{style:'display:flex;gap:.4em'},kinds.map(k=>el('button',{style:'flex:1;padding:.5em;border:0;border-radius:.3em;background:'+(k===cur?'#f5b400':'#333')+';color:'+(k===cur?'#111':'#eee'),onclick:e=>{cur=k;[...tabs.children].forEach((b,i)=>{b.style.background=kinds[i]===cur?'#f5b400':'#333';b.style.color=kinds[i]===cur?'#111':'#eee'});show()}},T[k])));
  box.append(el('h3',{style:'margin:0 0 .5em'},'Plantillas guardadas'),...(kinds.length>1?[tabs]:[]),list,el('button',{style:'padding:.6em;border:0;border-radius:.3em;background:#444;color:#eee',onclick:()=>back.remove()},'Cerrar'));
  host.append(back);show();
}

G.CTSApp={HDB,hid,archiveHud,pickSaved,extractTemplate,S:()=>S,save,load,el,$,$$,toast,download,safeName,fileToPng,defaultCover,bytesToUrl,STARTERS,SCRIPT_SIZE,HUD_SIZE,compileScript,checkHud,buildScript,buildHud,importZip,fidelity,fidelityWith,set:(s)=>{S=s},DEFAULT_HUD_WIDGETS,DEFAULT_HUD_CODE,PANEL_WIDGETS,PANEL_CLIENT};
})(window);

(function(G){
const A=G.CTSApp,CTS=G.CTS,{el,$,$$,toast,download,safeName,save}=A;
let busy=false;
const TYPES=['Int','Float','String','Bool','List','Vector3','Vector2','any'];
function codeEditor(get,set,onChange,errs,opts){
  opts=opts||{};
  const ta=el('textarea',{class:'code',spellcheck:'false',autocapitalize:'off',autocomplete:'off',wrap:'off'});ta.value=get();if(opts.readonly)ta.readOnly=true;
  const hl=el('pre',{class:'hl notr','aria-hidden':'true'});const badge=el('div',{class:'mcount',style:'display:none'});
  const tw=el('div',{class:'tawrap'},hl,ta,badge);
  const gut=el('div',{class:'gutter'});
  let sels=null,hist=[],internal=false;
  const upd=()=>{const n=ta.value.split('\n').length;const bad=new Map((errs&&errs()||[]).map(e=>[e.line,e.level]));const fr=document.createDocumentFragment();for(let i=1;i<=n;i++){const d=document.createElement('div');if(bad.get(i))d.className=bad.get(i);d.textContent=i;fr.append(d)}gut.textContent='';gut.append(fr);gut.scrollTop=ta.scrollTop};
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const sync=()=>{hl.style.transform='translate('+(-ta.scrollLeft)+'px,'+(-ta.scrollTop)+'px)'};
  function paint(){
    if(!sels){hl.textContent='';badge.style.display='none';return}
    const v=ta.value;let h='',p=0;
    for(const [s,e] of sels){h+=esc(v.slice(p,s))+(s===e?'<i class="cur"></i>':'<mark>'+esc(v.slice(s,e))+'</mark>');p=e}
    hl.innerHTML=h+esc(v.slice(p))+'\n';sync();
    badge.textContent=sels.length+' selecciones · Esc para salir';badge.style.display='';
  }
  function clearM(){if(sels){sels=null;paint()}}
  function setSel(ns){sels=ns;const f=ns[0];ta.setSelectionRange(f[0],f[1]);paint()}
  function fire(){internal=true;ta.dispatchEvent(new Event('input',{bubbles:true}));internal=false}
  function commit(text,ns){hist.push({v:ta.value,s:sels&&sels.map(x=>x.slice())});if(hist.length>200)hist.shift();ta.value=text;sels=ns;const f=ns[0];ta.setSelectionRange(f[0],f[1]);fire();paint()}
  function multiEdit(fn){
    const v=ta.value;let out='',p=0;const ns=[];
    sels.forEach((sl,i)=>{const r=fn(sl,i,v,p);out+=v.slice(p,r.s)+r.t;ns.push([out.length,out.length]);p=r.e});
    commit(out+v.slice(p),ns);
  }
  const isW=c=>/[\w$@`]/.test(c||'');
  function wordAt(v,pos){let a=pos,b=pos;while(a>0&&isW(v[a-1]))a--;while(b<v.length&&isW(v[b]))b++;return a<b?[a,b]:null}
  function findAll(v,q,whole){const out=[];let i=0;while((i=v.indexOf(q,i))>=0){const j=i+q.length;if(!whole||(!isW(v[i-1])&&!isW(v[j])))out.push([i,j]);i=j}return out}
  function selectAll(){
    const v=ta.value;let s=ta.selectionStart,e=ta.selectionEnd,whole=false;
    if(sels&&sels.length){s=sels[0][0];e=sels[0][1]}
    if(s===e){const w=wordAt(v,s);if(!w)return;s=w[0];e=w[1];whole=true}
    const q=v.slice(s,e);const all=findAll(v,q,whole);if(!all.length)return;
    setSel(all);toast(all.length+' coincidencia(s) seleccionadas · escribe para cambiarlas todas','ok');
  }
  function addNext(){
    const v=ta.value;
    if(!sels){let s=ta.selectionStart,e=ta.selectionEnd;if(s===e){const w=wordAt(v,s);if(!w)return;s=w[0];e=w[1]}setSel([[s,e]]);return}
    const q=v.slice(sels[0][0],sels[0][1]);if(!q)return;
    const last=sels[sels.length-1][1];let i=v.indexOf(q,last);if(i<0)i=v.indexOf(q);if(i<0)return;
    if(sels.some(x=>x[0]===i))return;
    const ns=sels.concat([[i,i+q.length]]).sort((a,b)=>a[0]-b[0]);sels=ns;paint();
    ta.scrollTop=Math.max(0,(v.slice(0,i).split('\n').length-6)*19);
  }
  const ins=t=>multiEdit(sl=>({s:sl[0],e:sl[1],t}));
  function undo(){const h=hist.pop();if(!h)return;ta.value=h.v;sels=h.s;if(sels){const f=sels[0];ta.setSelectionRange(f[0],f[1])}fire();paint()}
  ta.addEventListener('input',()=>{if(!internal)clearM();set(ta.value);upd();onChange&&onChange()});
  ta.addEventListener('scroll',()=>{gut.scrollTop=ta.scrollTop;if(sels)sync()});
  ta.addEventListener('mousedown',()=>clearM());
  ta.addEventListener('paste',e=>{if(!sels||opts.readonly)return;e.preventDefault();const t=(e.clipboardData.getData('text')||'').replace(/\r/g,'');const L=t.split('\n');if(L.length===sels.length)multiEdit((sl,i)=>({s:sl[0],e:sl[1],t:L[i]}));else ins(t)});
  const clip=(e,cut)=>{if(!sels||sels.length<2)return;e.preventDefault();const v=ta.value;e.clipboardData.setData('text/plain',sels.map(x=>v.slice(x[0],x[1])).join('\n'));if(cut&&!opts.readonly)ins('')};
  ta.addEventListener('copy',e=>clip(e,false));ta.addEventListener('cut',e=>clip(e,true));
  ta.addEventListener('keydown',e=>{
    const mod=e.ctrlKey||e.metaKey;
    if(mod&&e.shiftKey&&(e.key==='L'||e.key==='l')){e.preventDefault();selectAll();return}
    if(mod&&!e.shiftKey&&!e.altKey&&(e.key==='d'||e.key==='D')){e.preventDefault();addNext();return}
    if(sels){
      if(e.key==='Escape'){e.preventDefault();clearM();return}
      if(mod&&!e.altKey){if((e.key==='z'||e.key==='Z')&&!e.shiftKey&&!opts.readonly){e.preventDefault();undo()}return}
      const ro=opts.readonly;
      if(e.key.length===1&&!e.altKey||(e.key.length===1&&e.altKey&&e.ctrlKey)){e.preventDefault();if(!ro)ins(e.key);return}
      if(e.key==='Backspace'){e.preventDefault();if(!ro)multiEdit((sl,i,v,p)=>sl[0]!==sl[1]?{s:sl[0],e:sl[1],t:''}:{s:Math.max(p,sl[0]-1),e:sl[1],t:''});return}
      if(e.key==='Delete'){e.preventDefault();if(!ro)multiEdit((sl,i,v)=>{const nx=sels[i+1]?sels[i+1][0]:v.length;return sl[0]!==sl[1]?{s:sl[0],e:sl[1],t:''}:{s:sl[0],e:Math.min(nx,sl[1]+1),t:''}});return}
      if(e.key==='Enter'){e.preventDefault();if(!ro)multiEdit((sl,i,v)=>{const ls=v.lastIndexOf('\n',sl[0]-1)+1;const line=v.slice(ls,sl[0]);let ind=/^ */.exec(line)[0];if(/:\s*(#.*)?$/.test(line))ind+='    ';return{s:sl[0],e:sl[1],t:'\n'+ind}});return}
      if(e.key==='Tab'){e.preventDefault();if(!ro)ins('    ');return}
      if(e.key==='ArrowLeft'){e.preventDefault();setSel(sels.map(x=>x[0]!==x[1]?[x[0],x[0]]:[Math.max(0,x[0]-1),Math.max(0,x[0]-1)]));return}
      if(e.key==='ArrowRight'){e.preventDefault();const n=ta.value.length;setSel(sels.map(x=>x[0]!==x[1]?[x[1],x[1]]:[Math.min(n,x[1]+1),Math.min(n,x[1]+1)]));return}
      if(/^(Arrow|Home|End|Page)/.test(e.key))clearM();
      return;
    }
    if(opts.readonly)return;
    if(e.key==='Tab'){e.preventDefault();const s=ta.selectionStart,en=ta.selectionEnd;ta.setRangeText('    ',s,en,'end');ta.dispatchEvent(new Event('input',{bubbles:true}))}
    else if(e.key==='Enter'){const s=ta.selectionStart;const ls=ta.value.lastIndexOf('\n',s-1)+1;const line=ta.value.slice(ls,s);let ind=/^ */.exec(line)[0];if(/:\s*(#.*)?$/.test(line))ind+='    ';e.preventDefault();ta.setRangeText('\n'+ind,s,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input',{bubbles:true}))}
  });
  const wrap=el('div',{class:'editor'},gut,tw);upd();
  wrap.refresh=upd;wrap.ta=ta;
  wrap.setValue=t=>{ta.value=t;sels=null;paint();set(t);upd()};
  wrap.goto=(ln)=>{const lines=ta.value.split('\n');let p=0;for(let i=0;i<ln-1;i++)p+=lines[i].length+1;ta.focus();ta.setSelectionRange(p,p+(lines[ln-1]||'').length);ta.scrollTop=Math.max(0,(ln-4)*19)};
  wrap.insert=(txt)=>{const s=ta.selectionStart;const ls=ta.value.lastIndexOf('\n',s-1)+1;const ind=/^ */.exec(ta.value.slice(ls,s))[0];ta.setRangeText(txt.split('\n').join('\n'+ind),s,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus()};
  return wrap;
}
const KW_CHOICES=[['var','var x: Int = 0'],['asignar','x = x + 1'],['if','if x > 0:'],['else','else:'],['while','while x < 10:'],['for','for i in range(0, 10, 1):'],['llamar','MiFuncion(x)'],['wait','wait(500)'],['wait_frame','wait_frame()'],['set','set(entidad, "Clase", "Propiedad", valor)'],['return','return x'],['break','break'],['pass','pass'],['comentario','# comentario']];
function textToRows(text){return text.replace(/\r\n?/g,'\n').split('\n').map(l=>{const m=/^[ \t]*/.exec(l)[0].replace(/\t/g,'    ').length;return{ind:Math.floor(m/4),text:l.trim()}}).filter((r,i,a)=>!(r.text===''&&(i===a.length-1)))}
function rowsToText(rows){return rows.map(r=>'    '.repeat(r.ind)+r.text).join('\n')+'\n'}
function widgetPaths(text){try{const out=[];(function w(l,pre){(l||[]).forEach(n=>{const p=pre?pre+'/'+n.name:n.name;out.push(p);w(n.kids||n.children,p)})})(CTS.parseWidgets(text).roots,'');return out}catch(e){return[]}}
function openBlocks(scripts,start,after){if(!window.CTSBlocks){toast('El editor de bloques no cargó','err');return}CTSBlocks.open({scripts,start:start||0,widgets:scripts.widgets,hudText:scripts.hudText,switchTo:scripts.switchTo,onClose:()=>{after&&after()}})}
function blockEditor(get,set,onChange,errs){
  let rows=textToRows(get());const box=el('div',{class:'blocks'});
  const commit=()=>{set(rowsToText(rows));onChange&&onChange();draw()};
  const markers=()=>new Map((errs()||[]).map(e=>[e.line,e.level]));
  function draw(){
    box.innerHTML='';const mk=markers();
    rows.forEach((r,i)=>{
      const ln=i+1;const isHead=/:\s*(#.*)?$/.test(r.text)||/^(fn|on|start)\b/.test(r.text);const isCom=r.text.startsWith('#');
      const inp=el('input',{class:'btxt',value:r.text,spellcheck:'false',placeholder:'(línea vacía)'});
      inp.addEventListener('input',()=>{r.text=inp.value;set(rowsToText(rows));onChange&&onChange()});
      inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();rows.splice(i+1,0,{ind:r.ind+(/:\s*$/.test(r.text)?1:0),text:''});commit();setTimeout(()=>box.children[i+1]&&box.children[i+1].querySelector('input').focus(),0)}});
      const kw=(r.text.split(/[\s(:]/)[0]||'').slice(0,12);
      const card=el('div',{class:'brow '+(isHead?'head ':'')+(isCom?'com ':'')+(mk.get(ln)||''),style:'margin-left:'+(r.ind*18)+'px'},
        el('span',{class:'bkw'},isCom?'#':kw||'·'),inp,
        el('span',{class:'bbtns'},
          el('button',{title:'Quitar sangría',onclick:()=>{if(r.ind>0){r.ind--;commit()}}},'←'),el('button',{title:'Más sangría',onclick:()=>{r.ind++;commit()}},'→'),
          el('button',{title:'Subir',onclick:()=>{if(i>0){[rows[i-1],rows[i]]=[rows[i],rows[i-1]];commit()}}},'↑'),el('button',{title:'Bajar',onclick:()=>{if(i<rows.length-1){[rows[i+1],rows[i]]=[rows[i],rows[i+1]];commit()}}},'↓'),
          el('button',{title:'Insertar debajo',onclick:()=>addMenu(i)},'＋'),el('button',{class:'del',title:'Eliminar',onclick:()=>{rows.splice(i,1);commit()}},'✕')));
      box.append(card);
    });
    box.append(el('button',{class:'add',onclick:()=>addMenu(rows.length-1)},'＋ Agregar bloque'));
  }
  function addMenu(i){
    const dlg=el('div',{class:'modal'},el('div',{class:'dlg'},el('h3',{},'Agregar bloque'),
      el('div',{class:'pick grid'},KW_CHOICES.map(([k,t])=>el('button',{class:'row',onclick:()=>{const prev=rows[i];const ind=prev?prev.ind+(/:\s*(#.*)?$/.test(prev.text)?1:0):0;rows.splice(i+1,0,{ind:t.startsWith('else')&&prev?Math.max(0,prev.ind-(/:\s*$/.test(prev.text)?0:0)):ind,text:t});dlg.remove();commit()}},el('b',{},k),el('small',{},t)))),
      el('div',{class:'btns'},el('button',{onclick:()=>{dlg.remove();catalogPicker(txt=>{const prev=rows[i];rows.splice(i+1,0,{ind:prev?prev.ind+(/:\s*(#.*)?$/.test(prev.text)?1:0):0,text:txt});commit()})}},'Del catálogo…'),el('button',{class:'ghost',onclick:()=>dlg.remove()},'Cerrar'))));
    document.body.append(dlg);
  }
  box.refresh=draw;box.rows=()=>rows;box.setText=t=>{rows=textToRows(t);draw()};draw();
  box.goto=ln=>{const c=box.children[ln-1];if(c){c.scrollIntoView({block:'center'});c.classList.add('flash');setTimeout(()=>c.classList.remove('flash'),1200)}};
  return box;
}
function snippetFor(name,d){
  const ps=(d.params||[]).filter(p=>!['outvar','empty'].includes(p.k));
  const args=ps.map(p=>p.k==='rawstr'?'"'+p.n+'"':p.n).join(', ');
  const outs=(d.params||[]).filter(p=>p.k==='outvar');
  if(outs.length)return'var '+outs.map((p,i)=>(p.n||'salida')+': '+(p.vt&&p.vt!=='String'?p.vt:'any')).join(', ')+' = '+name+'('+args+')';
  if(d.kind==='control'||d.kind==='event'||d.kind==='def')return'# '+name+': usa su forma propia (if / while / for / on …)';
  return name+'('+args+')';
}
function catalogPicker(onPick,opts){
  opts=opts||{};const ban=new Set(opts.client?CTS.CLIENT_BANNED:[]);
  const all=Object.entries(Object.assign({},CTS.BLOCKS,CTS.CUSTOM||{})).filter(([n])=>!ban.has(n));
  const q=el('input',{class:'search',placeholder:'Buscar bloque o categoría…'});
  const list=el('div',{class:'pick tall'});
  const draw=()=>{const s=q.value.toLowerCase();list.innerHTML='';all.filter(([n,d])=>!s||n.toLowerCase().includes(s)||(d.cat||'').toLowerCase().includes(s)||(d.desc||'').toLowerCase().includes(s)).sort((a,b)=>(a[1].cat||'').localeCompare(b[1].cat||'')||a[0].localeCompare(b[0])).slice(0,120).forEach(([n,d])=>list.append(el('button',{class:'row',onclick:()=>{dlg.remove();onPick(snippetFor(n,d))}},el('span',{class:'pill c'},d.cat||'Otros'),el('b',{},n),el('small',{},d.desc||''))))};
  q.addEventListener('input',draw);
  const dlg=el('div',{class:'modal'},el('div',{class:'dlg wide'},el('h3',{},'Bloques del catálogo'),q,list,el('div',{class:'btns'},el('button',{class:'ghost',onclick:()=>dlg.remove()},'Cerrar'))));
  document.body.append(dlg);draw();q.focus();
}
function problems(list,jump){
  const box=el('div',{class:'problems'});
  if(!list.length){box.append(el('div',{class:'okmsg'},'✓ Sin errores ni avisos'));return box}
  const nE=list.filter(x=>x.level==='error').length;
  box.append(el('div',{class:'phead'},nE?`${nE} error(es)`:'Sin errores',list.length-nE?` · ${list.length-nE} aviso(s)`:''));
  list.slice(0,60).forEach(p=>box.append(el('button',{class:'prow '+p.level,onclick:()=>jump&&jump(p)},el('span',{class:'pl'},(p.where==='script'?'script ':'')+'línea '+p.line),el('span',{},p.msg))));
  if(list.length>60)box.append(el('div',{class:'muted'},'… y '+(list.length-60)+' más'));
  return box;
}
function coverPicker(kind){
  const S=A.S()[kind],[W,H]=kind==='script'?A.SCRIPT_SIZE:A.HUD_SIZE;
  const box=el('div',{class:'cover'});
  const img=el('img',{alt:'portada'});const draw=async()=>{const b=S.cover||await A.defaultCover(S.name,W,H,kind==='hud');img.src=A.bytesToUrl(b)};
  const file=el('input',{type:'file',accept:'image/*',hidden:true});
  file.addEventListener('change',async()=>{if(!file.files[0])return;try{S.cover=await A.fileToPng(file.files[0],W,H,S.coverMode);save();draw();toast('Portada lista ('+W+'×'+H+')','ok')}catch(e){toast(e.message,'err')}file.value=''});
  const mode=el('select',{onchange:e=>{S.coverMode=e.target.value;save()}},[['cover','Rellenar (recorta)'],['contain','Ajustar (sin recortar)'],['stretch','Estirar']].map(([v,t])=>el('option',{value:v,selected:S.coverMode===v},t)));
  box.append(img,el('div',{class:'ctl'},el('small',{},'Portada '+W+'×'+H+' px (el tamaño que usan las plantillas)'),el('div',{class:'btns'},el('button',{onclick:()=>file.click()},'Elegir imagen…'),el('button',{class:'ghost',onclick:()=>{S.cover=null;save();draw()}},'Usar la automática')),mode),file);
  draw();box.redraw=draw;return box;
}
function viewScript(){
  const St=A.S(),S=St.script;const root=el('section',{class:'view'});
  let editor,errsCache=[];
  const meta=el('div',{class:'card meta'},
    el('label',{},'Nombre de la plantilla (también será el nombre del .zip)',el('input',{value:S.name,oninput:e=>{S.name=e.target.value;save()}})),
    el('label',{},'Descripción',el('input',{value:S.desc||'',placeholder:'Qué hace esta plantilla',oninput:e=>{S.desc=e.target.value;save()}})),
    coverPicker('script'));
  const startSel=el('select',{onchange:e=>{const v=e.target.value;if(!v)return;if(!confirm('Esto reemplaza el código actual. ¿Continuar?')){e.target.value='';return}S.code=A.STARTERS[v];save();render();}},
    el('option',{value:''},'Empezar con…'),el('option',{value:'fn-ret'},'Fn con retorno'),el('option',{value:'fn-sin'},'Fn sin retorno'),el('option',{value:'ev-awake'},'Evento: Al iniciar'),el('option',{value:'ev-press'},'Evento: Al pulsar botón'),el('option',{value:'ev-custom'},'Evento personalizado'),el('option',{value:'bloque'},'Otro bloque (start …)'));
  const prob=el('div');
  const check=()=>{const r=A.compileScript(S.code,{enc:St.enc.script});errsCache=[...r.errors,...r.warnings];prob.innerHTML='';prob.append(problems(errsCache,p=>editor.goto&&editor.goto(p.line)));editor.refresh&&editor.refresh();return r};
  const openBl=()=>openBlocks([{group:'Script',label:S.name||'Plantilla',get:()=>S.code,set:v=>{S.code=v;save()},check:t=>{const r=A.compileScript(t,{enc:St.enc.script});return [...r.errors,...r.warnings]}}],0,()=>{S.mode='code';save();render()});
  const mk=()=>codeEditor(()=>S.code,v=>{S.code=v;save()},null,()=>errsCache);
  editor=mk();const edHolder=el('div',{class:'edholder'},editor);
  const modeBtns=el('button',{class:'primary',onclick:()=>openBl()},'🧩 Bloques (pantalla completa)');
  const bar=el('div',{class:'bar'},modeBtns,startSel,el('button',{onclick:()=>catalogPicker(t=>{if(S.mode==='blocks'){S.code=S.code.replace(/\n*$/,'\n')+'    '+t+'\n';save();render()}else editor.insert&&editor.insert(t)})},'＋ Bloque'),
    el('button',{class:'ghost',onclick:()=>{const r=check();toast(r.errors.length?r.errors.length+' error(es)':'Código correcto','ok')}},'Validar'));
  const safeRow=S.safe&&S.safe.fid!=='exact'?el('label',{class:'safe'},el('input',{type:'checkbox',checked:!!S.useSafe,onchange:e=>{S.useSafe=e.target.checked;save()}}),' Modo seguro: exportar el contenido original sin recompilar (solo cambian nombre y portada)'):null;
  const gen=el('button',{class:'primary big',onclick:async()=>{
    if(busy)return;busy=true;try{
      if(S.useSafe&&S.safe){const guid=CTS.uuid();const cover=S.cover||await A.defaultCover(S.name,...A.SCRIPT_SIZE,false);const gt=S.safe.graphTop;const td=await CTS.buildTemplateData({kind:'script',guid,name:S.name,desc:S.desc,cover,graphTop:gt,nblocks:CTS.countTypeNames(gt)});const zip=await CTS.zipTemplate('script',guid,td,cover);download(safeName(S.name)+'.zip',zip,'application/zip');toast('ZIP generado (modo seguro)','ok');return}
      const r=await A.buildScript();if(r.errors.length){check();toast('Corrige '+r.errors.length+' error(es) antes de generar','err');return}
      download(safeName(S.name)+'.zip',r.zip,'application/zip');toast('«'+safeName(S.name)+'.zip» generado'+(r.warnings.length?' ('+r.warnings.length+' aviso/s)':''),'ok')}catch(e){toast('Error: '+e.message,'err')}finally{busy=false}}},'Generar plantilla .zip');
  const tools=el('div',{class:'bar sub'},el('button',{class:'ghost',onclick:()=>download(safeName(S.name)+'.cts.txt',new TextEncoder().encode(S.code),'text/plain')},'Guardar código (.txt)'),
    el('label',{class:'btn ghost'},'Abrir código…',el('input',{type:'file',accept:'.txt,.cts',hidden:true,onchange:async e=>{const f=e.target.files[0];if(f){S.code=await f.text();save();render()}}})));
  root.append(meta,el('div',{class:'card'},bar,safeRow,edHolder,prob,tools,gen));
  setTimeout(check,0);
  const live=()=>{clearTimeout(live.t);live.t=setTimeout(check,300)};
  edHolder.addEventListener('input',live);
  return root;
}
function previewSprite(g,img,c,l,t,w,h){
  let hx=String(c||'FFFFFFFF');hx=hx.length===6?hx+'FF':hx.padStart(8,'F');const a=parseInt(hx.slice(6,8),16)/255;
  g.save();g.globalAlpha=a;
  if(hx.slice(0,6).toUpperCase()==='FFFFFF'||w<1||h<1){g.drawImage(img,l,t,w,h)}
  else{const o=document.createElement('canvas');o.width=Math.max(1,Math.round(w));o.height=Math.max(1,Math.round(h));const k=o.getContext('2d');
    k.drawImage(img,0,0,o.width,o.height);k.globalCompositeOperation='multiply';k.fillStyle='#'+hx.slice(0,6);k.fillRect(0,0,o.width,o.height);
    k.globalCompositeOperation='destination-in';k.drawImage(img,0,0,o.width,o.height);g.drawImage(o,l,t,w,h)}
  g.restore();
}
function drawPreview(canvas,roots){
  const g=canvas.getContext('2d');const W=canvas.width=canvas.clientWidth*devicePixelRatio||600,H=canvas.height=canvas.clientHeight*devicePixelRatio||360;g.clearRect(0,0,W,H);
  if(!roots||!roots.length){return}
  const flat=CTS.layout(roots);
  let minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;const abs=[];
  const al=n=>{if(n.kind==='container'||!n.color)return 1;const h=String(n.color).replace('#','');return h.length>=8?parseInt(h.slice(6,8),16)/255:1};
  (function w(n,ox,oy,pa){const x=ox+n.x,y=oy+n.y;abs.push([n,x,y,pa]);if(n.kind!=='container'||n.w<400){minx=Math.min(minx,x-n.w/2);maxx=Math.max(maxx,x+n.w/2);miny=Math.min(miny,y-n.h/2);maxy=Math.max(maxy,y+n.h/2)}n.kids.forEach(k=>w(k,x,y,pa*al(n)))})(roots[0],0,0,1);
  for(let i=1;i<roots.length;i++)(function w(n,ox,oy,pa){abs.push([n,ox+n.x,oy+n.y,pa]);n.kids.forEach(k=>w(k,ox+n.x,oy+n.y,pa*al(n)))})(roots[i],0,0,1);
  if(!isFinite(minx)){minx=-300;maxx=300;miny=-200;maxy=200}
  const pad=16*devicePixelRatio,sc=Math.min((W-2*pad)/(maxx-minx||1),(H-2*pad)/(maxy-miny||1)),cx=(minx+maxx)/2,cy=(miny+maxy)/2;
  const col=c=>{let h=String(c);h=h.length===6?h+'FF':h.padStart(8,'F');return'rgba('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+','+(parseInt(h.slice(6,8),16)/255).toFixed(3)+')'};
  for(const[n,x,y,pa]of abs){g.globalAlpha=pa;const w=n.w*sc,h=n.h*sc,l=W/2+(x-cx)*sc-w/2,t=H/2-(y-cy)*sc-h/2;
    const spr=(n.kind==='image'||n.kind==='button')&&window.CTSSprites?window.CTSSprites.get(n.sprite,()=>{clearTimeout(canvas._rd);canvas._rd=setTimeout(()=>drawPreview(canvas,roots),60)}):null;
    if(spr&&n.kind==='image'){previewSprite(g,spr,n.color,l,t,w,h)}
    else if(n.kind==='image'){g.fillStyle=col(n.color);g.fillRect(l,t,w,h)}
    else if(n.kind==='button'){if(spr)previewSprite(g,spr,n.color,l,t,w,h);else{g.fillStyle=col(n.color);g.fillRect(l,t,w,h)}g.strokeStyle='rgba(94,234,212,.7)';g.setLineDash([4,3]);g.lineWidth=1;g.strokeRect(l,t,w,h);g.setLineDash([])}
    else if(n.kind==='label'){g.fillStyle=col(n.color);g.font=Math.max(7,n.font*sc*.78)+'px system-ui,sans-serif';g.textBaseline='middle';const al=n.align===1?'left':n.align===3?'right':'center';g.textAlign=al;g.fillText(n.text,al==='left'?l:al==='right'?l+w:l+w/2,t+h/2)}
  }
  g.globalAlpha=1;
}
window.CTSdrawPreview=drawPreview;
function viewHud(){
  const St=A.S(),S=St.hud;const root=el('section',{class:'view'});let uiEd,codeEd,errsUi=[],errsCode=[],errsCli=[];
  const meta=el('div',{class:'card meta'},
    el('label',{},'Nombre de la plantilla HUD (también será el nombre del .zip)',el('input',{value:S.name,oninput:e=>{S.name=e.target.value;save()}})),
    coverPicker('hud'));
  const canvas=el('canvas',{class:'preview'});const prob=el('div');
  const check=()=>{
    const c=A.checkHud();errsUi=[...c.errors,...c.warnings];errsCode=[...c.codeErrors,...c.codeWarnings];errsCli=[...c.clientErrors,...c.clientWarnings];
    prob.innerHTML='';
    const all=[...errsUi.map(e=>({...e,where:'ui'})),...errsCode.map(e=>({...e,where:'script'})),...errsCli.map(e=>({...e,where:'client'}))];
    prob.append(problems(all,p=>{if(p.where==='script'||p.where==='client'){S.sub=p.where==='client'?'client':'code';save();render();setTimeout(()=>codeEd&&codeEd.goto&&codeEd.goto(p.line),50)}else{uiEd&&uiEd.goto&&uiEd.goto(p.line)}}));
    uiEd&&uiEd.refresh&&uiEd.refresh();codeEd&&codeEd.refresh&&codeEd.refresh();
    if(c.pw&&c.pw.roots)drawPreview(canvas,c.pw.roots);return c;
  };
  const sub=el('div',{class:'seg'},[['ui','Interfaz (widgets)'],['code','Script'],['client','Script Cliente']].map(([k,t])=>el('button',{class:S.sub===k?'on':'',onclick:()=>{S.sub=k;save();render()}},t)));
  const openBlH=()=>{const sc=[{group:'Script HUD',label:S.name||'HUD',get:()=>S.code,set:v=>{S.code=v;save()},check:t=>{const c=A.checkHud();return [...c.codeErrors,...c.codeWarnings]},client:{get:()=>S.clientCode||'',set:v=>{S.clientCode=v;save()},check:t=>{const c=A.checkHud();return [...c.clientErrors,...c.clientWarnings]}}}];sc.widgets=widgetPaths(S.widgets);sc.hudText=()=>S.widgets;sc.switchTo={label:'🖼 Editor HUD',fn:()=>openUiH()};openBlocks(sc,0,()=>render())};
  const openUiH=()=>CTSEditor.open({sim:()=>({code:S.clientCode&&S.clientCode.trim()?S.clientCode:S.code,title:S.name}),text:S.widgets,onChange:t=>{S.widgets=t;save()},onClose:()=>render(),switchTo:{label:'🧩 Bloques',fn:()=>openBlH()}});
  const modeBtns=el('button',{class:'primary',onclick:()=>openBlH()},'🧩 Bloques (pantalla completa)');
  const mkUi=()=>codeEditor(()=>S.widgets,v=>{S.widgets=v;save()},null,()=>errsUi);
  const unsafe=()=>{if(S.useSafe){S.useSafe=false;toast('Modo seguro desactivado: se exportará el script editado','warn')}};
  const mkCode=()=>S.sub==='client'?codeEditor(()=>S.clientCode||'',v=>{if(v!==(S.clientCode||''))unsafe();S.clientCode=v;save()},null,()=>errsCli):codeEditor(()=>S.code,v=>{if(v!==S.code)unsafe();S.code=v;save()},null,()=>errsCode);
  uiEd=mkUi();codeEd=mkCode();
  const edHolder=el('div',{class:'edholder'},S.sub==='ui'?uiEd:codeEd);
  const openTrad=()=>{const cli=S.sub==='client';const v=window.CTE_RAPIDAS.openUrl('tools/traductor/index.html','Traductor de HUD');
    const on=e=>{if(e.origin!==location.origin||!e.data||e.data.cte!=='trad')return;
      if(e.data.type==='ready')v.frame.contentWindow.postMessage({cte:'trad',type:'init',code:cli?(S.clientCode||''):S.code,hudText:S.widgets,mode:cli?'client':'server'},location.origin);
      else if(e.data.type==='apply'){if(cli)S.clientCode=e.data.code;else S.code=e.data.code;save();window.removeEventListener('message',on);v.close();render();toast('Traducción aplicada al script','ok')}
      else if(e.data.type==='close'){window.removeEventListener('message',on);v.close()}};
    window.addEventListener('message',on)};
  const bar=el('div',{class:'bar'},sub,S.sub==='code'?modeBtns:null,
    S.sub==='client'?el('button',{class:'primary',onclick:()=>{S.sub='client';openBlH()}},'🧩 Bloques (pantalla completa)'):null,
    S.sub!=='ui'?el('button',{onclick:openTrad},'🌐 Traducir'):null,
    S.sub!=='ui'?el('button',{onclick:()=>catalogPicker(t=>{if(S.sub==='client'){codeEd.insert&&codeEd.insert(t);return}if(S.mode==='blocks'){S.code=S.code.replace(/\n*$/,'\n')+'    '+t+'\n';save();render()}else codeEd.insert&&codeEd.insert(t)},{client:S.sub==='client'})},'＋ Bloque'):
      el('select',{onchange:e=>{const v=e.target.value;if(!v)return;const lines={container:'container Nombre pos=0,0 size=100,100',image:'image Nombre pos=0,0 size=100,100 color=#FFFFFF sprite=T_34_M_WS_ICON_SQUARE',label:'label Nombre pos=0,0 size=200,30 text="Texto" font=20 align=center color=#FFFFFF',button:'button Nombre pos=0,0 size=120,50 color=#FFFFFF01'};uiEd.insert&&uiEd.insert(lines[v]);e.target.value=''}},el('option',{value:''},'＋ Widget…'),['container','image','label','button'].map(k=>el('option',{value:k},k))),
    S.sub==='ui'?el('button',{class:'primary',onclick:()=>openUiH()},'🖼 Editor visual (pantalla completa)'):null,
    el('button',{class:'ghost',onclick:()=>{const c=check();toast(c.errors.length+c.codeErrors.length+c.clientErrors.length?'Hay errores':'Todo correcto','ok')}},'Validar'));
  const cliNote=null;
  const safeRow=S.safe&&S.safe.fid!=='exact'?el('label',{class:'safe'},el('input',{type:'checkbox',checked:!!S.useSafe,onchange:e=>{S.useSafe=e.target.checked;save()}}),' Modo seguro: exportar el script original sin recompilar (la interfaz sí se reconstruye)'):null;
  const noRow=el('label',{class:'safe'},el('input',{type:'checkbox',checked:!!S.noScript,onchange:e=>{S.noScript=e.target.checked;save();render()}}),' HUD sin script: exportar solo la interfaz (sin script ni enlace). Útil para HUDs que no llevan lógica; el juego los importa igual.');
  const gen=el('button',{class:'primary big',onclick:async()=>{
    if(busy)return;busy=true;try{
      let r;
      if(S.useSafe&&S.safe&&!S.noScript){const c=A.checkHud();if(c.errors.length){check();toast('Corrige los errores de la interfaz','err');return}
        const meta2=Object.assign({},c.pw.meta,{name:S.name});meta2.nextId=S.meta&&S.meta.nextId;const enc=CTS.encodeTree(c.pw.roots,meta2);const gt=S.safe.graphTop;const gids=gt.find(([k])=>k==='graphs')[1][1].map(g=>g[1].find(([k])=>k==='id')[1][1]);const gid=gids[gids.length-1];const guid=CTS.uuid();const cover=S.cover||await A.defaultCover(S.name,...A.HUD_SIZE,true);
        const td=await CTS.buildTemplateData({kind:'hud',guid,name:S.name,cover,graphTop:gt,treeBytes:enc.bytes,hudId:meta2.hudId||2,nxt:enc.nxt,nwidgets:enc.flat.length,graphId:gid,graphIds:gids});r={zip:await CTS.zipTemplate('hud',guid,td,cover),errors:[],warnings:[]}}
      else r=await A.buildHud();
      if(r.errors.length){check();toast('Corrige '+r.errors.length+' error(es) antes de generar','err');return}
      download(safeName(S.name)+'.zip',r.zip,'application/zip');toast('«'+safeName(S.name)+'.zip» generado','ok')}catch(e){toast('Error: '+e.message,'err')}finally{busy=false}}},'Generar plantilla HUD .zip');
  const left=el('div',{class:'card'},bar,cliNote,noRow,safeRow,edHolder,prob,gen);
  const right=el('div',{class:'card prev'},el('h4',{},'Vista previa (aproximada)'),canvas);
  const histBox=el('div',{class:'card hhist',style:'display:none;align-items:center;gap:.5em;flex-wrap:wrap'});
  const drawHist=async()=>{
    const cur=S._hid||(S._hid=A.hid());const all=(await A.HDB.list()).filter(x=>x.id!==cur);
    histBox.innerHTML='';if(!all.length){histBox.style.display='none';return}
    histBox.style.display='flex';
    const sel2=el('select',{},el('option',{value:''},'En uso: '+(S.name||'HUD')),all.map(x=>el('option',{value:x.id},x.name+' · '+new Date(x.t).toLocaleString('es',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}))));
    histBox.append(el('b',{style:'font-size:.9em'},'Plantillas usadas'),sel2,
      el('button',{onclick:async()=>{const id=sel2.value;if(!id)return;const r=all.find(x=>x.id===id);if(!r)return;A.archiveHud();await A.HDB.del(id);A.S().hud=r.hud;A.S().enc.hud=r.enc;A.S().useSafe=r.useSafe;save();render()}},'Usar'),
      el('button',{class:'ghost',onclick:async()=>{const id=sel2.value;if(!id)return;await A.HDB.del(id);drawHist()}},'Borrar'),
      el('button',{class:'ghost',onclick:async()=>{if(!confirm('¿Borrar todas las plantillas usadas?'))return;await A.HDB.clear();drawHist()}},'Borrar todas'));
  };
  drawHist();
  root.append(meta,histBox,el('div',{class:'two'},left,right));
  setTimeout(check,0);edHolder.addEventListener('input',()=>{clearTimeout(check.t);check.t=setTimeout(check,300)});
  addEventListener('resize',()=>check.t=setTimeout(check,150),{once:true});
  return root;
}
function viewCatalog(){
  const root=el('section',{class:'view'});const St=A.S();
  const q=el('input',{class:'search',placeholder:'Buscar bloques o propiedades…'});const list=el('div',{class:'catlist'});
  const draw=()=>{const s=q.value.toLowerCase();list.innerHTML='';
    const blocks=Object.entries(Object.assign({},CTS.BLOCKS,CTS.CUSTOM||{})).filter(([n,d])=>!s||n.toLowerCase().includes(s)||(d.desc||'').toLowerCase().includes(s)||(d.cat||'').toLowerCase().includes(s)).sort((a,b)=>(a[1].cat||'').localeCompare(b[1].cat||'')||a[0].localeCompare(b[0]));
    let cat='';blocks.slice(0,150).forEach(([n,d])=>{if(d.cat!==cat){cat=d.cat;list.append(el('h4',{class:'cathead'},cat||'Otros'))}
      list.append(el('div',{class:'bl '+(CTS.CUSTOM&&CTS.CUSTOM[n]?'custom':'')},el('div',{class:'bh'},el('b',{},n),el('span',{class:'pill '+d.kind},d.kind),d.ret?el('span',{class:'pill t'},'→ '+d.ret):null,CTS.CUSTOM&&CTS.CUSTOM[n]?el('button',{class:'ghost small',onclick:()=>{if(confirm('¿Quitar «'+n+'» del catálogo propio?')){delete CTS.CUSTOM[n];St.custom=CTS.CUSTOM;save();draw()}}},'Quitar'):null),
        el('div',{class:'bd'},d.desc||''),el('code',{},snippetFor(n,d)),el('div',{class:'bp'},(d.params||[]).map(p=>el('span',{class:'chip'},p.n+': '+p.vt+(p.k!=='node'?' ['+p.k+']':''))))))});
    if(s){const ps=(CTS.PROPS||[]).filter(p=>(p.c+'.'+p.p).toLowerCase().includes(s)).slice(0,60);if(ps.length){list.append(el('h4',{class:'cathead'},'Propiedades'));ps.forEach(p=>list.append(el('div',{class:'bl'},el('b',{},p.p),el('span',{class:'pill c'},p.c),el('code',{},'set(entidad, "'+p.c+'", "'+p.p+'", valor)'))))}}
  };
  q.addEventListener('input',draw);
  const f={name:el('input',{placeholder:'NombreDelBloque'}),kind:el('select',{},['expr','action'].map(k=>el('option',{value:k},k==='expr'?'Devuelve un valor (expresión)':'Instrucción (acción)'))),ret:el('select',{},TYPES.map(t=>el('option',{},t))),bodies:el('input',{type:'number',min:'0',max:'4',value:'1'}),params:el('textarea',{rows:'4',placeholder:'Un parámetro por línea:  nombre:Tipo:clase\nclases: node (expresión), rawstr (texto fijo), rawint (número fijo), raw1 (enum corto), rawbool, vec3, outvar (variable de salida), empty (conector vacío)\nej.  jugador:Player:node\n     texto:String:rawstr'}),desc:el('input',{placeholder:'Descripción corta'})};
  const add=el('button',{class:'primary',onclick:()=>{
    const n=f.name.value.trim();if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(n)){toast('El nombre debe ser una palabra sin espacios','err');return}
    const ps=f.params.value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const[a,b='any',c='node']=l.split(':').map(x=>x.trim());return{n:a,vt:b,k:c,alts:[b]}});
    const bad=ps.find(p=>!['node','rawstr','rawint','raw1','rawbool','vec3','outvar','empty'].includes(p.k));if(bad){toast('Clase de parámetro desconocida: '+bad.k,'err');return}
    CTS.CUSTOM=CTS.CUSTOM||{};CTS.CUSTOM[n]={kind:f.kind.value,ret:f.kind.value==='expr'?f.ret.value:null,bodies:f.kind.value==='expr'?-1:parseInt(f.bodies.value||'1',10)||1,hasValues:ps.length>0,params:ps,variadic:false,top:false,n:1,cat:'Mis bloques',desc:f.desc.value||'Bloque propio'};St.custom=CTS.CUSTOM;save();toast('Bloque «'+n+'» agregado','ok');f.name.value='';f.params.value='';draw()}},'Agregar al catálogo');
  const exp=el('div',{class:'btns'},el('button',{class:'ghost',onclick:()=>download('mis-bloques.json',new TextEncoder().encode(JSON.stringify(CTS.CUSTOM||{},null,1)),'application/json')},'Exportar mis bloques'),
    el('label',{class:'btn ghost'},'Importar mis bloques…',el('input',{type:'file',accept:'.json',hidden:true,onchange:async e=>{const t=await e.target.files[0].text();try{Object.assign(CTS.CUSTOM=CTS.CUSTOM||{},JSON.parse(t));St.custom=CTS.CUSTOM;save();draw();toast('Bloques importados','ok')}catch(x){toast('JSON inválido','err')}}})));
  root.append(el('div',{class:'card'},el('h3',{},'Catálogo de bloques y propiedades'),el('p',{class:'muted'},Object.keys(CTS.BLOCKS).length+' bloques, '+CTS.PROPS.length+' propiedades.'),q,list),
    el('div',{class:'card'},el('h3',{},'Agregar un bloque propio'),el('p',{class:'muted'},'Se guarda en este navegador.'),
      el('label',{},'Nombre (typeName)',f.name),el('label',{},'Tipo',f.kind),el('label',{},'Tipo que devuelve (si es expresión)',f.ret),el('label',{},'Cantidad de cuerpos internos (instrucciones)',f.bodies),el('label',{},'Parámetros',f.params),el('label',{},'Descripción',f.desc),add,exp));
  draw();return root;
}
function viewManual(){
  const root=el('section',{class:'view manual'});root.innerHTML=(G.CTS_LANG==='en'&&G.CTS_MANUAL_EN)||G.CTS_MANUAL||'<p>Manual no disponible</p>';return root;
}
let MAP=null;const MS={sel:{},hud:null,sub:'ui'};
const MAPS=CTS.Map;
async function openMapFile(file){
  try{const bytes=new Uint8Array(await file.arrayBuffer());MAP=await MAPS.open(bytes,file.name);MS.sel={};MS.hud=MAP.huds[0]?MAP.huds[0].hudId:null;
    const n=MAPS.list(MAP).length;toast('Mapa abierto: '+n+' script(s) y '+MAP.huds.length+' HUD(s)','ok');render()}
  catch(e){toast('No se pudo abrir el mapa: '+e.message,'err')}
}
G.CTS_LIBRARY_OPEN_MAP=openMapFile;
G.CTS_LIBRARY_SAVE_MAP=async function(){if(!MAP){toast('Primero carga un mapa','err');return}const requested=window.prompt('Número de ranura para guardar el mapa (1–99):',String(MAP.slot));if(requested===null)return;const n=Number(requested.trim());if(!/^\d+$/.test(requested.trim())||!Number.isInteger(n)||n<1||n>99){toast('Introduce un número entre 1 y 99','err');return}try{const zip=await MAPS.save(MAP,n);download(safeName(MAP.fileName.replace(/\.zip$/i,''))+' (ranura '+n+').zip',zip,'application/zip');toast('Mapa guardado en la ranura '+n,'ok')}catch(e){toast('Error al guardar: '+e.message,'err')}};
function mapHeader(){
  const n=MAPS.pending(MAP).length+MAP.dirtyGraphs.size+MAP.dirtyHuds.size;
  const save_=el('button',{class:'primary',onclick:async()=>{
    if(busy)return;
    const requested=window.prompt('Número de ranura para guardar el mapa (1–99):',String(MAP.slot));
    if(requested===null)return;
    const targetSlot=Number(requested.trim());
    if(!/^\d+$/.test(requested.trim())||!Number.isInteger(targetSlot)||targetSlot<1||targetSlot>99){toast('Introduce un número de ranura entero entre 1 y 99','err');return}
    busy=true;try{
      const zip=await MAPS.save(MAP,targetSlot);const base=MAP.fileName.replace(/\.zip$/i,'');download(safeName(base)+' (ranura '+targetSlot+').zip',zip,'application/zip');
      toast('Mapa guardado en la ranura '+targetSlot+'. Pruébalo en Craftland (copia de seguridad del original recomendada).','ok')}
    catch(e){if(e.bad){const b=e.bad[0];const r=MAPS.list(MAP).find(x=>x.gid===b.gid);toast('Corrige «'+(r?r.label:b.gid)+'»: línea '+b.errors[0].line+' – '+b.errors[0].msg,'err')}else toast('Error: '+e.message,'err')}finally{busy=false}}},'Guardar mapa (.zip)');
  return el('div',{class:'card maphead'},el('div',{},el('b',{class:'notr'},MAP.mapName||'Mapa'),el('small',{class:'muted'},'  ·  '+MAP.fileName+' · ranura '+MAP.slot+' · '+MAPS.list(MAP).length+' scripts · '+MAP.huds.length+' HUDs'+(n?'  ·  con cambios sin guardar':''))),
    el('div',{class:'btns'},save_,el('label',{class:'btn ghost'},'Abrir otro mapa…',el('input',{type:'file',accept:'.zip',hidden:true,onchange:e=>{if(e.target.files[0])openMapFile(e.target.files[0]);e.target.value=''}}))));
}
function noMapCard(){
  return el('div',{class:'card'},el('h3',{},'Abre un mapa de Craftland'),el('p',{class:'muted'},'Elige el .zip del mapa (el que contiene ProjectData_slot_N.bytes).'),
    el('label',{class:'btn primary'},'Abrir mapa .zip…',el('input',{type:'file',accept:'.zip',hidden:true,onchange:e=>{if(e.target.files[0])openMapFile(e.target.files[0]);e.target.value=''}})));
}
function banner(kind,text){return el('div',{class:'banner '+kind},text)}
function graphPanel(rec){
  const gid=rec.gid;const info=MAPS.code(MAP,gid);const box=el('div',{class:'graphpanel'});
  let editor,errs=[];const prob=el('div');const state=el('div');
  if(info.failed)box.append(banner('warn','No se pudo descompilar este script. Puedes dejarlo como está.'));
  else if(info.level==='exact'||info.level==='tags')box.append(banner('ok','Este script se reconstruye fiel: puedes editarlo con confianza.'));
  else box.append(banner('warn','Este script usa construcciones que no se reconstruyen idénticas. Si no lo modificas se conserva el original intacto; si lo aplicas, se recompila entero (revísalo y pruébalo en el juego).'));
  if(info.unknown.length)box.append(banner('warn','Bloques que el catálogo no conoce: '+info.unknown.join(', ')+'.'));
  const check=()=>{const t=MAPS.current(MAP,gid);const r=MAPS.compile(MAP,gid,t);errs=[...r.errors,...r.warnings];prob.innerHTML='';prob.append(problems(errs,p=>editor.goto&&editor.goto(p.line)));editor.refresh&&editor.refresh();
    const pend=MAP.drafts[gid]!==undefined&&MAP.drafts[gid]!==(MAP.applied[gid]!==undefined?MAP.applied[gid]:info.text);state.textContent=pend?'Cambios sin aplicar':(MAP.dirtyGraphs.has(gid)?'Cambios aplicados al mapa (se guardan al exportar)':'Sin cambios');return r};
  editor=codeEditor(()=>MAPS.current(MAP,gid),v=>{MAP.drafts[gid]=v},null,()=>errs);
  const apply=el('button',{class:'primary',onclick:()=>{const r=MAPS.apply(MAP,gid,MAPS.current(MAP,gid));if(r.errors.length){check();toast('Corrige '+r.errors.length+' error(es) antes de aplicar','err');return}check();toast('Aplicado. Pulsa «Guardar mapa» para descargar el .zip','ok')}},'Aplicar al mapa');
  const revert=el('button',{class:'ghost',onclick:()=>{if(!confirm('¿Volver al script original del mapa?'))return;delete MAP.drafts[gid];delete MAP.applied[gid];MAP.dirtyGraphs.delete(gid);toast('Para revertir también lo ya aplicado, vuelve a abrir el mapa','warn');render()}},'Descartar borrador');
  const bar=el('div',{class:'bar'},el('button',{class:'primary',onclick:()=>openMapBlocks(gid)},'🧩 Bloques (pantalla completa)'),el('button',{onclick:()=>catalogPicker(t=>editor.insert&&editor.insert(t))},'＋ Bloque'),el('button',{class:'ghost',onclick:()=>{const r=check();toast(r.errors.length?r.errors.length+' error(es)':'Código correcto','ok')}},'Validar'),apply,revert,state);
  const hold=el('div',{class:'edholder'},editor);
  box.append(bar,hold,prob);
  hold.addEventListener('input',()=>{clearTimeout(check.t);check.t=setTimeout(check,350)});
  setTimeout(check,0);setTimeout(()=>{if(MS.gotoLine){editor.goto&&editor.goto(MS.gotoLine);MS.gotoLine=0}},40);return box;
}
function openMapHudUi(hudId){
  const h=MAP.hudByNum(hudId);if(!h)return;
  const rec=MAPS.list(MAP).find(r=>r.kind==='hud'&&r.hudId===hudId&&!r.client);
  CTSEditor.open({sim:()=>{const cl=MAPS.list(MAP).find(r=>r.kind==='hud'&&r.hudId===hudId&&r.client),sv=rec;const g=cl||sv;return {code:g?MAPS.current(MAP,g.gid):'',title:h.name||''}},text:h.text,onChange:t=>{h.text=t;MAPS.setHudText(MAP,h.hudId,t)},onClose:()=>render(),switchTo:rec?{label:'🧩 Bloques',fn:()=>openMapBlocks(rec.gid)}:null});
}
function openMapBlocks(gid){
  const recs=MAPS.list(MAP),gname={global:'Global',team:'Equipo',player:'Jugador',object:'Objetos',hud:'Script HUD',type:'Componentes',other:'Otros'};
  const mkT=r=>({get:()=>MAPS.current(MAP,r.gid),set:v=>{MAP.drafts[r.gid]=v},check:t=>{const x=MAPS.compile(MAP,r.gid,t);return [...x.errors,...x.warnings]}});
  const bk=g=>{const b=MAP.bind.find(x=>x.gid===g);return b?b.type+'|'+b.name:'g|'+g};
  const sc=[];let start=0;const used=new Set();
  recs.filter(r=>!r.client).forEach(r=>{
    const o=Object.assign({group:gname[r.kind]||r.kind,label:r.label},mkT(r));
    const cl=recs.find(c=>c.client&&!used.has(c.gid)&&bk(c.gid)===bk(r.gid));if(cl){used.add(cl.gid);o.client=mkT(cl)}
    else if(MAP.bind.some(b=>b.gid===r.gid)){o.mkClient=()=>{const ng=MAPS.addClient(MAP,r.gid);if(!ng)return null;return mkT({gid:ng})}}
    if(r.gid===gid||(cl&&cl.gid===gid))start=sc.length;sc.push(o)});
  recs.filter(r=>r.client&&!used.has(r.gid)).forEach(r=>{const o=Object.assign({group:'Script de cliente',label:r.label},mkT(r));if(r.gid===gid)start=sc.length;sc.push(o)});
  const cur=recs.find(r=>r.gid===gid);
  const h=cur&&cur.hudId!=null?MAP.hudByNum(cur.hudId):null;if(h){sc.widgets=widgetPaths(h.text);sc.hudText=()=>h.text;sc.switchTo={label:'🖼 Editor HUD',fn:()=>openMapHudUi(h.hudId)}}
  openBlocks(sc,start,()=>render());
}
function mapScriptView(opts){
  const root=el('section',{class:'view'});
  if(!MAP){root.append(noMapCard());return root}
  root.append(mapHeader());
  const recs=MAPS.list(MAP).filter(opts.filter);
  if(!recs.length){const c=el('div',{class:'card'},el('p',{},opts.empty));if(opts.create)c.append(el('button',{class:'primary',onclick:()=>{const g=MAPS.addScript(MAP,opts.create);if(g){toast('Script agregado');MS.sel[opts.key]=g;render()}else toast('No se pudo agregar','err')}},'＋ Agregar script'));root.append(c);return root}
  let cur=MS.sel[opts.key];if(!recs.find(r=>r.gid===cur))cur=recs[0].gid;MS.sel[opts.key]=cur;
  const card=el('div',{class:'card'});
  if(recs.length>1||opts.alwaysSelect){
    const sel=el('select',{onchange:e=>{MS.sel[opts.key]=e.target.value;render()}});
    const groups={};recs.forEach(r=>(groups[r.kind]=groups[r.kind]||[]).push(r));
    const gname={global:'Global',team:'Equipo',player:'Jugador',object:'Objetos',hud:'Scripts de HUD',type:'Otros tipos',other:'Sin enlace'};
    for(const [k,list] of Object.entries(groups)){const og=el('optgroup',{label:gname[k]||k});list.forEach(r=>og.append(el('option',{value:r.gid,selected:r.gid===cur},r.label)));sel.append(og)}
    card.append(el('label',{},'Script',sel));
  }else card.append(el('h3',{},recs[0].label));
  card.append(graphPanel(recs.find(r=>r.gid===cur)));root.append(card);return root;
}
const viewMapCode=()=>mapScriptView({key:'all',filter:()=>true,alwaysSelect:true,empty:'Este mapa no tiene scripts.'});
const viewClient=()=>mapScriptView({key:'client',filter:r=>r.client,alwaysSelect:true,empty:'Este mapa no tiene scripts de Cliente. Se crean en el juego (HUD creado desde el apartado «Script Cliente»); guarda el mapa y vuelve a abrirlo aquí.'});
const viewGlobal=()=>mapScriptView({key:'global',filter:r=>!r.client&&r.kind==='global',empty:'Este mapa no tiene Script Global.',create:'global'});
const viewTeam=()=>mapScriptView({key:'team',filter:r=>!r.client&&r.kind==='team',empty:'Este mapa no tiene Script del Equipo.',create:'team'});
const viewPlayer=()=>mapScriptView({key:'player',filter:r=>!r.client&&r.kind==='player',empty:'Este mapa no tiene Script del Jugador.',create:'player'});
function viewMapHuds(){
  const root=el('section',{class:'view'});if(!MAP){root.append(noMapCard());return root}
  root.append(mapHeader());
  const nuevo=el('button',{class:'primary',onclick:()=>{const n=prompt('Nombre del HUD nuevo','Nuevo HUD');if(n===null)return;const h=MAPS.addHud(MAP,n);MS.hud=h.hudId;A.S().tab='mhud';save();render()}},'＋ Nuevo HUD');
  root.append(el('div',{class:'bar'},nuevo));
  if(!MAP.huds.length){root.append(el('div',{class:'card'},el('p',{},'Este mapa no tiene HUDs.')));return root}
  const grid=el('div',{class:'hudgrid'});
  MAP.huds.forEach(h=>{const cv=el('canvas',{class:'preview thumb'});const nsc=MAPS.list(MAP).filter(r=>r.kind==='hud'&&r.hudId===h.hudId).length;
    grid.append(el('div',{class:'card hudcard'},el('h4',{},h.name||('HUD '+h.hudId)),cv,el('small',{class:'muted'},'id '+h.hudId+' · '+h.meta.width+'×'+h.meta.height+' · '+nsc+' script(s)'+(h.dirty?' · editado':'')),
      el('div',{class:'btns'},el('button',{onclick:()=>{MS.hud=h.hudId;A.S().tab='mhud';save();render()}},'Editar este HUD'),el('button',{class:'ghost',onclick:()=>{const n=prompt('Nuevo nombre del HUD',h.name||'');if(n===null)return;if(MAPS.renameHud(MAP,h.hudId,n)){save();render()}else toast('Nombre no válido','err')}},'Renombrar'))));
    setTimeout(()=>drawPreview(cv,h.roots),0)});
  root.append(grid);return root;
}
function viewMapHud(){
  const root=el('section',{class:'view'});if(!MAP){root.append(noMapCard());return root}
  root.append(mapHeader());if(!MAP.huds.length){root.append(el('div',{class:'card'},el('p',{},'Este mapa no tiene HUDs.')));return root}
  if(!MAP.hudByNum(MS.hud))MS.hud=MAP.huds[0].hudId;const h=MAP.hudByNum(MS.hud);
  const sel=el('select',{onchange:e=>{MS.hud=+e.target.value;render()}},MAP.huds.map(x=>el('option',{value:x.hudId,selected:x.hudId===MS.hud},(x.name||'HUD')+' (id '+x.hudId+')')));
  const seg=el('div',{class:'seg'},[['ui','Interfaz (widgets)'],['code','Script']].map(([k,t])=>el('button',{class:MS.sub===k?'on':'',onclick:()=>{MS.sub=k;render()}},t)));
  const ren=el('button',{class:'ghost',onclick:()=>{const n=prompt('Nuevo nombre del HUD',h.name||'');if(n===null)return;if(MAPS.renameHud(MAP,h.hudId,n)){save();render()}else toast('Nombre no válido','err')}},'Renombrar HUD');
  const card=el('div',{class:'card'},el('div',{class:'bar'},el('label',{style:'margin:0'},'HUD ',sel),ren,seg));
  if(MS.sub==='ui'){
    const canvas=el('canvas',{class:'preview'});let errs=h.errors||[];const prob=el('div');let ed;
    const check=()=>{errs=MAPS.setHudText(MAP,h.hudId,h.text);prob.innerHTML='';prob.append(problems(errs,p=>ed.goto&&ed.goto(p.line)));ed.refresh&&ed.refresh();drawPreview(canvas,h.roots)};
    ed=codeEditor(()=>h.text,v=>{h.text=v},null,()=>errs);const hold=el('div',{class:'edholder'},ed);
    hold.addEventListener('input',()=>{clearTimeout(check.t);check.t=setTimeout(check,300)});
    const add=el('select',{onchange:e=>{const v=e.target.value;if(!v)return;const lines={container:'container Nombre pos=0,0 size=100,100',image:'image Nombre pos=0,0 size=100,100 color=#FFFFFF sprite=T_34_M_WS_ICON_SQUARE',label:'label Nombre pos=0,0 size=200,30 text="Texto" font=20 align=center color=#FFFFFF',button:'button Nombre pos=0,0 size=120,50 color=#FFFFFF01'};ed.insert&&ed.insert(lines[v]);e.target.value=''}},el('option',{value:''},'＋ Widget…'),['container','image','label','button'].map(k=>el('option',{value:k},k)));
    const reset=el('button',{class:'ghost',onclick:()=>{if(!confirm('¿Descartar los cambios de la interfaz de este HUD?'))return;MAPS.setHudText(MAP,h.hudId,h.baseText);render()}},'Descartar cambios');
    const visual=el('button',{class:'primary',onclick:()=>openMapHudUi(h.hudId)},'🖼 Editor visual (pantalla completa)');
    const left=el('div',{},el('div',{class:'bar'},add,reset,visual),hold,prob);
    const right=el('div',{class:'prev'},el('h4',{},'Vista previa (aproximada)'),canvas);
    card.append(el('div',{class:'two'},left,right));setTimeout(check,0);setTimeout(()=>{if(MS.gotoLine){ed.goto&&ed.goto(MS.gotoLine);MS.gotoLine=0}},40);
  }else{
    const recs=MAPS.list(MAP).filter(r=>r.kind==='hud'&&r.hudId===h.hudId&&!r.client);
    if(!recs.length)card.append(el('p',{},'Este HUD no tiene script.'),el('button',{class:'primary',onclick:()=>{if(MAPS.addScript(MAP,'hud',h.hudId)){toast('Script agregado');render()}}},'＋ Agregar script al HUD'));
    else{let cur=MS.sel.hudscript;if(!recs.find(r=>r.gid===cur))cur=recs[0].gid;MS.sel.hudscript=cur;
      if(recs.length>1)card.append(el('label',{},'Script del HUD',el('select',{onchange:e=>{MS.sel.hudscript=e.target.value;render()}},recs.map(r=>el('option',{value:r.gid,selected:r.gid===cur},r.label+' · '+r.gid.slice(3,11))))));
      card.append(graphPanel(recs.find(r=>r.gid===cur)))}
  }
  root.append(card);return root;
}

const FS={q:'',r:'',cs:false,ww:false,re:false,sc:true,hd:true,risky:false,msg:null,err:''};
function fsRegex(){FS.err='';if(!FS.q)return null;let src=FS.re?FS.q:FS.q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');if(FS.ww)src='\\b(?:'+src+')\\b';try{return new RegExp(src,FS.cs?'g':'gi')}catch(e){FS.err=e.message;return null}}
function fsCollect(){
  const re=fsRegex();const items=[];if(!re||!MAP)return items;
  const scan=(label,text,extra)=>{const hits=[];let total=0;text.split('\n').forEach((ln,i)=>{re.lastIndex=0;let m,c=0;while((m=re.exec(ln))){c++;if(m[0]==='')re.lastIndex++;if(c>200)break}if(c){total+=c;hits.push({line:i+1,text:ln,count:c})}});if(total)items.push(Object.assign({label,text,hits,total},extra))};
  if(FS.sc)for(const rec of MAPS.list(MAP))scan(rec.label,MAPS.current(MAP,rec.gid),{type:'script',gid:rec.gid,level:MAPS.code(MAP,rec.gid).level});
  if(FS.hd)for(const h of MAP.huds)scan('Interfaz del HUD «'+(h.name||('HUD '+h.hudId))+'»',h.text,{type:'hud',hudId:h.hudId});
  return items;
}
const fsRepl=t=>{const re=fsRegex();return FS.re?t.replace(re,FS.r):t.replace(re,()=>FS.r)};
function fsDo(items){
  let n=0,files=0;const skipped=[],bad=[];
  for(const it of items){
    const nt=fsRepl(it.text);if(nt===it.text)continue;
    if(it.type==='script'){
      if(it.level==='bad'&&!FS.risky){skipped.push(it.label);continue}
      const r=MAPS.apply(MAP,it.gid,nt);if(r.errors.length){bad.push({label:it.label,msg:'línea '+r.errors[0].line+': '+r.errors[0].msg});continue}
    }else{
      const old=it.text;const errs=MAPS.setHudText(MAP,it.hudId,nt);const e=errs.find(x=>x.level==='error');
      if(e){MAPS.setHudText(MAP,it.hudId,old);bad.push({label:it.label,msg:'línea '+e.line+': '+e.msg});continue}
    }
    n+=it.total;files++;
  }
  FS.msg={n,files,skipped,bad};
}
function fsJump(it,line){MS.gotoLine=line;if(it.type==='script'){MS.sel.all=it.gid;A.S().tab='mapcode'}else{MS.hud=it.hudId;MS.sub='ui';A.S().tab='mhud'}save();render()}
function lineMarks(text,re){const sp=el('span',{class:'fl'});let p=0,m;re.lastIndex=0;while((m=re.exec(text))){if(m[0]===''){re.lastIndex++;continue}sp.append(text.slice(p,m.index),el('mark',{},m[0]));p=m.index+m[0].length}sp.append(text.slice(p));return sp}
function viewFind(){
  const root=el('section',{class:'view'});if(!MAP){root.append(noMapCard());return root}
  root.append(mapHeader());
  const out=el('div');
  const q=el('input',{id:'fq',placeholder:'Buscar (texto o id)…',value:FS.q,oninput:e=>{FS.q=e.target.value;FS.msg=null;draw()}});
  const r=el('input',{id:'fr',placeholder:'Reemplazar por…',value:FS.r,oninput:e=>{FS.r=e.target.value;draw()}});
  const ck=(k,t,title)=>el('label',{class:'chk',title:title||''},el('input',{type:'checkbox',checked:FS[k],onchange:e=>{FS[k]=e.target.checked;FS.msg=null;draw()}}),' '+t);
  const items=()=>fsCollect();
  function draw(){
    out.textContent='';const its=items();const re=fsRegex();
    if(FS.err)out.append(banner('warn','Expresión regular no válida: '+FS.err));
    if(FS.msg){const m=FS.msg;const b=el('div',{class:'banner '+(m.bad.length?'warn':'ok')},m.n+' reemplazo(s) en '+m.files+' elemento(s). Pulsa «Guardar mapa» para descargar el .zip.');out.append(b);
      if(m.skipped.length)out.append(banner('warn','Omitidos por fidelidad dudosa (marca «Incluir scripts de fidelidad dudosa» para forzarlos): '+m.skipped.join(', ')));
      m.bad.forEach(x=>out.append(banner('err','No se pudo reemplazar en «'+x.label+'» – '+x.msg)))}
    if(!re){out.append(el('p',{class:'muted'},'Escribe lo que buscas. Busca en el código de todos los scripts del mapa y en las interfaces de los HUDs.'));return}
    const total=its.reduce((a,x)=>a+x.total,0);
    out.append(el('div',{class:'bar'},el('b',{},total+' coincidencia(s) en '+its.length+' elemento(s)'),
      el('button',{class:'primary',disabled:!total,onclick:()=>{if(!confirm('¿Reemplazar '+total+' coincidencia(s) en '+its.length+' elemento(s)?'))return;fsDo(items());draw()}},'Reemplazar todo')));
    its.forEach(it=>{
      const card=el('div',{class:'card fcard'},el('div',{class:'bar'},el('b',{},it.label),el('small',{class:'muted'},it.total+' coincidencia(s)'+(it.type==='script'&&it.level==='bad'?' · fidelidad dudosa':'')),
        el('button',{class:'ghost small',onclick:()=>{const nt=fsRepl(it.text);if(nt===it.text)return;fsDo([it]);draw()}},'Reemplazar aquí')));
      it.hits.slice(0,12).forEach(h=>{
        const row=el('div',{class:'frow',onclick:()=>fsJump(it,h.line)},el('span',{class:'pl'},'línea '+h.line),lineMarks(h.text,re));
        if(FS.r!==''||true){const nl=FS.re?h.text.replace(re,FS.r):h.text.replace(re,()=>FS.r);if(nl!==h.text)row.append(el('span',{class:'fl nw'},'→ '+nl))}
        card.append(row)});
      if(it.hits.length>12)card.append(el('small',{class:'muted'},'… y '+(it.hits.length-12)+' línea(s) más'));
      out.append(card)});
  }
  root.append(el('div',{class:'card'},el('h3',{},'Buscar y reemplazar en todo el mapa'),
    el('div',{class:'two2'},el('label',{},'Buscar',q),el('label',{},'Reemplazar',r)),
    el('div',{class:'bar'},ck('cs','Distinguir mayúsculas'),ck('ww','Palabra completa'),ck('re','Expresión regular'),ck('sc','Scripts'),ck('hd','Interfaces de HUD'),ck('risky','Incluir scripts de fidelidad dudosa','Los scripts «bad» se recompilan enteros al reemplazar')),
    el('small',{class:'muted'},'Atajo: Ctrl+Shift+H en cualquier parte. Dentro de un editor, Ctrl+Shift+L selecciona todas las coincidencias (varios cursores) y Ctrl+D agrega la siguiente.')),out);
  draw();return root;
}
const INS={files:[],name:'',raw:null,zip:false,sel:0,mode:'info',filter:'',page:0,cache:{}};
const isZip=u=>u.length>22&&u[0]===0x50&&u[1]===0x4b;
async function openInspect(file){
  try{const u=new Uint8Array(await file.arrayBuffer());let files;
    if(isZip(u))files=CTS.zipRead(u).filter(e=>!e.dir).map(e=>({name:e.name,data:e.data}));else files=[{name:file.name,data:u}];
    Object.assign(INS,{files,name:file.name,raw:u,zip:isZip(u),sel:0,mode:'info',filter:'',page:0,cache:{}});
    A.S().tab='inspect';save();render();toast('Abierto: '+file.name,'ok')}
  catch(e){toast('No se pudo abrir: '+e.message,'err')}
}
function findPngs(u){const out=[];let i=0;const sg=[0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a];
  while((i=u.indexOf(0x89,i))>=0){let ok=i+8<u.length;for(let k=0;ok&&k<7;k++)if(u[i+1+k]!==sg[k])ok=false;if(!ok){i++;continue}
    let j=i+8,end=-1;while(j+12<=u.length){const len=((u[j]<<24)|(u[j+1]<<16)|(u[j+2]<<8)|u[j+3])>>>0;const t=String.fromCharCode(u[j+4],u[j+5],u[j+6],u[j+7]);j+=12+len;if(t==='IEND'){end=j;break}if(j>u.length)break}
    if(end>0){out.push(u.subarray(i,end));i=end}else i+=8}
  return out}
const hex=(u,n)=>Array.from(u.subarray(0,n),b=>b.toString(16).padStart(2,'0')).join('');
const printable=s=>s.length>0&&!/[\x00-\x08\x0b\x0c\x0e-\x1f�]/.test(s);
function validPB(u){if(!u.length)return null;let F;try{F=CTS.fields(u)}catch(e){return null}let n=0;for(const f of F){if(f.f<1||f.f>5000)return null;n+=f.raw.length}if(n!==u.length)return null;return F}
function dumpGraph(v,ind,out,key,lim){if(out.length>lim)return;const pad='  '.repeat(ind),[t,x]=v;const k=key===null?'':key+': ';
  if(t==='o'){if(!x.length){out.push(pad+k+'{}');return}out.push(pad+k+'{');x.forEach(([kk,vv])=>dumpGraph(vv,ind+1,out,kk,lim));out.push(pad+'}')}
  else if(t==='a'){if(!x.length){out.push(pad+k+'[]');return}out.push(pad+k+'[ // '+x.length);x.forEach((vv,i)=>dumpGraph(vv,ind+1,out,i,lim));out.push(pad+']')}
  else if(t==='s')out.push(pad+k+JSON.stringify(x.length>300?x.slice(0,300)+'…':x));
  else if(t==='x6'||t==='x7')out.push(pad+k+'('+x.join(', ')+')');
  else out.push(pad+k+String(x)+(t==='l'||t==='f'||t==='b'?'  ['+t+']':''));}
function tryGraph(u){try{const dv=new DataView(u.buffer,u.byteOffset,u.byteLength);const n=dv.getInt32(0,true);if(n<0||n>100000)return null;const g=CTS.parseGraph(u);if(!g.length||!g.every(([k])=>/^[\w.\-]{1,60}$/.test(k)))return null;return g}catch(e){return null}}
function dumpPB(u,ind,out,lim,depth){
  const F=validPB(u);if(!F)return false;const pad='  '.repeat(ind);
  for(const f of F){if(out.length>lim)return true;
    if(f.w===0)out.push(pad+'f'+f.f+': '+f.pl);
    else if(f.w===5){const dv=new DataView(f.pl.buffer,f.pl.byteOffset,4);out.push(pad+'f'+f.f+': 0x'+hex(f.pl,4)+'  (i32 '+dv.getInt32(0,true)+', float '+dv.getFloat32(0,true).toPrecision(7)+')')}
    else if(f.w===1)out.push(pad+'f'+f.f+': 0x'+hex(f.pl,8)+'  (8 bytes)');
    else dumpBlob('f'+f.f,f.pl,ind,out,lim,depth);}
  return true;
}
function dumpBlob(key,pl,ind,out,lim,depth){
  const pad='  '.repeat(ind);
  if(!pl.length){out.push(pad+key+': ""');return}
  if(pl[0]===0x1f&&pl[1]===0x8b){let raw;try{raw=CTS.gunzip(pl)}catch(e){out.push(pad+key+': gzip dañado ('+pl.length+' bytes)');return}
    const g=tryGraph(raw);out.push(pad+key+': gzip '+pl.length+' → '+raw.length+' bytes'+(g?' · grafo binario':''));
    if(g){g.forEach(([k,v])=>dumpGraph(v,ind+1,out,k,lim));return}
    if(depth<12&&dumpPB(raw,ind+1,out,lim,depth+1))return;out.push(pad+'  bytes '+hex(raw,48)+(raw.length>48?'…':''));return}
  if(pl[0]===0x89&&pl[1]===0x50&&pl[2]===0x4e&&pl[3]===0x47){out.push(pad+key+': imagen PNG ('+pl.length+' bytes)');return}
  let s=null;try{s=new TextDecoder('utf-8',{fatal:true}).decode(pl)}catch(e){}
  if(s!==null&&printable(s)){out.push(pad+key+': '+JSON.stringify(s.length>400?s.slice(0,400)+'…':s));return}
  const g=pl.length>8?tryGraph(pl):null;if(g){out.push(pad+key+': grafo binario ('+pl.length+' bytes)');g.forEach(([k,v])=>dumpGraph(v,ind+1,out,k,lim));return}
  if(depth<12){const mark=out.length;out.push(pad+key+' ('+pl.length+' bytes):');if(dumpPB(pl,ind+1,out,lim,depth+1))return;out.length=mark}
  out.push(pad+key+': bytes['+pl.length+'] '+hex(pl,48)+(pl.length>48?'…':''));
}
function dumpFile(f){
  if(INS.cache[f.name])return INS.cache[f.name];const u=f.data,out=[],lim=60000;
  try{
    if(u.length>=2&&u[0]===0x1f&&u[1]===0x8b){dumpBlob('gzip',u,0,out,lim,0)}
    else{let s=null;try{s=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){}
      if(s!==null&&printable(s)&&(u.length<2||!validPB(u)||/^[\s{\["]/.test(s))){out.push(...s.split('\n'))}
      else{const g=u.length>8?tryGraph(u):null;if(g)g.forEach(([k,v])=>dumpGraph(v,0,out,k,lim));else if(!dumpPB(u,0,out,lim,0)){const pn=findPngs(u);if(pn.length){let o=0;pn.forEach((x,i)=>{o=u.indexOf(x[0],o);out.push('imagen PNG #'+(i+1)+': '+x.length+' bytes (desplazamiento '+u.indexOf(0x89,o)+')');o+=x.length})}else out.push('(formato no reconocido: mira la pestaña Hex)')}}}
  }catch(e){out.push('Error al analizar: '+e.message)}
  if(out.length>lim)out.push('… (volcado cortado en '+lim+' líneas; usa el filtro o Descargar volcado)');
  return INS.cache[f.name]=out;
}
function hexLines(u,page){const PS=16384,st=page*PS,out=[];for(let o=st;o<Math.min(u.length,st+PS);o+=16){const ch=u.subarray(o,Math.min(u.length,o+16));out.push(o.toString(16).padStart(8,'0')+'  '+Array.from(ch,b=>b.toString(16).padStart(2,'0')).join(' ').padEnd(47)+'  '+Array.from(ch,b=>b>31&&b<127?String.fromCharCode(b):'.').join(''))}return out}
function kindOf(f){const u=f.data;if(u[0]===0x89&&u[1]===0x50)return'Imagen PNG';if(u[0]===0x1f&&u[1]===0x8b)return'gzip';if(isZip(u))return'zip';
  let s=null;try{s=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){}if(s!==null&&printable(s)&&/^\s*[\[{]/.test(s))return'JSON / texto';if(s!==null&&printable(s)&&!validPB(u))return'Texto';if(u.length>8&&tryGraph(u))return'Grafo binario';if(validPB(u))return'Protobuf (Craftland)';return'Binario'}
function infoRows(f){
  const rows=[['Archivo',f.name],['Tamaño',f.data.length.toLocaleString()+' bytes'],['Tipo detectado',kindOf(f)]];
  const out=[];const N=f.name.split('/').pop();
  if(/\.meta$/.test(N)&&validPB(f.data)){const F=validPB(f.data);const g=n=>{const x=F.find(y=>y.f===n);return x&&x.w===2?new TextDecoder().decode(x.pl):null};
    if(g(2))rows.push(['Nombre del mapa',g(2)]);if(g(3))rows.push(['Descripción',g(3)]);
    const t=F.find(y=>y.f===9&&y.w===0);if(t&&t.pl>1e9&&t.pl<3e9)rows.push(['Fecha (campo 9)',new Date(t.pl*1000).toLocaleString()])}
  if(/\.json$/.test(N)){try{const j=JSON.parse(new TextDecoder().decode(f.data));for(const[k,v]of Object.entries(j))if(typeof v==='number'&&v>1e9&&v<3e9)rows.push([k+' (fecha)',new Date(v*1000).toLocaleString()])}catch(e){}}
  return rows;
}
function mapInfo(){
  const pd=INS.files.find(f=>/ProjectData_slot_(\d+)\.bytes$/.test(f.name));if(!pd)return null;
  const slot=+/ProjectData_slot_(\d+)\.bytes$/.exec(pd.name)[1];
  const meta=INS.files.find(f=>/ProjectData_slot_\d+\.meta$/.test(f.name));
  const card=el('div',{class:'card'},el('h3',{},'Este .zip es un mapa de Craftland'));
  const rows=[['Ranura (slot)',String(slot)],['Archivos',INS.files.length+' ('+INS.files.map(f=>f.name.split('/').pop()).join(', ')+')']];
  if(meta){const F=validPB(meta.data);if(F){const g=n=>{const x=F.find(y=>y.f===n);return x&&x.w===2?new TextDecoder().decode(x.pl):null};if(g(2))rows.unshift(['Nombre',g(2)]);if(g(3))rows.splice(1,0,['Descripción',g(3)])}}
  card.append(el('table',{class:'kv'},rows.map(([k,v])=>el('tr',{},el('th',{},k),el('td',{},v)))));
  const allp=[];INS.files.filter(f=>/SceneReview/.test(f.name)).forEach(f=>findPngs(f.data).forEach(p=>allp.push(p)));
  if(allp.length){card.append(el('h4',{},'Imágenes de SceneReview ('+allp.length+')'));const g=el('div',{class:'imggrid'});allp.slice(0,24).forEach((p,i)=>{const url=URL.createObjectURL(new Blob([p],{type:'image/png'}));g.append(el('a',{href:url,download:'SceneReview_'+(i+1)+'.png',title:'Descargar'},el('img',{src:url,loading:'lazy'}),el('small',{},(p.length/1024).toFixed(0)+' KB')))});card.append(g)}
  const ns=el('input',{type:'number',min:1,max:99,value:slot,style:'width:90px'});
  card.append(el('div',{class:'bar'},
    el('button',{class:'primary',onclick:async()=>{try{await openMapFile(new File([INS.raw],INS.name,{type:'application/zip'}));A.S().tab='mapcode';save();render()}catch(e){toast(e.message,'err')}}},'Abrir en los editores de mapa'),
    el('label',{style:'margin:0'},'Cambiar a ranura ',ns),
    el('button',{onclick:async()=>{const n=Math.max(1,Math.min(99,+ns.value|0));if(n===slot){toast('Ya está en esa ranura','err');return}
      const ents=INS.files.map(f=>{let name=f.name.replace(/(_slot_)\d+/,'$1'+n).replace(/((?:UserLevelData_C|UserLevelData|SceneReview)_)\d+(?=\.bytes)/,'$1'+n);let data=f.data;
        if(/\.json$/.test(name)){const t=new TextDecoder().decode(data).replace(/("MJNLFOEDNDI"\s*:\s*)\d+/,'$1'+n);data=new TextEncoder().encode(t)}return{name,data}});
      const zip=await CTS.zipWrite(ents,true);download(safeName(INS.name.replace(/\.zip$/i,''))+' (ranura '+n+').zip',zip,'application/zip');toast('Zip con ranura '+n+' generado (función experimental: prueba el mapa en el juego)','ok')}},'Descargar con otra ranura')));
  return card;
}
function viewInspect(){
  const root=el('section',{class:'view'});
  const pick=el('label',{class:'btn primary'},'Abrir archivo…',el('input',{type:'file',accept:'.zip,.bytes,.meta,.json,.txt',hidden:true,onchange:e=>{if(e.target.files[0])openInspect(e.target.files[0]);e.target.value=''}}));
  if(!INS.files.length){
    const dz=el('div',{class:'card dropz'},el('h3',{},'Inspector de archivos'),el('p',{class:'muted'},'Abre un .zip de mapa o plantilla, o cualquier .bytes / .meta / .json suelto. '),pick,el('p',{class:'muted'},'También puedes arrastrar el archivo aquí.'));
    ['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));dz.addEventListener('dragleave',()=>dz.classList.remove('over'));
    dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');const f=e.dataTransfer.files[0];if(f)openInspect(f)});
    root.append(dz);return root}
  const f=INS.files[INS.sel]||INS.files[0];
  const list=el('div',{class:'flist'},INS.files.map((x,i)=>el('button',{class:'row'+(i===INS.sel?' on':''),onclick:()=>{INS.sel=i;INS.page=0;INS.filter='';render()}},el('b',{},x.name.split('/').pop()),el('small',{},x.data.length.toLocaleString()+' B'))));
  const seg=el('div',{class:'seg'},[['info','Información'],['dump','Código / estructura'],['hex','Hex']].map(([k,t])=>el('button',{class:INS.mode===k?'on':'',onclick:()=>{INS.mode=k;render()}},t)));
  const main=el('div',{class:'card'},el('div',{class:'bar'},el('b',{},INS.name),pick,seg,
    el('button',{class:'ghost',onclick:()=>download(safeName(f.name.split('/').pop()),f.data,'application/octet-stream')},'Descargar este archivo')));
  if(INS.mode==='info'){
    main.append(el('table',{class:'kv'},infoRows(f).map(([k,v])=>el('tr',{},el('th',{},k),el('td',{},v)))));
    const pngs=findPngs(f.data);
    if(pngs.length){main.append(el('h4',{},'Imágenes encontradas ('+pngs.length+')'));const g=el('div',{class:'imggrid'});
      pngs.forEach((p,i)=>{const url=URL.createObjectURL(new Blob([p],{type:'image/png'}));g.append(el('a',{href:url,download:safeName(f.name.split('/').pop())+'_'+(i+1)+'.png',title:'Descargar'},el('img',{src:url,loading:'lazy'}),el('small',{},(p.length/1024).toFixed(0)+' KB')))});main.append(g)}
    const mi=mapInfo();if(mi)root.append(mi);
  }else if(INS.mode==='dump'){
    const all=dumpFile(f);const holder=el('div',{class:'edholder'});const cnt=el('small',{class:'muted'});
    const show=()=>{const q=INS.filter.toLowerCase();let lines=all;if(q){lines=[];all.forEach((l,i)=>{if(l.toLowerCase().includes(q))lines.push((i+1)+': '+l)})}
      cnt.textContent=q?lines.length+' línea(s) con «'+INS.filter+'» / '+all.length:all.length+' línea(s)';
      holder.textContent='';holder.append(codeEditor(()=>lines.join('\n'),()=>{},null,()=>[],{readonly:true}))};
    main.append(el('div',{class:'bar'},el('input',{placeholder:'Filtrar líneas…',value:INS.filter,style:'max-width:280px',oninput:e=>{INS.filter=e.target.value;clearTimeout(show.t);show.t=setTimeout(show,250)}}),cnt,
      el('button',{class:'ghost',onclick:()=>download(safeName(f.name.split('/').pop())+'.txt',new TextEncoder().encode(all.join('\n')),'text/plain')},'Descargar volcado .txt')),holder,
      el('small',{class:'muted'},'Solo lectura.'));show();
  }else{
    const PS=16384,pages=Math.max(1,Math.ceil(f.data.length/PS));
    main.append(el('div',{class:'bar'},el('button',{disabled:INS.page<=0,onclick:()=>{INS.page--;render()}},'← Anterior'),el('small',{class:'muted'},'Bloque '+(INS.page+1)+' / '+pages+' (16 KB)'),el('button',{disabled:INS.page>=pages-1,onclick:()=>{INS.page++;render()}},'Siguiente →')),
      el('div',{class:'edholder'},codeEditor(()=>hexLines(f.data,INS.page).join('\n'),()=>{},null,()=>[],{readonly:true})));
  }
  root.append(el('div',{class:'two3'},list,main));
  return root;
}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&/^[hHfF]$/.test(e.key)){e.preventDefault();const t=document.activeElement;
    if(t&&t.tagName==='TEXTAREA'){const s=t.value.slice(t.selectionStart,t.selectionEnd);if(s&&!s.includes('\n')){FS.q=s;FS.msg=null}}
    A.S().tab='find';save();render();setTimeout(()=>{const i=$('#fq');if(i){i.focus();i.select()}},0)}
});
(function(){const i=$('#impins');if(i)i.addEventListener('change',async e=>{const f=e.target.files[0];if(f)await openInspect(f);e.target.value=''})})();


function viewCreator(){
  const root=el('section',{class:'view creator-library'});
  root.innerHTML='<div class="creator-head"><div><h1>Biblioteca del creador</h1><p class="muted">Contenido publicado en el repositorio. Solo lectura.</p></div><button class="ghost small" id="creator-refresh">↻ Actualizar</button></div><div id="creator-library-content"><p class="muted">Cargando biblioteca…</p></div>';
  if(G.CTS_LIBRARY_RENDER) G.CTS_LIBRARY_RENDER(root);
  return root;
}
function render(){
  const St=A.S();const main=$('#main');main.innerHTML='';
  $$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===St.tab));
  main.append(({script:viewScript,hud:viewHud,mapcode:viewMapCode,global:viewGlobal,team:viewTeam,player:viewPlayer,client:viewClient,mhuds:viewMapHuds,mhud:viewMapHud,find:viewFind,inspect:viewInspect,cat:viewCatalog,manual:viewManual,creator:viewCreator}[St.tab]||viewScript)());
}
G.CTSRender=render;
function init(){
  A.load();const St=A.S();
  $$('#tabs button').forEach(b=>b.addEventListener('click',()=>{St.tab=b.dataset.tab;save();render()}));
  $('#imp').addEventListener('change',async e=>{const f=e.target.files[0];if(f)await A.importZip(f);e.target.value=''});
  $('#impmap').addEventListener('change',async e=>{const f=e.target.files[0];if(f){await openMapFile(f);if(!['mapcode','global','team','player','mhuds','mhud'].includes(St.tab)){St.tab='mapcode';save();render()}}e.target.value=''});
  $('#reset').addEventListener('click',()=>{if(confirm('Se borrarán los textos guardados en este navegador. ¿Continuar?')){localStorage.removeItem('cts_estado_v1');location.reload()}});
  render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
try{const e=JSON.parse(localStorage.getItem('cte_envio')||'null');if(e&&e.data&&Date.now()-e.t<3600000){localStorage.removeItem('cte_envio');setTimeout(async()=>{try{const u=Uint8Array.from(atob(e.data),c=>c.charCodeAt(0));await A.importZip(new File([u],e.name,{type:'application/zip'}))}catch(err){A.toast('No se pudo abrir lo enviado: '+err.message,'err')}},400)}else if(e)localStorage.removeItem('cte_envio')}catch(e){}
})(window);


window.CTS_MANUAL="<h1>Idioma</h1>\n<p>Con el selector <b>ES / EN</b> de la barra superior cambias la interfaz entre español e inglés. Los nombres de bloques y el código siguen en inglés porque es lo que entiende Craftland.</p>\n<h1>Buscar y reemplazar, multicursor e Inspector</h1>\n<ul>\n<li><b>Buscar y reemplazar</b> (Ctrl+Shift+H en cualquier parte): busca en todos los scripts y en las interfaces de HUD del mapa abierto. Opciones: distinguir mayúsculas, palabra completa y expresión regular. <b>Reemplazar todo</b> aplica el cambio al mapa (luego pulsa <b>Guardar mapa</b>). Los scripts de fidelidad «bad» se omiten salvo que marques la opción.</li>\n<li><b>Ctrl+Shift+L</b> dentro de cualquier editor de código selecciona <b>todas las coincidencias</b> del texto seleccionado (o de la palabra bajo el cursor) como varios cursores, igual que en VS Code: escribe para cambiarlas todas y Esc para salir. <b>Ctrl+D</b> agrega la siguiente coincidencia.</li>\n<li><b>Inspector</b>: abre por sí solo cualquier .zip, .bytes, .meta o .json (no necesita mapa). Muestra información, las imágenes PNG que contenga (p. ej. SceneReview), la estructura en forma de código (campos protobuf y grafos de scripts; los bloques gzip se abren solos; filtro de líneas; descarga en .txt) y una vista hexadecimal. En los zips de mapa puedes abrirlos en los editores de mapa o descargarlos con otra ranura (experimental).</li>\n</ul>\n<h1>Mapas (.zip)</h1>\n<p>Con <b>Abrir mapa .zip</b> cargas un mapa de Craftland. Las pestañas 3 a 8 editan, <b>solo por código</b>, el código del mapa, los scripts Global/Equipo/Jugador, los HUDs del mapa y sus scripts. <b>Aplicar al mapa</b> guarda el borrador y <b>Guardar mapa (.zip)</b> descarga <code>&lt;nombre&gt; (editado).zip</code> con tamaño y MD5 recalculados. Los scripts que no editas conservan sus bytes originales. Si un script aparece con fidelidad «bad», no se puede reconstruir al 100%: edítalo solo si es necesario. Haz siempre copia del mapa original; el archivo UserLevelData no se regenera. <b>Aprender bloques (.bytes)</b> añade bloques desconocidos al catálogo.</p>\n<h1>Manual del Taller de Plantillas</h1>\n<p>Esta aplicación crea y edita <b>plantillas de scripts (Fn)</b> y <b>plantillas de HUD</b> para Craftland, como archivos <code>.zip</code> con el mismo formato que usa el juego. Todo ocurre en tu dispositivo: no necesita internet ni instalar nada. Funciona en PC y en celular (abre el archivo <code>.html</code> con cualquier navegador).</p>\n<div class=\"note\">Escribes el programa como <b>código</b> (parecido a Python) o con <b>bloques apilados</b> (una fila por instrucción). Los dos modos son el mismo texto: puedes cambiar de uno a otro cuando quieras.</div>\n\n<h2>1. Inicio rápido</h2>\n<ol>\n<li>Abre la pestaña <b>Scripts (Fn)</b> o <b>HUDs</b>.</li>\n<li>Escribe el nombre de tu plantilla (será también el nombre del <code>.zip</code>).</li>\n<li>Elige con qué empezar: <i>Fn con retorno</i>, <i>Fn sin retorno</i>, un <i>evento</i> (Al iniciar, Al pulsar botón, personalizado) u <i>otro bloque</i>.</li>\n<li>Escribe tu código. El panel de abajo te muestra errores (rojo) y avisos (amarillo) con el número de línea.</li>\n<li>Opcional: elige una imagen de portada de tu dispositivo.</li>\n<li>Pulsa <b>Generar plantilla .zip</b>. Copia el <code>.zip</code> a la carpeta de plantillas del juego (<code>BlockTemplate</code> para scripts, <code>HudTemplate</code> para HUDs).</li>\n</ol>\n\n<h2>2. El lenguaje</h2>\n<h3>Estructura y sangría</h3>\n<p>Cada línea es una instrucción. Los bloques internos van con <b>4 espacios</b> de sangría después de una línea que termina en <code>:</code>. Los comentarios empiezan con <code>#</code>. Una línea vacía bloque se escribe <code>pass</code>.</p>\n<pre data-ex=\"script\"># Fn con retorno\nfn Doble(x: Int) -> Int:\n    return x * 2\n\n# Fn sin retorno\nfn Saludar(nombre: String):\n    PrintString(\"Hola \" + nombre)\n    wait(250)</pre>\n<h3>Tipos</h3>\n<p><code>Int</code> (entero), <code>Float</code> (decimal), <code>String</code> (texto), <code>Bool</code> (verdadero/falso), <code>List</code>, <code>Vector3</code>, <code>Vector2</code> y <code>any</code> (cualquiera). También puedes escribir otros tipos del juego (<code>Player</code>, <code>CustomHud</code>, <code>HudWidget</code>…).</p>\n<h3>Variables</h3>\n<table><tr><th>Forma</th><th>Qué hace</th></tr>\n<tr><td><code>var x: Int = 5</code></td><td>Declara una variable local (DefLocalVar). Sin <code>= valor</code> queda sin inicializar.</td></tr>\n<tr><td><code>x = x + 1</code> · <code>x += 1</code> · <code>x -= 1</code></td><td>Asigna a una variable local (SetLocalVar). <code>*=</code> y <code>/=</code> se expanden solos.</td></tr>\n<tr><td><code>graphvar Puntos: Int = 0</code></td><td>Declara una variable de grafo (solo en HUDs). Se usa con arroba: <code>@Puntos = @Puntos + 1</code>.</td></tr>\n<tr><td><code>`Nombre con espacios`</code></td><td>Los nombres con espacios o símbolos van entre comillas invertidas.</td></tr>\n<tr><td><code>ref(x, \"Float\")</code></td><td>Referencia a una variable con otra etiqueta de tipo interna (aparece al importar plantillas).</td></tr></table>\n<h3>Expresiones</h3>\n<p>Números (<code>3</code>, <code>0.5</code>), textos (<code>\"hola\"</code>), <code>true</code>/<code>false</code>, <code>null</code>, operadores <code>+ - * / %</code>, comparaciones <code>== != &lt; &lt;= &gt; &gt;=</code>, lógica <code>and or not</code>, índices <code>lista[0]</code>, vectores <code>vec3(0, 1, 0)</code>, y llamadas a bloques o Fn: <code>ArrayLength(lista)</code>. Si uno de los lados de un <code>+</code> es texto, se une como texto (StrConcat). <code>expr as Tipo</code> fuerza la etiqueta de tipo del conector.</p>\n<h3>Control de flujo</h3>\n<pre data-ex=\"script\">fn Demo(n: Int) -> Int:\n    var total: Int = 0\n    for i in range(0, n, 1):\n        if i % 2 == 0:\n            total += i\n        elif i == 7:\n            total -= 1\n        else:\n            pass\n    var k: Int = 0\n    while k &lt; 3:\n        k += 1\n        if k == 2:\n            break\n    return total</pre>\n<p><code>for i in range(inicio, fin, paso)</code> recorre mientras <code>i &lt; fin</code>. <code>foreach (elemento: any, indice: Int) in lista:</code> recorre una lista. <code>wait(milisegundos)</code> espera; <code>wait_frame()</code> espera un cuadro. <code>break</code> sale del bucle; <code>return</code> (sin valor) termina una Fn sin retorno.</p>\n<h3>Funciones (Fn)</h3>\n<p><b>Con retorno:</b> <code>fn Nombre(a: Int) -> Tipo:</code> y la <u>última línea</u> debe ser <code>return valor</code>. Se usa dentro de una expresión: <code>x = Nombre(3)</code>. <b>Sin retorno:</b> <code>fn Nombre(a: Int):</code>; se llama como instrucción: <code>Nombre(3)</code>.</p>\n<h3>Variables de salida</h3>\n<p>Algunos bloques entregan variables (clonar, crear widgets, convertir texto…). Se declaran en la misma línea: <code>var copia: any = CloneEntity(original)</code> · <code>var ok: Bool, valor: Int = String2Int(texto)</code>.</p>\n<h3>Propiedades de entidades</h3>\n<pre data-ex=\"script\">fn Demo2(hud: any):\n    set(hud, \"HudLabelWidget\", \"HudLabelWidget.Text\", \"Hola\")\n    var pos: Vector3 = get(hud, \"HudEmptyWidget\", \"HudWidget.AnchorPosition\")\n    VectorSetY(pos, 10)\n    set(hud, \"HudEmptyWidget\", \"HudWidget.AnchorPosition\", pos)</pre>\n<p><code>set(entidad, \"Clase\", \"Propiedad\", valor)</code> es Establecer propiedad y <code>get(entidad, \"Clase\", \"Propiedad\")</code> es Obtener propiedad. Si la propiedad no aparece en el catálogo recibes un <b>aviso</b> (no un error): puede existir en el juego. Búscala en la pestaña <b>Catálogo</b> o agrégala.</p>\n<h3>Eventos y secuencias</h3>\n<table><tr><th>Escribes</th><th>Bloque</th></tr>\n<tr><td><code>on awake:</code></td><td>Al iniciar (OnAwake)</td></tr>\n<tr><td><code>on update:</code></td><td>Cada cuadro (OnUpdate)</td></tr>\n<tr><td><code>on press(\"Box/Boton\", jugador):</code> o <code>on press(42, jugador):</code></td><td>Al pulsar un botón del HUD. En HUDs puedes usar la ruta del widget; en scripts usa el número de id.</td></tr>\n<tr><td><code>on release(…)</code></td><td>Al soltar un botón</td></tr>\n<tr><td><code>on custom(\"uid\", a, b):</code></td><td>Al recibir un evento personalizado con parámetros</td></tr>\n<tr><td><code>dispatch(\"uid\", x, y)</code></td><td>Envía un evento personalizado</td></tr>\n<tr><td><code>start Bloque(args):</code></td><td>Empieza una secuencia con cualquier bloque del catálogo</td></tr></table>\n<pre data-ex=\"script\">on awake:\n    wait_frame()\n    PrintString(\"Listo\")\n\non custom(\"e312b280-0000-0000-0000-000000000000\", a, b):\n    PrintString(\"Llegó un evento\")</pre>\n<h3>Bloques del catálogo</h3>\n<p>Cualquier bloque se escribe como <code>NombreDelBloque(argumentos)</code>. Usa <b>＋ Bloque</b> para buscarlos e insertarlos con sus parámetros. Los parámetros «fijos» (texto o número) se escriben como literales: <code>TypeEnum(\"CustomHud\")</code>. Un conector vacío se escribe <code>_</code>.</p>\n<h3>Bloques externos</h3>\n<p>Si usas una Fn o variable de grafo que vive fuera de la plantilla (por ejemplo en tu mapa), decláralas sin cuerpo:</p>\n<pre data-ex=\"script\">extern fn MiFnDelMapa(p1: any) id \"FC_00000000-0000-0000-0000-000000000000\"\nextern graphvar @ValorDelMapa: any id \"FC_00000000-0000-0000-0000-000000000001\"\nfn Usar():\n    MiFnDelMapa(@ValorDelMapa)</pre>\n<h3>Desactivar un bloque</h3>\n<p>Antepón <code>disabled</code> a una instrucción para dejarla desactivada (como un bloque apagado en el editor).</p>\n\n<h2>3. Modo Bloques</h2>\n<p>Cada fila es una línea del código. Con <b>→</b> y <b>←</b> cambias la sangría (qué bloque queda dentro de cuál), con <b>↑ ↓</b> la mueves, con <b>＋</b> insertas una instrucción debajo y con <b>✕</b> la eliminas. Escribe en el cuadro de la fila para editarla. El botón <b>＋ Bloque</b> abre el catálogo. En el celular usa este modo: los botones son grandes.</p>\n\n<h2>4. Plantillas de HUD</h2>\n<p>Una plantilla de HUD tiene dos partes: la <b>Interfaz (widgets)</b> y el <b>Script</b>. Los widgets se escriben uno por línea; la sangría indica quién es hijo de quién:</p>\n<pre data-ex=\"hud\">hud name=\"Mi HUD\" id=2 size=1048x590\ncontainer Box pos=0,0 size=100,100\n    image Fondo pos=0,0 size=340,550 color=#1E1E2E sprite=T_34_M_WS_ICON_SQUARE\n    label Titulo pos=0,240 size=300,40 text=\"Hola\" font=26 align=center color=#FFFFFF\n    button Boton pos=0,0 size=200,60 color=#FFFFFF01\n        label Texto pos=0,0 size=200,60 text=\"Tócame\" font=22 align=center color=#FFFFFF</pre>\n<table><tr><th>Atributo</th><th>Significado</th></tr>\n<tr><td><code>pos=x,y</code></td><td>Posición respecto al centro del padre (y positivo = arriba)</td></tr>\n<tr><td><code>size=ancho,alto</code></td><td>Tamaño</td></tr>\n<tr><td><code>color=#RRGGBB</code> o <code>#RRGGBBAA</code></td><td>Color y transparencia. Un botón invisible usa <code>#FFFFFF01</code>.</td></tr>\n<tr><td><code>sprite=Nombre</code> / <code>sprite=*id</code></td><td>Imagen del juego (iconos de ítems: <code>*102000007</code>)</td></tr>\n<tr><td><code>text=\"…\" font=N align=left|center|right</code></td><td>Para <code>label</code></td></tr>\n<tr><td><code>id=N</code></td><td>Opcional. Si lo omites se asigna solo. Al importar se conserva el original.</td></tr>\n<tr><td><code>raw=…</code></td><td>Aparece en widgets importados con datos extra: se conservan tal cual. Bórralo si quieres que se reconstruya con valores estándar.</td></tr></table>\n<p>En el script del HUD, los botones se enlazan por ruta: <code>on press(\"Box/Boton\", jugador):</code>. La ruta empieza en el widget raíz (normalmente <code>Box</code>). Si la ruta no existe en la interfaz recibes un error.</p>\n<div class=\"warnbox\">Un botón creado <u>por script</u> no se puede distinguir al pulsarlo (el evento se enlaza a un widget fijo). Para listas con botones usa filas fijas con paginación.</div>\n\n<h2>5. Portadas</h2>\n<p>Elige una imagen de tu dispositivo; se convierte a PNG del tamaño que usan las plantillas del juego: <b>264×172</b> px para scripts y <b>172×100</b> px para HUDs (formato horizontal). Puedes rellenar recortando, ajustar sin recortar o estirar. Sin imagen se genera una portada automática con el nombre.</p>\n\n<h2>6. Importar plantillas anteriores</h2>\n<p>Pulsa <b>Importar plantilla .zip</b>: si el <code>.zip</code> trae varias plantillas eliges cuál. Se convierte a código (y widgets) editable. La aplicación comprueba que se pueda reconstruir:</p>\n<table><tr><th>Mensaje</th><th>Qué significa</th></tr>\n<tr><td>Importación exacta</td><td>Al exportar se obtiene el mismo contenido.</td></tr>\n<tr><td>Fiel en lógica</td><td>Igual en lógica; pueden cambiar etiquetas internas de tipo o nombres repetidos de variables.</td></tr>\n<tr><td>Usa «Modo seguro»</td><td>Hay construcciones que no se reconstruyen idénticas. Con <b>Modo seguro</b> se exporta el contenido original sin recompilar (solo cambian nombre y portada; en HUDs la interfaz sí se reconstruye).</td></tr></table>\n<p>Los bloques que no estaban en el catálogo se <b>aprenden</b> automáticamente al importar y aparecen en <i>Catálogo → Aprendidos</i>.</p>\n\n<h2>7. Bloques propios</h2>\n<p>En <b>Catálogo</b> puedes agregar bloques nuevos. Debes indicar cómo se guarda cada parámetro:</p>\n<table><tr><th>Clase</th><th>Se guarda como</th></tr>\n<tr><td><code>node</code></td><td>Otro bloque conectado (cualquier expresión)</td></tr>\n<tr><td><code>rawstr</code></td><td>Texto fijo (p. ej. nombre de una propiedad)</td></tr>\n<tr><td><code>rawint</code> / <code>raw1</code></td><td>Número fijo (<code>raw1</code> = enumeración corta de 1 byte)</td></tr>\n<tr><td><code>rawbool</code></td><td>Verdadero/falso fijo</td></tr>\n<tr><td><code>vec3</code></td><td>Vector fijo</td></tr>\n<tr><td><code>outvar</code></td><td>Variable de salida (se declara con <code>var x: Tipo = Bloque(…)</code>)</td></tr>\n<tr><td><code>empty</code></td><td>Conector sin valor</td></tr></table>\n<p>Lo más fácil es <b>importar una plantilla</b> que use el bloque: el taller aprende su estructura solo. Los bloques propios se guardan en el navegador y se pueden exportar/importar como <code>.json</code>.</p>\n\n<h2>8. Errores frecuentes</h2>\n<table><tr><th>Mensaje</th><th>Qué hacer</th></tr>\n<tr><td>La variable «x» no está definida</td><td>Decláraala antes con <code>var x: Tipo = …</code> (o <code>@x</code> si es de grafo).</td></tr>\n<tr><td>«Algo» no es una Fn tuya ni un bloque conocido</td><td>Revisa el nombre (te sugiere el más parecido) o agrégalo al catálogo.</td></tr>\n<tr><td>La Fn tiene retorno y debe terminar con «return valor»</td><td>Pon <code>return …</code> como última línea de la Fn.</td></tr>\n<tr><td>Sangría inesperada</td><td>Usa 4 espacios por nivel y una línea que termine en <code>:</code> antes de indentar.</td></tr>\n<tr><td>Propiedad no vista (aviso)</td><td>No es un error: confirma el nombre en el juego.</td></tr></table>\n\n<h2>9. Límites que debes conocer</h2>\n<ul>\n<li>El taller no ejecuta el juego: valida la <b>forma</b> del programa (sintaxis, nombres, cantidad y tipo de argumentos), no su comportamiento dentro del mapa. Prueba siempre la plantilla en el juego.</li>\n<li>Los operadores <code>-=</code> (código 2) y algunas etiquetas de tipo se infieren de tus plantillas.</li>\n<li>Las listas con elementos literales no existen como bloque: crea una lista vacía <code>[]</code> y usa <code>ListAppend</code>.</li>\n</ul>\n<p>Para entender cómo se guardan los archivos <code>.bytes</code> por dentro, consulta el PDF <b>Guía de los archivos .bytes de Craftland</b> que acompaña a esta aplicación.</p>\n";
