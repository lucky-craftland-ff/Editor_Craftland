/* Editor visual de HUD a pantalla completa (horizontal en móvil).
 * Arrastra, escala y rota widgets directamente; jerarquía con capas; panel de propiedades;
 * deshacer/rehacer. Trabaja sobre el texto de widgets del Taller (CTS.parseWidgets / widgetsToText).
 * Uso: CTSEditor.open({text, onChange(text), onClose(text), title}) */
(function (G) {
  'use strict';
  const CTS = G.CTS;
  const SPRITES = ['T_34_M_WS_ICON_SQUARE', 'UGC_Btn_02_Big_Normal', 'FF_UI_incubator_itembg01', 'FF_UI_incubator_itembg02', 'FF_UI_incubator_itembg03',
    'FF_UI_incubator_itemB_bg9', 'UI_GachaLimit_QualitySlotBg_06', 'UI_GachaLimit_QualitySlotBg_08', 'FF_UI_HackerStore_QualitySlotBg_06', 'FF_UI_HackerStore_QualitySlotBg_08'];
  const ICON = { container: '▦', image: '🖼', label: 'T', button: '☝' };
  const SQUARE = 'T_34_M_WS_ICON_SQUARE';

  const CSS = `
.cte{position:fixed;inset:0;z-index:99999;background:radial-gradient(120% 120% at 10% 0%,#3b3350 0%,#241e33 45%,#17131f 100%);color:#e8e8ee;font-family:"Bahnschrift","Roboto Condensed","Arial Narrow",system-ui,sans-serif;font-stretch:condensed;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden;font-size:clamp(10px,2.3vh,17px)}
.cte *{box-sizing:border-box}
.cte button{font:inherit;color:inherit;cursor:pointer}
.cte .view{position:absolute;inset:0;overflow:hidden}
.cte .stage{position:absolute;left:0;top:0;transform-origin:0 0}
.cte .canvas{position:absolute;left:0;top:0;background:#6d6a70;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:8px 8px;box-shadow:0 0 0 1px rgba(0,0,0,.4),0 8px 30px rgba(0,0,0,.45)}
.cte.nobg .canvas{background:repeating-conic-gradient(#3a3a40 0 25%,#2c2c32 0 50%) 0 0/24px 24px}
.cte .w{position:absolute;pointer-events:auto}
.cte .w.container{pointer-events:none;outline:1px dashed rgba(255,255,255,.12)}
.cte .w.button{outline:1px dashed rgba(160,255,160,.35)}
.cte .w.hid{display:none}
.cte .w .sp{position:absolute;left:2px;top:1px;font-size:9px;opacity:.55;color:#000;text-shadow:0 0 2px #fff;white-space:nowrap;pointer-events:none}
.cte .w.label{display:flex;align-items:center;white-space:pre-wrap;line-height:1.1}
.cte .sel{position:absolute;inset:-2px;border:2px solid #f5a623;pointer-events:none}
.cte .hd{position:absolute;width:26px;height:26px;border-radius:50%;background:#aaa;border:1px solid #777;color:#222;display:flex;align-items:center;justify-content:center;pointer-events:auto;font-size:15px;line-height:1;font-weight:700;touch-action:none}
.cte .hd.bar{border-radius:3px;background:#9b9b9b;border:0}
.cte .hd.x{background:#bbb;color:#d22}
.cte .panel{position:absolute;background:rgba(30,32,44,.94);border:1px solid rgba(255,255,255,.14);display:flex;flex-direction:column;min-height:0;box-shadow:0 4px 18px rgba(0,0,0,.4)}
.cte .ph{display:flex;align-items:center;gap:.5em;padding:.4em .6em;background:#bdbdc0;color:#111;font-size:1.25em;letter-spacing:.02em;text-transform:uppercase;cursor:pointer}
.cte .ph b{font-weight:600;flex:1}
.cte .pb{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch}
.cte .panel.col .pb,.cte .panel.col .hint{display:none}
.cte #hier{left:2%;top:1.2%;width:clamp(170px,17vw,330px);max-height:80%}
.cte #prop{right:2%;top:9%;width:clamp(190px,22vw,380px);max-height:78%}
.cte .hint{padding:.35em .6em;font-size:.9em;text-align:center;background:#1f222e;color:#ddd}
.cte .row{display:flex;align-items:center;height:2.6em;background:#2d3340;border-bottom:2px solid #1c1f29;padding-right:0;cursor:pointer}
.cte .row.on{background:#4d5463}
.cte .row.drop{box-shadow:inset 0 2px 0 #f5a623}
.cte .row.dropin{box-shadow:inset 0 0 0 2px #f5a623}
.cte .row.dropaf{box-shadow:inset 0 -2px 0 #f5a623}
.cte .row .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:1.15em;opacity:.9}
.cte .row .ic{width:1.8em;text-align:center;opacity:.8;font-size:.95em}
.cte .row .eye{width:3em;height:100%;display:flex;align-items:center;justify-content:center;background:#262b36;border-left:2px solid #1c1f29}
.cte .row .caret{width:1.4em;text-align:center;opacity:.8}
.cte .tools{position:absolute;left:1%;bottom:1.5%;display:flex;gap:.4em;background:rgba(20,20,30,.8);padding:.3em}
.cte .tools button{width:3.2em;height:3.2em;border:0;font-size:1.3em;font-weight:700;color:#fff;display:flex;align-items:center;justify-content:center}
.cte .undo{position:absolute;left:50%;bottom:1.5%;transform:translateX(-50%);display:flex;align-items:center;background:rgba(20,20,30,.85);padding:.2em .6em}
.cte .undo button{background:none;border:0;font-size:1.6em;padding:.2em .7em;opacity:.95}
.cte .undo button:disabled{opacity:.3}
.cte .undo i{width:1px;height:1.8em;background:#aaa;margin:0 .2em}
.cte .bgbtn{position:absolute;right:2%;bottom:1.5%;display:flex;align-items:center;gap:.5em;background:rgba(20,20,30,.85);padding:.3em .7em;border:0;font-size:1.2em;text-transform:uppercase}
.cte .zoom{position:absolute;right:2%;bottom:9%;display:flex;gap:.3em}
.cte .zoom button{width:2.4em;height:2.4em;background:rgba(20,20,30,.85);border:0;font-size:1.1em}
.cte .close{position:absolute;right:0;top:0;width:7em;height:2.6em;background:rgba(15,15,25,.92);border:0;font-size:1.3em;clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)}
.cte .coords{position:absolute;left:50%;top:1.2%;transform:translateX(-50%);display:flex;gap:1.6em;background:rgba(15,15,25,.92);padding:.4em 1.2em;font-size:1.5em}
.cte .coords span.on{color:#f5b21e}
.cte .sec{padding:.35em .6em;background:#262a36;color:#cfd2dc;text-transform:uppercase;font-size:1em}
.cte .blk{background:#2d3340;margin:.35em .4em;padding:.4em .6em}
.cte .lbl{display:flex;align-items:center;justify-content:space-between;gap:.6em;min-height:2.4em}
.cte input[type=text],.cte input[type=number],.cte textarea{background:#171a22;border:1px solid #3d4455;color:#fff;font:inherit;padding:.25em .4em;min-width:0}
.cte input[type=number]{width:5.5em;text-align:center}
.cte .stp{display:flex;align-items:center;gap:.3em}
.cte .stp button{width:2.3em;height:2.3em;background:#000;border:0;font-size:1.2em;font-weight:700}
.cte .sprites{display:flex;gap:.3em;overflow-x:auto;padding:.3em 0}
.cte .sprites button{flex:0 0 auto;min-width:5.6em;max-width:9em;height:5em;background:#1c1f29;border:2px solid transparent;font-size:.8em;word-break:break-all;overflow:hidden}
.cte .sprites button.on{border-color:#f5a623}
.cte .par{display:flex;justify-content:space-between;color:#9aa;font-size:1.1em;cursor:pointer;padding:.2em 0}
.cte .par b{font-weight:400}
.cte .par b.on{color:#f5b21e}
.cte .rot{position:absolute;inset:0;z-index:5;background:rgba(10,10,20,.96);display:none;align-items:center;justify-content:center;text-align:center;font-size:1.6em;padding:2em}
.cte.portrait .rot{display:flex}
.cte .seg2{display:flex}
.cte .seg2 button{flex:1;background:#171a22;border:1px solid #3d4455;padding:.3em}
.cte .seg2 button.on{background:#f5a623;color:#111}
.cte .path{font-size:.85em;opacity:.7;word-break:break-all}
`;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = v => Math.round(v * 100) / 100;
  function mk(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  }
  function hex2css(c) {
    c = String(c || 'FFFFFF').replace('#', '');
    if (c.length === 6) c += 'FF';
    const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16), a = parseInt(c.slice(6, 8), 16) / 255;
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  }
  const rgbOf = c => '#' + String(c || 'FFFFFF').replace('#', '').slice(0, 6).padEnd(6, 'F');
  const alphaOf = c => { c = String(c || 'FFFFFF').replace('#', ''); return c.length >= 8 ? parseInt(c.slice(6, 8), 16) : 255; };

  function open(opts) {
    const pw0 = CTS.parseWidgets(opts.text || '');
    if (pw0.errors.some(e => e.level === 'error')) { alert('La interfaz tiene errores; corrígelos antes de abrir el editor visual:\n' + pw0.errors.filter(e => e.level === 'error').map(e => 'Línea ' + e.line + ': ' + e.msg).join('\n')); return; }
    if (!document.getElementById('cte-css')) document.head.append(mk('style', { id: 'cte-css' }, CSS));
    let meta = pw0.meta, roots = pw0.roots;
    const norm = n => {
      if (n.kind !== 'container' && !n.color) n.color = 'FFFFFFFF';
      if (n.kind === 'label') { if (n.text == null) n.text = ''; if (!n.font) n.font = 20; if (n.align == null) n.align = 2; }
      if (n.kind === 'image' && !n.sprite) n.sprite = SQUARE;
      if (n.kind === 'button' && !n.sprite) n.sprite = 'UGC_Btn_02_Big_Normal';
      if (n.w == null) n.w = 100; if (n.h == null) n.h = 100; n.x = n.x || 0; n.y = n.y || 0;
      n.kids.forEach(norm);
    };
    roots.forEach(norm);
    if (!roots.length) roots.push({ kind: 'container', name: 'Box', x: 0, y: 0, w: meta.width, h: meta.height, kids: [] });
    const W = meta.width || 1048, H = meta.height || 590;

    let sel = null, view = { k: 1, x: 0, y: 0 }, bgOn = true, saveT = 0, undo = [], redo = [], curText = '';
    const hide = new Set(), collapsed = new Set();
    let paramOpen = false, hierCol = false, propCol = false, dirtyDrag = false;
    const divOf = new Map();

    const serialize = () => CTS.widgetsToText(roots, meta);
    curText = serialize();
    const parent = n => { let p = null; (function f(list, par) { for (const x of list) { if (x === n) p = par; f(x.kids, x); } })(roots, null); return p; };
    const siblings = n => { const p = parent(n); return p ? p.kids : roots; };
    const flat = () => { const o = []; (function f(list, d) { for (const x of list) { o.push({ n: x, d }); if (!collapsed.has(x)) f(x.kids, d + 1); } })(roots, 0); return o; };
    const allNodes = () => { const o = []; (function f(list) { for (const x of list) { o.push(x); f(x.kids); } })(roots); return o; };
    const pathOf = n => { const a = []; let c = n; while (c) { a.unshift(c.name); c = parent(c); } return a.join('/'); };
    const chain = n => { const a = []; let c = n; while (c) { a.unshift(c); c = parent(c); } return a; };
    const cssAngle = n => -chain(n).reduce((s, x) => s + (x.rot || 0), 0);
    const parentAngle = n => { const p = parent(n); return p ? cssAngle(p) : 0; };

    /* ---------- DOM ---------- */
    const root = mk('div', { class: 'cte' });
    const viewEl = mk('div', { class: 'view' });
    const stage = mk('div', { class: 'stage' });
    const canvas = mk('div', { class: 'canvas', style: `width:${W}px;height:${H}px` });
    stage.append(canvas); viewEl.append(stage);
    const coords = mk('div', { class: 'coords' });
    const hier = mk('div', { class: 'panel', id: 'hier' });
    const prop = mk('div', { class: 'panel', id: 'prop' });
    const undoB = mk('button', { onclick: () => doUndo() }, '↶'), redoB = mk('button', { onclick: () => doRedo() }, '↷');
    const tools = mk('div', { class: 'tools' },
      [['label', 'T', '#3f5aa8'], ['image', '🖼', '#b07d10'], ['button', '☝', '#6b3fa0'], ['container', '⛶', '#2f7d5b']].map(([k, t, c]) => mk('button', { style: 'background:' + c, title: k, onclick: () => addNode(k) }, t)));
    const bgb = mk('button', { class: 'bgbtn', onclick: () => { bgOn = !bgOn; root.classList.toggle('nobg', !bgOn); bgb.firstChild.textContent = bgOn ? '👁' : '🙈'; } }, mk('span', {}, '👁'), 'Capa de fondo');
    const zoom = mk('div', { class: 'zoom' }, mk('button', { onclick: () => zoomBy(1.2) }, '+'), mk('button', { onclick: () => zoomBy(1 / 1.2) }, '−'), mk('button', { onclick: fit }, '⤢'));
    const closeB = mk('button', { class: 'close', onclick: () => close() }, '✕');
    const rotMsg = mk('div', { class: 'rot' }, 'Gira el teléfono a horizontal para usar el editor.');
    root.append(viewEl, coords, hier, prop, tools, mk('div', { class: 'undo' }, undoB, mk('i'), redoB), bgb, zoom, closeB, rotMsg);
    document.body.append(root);
    try { (root.requestFullscreen || root.webkitRequestFullscreen || (() => { })).call(root); } catch (e) { }
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
    const chkOri = () => root.classList.toggle('portrait', innerHeight > innerWidth * 1.1 && innerWidth < 700);
    chkOri();

    /* ---------- vista (zoom/pan) ---------- */
    function applyView() { stage.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.k})`; refreshHandles(); }
    function fit() { const r = viewEl.getBoundingClientRect(); const k = Math.min(r.width * .6 / W, r.height * .78 / H); view.k = k; view.x = (r.width - W * k) / 2; view.y = (r.height - H * k) / 2 + r.height * .01; applyView(); }
    function zoomBy(f, cx, cy) { const r = viewEl.getBoundingClientRect(); cx = cx == null ? r.width / 2 : cx - r.left; cy = cy == null ? r.height / 2 : cy - r.top; const nk = clamp(view.k * f, .05, 8); view.x = cx - (cx - view.x) * (nk / view.k); view.y = cy - (cy - view.y) * (nk / view.k); view.k = nk; applyView(); }
    const onResize = () => { chkOri(); fit(); };
    addEventListener('resize', onResize);

    /* ---------- render del escenario ---------- */
    function styleNode(n, d) {
      d.style.left = `calc(50% + ${n.x}px)`; d.style.top = `calc(50% - ${n.y}px)`;
      d.style.width = n.w + 'px'; d.style.height = n.h + 'px'; d.style.marginLeft = (-n.w / 2) + 'px'; d.style.marginTop = (-n.h / 2) + 'px';
      d.style.transform = n.rot ? `rotate(${-n.rot}deg)` : '';
      if (n.kind !== 'container') d.style.background = hex2css(n.color);
      if (n.kind === 'label') { d.style.color = hex2css(n.color); d.style.background = 'none'; d.style.fontSize = (n.font || 20) + 'px'; d.style.justifyContent = n.align === 1 ? 'flex-start' : n.align === 3 ? 'flex-end' : 'center'; d.style.textAlign = n.align === 1 ? 'left' : n.align === 3 ? 'right' : 'center'; let lt = d.querySelector(':scope>.lt'); if (!lt) { lt = mk('span', { class: 'lt', style: 'width:100%;pointer-events:none' }); d.prepend(lt); } lt.textContent = n.text; }
      d.classList.toggle('hid', hide.has(n));
    }
    function buildNode(n, host) {
      const d = mk('div', { class: 'w ' + n.kind }); d._n = n; divOf.set(n, d); styleNode(n, d);
      if ((n.kind === 'image' || n.kind === 'button') && n.sprite && n.sprite !== SQUARE) d.append(mk('span', { class: 'sp' }, n.sprite));
      host.append(d); n.kids.forEach(k => buildNode(k, d)); return d;
    }
    function renderStage() {
      divOf.clear(); canvas.textContent = ''; roots.forEach(r => buildNode(r, canvas)); attachSel();
    }
    function attachSel() {
      root.querySelectorAll('.sel').forEach(e => e.remove());
      const d = sel && divOf.get(sel); if (!d) { refreshCoords(); return; }
      const s = mk('div', { class: 'sel' });
      const H2 = (cls, txt, x, y, kind) => { const h = mk('div', { class: 'hd ' + cls, 'data-h': kind }, txt); h.style.left = x; h.style.top = y; h._pos = [x, y]; s.append(h); return h; };
      H2('x', '✕', '0%', '0%', 'del'); H2('', '↻', '100%', '0%', 'rot'); H2('', '❐', '0%', '100%', 'dup'); H2('', '⤡', '100%', '100%', 'se');
      H2('bar', '', '50%', '0%', 'n'); H2('bar', '', '50%', '100%', 's'); H2('bar', '', '0%', '50%', 'w'); H2('bar', '', '100%', '50%', 'e');
      s.querySelectorAll('.hd.bar').forEach(h => { const v = h.dataset.h === 'n' || h.dataset.h === 's'; h.style.width = v ? '44px' : '14px'; h.style.height = v ? '14px' : '44px'; });
      d.append(s); refreshHandles(); refreshCoords();
    }
    function refreshHandles() { root.querySelectorAll('.sel .hd').forEach(h => { const k = 1 / view.k; h.style.transform = `translate(-50%,-50%) scale(${k})`; }); const s = root.querySelector('.sel'); if (s) { s.style.borderWidth = (2 / view.k) + 'px'; s.style.inset = (-2 / view.k) + 'px'; } }
    function refreshCoords() {
      coords.style.display = sel ? 'flex' : 'none'; coords.textContent = '';
      if (!sel) return;
      [['X', sel.x], ['Y', sel.y], ['W', sel.w], ['H', sel.h], ['∠', sel.rot || 0]].forEach(([k, v], i) => coords.append(mk('span', { class: i === actF ? 'on' : '' }, k + rnd(v))));
    }
    let actF = -1;

    /* ---------- historial ---------- */
    function commit(structural) {
      const t = serialize(); if (t === curText) return;
      undo.push(curText); if (undo.length > 100) undo.shift(); redo = []; curText = t; updUndo();
      clearTimeout(saveT); saveT = setTimeout(() => opts.onChange && opts.onChange(curText), 250);
    }
    function updUndo() { undoB.disabled = !undo.length; redoB.disabled = !redo.length; }
    function restore(t) {
      const keep = sel ? pathOf(sel) : null; const pw = CTS.parseWidgets(t); roots = pw.roots; roots.forEach(norm); curText = t;
      sel = null; if (keep) allNodes().forEach(n => { if (pathOf(n) === keep) sel = n; });
      full(); clearTimeout(saveT); saveT = setTimeout(() => opts.onChange && opts.onChange(curText), 250);
    }
    function doUndo() { if (!undo.length) return; redo.push(curText); const t = undo.pop(); restore(t); updUndo(); }
    function doRedo() { if (!redo.length) return; undo.push(curText); const t = redo.pop(); restore(t); updUndo(); }
    function full() { renderStage(); drawHier(); drawProp(); updUndo(); }
    function touched(n) { if (n && n.rawhdr) n.rawhdr = null; }

    /* ---------- selección y arrastre en escenario ---------- */
    function select(n) { sel = n; attachSel(); drawHier(); drawProp(); }
    const pointers = new Map(); let gest = null;
    viewEl.addEventListener('pointerdown', e => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; gest = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
      const hd = e.target.closest && e.target.closest('.hd'); const wd = e.target.closest && e.target.closest('.w');
      if (hd && sel) { startHandle(e, hd.dataset.h); return; }
      if (wd && wd._n) { if (sel !== wd._n) select(wd._n); startMove(e); return; }
      gest = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
    });
    addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return; pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!gest) return;
      if (gest.type === 'pinch' && pointers.size >= 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); zoomBy(d / gest.d, (a.x + b.x) / 2, (a.y + b.y) / 2); gest.d = d; return; }
      if (gest.type === 'pan') { const dx = e.clientX - gest.sx, dy = e.clientY - gest.sy; if (Math.abs(dx) + Math.abs(dy) > 4) gest.moved = true; if (gest.moved) { view.x = gest.vx + dx; view.y = gest.vy + dy; applyView(); } return; }
      if (gest.fn) gest.fn(e);
    });
    const up = e => {
      if (!pointers.has(e.pointerId)) return; pointers.delete(e.pointerId);
      if (gest) { if (gest.type === 'pan' && !gest.moved) select(null); if (gest.type === 'drag' && dirtyDrag) { dirtyDrag = false; commit(); drawProp(); } if (gest.type === 'dup') { } gest = pointers.size ? gest : null; actF = -1; refreshCoords(); }
      if (pointers.size < 2 && gest && gest.type === 'pinch') gest = null;
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    viewEl.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX, e.clientY); }, { passive: false });

    const toLocal = (dx, dy, ang) => { const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [dx * c + dy * s, -dx * s + dy * c]; };
    function startMove(e) {
      const n = sel, sx = e.clientX, sy = e.clientY, ox = n.x, oy = n.y, pa = parentAngle(n);
      gest = { type: 'drag', fn: ev => {
        const [lx, ly] = toLocal((ev.clientX - sx) / view.k, (ev.clientY - sy) / view.k, pa);
        if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 3 && !dirtyDrag) return;
        n.x = Math.round(ox + lx); n.y = Math.round(oy - ly); touched(n); dirtyDrag = true; actF = ev.shiftKey ? 1 : 0; styleNode(n, divOf.get(n)); refreshCoords();
      } };
    }
    function startHandle(e, kind) {
      const n = sel; e.preventDefault();
      if (kind === 'del') { delNode(n); return; }
      if (kind === 'dup') { dupNode(n); return; }
      const d = divOf.get(n);
      if (kind === 'rot') {
        const base = Math.atan2(-n.h / 2, n.w / 2) * 180 / Math.PI, pa = parentAngle(n);
        gest = { type: 'drag', fn: ev => {
          const r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const a = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI; let selfCss = a - base - pa;
          let rot = Math.round(((-selfCss) % 360 + 360) % 360); n.rot = rot === 360 ? 0 : rot; touched(n); dirtyDrag = true; actF = 4; styleNode(n, d); refreshCoords();
        } };
        return;
      }
      const sx = kind.includes('e') ? 1 : kind.includes('w') ? -1 : 0, sy = kind.includes('s') ? 1 : kind.includes('n') ? -1 : 0;
      const x0 = e.clientX, y0 = e.clientY, w0 = n.w, h0 = n.h, nx0 = n.x, ny0 = n.y, ang = cssAngle(n), psi = ang * Math.PI / 180;
      gest = { type: 'drag', fn: ev => {
        const [ux, uy] = toLocal((ev.clientX - x0) / view.k, (ev.clientY - y0) / view.k, ang);
        const nw = Math.max(1, Math.round(w0 + sx * ux)), nh = Math.max(1, Math.round(h0 + sy * uy));
        const ex = (nw - w0) * sx / 2, ey = (nh - h0) * sy / 2;
        const px = ex * Math.cos(psi) - ey * Math.sin(psi), py = ex * Math.sin(psi) + ey * Math.cos(psi);
        if (sx) n.w = nw; if (sy) n.h = nh; n.x = Math.round(nx0 + px); n.y = Math.round(ny0 - py); touched(n); dirtyDrag = true; actF = sx ? 2 : 3; styleNode(n, d); refreshCoords();
        if (n.kind === 'label') { }
      } };
    }

    /* ---------- operaciones de modelo ---------- */
    const uniq = (list, base) => { const names = new Set(list.map(x => x.name)); let i = 1; while (names.has(base + ' ' + i) && i < 999) i++; return base + ' ' + i; };
    function resetOrder() { // recalcula la profundidad según el orden del árbol (preorden)
      let i = 3; (function f(list) { for (const x of list) { const nd = i++; if (x.depth !== nd) { x.depth = nd; if (x.rawhdr) x.rawhdr = null; } x.keepDepth = true; f(x.kids); } })(roots);
    }
    function addNode(kind) {
      let host = sel && (sel.kind === 'container' || sel.kind === 'button') ? sel : (sel ? parent(sel) : roots[0]) || roots[0];
      if (!host) host = roots[0];
      const nm = { label: 'Text', image: 'Image', button: 'Button', container: 'Empty' }[kind];
      const n = { kind, name: uniq(host.kids, nm), x: 0, y: 0, kids: [] };
      if (kind === 'label') Object.assign(n, { w: 200, h: 40, color: 'FFFFFFFF', text: 'Texto', font: 24, align: 2 });
      if (kind === 'image') Object.assign(n, { w: 150, h: 150, color: 'FFFFFFFF', sprite: SQUARE });
      if (kind === 'button') { Object.assign(n, { w: 200, h: 60, color: 'FFFFFFFF', sprite: 'UGC_Btn_02_Big_Normal' }); n.kids.push({ kind: 'label', name: 'Texto', x: 0, y: 0, w: 200, h: 60, color: 'FFFFFFFF', text: 'Botón', font: 24, align: 2, kids: [] }); }
      if (kind === 'container') Object.assign(n, { w: 100, h: 100 });
      host.kids.push(n); collapsed.delete(host); resetOrder(); sel = n; commit(true); full();
    }
    function dupNode(n) {
      const p = parent(n), list = p ? p.kids : roots;
      const cp = x => { const c = Object.assign({}, x, { kids: x.kids.map(cp) }); delete c.id; delete c.rawhdr; delete c.keepDepth; delete c.depth; return c; };
      const c = cp(n); c.name = uniq(list, n.name.replace(/ \d+$/, '')); c.x += 20; c.y -= 20;
      list.splice(list.indexOf(n) + 1, 0, c); resetOrder(); sel = c; commit(true); full();
    }
    function delNode(n) {
      const list = siblings(n); if (list === roots && roots.length === 1) { alert('No puedes borrar el widget raíz.'); return; }
      const i = list.indexOf(n); list.splice(i, 1); sel = null; resetOrder(); commit(true); full();
    }
    function moveNode(n, tgt, mode) { // mode: before | after | in
      let c = tgt; while (c) { if (c === n) return; c = parent(c); }
      siblings(n).splice(siblings(n).indexOf(n), 1);
      if (mode === 'in') { tgt.kids.push(n); collapsed.delete(tgt); }
      else { const list = siblings(tgt); list.splice(list.indexOf(tgt) + (mode === 'after' ? 1 : 0), 0, n); }
      resetOrder(); commit(true); full();
    }

    /* ---------- jerarquía ---------- */
    function panelHead(title, p, getCol, setCol) {
      const h = mk('div', { class: 'ph', onclick: () => { setCol(!getCol()); p.classList.toggle('col', getCol()); h.lastChild.textContent = getCol() ? '▼' : '▲'; } }, mk('b', {}, title), mk('span', {}, getCol() ? '▼' : '▲'));
      if (title === 'Hierarchy') h.insertBefore(mk('span', {}, '☰'), h.firstChild); else h.insertBefore(mk('span', {}, '⚙'), h.firstChild);
      return h;
    }
    function drawHier() {
      const keepTop = hier.querySelector('.pb') ? hier.querySelector('.pb').scrollTop : 0;
      hier.textContent = ''; hier.classList.toggle('col', hierCol);
      hier.append(panelHead('Hierarchy', hier, () => hierCol, v => hierCol = v), mk('div', { class: 'hint' }, 'Mantén pulsado y arrastra para cambiar la capa'));
      const pb = mk('div', { class: 'pb' }); hier.append(pb);
      flat().forEach(({ n, d }) => {
        const row = mk('div', { class: 'row' + (n === sel ? ' on' : ''), style: `padding-left:${.5 + d * 1.6}em` });
        row._n = n;
        row.append(mk('span', { class: 'caret', onclick: ev => { ev.stopPropagation(); if (collapsed.has(n)) collapsed.delete(n); else collapsed.add(n); drawHier(); } }, n.kids.length ? (collapsed.has(n) ? '▶' : '▼') : ''),
          mk('span', { class: 'ic' }, ICON[n.kind]), mk('span', { class: 'nm' }, n.name),
          mk('span', { class: 'eye', onclick: ev => { ev.stopPropagation(); if (hide.has(n)) hide.delete(n); else hide.add(n); styleNode(n, divOf.get(n)); drawHier(); } }, hide.has(n) ? '🙈' : '👁'));
        row.addEventListener('pointerdown', ev => rowDown(ev, row, n));
        pb.append(row);
      });
      pb.scrollTop = keepTop;
    }
    function rowDown(ev, row, n) {
      if (ev.target.closest('.eye') || ev.target.closest('.caret')) return;
      const sx = ev.clientY, sy = ev.clientX; let drag = false, tgt = null, mode = null; const pid = ev.pointerId;
      const clear = () => hier.querySelectorAll('.row').forEach(r => r.classList.remove('drop', 'dropin', 'dropaf'));
      const t = setTimeout(() => { drag = true; row.style.opacity = .5; if (navigator.vibrate) navigator.vibrate(15); }, 380);
      const mv = e => {
        if (e.pointerId !== pid) return;
        if (!drag) { if (Math.abs(e.clientY - sx) > 8 || Math.abs(e.clientX - sy) > 8) { clearTimeout(t); cleanup(); } return; }
        e.preventDefault(); clear(); const el = document.elementFromPoint(e.clientX, e.clientY); const r = el && el.closest && el.closest('.row');
        tgt = null; if (!r || !r._n) return; tgt = r._n; const b = r.getBoundingClientRect(), f = (e.clientY - b.top) / b.height;
        if (f < .3) { mode = 'before'; r.classList.add('drop'); } else if (f > .7 && !(tgt.kids.length && !collapsed.has(tgt))) { mode = 'after'; r.classList.add('dropaf'); }
        else if (tgt.kind === 'container' || tgt.kind === 'button') { mode = 'in'; r.classList.add('dropin'); } else { mode = f < .5 ? 'before' : 'after'; r.classList.add(f < .5 ? 'drop' : 'dropaf'); }
      };
      const end = e => {
        if (e.pointerId !== pid) return; clearTimeout(t); cleanup();
        if (drag) { clear(); if (tgt && tgt !== n) moveNode(n, tgt, mode); else drawHier(); } else if (Math.abs(e.clientY - sx) < 8) select(n);
      };
      function cleanup() { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }
      addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    }

    /* ---------- propiedades ---------- */
    function stepper(label, get, set, min) {
      const inp = mk('input', { type: 'number', value: rnd(get()), onchange: () => { set(parseFloat(inp.value) || 0); } });
      const bump = d => { set(get() + d); inp.value = rnd(get()); };
      const hold = (btn, d) => { let tm, iv; const stop = () => { clearTimeout(tm); clearInterval(iv); }; btn.addEventListener('pointerdown', ev => { ev.preventDefault(); bump(d); tm = setTimeout(() => { iv = setInterval(() => bump(d), 60); }, 350); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => btn.addEventListener(t, stop)); return btn; };
      return mk('div', { class: 'lbl' }, mk('span', {}, label), mk('div', { class: 'stp' }, hold(mk('button', {}, '−'), -1), inp, hold(mk('button', {}, '+'), 1)));
    }
    const apply = (n, fn) => { fn(); touched(n); styleNode(n, divOf.get(n)); const d = divOf.get(n); if (d && (n.kind === 'image' || n.kind === 'button')) { d.querySelectorAll(':scope>.sp').forEach(s => s.remove()); if (n.sprite && n.sprite !== SQUARE) d.prepend(mk('span', { class: 'sp' }, n.sprite)); } refreshCoords(); commit(); };
    function drawProp() {
      prop.textContent = ''; prop.classList.toggle('col', propCol);
      prop.append(panelHead('Ajustes de propiedad', prop, () => propCol, v => propCol = v));
      const pb = mk('div', { class: 'pb' }); prop.append(pb);
      const n = sel; if (!n) { pb.append(mk('div', { class: 'hint' }, 'Toca un widget o elígelo en la jerarquía.')); return; }
      const kindName = { image: 'imagen', label: 'texto', button: 'botón', container: 'contenedor' }[n.kind];
      pb.append(mk('div', { class: 'blk lbl' }, mk('span', {}, ICON[n.kind] + ' ' + n.name), mk('button', { style: 'background:none;border:0', onclick: () => { const v = prompt('Nombre del widget (no repitas nombres entre hermanos):', n.name); if (v && v.trim()) { n.name = v.trim(); touched(n); commit(); drawHier(); drawProp(); } } }, '✎')));
      pb.append(mk('div', { class: 'sec' }, 'Propiedad del ' + kindName));
      if (n.kind === 'image' || n.kind === 'button') {
        const used = [...new Set(allNodes().map(x => x.sprite).filter(Boolean))];
        const list = [...new Set([...SPRITES, ...used])];
        const strip = mk('div', { class: 'sprites' }, list.map(s => mk('button', { class: n.sprite === s ? 'on' : '', onclick: () => { apply(n, () => n.sprite = s); drawProp(); } }, s === SQUARE ? '■ cuadrado' : s)));
        const inp = mk('input', { type: 'text', value: n.sprite || '', style: 'width:100%', placeholder: 'Nombre del sprite o *ID' });
        inp.addEventListener('change', () => { apply(n, () => n.sprite = inp.value.trim() || SQUARE); drawProp(); });
        pb.append(mk('div', { class: 'blk' }, mk('div', {}, 'Gráficos'), strip, inp));
      }
      if (n.kind === 'label') {
        const ta = mk('textarea', { rows: 2, style: 'width:100%' }, ''); ta.value = n.text; ta.addEventListener('input', () => apply(n, () => n.text = ta.value));
        pb.append(mk('div', { class: 'blk' }, mk('div', {}, 'Texto'), ta,
          stepper('Tamaño de fuente', () => n.font || 20, v => apply(n, () => n.font = Math.max(1, Math.round(v)))),
          mk('div', { class: 'seg2' }, [[1, '⟸'], [2, '☰'], [3, '⟹']].map(([v, t]) => mk('button', { class: n.align === v ? 'on' : '', onclick: () => { apply(n, () => n.align = v); drawProp(); } }, t)))));
      }
      if (n.kind !== 'container') {
        const col = mk('input', { type: 'color', value: rgbOf(n.color).toLowerCase() });
        const hx = mk('input', { type: 'text', value: rgbOf(n.color).toUpperCase(), style: 'width:7.5em;flex:none;text-align:center' });
        const setRgb = v => { v = v.replace('#', '').toUpperCase(); if (!/^[0-9A-F]{6}$/.test(v)) return; apply(n, () => n.color = v + (alphaOf(n.color)).toString(16).toUpperCase().padStart(2, '0')); col.value = '#' + v.toLowerCase(); hx.value = '#' + v; };
        col.addEventListener('input', () => setRgb(col.value)); hx.addEventListener('change', () => setRgb(hx.value));
        const sl = mk('input', { type: 'range', min: 0, max: 100, value: Math.round(alphaOf(n.color) / 2.55), style: 'flex:1' });
        const pc = mk('span', {}, Math.round(alphaOf(n.color) / 2.55) + '%');
        sl.addEventListener('input', () => { const a = Math.round(sl.value * 2.55); pc.textContent = sl.value + '%'; apply(n, () => n.color = rgbOf(n.color).slice(1).toUpperCase() + a.toString(16).toUpperCase().padStart(2, '0')); });
        pb.append(mk('div', { class: 'blk' }, mk('div', { class: 'lbl' }, mk('span', {}, 'Color'), mk('span', { class: 'stp' }, hx, col)), mk('div', { class: 'lbl' }, mk('span', {}, 'Transparencia'), pc), mk('div', { class: 'lbl' }, sl)));
      }
      // parámetro
      const par = mk('div', { class: 'blk' });
      const F = [['X', () => n.x, v => { n.x = Math.round(v); }], ['Y', () => n.y, v => { n.y = Math.round(v); }], ['W', () => n.w, v => { n.w = Math.max(1, Math.round(v)); }], ['H', () => n.h, v => { n.h = Math.max(1, Math.round(v)); }], ['∠', () => n.rot || 0, v => { n.rot = ((Math.round(v) % 360) + 360) % 360; }]];
      par.append(mk('div', { class: 'sec' }, 'Parámetro'), mk('div', { class: 'par', onclick: () => { paramOpen = !paramOpen; drawProp(); } }, F.map(([k, g]) => mk('b', {}, k + rnd(g()))), mk('b', {}, paramOpen ? '▼' : '▲')));
      if (paramOpen) F.forEach(([k, g, s]) => par.append(stepper(k, g, v => { apply(n, () => s(v)); par.querySelector('.par').childNodes.forEach((b, i) => { if (F[i]) b.textContent = F[i][0] + rnd(F[i][1]()); }); })));
      pb.append(par);
      pb.append(mk('div', { class: 'blk' }, mk('div', { class: 'path' }, 'Ruta para scripts: ' + pathOf(n))));
      if (n.rawhdr) pb.append(mk('div', { class: 'blk path' }, 'Este widget conserva datos originales del juego. Si lo mueves o cambias, se reconstruye con valores estándar.'));
    }

    /* ---------- cierre ---------- */
    function close() {
      clearTimeout(saveT); removeEventListener('resize', onResize); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      const t = serialize(); try { if (opts.onChange && t !== opts.text) opts.onChange(t); } catch (e) { }
      try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { }
      try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) { }
      root.remove(); opts.onClose && opts.onClose(t);
    }
    root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    root.tabIndex = 0; root.focus();
    addEventListener('keydown', function kd(e) { if (!document.body.contains(root)) { removeEventListener('keydown', kd); return; } if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); doRedo(); } else if (e.key === 'Delete' && sel && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) delNode(sel); });
    full(); fit();
    return { close };
  }
  G.CTSEditor = { open };
})(typeof window !== 'undefined' ? window : globalThis);
