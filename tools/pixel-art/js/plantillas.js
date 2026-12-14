
function widgetIdMap(roots){const m={};const w=n=>{m[n.path.join('/')]=n.id;n.kids.forEach(w)};roots.forEach(w);return m}
async function buildHud(widgetsText,code){
  const pw=CTS.parseWidgets(widgetsText);const er=pw.errors.filter(e=>e.level==='error');if(er.length)throw new Error('HUD: '+er[0].msg);
  CTS.layout(pw.roots);const ids=widgetIdMap(pw.roots);const meta=Object.assign({},pw.meta,{name:nm()});
  const enc=CTS.encodeTree(pw.roots,meta);const gid='GR_'+CTS.uuid();
  const pr=CTS.parseProgram(code);const cp=CTS.compileProgram(pr.items,{enc:'l',widgets:ids,graphId:gid});
  const errs=[...pr.errors,...cp.errors];if(errs.length)throw new Error('Script línea '+(errs[0].line||'?')+': '+errs[0].msg);
  const graph=['o',[['id',['s',gid]],['declare',['i',0]],['lastEditTime',['s',String(Math.floor(Date.now()/1000))]],['graphVarDefines',['a',cp.gdefs]],['contents',['a',cp.contents]],['canvas',['o',[['positionX',['f',-1200]],['positionY',['f',-300]],['scale',['f',0.2]]]]]]];
  const top=[['version',['i',1]],['graphs',['a',[graph]]]];const cover=await coverPng(172,100);const guid=CTS.uuid();
  const td=await CTS.buildTemplateData({kind:'hud',guid,name:nm(),cover,graphTop:top,treeBytes:enc.bytes,hudId:meta.hudId||2,nxt:enc.nxt,nwidgets:enc.flat.length,graphId:gid});
  return CTS.zipTemplate('hud',guid,td,cover)}
async function buildScript(code){
  const pr=CTS.parseProgram(code);const cp=CTS.compileProgram(pr.items,{enc:'byte'});const errs=[...pr.errors,...cp.errors];
  if(errs.length)throw new Error('Script línea '+(errs[0].line||'?')+': '+errs[0].msg);
  const cover=await coverPng(264,172);const gid='BT_'+CTS.uuid(),guid=CTS.uuid();
  const graph=['o',[['id',['s',gid]],['declare',['i',0]],['lastEditTime',['s','']],['graphVarDefines',['a',[]]],['contents',['a',cp.contents]]]];
  const top=[['version',['i',1]],['graph',graph],['name',['s','']],['description',['s','']]];
  const td=await CTS.buildTemplateData({kind:'script',guid,name:'Pixel Art - '+nm(),desc:`Dibuja "${nm()}" (${ST.W}x${ST.H}) con widgets`,cover,graphTop:top,nblocks:CTS.countTypeNames(graph)});
  return CTS.zipTemplate('script',guid,td,cover)}
async function run(kind){
  if(ST.busy)return;ST.busy=true;try{
    if(!ST.grid.some(v=>v>=0))throw new Error('El dibujo está vacío');
    let zip,name;
    if(kind==='hud'){const h=hudWidgets(px());if(h.count>200)throw new Error(`Son ${h.count} widgets y el máximo es 200. Reduce tamaño o colores, o usa la opción con script.`);
      zip=await buildHud(h.text,`on awake:\n    set((ThisEntity() as CustomHud), "CustomHud", "CustomHud.Depth", 99999)\n`);name='HudTemplate '+safeName(nm())}
    else if(kind==='fn'){zip=await buildScript(HELP+'\n'+fnCode());name='BlockTemplate '+safeName(nm())+' Fn'}
    else{const w=`hud name="${nm().replace(/"/g,"'")}" id=2 size=1048x590\ncontainer Box pos=0,0 size=100,100\n    container Arte pos=0,0 size=100,100\n`;zip=await buildHud(w,hudWithScriptCode());name='HudTemplate '+safeName(nm())+' (script)'}
    if(document.getElementById('dest').value==='taller'){
      let bin='';for(let i=0;i<zip.length;i+=8192)bin+=String.fromCharCode.apply(null,zip.subarray(i,i+8192));
      try{localStorage.setItem('cte_envio',JSON.stringify({name:name+'.zip',data:btoa(bin),t:Date.now()}))}catch(e){throw new Error('No se pudo enviar al Taller (almacenamiento lleno)')}
      location.href='../../index.html';return}
    download(name+'.zip',zip,'application/zip');toast('«'+name+'.zip» generado','ok')
  }catch(e){toast(e.message,'err')}finally{ST.busy=false}}
