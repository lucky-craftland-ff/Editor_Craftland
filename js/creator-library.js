(function(){
  const folders = [
    {key:'worlds', title:'Mapas', path:'data/Worlds', kind:'world', coverName:'SceneReview_1.bytes'},
    {key:'huds', title:'HUDs', path:'data/HudTemplate', kind:'hud', coverName:'Cover.bytes'},
    {key:'scripts', title:'Scripts', path:'data/BlockTemplate', kind:'script', coverName:'Cover.bytes'}
  ];
  const $ = (root, sel) => root.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function githubRepo(){
    const host=location.hostname;
    if(!host.endsWith('.github.io')) return null;
    const owner=host.split('.')[0], repo=location.pathname.split('/').filter(Boolean)[0];
    return repo ? {owner,repo} : null;
  }
  async function githubContents(repo,path){
    const r=await fetch(`https://api.github.com/repos/${repo.owner}/${repo.repo}/contents/${path}`);
    if(!r.ok) throw new Error(`GitHub API: ${r.status}`);
    return r.json();
  }
  async function walkDirectory(repo,path,base){
    const entries=await githubContents(repo,path);
    const out=[];
    for(const entry of entries){
      if(entry.type==='file') out.push({name:entry.name,path:entry.path,url:`${base}/${entry.path.slice(base.length+1)}`});
      else if(entry.type==='dir') out.push(...await walkDirectory(repo,entry.path,base));
    }
    return out;
  }
  async function repoTree(repo){
    const k='cte_tree_'+repo.owner+'/'+repo.repo;
    try{const c=JSON.parse(sessionStorage.getItem(k)||'null');if(c&&Date.now()-c.t<600000)return c.tree}catch(e){}
    const r=await fetch(`https://api.github.com/repos/${repo.owner}/${repo.repo}/git/trees/HEAD?recursive=1`);
    if(!r.ok) throw new Error(`GitHub API: ${r.status}`);
    const tree=(await r.json()).tree.filter(x=>x.type==='blob').map(x=>x.path);
    try{sessionStorage.setItem(k,JSON.stringify({t:Date.now(),tree}))}catch(e){}
    return tree;
  }
  function fromManifest(folder,manifest){
    const items=manifest && manifest[folder.key];
    return Array.isArray(items) ? items.map(item=>typeof item==='string'?{name:item,path:`${folder.path}/${item}`,files:null}:{...item,path:item.path||`${folder.path}/${item.name}`}) : [];
  }
  async function listItems(folder,manifest){
    const repo=githubRepo();
    if(repo){
      try{
        const tree=await repoTree(repo);const pre=folder.path+'/';const byItem=new Map();
        for(const p of tree){if(!p.startsWith(pre))continue;const rest=p.slice(pre.length),i=rest.indexOf('/');if(i<0)continue;const n=rest.slice(0,i);if(!byItem.has(n))byItem.set(n,[]);byItem.get(n).push(rest.slice(i+1))}
        return [...byItem].map(([name,files])=>({name,path:pre+name,files}));
      }catch(e){ console.warn(`No se pudo explorar ${folder.path}`,e); }
    }
    return fromManifest(folder,manifest);
  }
  function pngFromBytes(bytes){
    const sig=[137,80,78,71,13,10,26,10];
    for(let i=0;i<=bytes.length-8;i++){
      let ok=true; for(let j=0;j<8;j++) if(bytes[i+j]!==sig[j]){ok=false;break;}
      if(ok) return new Blob([bytes.slice(i)],{type:'image/png'});
    }
    return null;
  }
  async function fetchBytes(url){
    const r=await fetch(url);
    if(!r.ok) throw new Error(`No se pudo leer ${url} (${r.status})`);
    return new Uint8Array(await r.arrayBuffer());
  }
  async function resolveFiles(folder,item){
    if(Array.isArray(item.files)) return item.files.map(f=>typeof f==='string'?{name:f.split('/').pop(),path:`${item.path}/${f}`}:{...f,path:f.path||`${item.path}/${f.name}`});
    const repo=githubRepo();
    if(repo) return walkDirectory(repo,item.path,item.path);
    // En servidor local estático no existe una API estándar para enumerar carpetas.
    // El manifiesto puede incluir "files" para declarar sus archivos.
    return [];
  }
  async function buildZip(folder,item,files){
    const entries=[];
    for(const f of files){const bytes=await fetchBytes(new URL(f.path,document.baseURI).href);const rel=f.path.startsWith(item.path+'/')?f.path.slice(item.path.length+1):f.name;entries.push({name:rel,data:bytes});}
    if(!entries.length) throw new Error('La carpeta no contiene archivos descargables.');
    return CTS.zipWrite(entries,true);
  }
  async function loadItem(folder,item,files){
    const zip=await buildZip(folder,item,files);
    const file=new File([zip],item.name+'.zip',{type:'application/zip'});
    if(folder.kind==='world'){if(!window.CTS_LIBRARY_OPEN_MAP)throw new Error('No está disponible el cargador de mapas.');await window.CTS_LIBRARY_OPEN_MAP(file);}
    else {const app=window.CTSApp;if(!app||!app.importZip)throw new Error('No está disponible el importador de plantillas.');await app.importZip(file);}
  }
  async function downloadItem(folder,item,files){
    if(folder.kind==='world'){await loadItem(folder,item,files);if(window.CTS_LIBRARY_SAVE_MAP)await window.CTS_LIBRARY_SAVE_MAP();return;}
    const zip=await buildZip(folder,item,files);const blob=new Blob([zip],{type:'application/zip'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=item.name+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  }
  async function readCard(folder,item){
    const files=await resolveFiles(folder,item);
    let coverFile=item.cover ? {name:item.cover.split('/').pop(),path:item.cover.includes('/')?item.cover:`${item.path}/${item.cover}`} : files.find(x=>x.name.toLowerCase()===folder.coverName.toLowerCase());
    if(!coverFile && folder.kind==='world') coverFile=files.find(x=>/^SceneReview_\d+\.bytes$/i.test(x.name));
    if(!coverFile && folder.kind!=='world') coverFile=files.find(x=>/^Cover\.bytes$/i.test(x.name));
    let cover=null;
    if(coverFile){
      const bytes=await fetchBytes(coverFile.path.startsWith('http')?coverFile.path:new URL(coverFile.path,document.baseURI).href);
      const png=pngFromBytes(bytes);
      if(png) cover=URL.createObjectURL(png);
    }
    return {name:item.name,files,cover};
  }
  window.CTS_LIBRARY_API={
    async list(kind){
      const folder=folders.find(f=>f.kind===kind);if(!folder)return[];
      let manifest={};try{const r=await fetch('data/creator-library.json');if(r.ok)manifest=await r.json()}catch(e){}
      const items=await listItems(folder,manifest);
      return Promise.all(items.map(async item=>{let cover=null;try{cover=(await readCard(folder,item)).cover}catch(e){}return{name:item.name,cover,item}}));
    },
    async bytes(kind,item){const folder=folders.find(f=>f.kind===kind);const files=await resolveFiles(folder,item);return buildZip(folder,item,files)}
  };
  window.CTS_LIBRARY_RENDER=async function(root){
    const content=$(root,'#creator-library-content');
    const refresh=$(root,'#creator-refresh');
    if(!content) return;
    const load=async()=>{
      content.innerHTML='<p class="muted">Cargando biblioteca…</p>';
      let manifest={};
      try{const r=await fetch('data/creator-library.json'); if(r.ok) manifest=await r.json();}catch(e){}
      let html='';
      for(const folder of folders){
        const items=await listItems(folder,manifest);
        html+=`<section class="creator-category"><h2>${folder.title} <span>${items.length}</span></h2>`;
        if(!items.length) html+='<p class="muted creator-empty">No hay carpetas publicadas.</p>';
        else{
          html+='<div class="creator-grid">';
          for(const item of items){
            try{
              const card=await readCard(folder,item);
              const filesHtml=card.files.length?`<details class="creator-files"><summary>Ver archivos (${card.files.length})</summary><ul>${card.files.map(f=>`<li><a href="${esc(new URL(f.path,document.baseURI).href)}" target="_blank" rel="noopener">${esc(f.name)}</a></li>`).join('')}</ul></details>`:'<small class="muted">Archivos disponibles en la carpeta del repositorio.</small>';
              html+=`<article class="creator-card">${card.cover?`<img src="${card.cover}" alt="Portada de ${esc(item.name)}">`:'<div class="creator-no-cover">Sin portada</div>'}<div class="creator-card-info"><strong>${esc(item.name)}</strong>${filesHtml}<div class="creator-actions"><button type="button" class="btn primary creator-load">Cargar</button><button type="button" class="btn ghost creator-download">Descargar</button></div></div></article>`;
            }catch(err){
              html+=`<article class="creator-card creator-error"><div class="creator-no-cover">No se pudo cargar la portada</div><div class="creator-card-info"><strong>${esc(item.name)}</strong><small>${esc(err.message)}</small></div></article>`;
            }
          }
          html+='</div>';
        }
        html+='</section>';
      }
      content.innerHTML=html || '<p class="muted">La biblioteca está vacía.</p>';
      const cards=content.querySelectorAll('.creator-card');let cardIndex=0;for(const folder of folders){const items=await listItems(folder,manifest);for(const item of items){const card=cards[cardIndex++];if(!card)continue;const loadBtn=card.querySelector('.creator-load'),downloadBtn=card.querySelector('.creator-download');const run=async fn=>{loadBtn.disabled=true;downloadBtn.disabled=true;try{const files=await resolveFiles(folder,item);await fn(folder,item,files);}catch(err){alert(err.message||String(err));}finally{loadBtn.disabled=false;downloadBtn.disabled=false;}};loadBtn?.addEventListener('click',()=>run(loadItem));downloadBtn?.addEventListener('click',()=>run(downloadItem));}}
      if(!githubRepo()) content.insertAdjacentHTML('beforeend','<p class="muted creator-note">En GitHub Pages se detectan automáticamente las subcarpetas. En ejecución local, declara las carpetas y sus archivos en data/creator-library.json.</p>');
    };
    refresh?.addEventListener('click',load);
    await load();
  };
})();
