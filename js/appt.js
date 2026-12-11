(function(){
  const PAGE = 100;
  let ALL = [];
  let filtered = [];
  let page = 0;

  const $ = s => document.querySelector(s);
  const grid = $('#grid');
  const stats = $('#stats');
  const empty = $('#empty');
  const pager = $('#pager');
  const pageinfo = $('#pageinfo');

  const rarityLabel = {
    NONE: 'Ninguna', WHITE: 'Blanco', GREEN: 'Verde', BLUE: 'Azul',
    PURPLE: 'Púrpura', PURPLE_PLUS: 'Púrpura+', ORANGE: 'Naranja',
    ORANGE_PLUS: 'Naranja+', RED: 'Rojo'
  };

  function esc(s){ return String(s??'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  function buildFilters(){
    const types = new Map(), rares = new Map(), itemTypes = new Map();
    for (const it of ALL) {
      const t = (it.type || '').trim() || '(sin type)';
      types.set(t, (types.get(t)||0)+1);
      const r = it.Rare || 'NONE';
      rares.set(r, (rares.get(r)||0)+1);
      const itx = it.itemType || '(sin itemType)';
      itemTypes.set(itx, (itemTypes.get(itx)||0)+1);
    }
    const fill = (sel, map, labelFn) => {
      const el = $(sel);
      const sorted = [...map.entries()].sort((a,b)=>b[1]-a[1]);
      for (const [k,n] of sorted) {
        const o = document.createElement('option');
        o.value = k;
        o.textContent = `${labelFn ? labelFn(k) : k} (${n})`;
        el.append(o);
      }
    };
    fill('#f-type', types);
    fill('#f-rare', rares, k => rarityLabel[k] || k);
    fill('#f-itemtype', itemTypes);
  }

  function applyFilter(){
    const q = ($('#q').value || '').trim().toLowerCase();
    const ft = $('#f-type').value;
    const fr = $('#f-rare').value;
    const fi = $('#f-itemtype').value;

    filtered = ALL.filter(it => {
      if (ft && ((it.type||'').trim() || '(sin type)') !== ft) return false;
      if (fr && (it.Rare || 'NONE') !== fr) return false;
      if (fi && (it.itemType || '(sin itemType)') !== fi) return false;
      if (!q) return true;
      const blob = `${it.itemID} ${it.name||''} ${it.icon||''} ${it.description||''} ${it.type||''} ${it.itemType||''}`.toLowerCase();
      return blob.includes(q);
    });
    page = 0;
    render();
  }

  function render(){
    const total = filtered.length;
    const pages = Math.max(1, Math.ceil(total / PAGE));
    if (page >= pages) page = pages - 1;
    const start = page * PAGE;
    const slice = filtered.slice(start, start + PAGE);

    stats.textContent = total === ALL.length
      ? `${ALL.length.toLocaleString()} items · mostrando ${start+1}–${Math.min(start+PAGE, total)}`
      : `${total.toLocaleString()} resultados de ${ALL.length.toLocaleString()} · página ${page+1}/${pages}`;

    empty.hidden = total > 0;
    pager.hidden = false;
    pageinfo.textContent = `Página ${page+1} / ${pages}`;
    $('#prev').disabled = page <= 0;
    $('#next').disabled = page >= pages - 1;

    grid.innerHTML = slice.map(it => {
      const name = it.name || '(sin nombre)';
      return `<article class="card-item" data-id="${it.itemID}" title="${esc(name)} · ID ${it.itemID}" aria-label="${esc(name)} · ID ${it.itemID}">
        <img class="item-icon" src="https://cdn.jsdelivr.net/gh/ShahGCreator/icon@main/PNG/${encodeURIComponent(it.itemID)}.png"
             alt="${esc(name)}" loading="lazy"
             onerror="this.style.visibility='hidden'">
      </article>`;
    }).join('');

    grid.querySelectorAll('.card-item').forEach(card => {
      card.addEventListener('click', () => showDetail(+card.dataset.id));
    });
  }

  function showDetail(id){
    const it = ALL.find(x => x.itemID === id);
    if (!it) return;
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<div class="dlg">
      <div class="detail-head">
        <img class="icon-placeholder"
             src="https://cdn.jsdelivr.net/gh/ShahGCreator/icon@main/PNG/${encodeURIComponent(it.itemID)}.png"
             alt="Ícono del item"
             onerror="this.style.visibility='hidden'">
        <div class="detail-data">
          <div class="id">ID: <span>${it.itemID}</span></div>
          <div class="description"><strong>Descripción:</strong> ${esc(it.description || '—')}</div>
          <div class="icon-code"><strong>Ícono:</strong> <code>${esc(it.icon || '—')}</code></div>
        </div>
      </div>
      <div class="actions">
        <button class="primary" id="copy-id">Copiar ID</button>
        <button id="copy-icon">Copiar ícono</button>
        <button id="close-m">Cerrar</button>
      </div>
    </div>`;
    document.body.append(modal);
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
    const closeOnEscape = e => {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', closeOnEscape);
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    modal.querySelector('#close-m').onclick = () => {
      modal.remove();
      document.removeEventListener('keydown', closeOnEscape);
    };
    modal.querySelector('#copy-id').onclick = async () => {
      try {
        await navigator.clipboard.writeText(String(it.itemID));
        modal.querySelector('#copy-id').textContent = 'ID copiado';
      } catch (e) {
        alert('No se pudo copiar el ID. Usa HTTPS o localhost.');
      }
    };
    modal.querySelector('#copy-icon').onclick = async () => {
      try {
        await navigator.clipboard.writeText(String(it.icon || ''));
        modal.querySelector('#copy-icon').textContent = 'Ícono copiado';
      } catch (e) {
        alert('No se pudo copiar el ícono. Usa HTTPS o localhost.');
      }
    };
  }

  // Tres paletas independientes, guardadas en este navegador.
  const paletteDefaults = {
    bg: '#000000',
    outline: '#ffffff',
    elements: '#171717'
  };
  const paletteInputs = {
    bg: $('#palette-bg'),
    outline: $('#palette-outline'),
    elements: $('#palette-elements')
  };
  const paletteVariables = {
    bg: '--bg',
    outline: '--outline',
    elements: '--elements'
  };

  Object.entries(paletteInputs).forEach(([key, input]) => {
    let saved = paletteDefaults[key];
    try {
      const stored = localStorage.getItem('items_catalog_palette_' + key);
      if (stored && /^#[0-9a-fA-F]{6}$/.test(stored)) saved = stored;
    } catch (e) {}
    input.value = saved;
    document.documentElement.style.setProperty(paletteVariables[key], saved);

    input.addEventListener('input', () => {
      const color = input.value;
      document.documentElement.style.setProperty(paletteVariables[key], color);
      try {
        localStorage.setItem('items_catalog_palette_' + key, color);
      } catch (e) {}
    });
  });

  // Events
  let t = null;
  $('#q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(applyFilter, 180); });
  $('#f-type').addEventListener('change', applyFilter);
  $('#f-rare').addEventListener('change', applyFilter);
  $('#f-itemtype').addEventListener('change', applyFilter);
  $('#btn-clear').addEventListener('click', () => {
    $('#q').value = ''; $('#f-type').value = ''; $('#f-rare').value = ''; $('#f-itemtype').value = '';
    applyFilter();
  });
  $('#btn-reset').addEventListener('click', () => {
    Object.entries(paletteInputs).forEach(([key, input]) => {
      const color = paletteDefaults[key];
      input.value = color;
      document.documentElement.style.setProperty(paletteVariables[key], color);
      try { localStorage.removeItem('items_catalog_palette_' + key); } catch (e) {}
    });
    $('#q').value = '';
    $('#f-type').value = '';
    $('#f-rare').value = '';
    $('#f-itemtype').value = '';
    applyFilter();
  });
  $('#prev').onclick = () => { page--; render(); window.scrollTo({top:0,behavior:'smooth'}); };
  $('#next').onclick = () => { page++; render(); window.scrollTo({top:0,behavior:'smooth'}); };


  // ---------- Descargar ZIP (plantillas de Craftland) ----------
  const MODES = [
    { id: 'hud-inyectado', title: '1. Descargar como HUD inyectado',
      desc: 'HUD con una imagen por ID (sprite *ID), sin script.' },
    { id: 'hud-script', title: '2. Descargar como HUD con script',
      desc: 'HUD con imágenes + script (Fn IDs, Poner Sprite y al iniciar).' },
    { id: 'script', title: '3. Descargar como script',
      desc: 'Solo la Fn IDs en plantillas de script (IDs, IDs2, IDs3…) dentro de un solo .zip.' }
  ];

  function categoryName(){
    const parts = [$('#f-type').value, $('#f-itemtype').value, $('#f-rare').value].filter(Boolean)
      .map(v => rarityLabel[v] || v);
    if (!parts.length && ($('#q').value || '').trim()) parts.push('Busqueda ' + $('#q').value.trim());
    return parts.join(' ') || 'Items';
  }

  function openExport(scope){
    if (!window.ItemsExport || !window.CTS) { alert('El exportador no cargó. Recarga la página.'); return; }
    const list = scope === 'cur' ? filtered.slice(page * PAGE, page * PAGE + PAGE) : filtered;
    if (!list.length) { alert('No hay items para descargar con estos filtros.'); return; }
    const per = window.ItemsExport.MAX_IDS;
    const nTpl = Math.ceil(list.length / per);
    const cat = categoryName();
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<div class="dlg">
      <h3 style="margin:0 0 6px">Descargar ZIP - ${scope === 'cur' ? 'Actuales' : 'Todos'}</h3>
      <div style="font-size:13px;margin-bottom:10px">Categoría: <b>${esc(cat)}</b> · ${list.length.toLocaleString()} IDs ·
        ${nTpl} ${nTpl === 1 ? 'plantilla' : 'plantillas'} (máx. ${per} IDs cada una)</div>
      <div class="actions" style="flex-direction:column;align-items:stretch">
        ${MODES.map(m => `<button data-mode="${m.id}" style="text-align:left"><b>${m.title}</b><br><small>${m.desc}</small></button>`).join('')}
      </div>
      <div id="zip-status" style="font-size:13px;margin-top:10px;min-height:18px"></div>
      <div class="actions"><button id="zip-close">Cerrar</button></div>
    </div>`;
    document.body.append(modal);
    let busy = false;
    const close = () => { if (!busy) modal.remove(); };
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    modal.querySelector('#zip-close').onclick = close;
    const status = modal.querySelector('#zip-status');
    modal.querySelectorAll('[data-mode]').forEach(btn => btn.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      modal.querySelectorAll('button').forEach(b => b.disabled = true);
      status.textContent = 'Generando…';
      try {
        const r = await window.ItemsExport.build(list.map(it => it.itemID), btn.dataset.mode, cat,
          (d, t) => { status.textContent = `Generando plantilla ${d}/${t}…`; });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([r.bytes], { type: 'application/zip' }));
        a.download = r.fileName;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 20000);
        status.textContent = `Listo: ${r.fileName} (${r.templates} ${r.templates === 1 ? 'plantilla' : 'plantillas'}, ${r.ids.toLocaleString()} IDs).`;
      } catch (err) {
        status.textContent = 'Error: ' + (err && err.message || err);
        console.error(err);
      }
      busy = false;
      modal.querySelectorAll('button').forEach(b => b.disabled = false);
    }));
  }
  $('#btn-zip-cur').addEventListener('click', () => openExport('cur'));
  $('#btn-zip-all').addEventListener('click', () => openExport('all'));

  // Load data
  fetch('data/AllItemID.json')
    .then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(data => {
      ALL = data;
      buildFilters();
      applyFilter();
    })
    .catch(err => {
      stats.textContent = 'Error cargando data/AllItemID.json: ' + err.message +
        ' — Abre esta página con un servidor local (o GitHub Pages). file:// puede bloquear fetch.';
      empty.hidden = false;
      empty.textContent = 'No se pudo cargar el catálogo. Si abres el HTML directo desde el disco, usa un servidor simple:\n\nnpx serve .\n\no sube el proyecto a GitHub Pages.';
    });
})();
