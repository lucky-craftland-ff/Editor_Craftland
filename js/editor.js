(function (G) {
  'use strict';
  const CTS = G.CTS;
  const SPRITES = ['T_34_M_WS_ICON_SQUARE', 'UGC_Btn_02_Big_Normal', 'FF_UI_incubator_itembg01', 'FF_UI_incubator_itembg02', 'FF_UI_incubator_itembg03',
    'FF_UI_incubator_itemB_bg9', 'UI_GachaLimit_QualitySlotBg_06', 'UI_GachaLimit_QualitySlotBg_08', 'FF_UI_HackerStore_QualitySlotBg_06', 'FF_UI_HackerStore_QualitySlotBg_08'];
  const ICON = { container: '▦', image: '🖼', label: 'T', button: '☝' };
  const SQUARE = 'T_34_M_WS_ICON_SQUARE';

  const CSS = `
.cte{position:fixed;inset:0;z-index:99999;background:radial-gradient(120% 120% at 10% 0%,#3b3350 0%,#241e33 45%,#17131f 100%);color:#e8e8ee;font-family:"Bahnschrift","Roboto Condensed","Arial Narrow",system-ui,sans-serif;font-stretch:condensed;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden;font-size:clamp(7px,1.9vh,15px);-webkit-text-size-adjust:100%;text-size-adjust:100%}
.cte input,.cte textarea,.cte select{user-select:text;-webkit-user-select:text;touch-action:auto;font-size:max(16px,1em)}
@media (max-height:520px){.cte{font-size:clamp(6px,1.7vh,9px)}.cte input,.cte textarea,.cte select{font-size:12px}.cte #hier{width:clamp(130px,22vw,200px)}.cte #prop{width:clamp(150px,27vw,240px)}.cte .tools button{width:2.6em;height:2.6em}.cte .hd{width:22px;height:22px;font-size:12px}}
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
.cte .swbx{position:absolute;right:7.6em;top:.5em;display:flex;gap:.4em;z-index:9}.cte .swbx .swb{position:static}.cte .swb{background:#f5b400;color:#111;border:0;border-radius:.3em;padding:.5em 1em;font-weight:700;font-size:1.1em;z-index:9}
.cte .close{position:absolute;right:0;top:0;width:7em;height:2.6em;padding-left:2.4em;background:rgba(15,15,25,.92);border:0;font-size:1.3em;clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)}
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
.cte .th{display:block;object-fit:contain;background:#0d0f14}
.cte .sprites button.sb{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:.2em;padding:.2em;width:6em;min-width:6em;height:7em;font-size:.72em}
.cte .sprites button.sb .th,.cte .sprites button.sb .phd{width:4.6em;height:4.6em;flex:none}
.cte .phd{display:flex;align-items:center;justify-content:center;background:#2a2f3c;color:#8a93a8;font-size:1.6em}
.cte .w .im{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}
.cte .spkw{position:absolute;inset:0;z-index:40;background:rgba(0,0,0,.55)}
.cte .spk{position:absolute;left:50%;top:50%;width:65%;height:65%;transform:translate(-50%,-50%);z-index:41;background:#14161d;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.6);border:1px solid #3d4455}
.cte .spk .pg{display:flex;align-items:center;gap:.4em}
.cte .spk .pg button{background:#000;border:0;padding:.4em .8em}
.cte .spk .pg button:disabled{opacity:.35}
.cte .spk .top{display:flex;gap:.5em;align-items:center;padding:.5em .7em;background:#222633}
.cte .spk .top select,.cte .spk .top input{flex:1;min-width:0;background:#171a22;border:1px solid #3d4455;color:#fff;font:inherit;padding:.4em}
.cte .spk .grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(5.4em,1fr));gap:.4em;padding:.6em;align-content:start;grid-auto-rows:6.2em}
.cte .spk .grid button{height:100%;min-height:0;background:#1c1f29;border:2px solid transparent;padding:.15em;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;font-size:.7em;word-break:break-all;color:#9aa}
.cte .spk .grid button.on{border-color:#f5a623}
.cte .spk .grid button.mk::after{content:attr(data-n);position:absolute;right:2px;top:2px;background:#f5a623;color:#111;border-radius:50%;min-width:1.5em;height:1.5em;line-height:1.5em;text-align:center;font-size:.9em;font-weight:700}
.cte .spk .grid button .cap{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.6);color:#cfd3dd;font-size:.8em;line-height:1.1;padding:1px 2px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;pointer-events:none}
.cte .spk .top button.tg.on{background:#f5a623;color:#111}
.cte .row .dh{width:2em;height:100%;display:flex;align-items:center;justify-content:center;touch-action:none;opacity:.6;flex:none}
.cte .marq{position:absolute;border:1.5px dashed #f5a623;background:rgba(245,166,35,.15);pointer-events:none;z-index:6;display:none}
.cte #prop button,.cte #prop input,.cte #prop select{text-align:center;text-align-last:center}
.cte #prop label{font-size:1em;line-height:1.25}
.cte #prop .blk button{display:inline-flex;align-items:center;justify-content:center}
.cte .gridf{display:grid;grid-template-columns:1fr 1fr;gap:.4em;align-items:center}
.cte .gridf input{width:100%;min-width:0}
.cte .spk .grid button img{width:100%;height:100%;max-height:100%;object-fit:contain}
.cte .spk .bot{display:flex;align-items:center;gap:.6em;padding:.5em .8em;background:#222633}
.cte .spk .bot .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cte .spk .bot .ok{background:#f5a623;color:#111;border:0;padding:.5em 1.4em;font-weight:700}
.cte .spk .bot .cx{background:#000;border:0;padding:.5em 1em}
.cte .spk .cfg{padding:.4em .7em;background:#1b1e28;font-size:.8em;display:none}
.cte .spk .cfg textarea{width:100%;height:5em}
.cte .w.ms{outline:2px dashed #f5a623;outline-offset:1px}
.cte .alg{display:grid;grid-template-columns:repeat(3,1fr);gap:.3em;margin-top:.3em}
.cte .alg button{background:#171a22;border:1px solid #3d4455;padding:.5em 0;font-size:1.2em}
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


  const CDN_PRED = 'https://raw.githubusercontent.com/0xMe/ff-obb-pngs/refs/heads/main/SPRITES/{icon}.png';
  const CDN_DEF = [CDN_PRED, 'https://cdn.garenanow.com/gstaticff/icon/{id}.png', 'https://cdn.garenanow.com/gstaticff/icon/{icon}.png', 'https://cdn.jsdelivr.net/gh/ShahGCreator/icon@main/PNG/{id}.png'];
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  let CDN = (lsGet('cte_cdn', '') || '').split('\n').map(x => x.trim()).filter(Boolean); if (!CDN.length) CDN = CDN_DEF.slice(); else if (!CDN.includes(CDN_PRED) && lsGet('cte_cdn_pred', '') !== '1') { CDN.unshift(CDN_PRED); lsSet('cte_cdn', CDN.join('\n')); lsSet('cte_cdn_pred', '1'); }
  let DB = null, DBP = null; const BYID = new Map(); const okTpl = {};
  function loadDB() {
    if (DBP) return DBP;
    DBP = fetch('data/AllItemID.json').then(r => r.json()).then(a => { DB = a; a.forEach(x => BYID.set(String(x.itemID), x)); return a; }).catch(() => { DB = []; return DB; });
    return DBP;
  }
  const isItem = sp => /^\*\d+$/.test(String(sp || ''));
  function urlsFor(sp) {
    sp = String(sp || ''); if (!sp) return [];
    const id = isItem(sp) ? sp.slice(1) : '', it = id ? BYID.get(id) : null;
    const out = [];
    const t = CDN.slice(); if (okTpl.v) { const i = t.indexOf(okTpl.v); if (i > 0) { t.splice(i, 1); t.unshift(okTpl.v); } }
    for (const tp of t) {
      if (tp.includes('{id}') && !id) continue;
      if (tp.includes('{icon}') && !(it && it.icon) && !(!id && /^[\w.-]+$/.test(sp))) continue;
      out.push([tp, tp.replace('{id}', id).replace('{icon}', it && it.icon ? it.icon : sp).replace('{name}', sp.replace(/^\*/, ''))]);
    }
    return out;
  }
  function loadInto(img, sp, onFail) {
    const run = () => {
      const l = urlsFor(sp); let i = 0;
      const next = () => { if (i >= l.length) { img.removeAttribute('src'); img.dataset.fail = '1'; onFail && onFail(); return; } const [tp, u] = l[i++]; img.onload = () => { okTpl.v = tp; img.dataset.fail = ''; }; img.onerror = next; img.src = u; };
      next();
    };
    if (isItem(sp) && !DB) loadDB().then(run); else run();
  }
  function thumb(sp, cls) { // miniatura: imagen real si hay en el CDN; si no, un recuadro con inicial
    const wrap = mk('div', { class: 'phd ' + (cls || '') }, '▦');
    if (!sp || sp === SQUARE) { wrap.textContent = '■'; return wrap; }
    const im = mk('img', { class: 'th ' + (cls || ''), loading: 'lazy', alt: sp });
    const box = mk('div', { class: cls || '', style: 'display:contents' }, im);
    loadInto(im, sp, () => { box.replaceChildren(wrap); });
    return box;
  }
  const CATS_BUILTIN = Object.assign({ 'Botones': ['UGC_Btn_02_Big_Normal'], 'Fondos / ranuras': SPRITES_ALL() }, window.CTS_ICONOS || { 'Geométrico': ['T_34_M_WS_ICON_SQUARE'] });
  function SPRITES_ALL() { return ['FF_UI_incubator_itembg01', 'FF_UI_incubator_itembg02', 'FF_UI_incubator_itembg03', 'FF_UI_incubator_itemB_bg9', 'UI_GachaLimit_QualitySlotBg_06', 'UI_GachaLimit_QualitySlotBg_08', 'FF_UI_HackerStore_QualitySlotBg_06', 'FF_UI_HackerStore_QualitySlotBg_08']; }
  const CAT_ES = { 'Weapon Skins': 'Armas (skins)', 'Top': 'Ropa: arriba', 'Bottom': 'Ropa: abajo', 'Shoe': 'Ropa: zapatos', 'Head': 'Ropa: cabeza', 'Mask': 'Ropa: máscara', 'Characters': 'Personajes', 'Avatars': 'Avatares', 'Banners': 'Banners', 'Emote': 'Emotes', 'Bundles': 'Paquetes', 'Bundle Create': 'Paquetes (crear)', 'Loot Crates': 'Cajas', 'Exchange Tokens': 'Fichas / canje', 'Vouchers': 'Vales', 'Voice Packs': 'Voces', 'Bag Skins': 'Mochilas', 'Facepaint': 'Pintura facial', 'Skyboard': 'Skyboard', 'Gloo Walls': 'Muros de gel', 'Vehicle Skins': 'Vehículos', 'Parachute': 'Paracaídas', 'Pet Skin': 'Mascotas (skin)', 'Pets': 'Mascotas', 'Grenade Skin': 'Granadas', 'Fist Skins': 'Puños', 'Sticker': 'Stickers', 'Titles': 'Títulos', 'Music': 'Música', '': 'Sin categoría' };

  const jget = (k) => { try { const a = JSON.parse(lsGet(k, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const favs = () => jget('cte_fav'), recs = () => jget('cte_rec');
  function pushRec(sp) { if (!sp || sp === SQUARE) return; lsSet('cte_rec', JSON.stringify([sp, ...recs().filter(x => x !== sp)].slice(0, 80))); }
  function toggleFav(sp) { const f = favs(); const i = f.indexOf(sp); if (i >= 0) f.splice(i, 1); else f.unshift(sp); lsSet('cte_fav', JSON.stringify(f)); return i < 0; }

  function pickSprite(host, current, onPick, onMulti) {
    const wrap = mk('div', { class: 'spkw', onclick: ev => { if (ev.target === wrap) wrap.remove(); } }); const dlg = mk('div', { class: 'spk' }); wrap.append(dlg); host.append(wrap);
    const sel = mk('select', {}), q = mk('input', { type: 'text', placeholder: 'Buscar nombre o ID…' });
    const grid = mk('div', { class: 'grid' }), nm = mk('div', { class: 'nm' }, current || '—');
    const cfg = mk('div', { class: 'cfg' }, mk('div', {}, 'URLs del CDN, una por línea. Usa {id} (itemID) y/o {icon} (nombre de icono). Se prueban en orden.'));
    const ta = mk('textarea', {}); ta.value = CDN.join('\n'); cfg.append(ta, mk('button', { onclick: () => { CDN = ta.value.split('\n').map(x => x.trim()).filter(Boolean); if (!CDN.length) CDN = CDN_DEF.slice(); lsSet('cte_cdn', CDN.join('\n')); okTpl.v = null; draw(); } }, 'Guardar y recargar miniaturas'), mk('button', { onclick: () => { CDN = CDN_DEF.slice(); ta.value = CDN.join('\n'); lsSet('cte_cdn', ''); okTpl.v = null; draw(); } }, 'Restaurar'));
    let chosen = current || '', cats = [], page = 1, list = [], mm = false; const picked = [];
    const PG = 1500;
    const mmB = onMulti ? mk('button', { class: 'tg', title: 'Selección múltiple: marca varios y agrégalos como imágenes o botones', onclick: () => { mm = !mm; mmB.classList.toggle('on', mm); picked.length = 0; mmBar(); draw(); } }, '☑') : null;
    const top = mk('div', { class: 'top' }, sel, q, mmB, mk('button', { title: 'Configurar CDN', onclick: () => { cfg.style.display = cfg.style.display === 'block' ? 'none' : 'block'; } }, '⚙'));
    const RZ_ORD = ['NONE', 'WHITE', 'GREEN', 'BLUE', 'PURPLE', 'PURPLE_PLUS', 'ORANGE', 'ORANGE_PLUS', 'RED'], ordSeq = ['r', 't'];
    const ordSel = (k, tit, opts) => { const x = mk('select', { title: tit, style: 'flex:1 1 8em;min-width:0;font-size:.85em' }, opts.map(([v, t]) => mk('option', { value: v }, t))); x.addEventListener('change', () => { const i = ordSeq.indexOf(k); if (i >= 0) ordSeq.splice(i, 1); ordSeq.unshift(k); refilter(); }); return x; };
    const rr = ordSel('r', 'Ordenar la categoría actual por rareza', [['', 'Rareza: sin ordenar'], ['a', 'Rareza: menor → mayor'], ['d', 'Rareza: mayor → menor']]);
    const tt = ordSel('t', 'Ordenar la categoría actual por tipo de ítem', [['', 'Tipo de ítem: sin ordenar'], ['a', 'Tipo de ítem: A → Z'], ['d', 'Tipo de ítem: Z → A']]);
    const ordRow = mk('div', { class: 'top', style: 'padding-top:0' }, rr, tt);
    const pgI = mk('span', {}), prevB = mk('button', { onclick: () => { page--; draw(); } }, '◀'), nextB = mk('button', { onclick: () => { page++; draw(); } }, '▶');
    const starB = mk('button', { class: 'cx', title: 'Favorito', onclick: () => { if (!chosen) return; const on = toggleFav(chosen); starB.textContent = on ? '★' : '☆'; fillCats(sel.value); if (sel.value === 'f:') refilter(); } }, favs().includes(current) ? '★' : '☆');
    const bot = mk('div', { class: 'bot' }, nm, starB, mk('div', { class: 'pg' }, prevB, pgI, nextB), mk('button', { class: 'cx', onclick: () => wrap.remove() }, 'CANCELAR'), mk('button', { class: 'ok', onclick: () => { if (mm && onMulti) { if (!picked.length) return; wrap.remove(); onMulti(picked.slice(), 'image'); return; } wrap.remove(); pushRec(chosen); onPick && onPick(chosen); } }, 'CONFIRMAR'));
    const mulBar = mk('div', { class: 'bot', style: 'display:none' }, mk('div', { class: 'nm' }, ''), mk('button', { class: 'cx', onclick: () => { picked.length = 0; mmBar(); draw(); } }, 'LIMPIAR'), mk('button', { class: 'ok', onclick: () => { if (picked.length) { wrap.remove(); onMulti(picked.slice(), 'image'); } } }, 'AGREGAR COMO IMÁGENES'), mk('button', { class: 'ok', onclick: () => { if (picked.length) { wrap.remove(); onMulti(picked.slice(), 'button'); } } }, 'COMO BOTONES'));
    function mmBar() { mulBar.style.display = mm ? 'flex' : 'none'; mulBar.firstChild.textContent = picked.length + ' seleccionados'; }
    dlg.append(top, ordRow, cfg, grid, mulBar, bot);
    if (onMulti && !onPick) { mm = true; mmB.classList.add('on'); mmBar(); }
    function cell(sp, label) {
      const b = mk('button', { class: (!mm && chosen === sp ? 'on' : '') + (mm && picked.includes(sp) ? ' on mk' : ''), 'data-n': picked.indexOf(sp) + 1, title: label || sp, onclick: () => { if (mm) { const i = picked.indexOf(sp); if (i >= 0) picked.splice(i, 1); else picked.push(sp); mmBar(); grid.querySelectorAll('button.mk').forEach(x => { x.classList.remove('on', 'mk'); }); const cells = grid._cells; picked.forEach((q2, k) => { const c = cells.get(q2); if (c) { c.classList.add('on', 'mk'); c.dataset.n = k + 1; } }); return; } chosen = sp; starB.textContent = favs().includes(sp) ? '★' : '☆'; nm.textContent = (label && label !== sp ? label + '  ' : '') + sp; grid.querySelectorAll('button.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); } });
      if (isItem(sp)) { const im = mk('img', { loading: 'lazy', alt: label || sp }); b.append(im); loadInto(im, sp, () => { im.remove(); b.append(document.createTextNode((label || sp).slice(0, 24))); }); }
      else { const nmS = sp.replace(/^(T_34_M_WS_ICON_|Icon_HUD_|ui_icon_skill_)/, ''); if (/^[\w.-]+$/.test(sp)) { const im = mk('img', { loading: 'lazy', alt: sp }); b.append(im, mk('span', { class: 'cap' }, nmS.slice(0, 22))); loadInto(im, sp, () => { im.remove(); b.firstChild && b.firstChild.remove && 0; }); } else b.append(document.createTextNode(nmS.slice(0, 26))); }
      (grid._cells || (grid._cells = new Map())).set(sp, b);
      return b;
    }
    function draw() {
      grid.textContent = ''; grid._cells = new Map(); const pages = Math.max(1, Math.ceil(list.length / PG)); page = clamp(page, 1, pages);
      list.slice((page - 1) * PG, page * PG).forEach(e => grid.append(cell(e.sp, e.label)));
      pgI.textContent = page + '/' + pages + ' · ' + list.length; prevB.disabled = page <= 1; nextB.disabled = page >= pages; grid.scrollTop = 0;
      if (!list.length) grid.append(mk('div', { class: 'hint', style: 'grid-column:1/-1' }, 'Sin resultados.'));
    }
    function refilter() {
      const c = sel.value, t = q.value.trim().toLowerCase(); page = 1; list = [];
      const B = Object.entries(CATS_BUILTIN);
      if (c === '*todos' || c.startsWith('b:')) B.forEach(([k, a]) => { if (c === '*todos' || c === 'b:' + k) a.forEach(x => list.push({ sp: x, label: x })); });
      if (c === 'f:' || c === 'r:') (c === 'f:' ? favs() : recs()).forEach(sp => { const it = BYID.get(sp.replace('*', '')); list.push({ sp, label: it ? it.name : sp, it }); });
      if (DB && (c === '*todos' || c.startsWith('t:'))) DB.forEach(x => { if (c !== '*todos' && c !== 't:' + x.type) return; list.push({ sp: '*' + x.itemID, label: x.name || ('ID ' + x.itemID), it: x }); });
      if (t) list = list.filter(e => e.sp.toLowerCase().includes(t) || (e.label || '').toLowerCase().includes(t) || (e.it && (e.it.icon || '').toLowerCase().includes(t)));
      const rk = e => { const r = e.it && e.it.Rare; const i = RZ_ORD.indexOf(r); return i < 0 ? -1 : i; }, ty = e => (e.it && e.it.itemType) || '';
      const cmp = { r: (a, b) => (rr.value === 'd' ? -1 : 1) * (rk(a) - rk(b)), t: (a, b) => (tt.value === 'd' ? -1 : 1) * ty(a).localeCompare(ty(b)) };
      const act = ordSeq.filter(k => (k === 'r' ? rr.value : tt.value)); if (act.length) list = list.map((e, i) => [e, i]).sort((A, B) => { for (const k of act) { const d = cmp[k](A[0], B[0]); if (d) return d; } return A[1] - B[1]; }).map(x => x[0]);
      draw();
    }
    sel.addEventListener('change', refilter); q.addEventListener('input', () => { clearTimeout(q._t); q._t = setTimeout(refilter, 250); });
    const fillCats = (keep) => {
      const prev = keep || sel.value; sel.textContent = ''; sel.append(mk('option', { value: '*todos' }, 'TODOS'), mk('option', { value: 'f:' }, '★ FAVORITOS (' + favs().length + ')'), mk('option', { value: 'r:' }, '🕒 RECIENTES (' + recs().length + ')'));
      Object.keys(CATS_BUILTIN).forEach(k => sel.append(mk('option', { value: 'b:' + k }, k.toUpperCase())));
      const cnt = {}; (DB || []).forEach(x => cnt[x.type] = (cnt[x.type] || 0) + 1);
      Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).forEach(k => sel.append(mk('option', { value: 't:' + k }, (CAT_ES[k] || k).toUpperCase() + ' (' + cnt[k] + ')')));
      if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
    };
    fillCats(); refilter(); loadDB().then(() => { fillCats(); refilter(); });
  }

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
    const hkey = () => String(meta.name || ''); const HIDP = (G.__cteHid = G.__cteHid || {});
    let paramOpen = false, hierCol = false, propCol = false, dirtyDrag = false;
    const divOf = new Map();

    const serialize = () => CTS.widgetsToText(roots, meta);
    curText = serialize();
    const parent = n => { let p = null; (function f(list, par) { for (const x of list) { if (x === n) p = par; f(x.kids, x); } })(roots, null); return p; };
    const siblings = n => { const p = parent(n); return p ? p.kids : roots; };
    const flat = () => { const o = []; (function f(list, d) { for (const x of list) { o.push({ n: x, d }); if (!collapsed.has(x)) f(x.kids, d + 1); } })(roots, 0); return o; };
    const allNodes = () => { const o = []; (function f(list) { for (const x of list) { o.push(x); f(x.kids); } })(roots); return o; };
    const syncHide = () => { HIDP[hkey()] = [...hide].map(n => pathOf(n)); };
    const loadHide = () => { hide.clear(); const ps = new Set(HIDP[hkey()] || []); if (ps.size) allNodes().forEach(n => { if (ps.has(pathOf(n))) hide.add(n); }); };
    const pathOf = n => { const a = []; let c = n; while (c) { a.unshift(c.name); c = parent(c); } return a.join('/'); };
    loadHide();
    const chain = n => { const a = []; let c = n; while (c) { a.unshift(c); c = parent(c); } return a; };
    const cssAngle = n => -chain(n).reduce((s, x) => s + (x.rot || 0), 0);
    const parentAngle = n => { const p = parent(n); return p ? cssAngle(p) : 0; };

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
    const multiB = mk('button', { style: 'background:#555', title: 'Selección múltiple (o Shift/Ctrl + clic)', onclick: () => { multi = !multi; multiB.style.background = multi ? '#f5a623' : '#555'; multiB.style.color = multi ? '#111' : '#fff'; } }, '☑');
    tools.append(multiB);
    tools.append(mk('button', { style: 'background:#2f7d5b', title: 'Plantillas guardadas (HUD)', onclick: () => { const A = G.CTSApp; if (!A || !A.pickSaved) return; A.pickSaved(root, ['hud'], part => insertTpl(part)); } }, '📂'));
    tools.append(mk('button', { style: 'background:#b07d10', title: 'Agregar varios íconos desde las categorías', onclick: () => pickSprite(root, '', null, addMany) }, '🖼＋'));
    const bgb = mk('button', { class: 'bgbtn', onclick: () => { bgOn = !bgOn; root.classList.toggle('nobg', !bgOn); bgb.firstChild.textContent = bgOn ? '👁' : '🙈'; } }, mk('span', {}, '👁'), 'Capa de fondo');
    const zoom = mk('div', { class: 'zoom' }, mk('button', { onclick: () => zoomBy(1.2) }, '+'), mk('button', { onclick: () => zoomBy(1 / 1.2) }, '−'), mk('button', { onclick: fit }, '⤢'));
    const closeB = mk('button', { class: 'close', onclick: () => close() }, '✕');
    const swB = opts.switchTo ? mk('button', { class: 'swb', onclick: () => { const f = opts.switchTo.fn; const rm = close(true, true); f(); rm(); } }, opts.switchTo.label) : null;
    const simB = opts.sim ? mk('button', { class: 'swb', style: 'background:#2f7d5b;color:#fff', onclick: () => { if (!G.CTSSim) { toast2('El simulador no cargó'); return; } const c = opts.sim(); G.CTSSim.open({ host: root, code: c.code || '', hudText: serialize(), title: c.title || '' }); } }, '▶ Simular') : null;
    const swX = mk('div', { class: 'swbx' }, simB, swB);
    const rotMsg = mk('div', { class: 'rot' }, 'Gira el teléfono a horizontal para usar el editor.');
    root.append(viewEl, coords, hier, prop, tools, mk('div', { class: 'undo' }, undoB, mk('i'), redoB), bgb, zoom, closeB, swX, rotMsg);
    document.body.append(root);
    try { (root.requestFullscreen || root.webkitRequestFullscreen || (() => { })).call(root); } catch (e) { }
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
    const chkOri = () => root.classList.toggle('portrait', innerHeight > innerWidth * 1.1 && innerWidth < 700);
    chkOri();

    function applyView() { stage.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.k})`; refreshHandles(); }
    function fit() { const r = viewEl.getBoundingClientRect(); const k = Math.min(r.width * .6 / W, r.height * .78 / H); view.k = k; view.x = (r.width - W * k) / 2; view.y = (r.height - H * k) / 2 + r.height * .01; applyView(); }
    function zoomBy(f, cx, cy) { const r = viewEl.getBoundingClientRect(); cx = cx == null ? r.width / 2 : cx - r.left; cy = cy == null ? r.height / 2 : cy - r.top; const nk = clamp(view.k * f, .05, 8); view.x = cx - (cx - view.x) * (nk / view.k); view.y = cy - (cy - view.y) * (nk / view.k); view.k = nk; applyView(); }
    const t0 = Date.now(); const onResize = () => { chkOri(); fit(); if (Date.now() - t0 > 900 && root.classList.contains('portrait')) close(); };
    addEventListener('resize', onResize);

    function styleNode(n, d) {
      d.style.left = `calc(50% + ${n.x}px)`; d.style.top = `calc(50% - ${n.y}px)`;
      d.style.width = n.w + 'px'; d.style.height = n.h + 'px'; d.style.marginLeft = (-n.w / 2) + 'px'; d.style.marginTop = (-n.h / 2) + 'px';
      d.style.transform = n.rot ? `rotate(${-n.rot}deg)` : '';
      const solid = c => hex2css(String(c || 'FFFFFF').replace('#', '').slice(0, 6)); const aN = n.kind !== 'container' && n.color ? alphaOf(n.color) / 255 : 1; d.style.opacity = aN < 1 ? aN : '';
      if (n.kind !== 'container') d.style.background = solid(n.color);
      if (n.kind === 'label') { d.style.color = solid(n.color); d.style.background = 'none'; d.style.fontSize = (n.font || 20) + 'px'; d.style.justifyContent = n.align === 1 ? 'flex-start' : n.align === 3 ? 'flex-end' : 'center'; d.style.textAlign = n.align === 1 ? 'left' : n.align === 3 ? 'right' : 'center'; let lt = d.querySelector(':scope>.lt'); if (!lt) { lt = mk('span', { class: 'lt', style: 'width:100%;pointer-events:none' }); d.prepend(lt); } lt.textContent = n.text; }
      d.classList.toggle('hid', hide.has(n));
    }
    function flipCss(n) { const f = n.kind === 'image' ? (n.flip || 0) : 0; return f ? 'scale(' + (f & 1 ? -1 : 1) + ',' + (f & 2 ? -1 : 1) + ')' : ''; }
    function setSpriteView(n, d) {
      d.querySelectorAll(':scope>.sp,:scope>.im').forEach(x => x.remove());
      if (!(n.kind === 'image' || n.kind === 'button') || !n.sprite || n.sprite === SQUARE) { d.style.backgroundBlendMode = ''; return; }
      const lbl = () => { d.prepend(mk('span', { class: 'sp' }, n.sprite)); };
      if (isItem(n.sprite) || /^[\w.-]+$/.test(n.sprite) && urlsFor(n.sprite).length && CDN.some(t => t.includes('{icon}') || t.includes('{name}'))) {
        const im = mk('img', { class: 'im', alt: '' }); im.style.transform = flipCss(n); d.prepend(im); loadInto(im, n.sprite, () => { im.remove(); lbl(); });
      } else lbl();
    }
    function buildNode(n, host) {
      const d = mk('div', { class: 'w ' + n.kind }); d._n = n; divOf.set(n, d); styleNode(n, d);
      setSpriteView(n, d);
      host.append(d); n.kids.forEach(k => buildNode(k, d)); return d;
    }
    function renderStage() {
      divOf.clear(); canvas.textContent = ''; roots.forEach(r => buildNode(r, canvas)); attachSel();
    }
    function attachSel() {
      root.querySelectorAll('.sel').forEach(e => e.remove()); markMs();
      const d = sel && ms.size <= 1 && divOf.get(sel); if (!d) { refreshCoords(); return; }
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

    function commit(structural) {
      const t = serialize(); if (t === curText) return;
      undo.push(curText); if (undo.length > 100) undo.shift(); redo = []; curText = t; updUndo();
      clearTimeout(saveT); saveT = setTimeout(() => opts.onChange && opts.onChange(curText), 250);
    }
    function updUndo() { undoB.disabled = !undo.length; redoB.disabled = !redo.length; }
    function restore(t) {
      syncHide(); const keep = sel ? pathOf(sel) : null; const pw = CTS.parseWidgets(t); roots = pw.roots; roots.forEach(norm); curText = t;
      sel = null; loadHide(); if (keep) allNodes().forEach(n => { if (pathOf(n) === keep) sel = n; }); ms = new Set(sel ? [sel] : []);
      full(); clearTimeout(saveT); saveT = setTimeout(() => opts.onChange && opts.onChange(curText), 250);
    }
    function doUndo() { if (!undo.length) return; redo.push(curText); const t = undo.pop(); restore(t); updUndo(); }
    function doRedo() { if (!redo.length) return; undo.push(curText); const t = redo.pop(); restore(t); updUndo(); }
    function full() { renderStage(); drawHier(); drawProp(); updUndo(); }
    function touched(n) { if (n && n.rawhdr) n.rawhdr = null; }

    function select(n) { sel = n; ms = new Set(n ? [n] : []); attachSel(); drawHier(); drawProp(); }
    function toggleSel(n) { if (ms.has(n)) { ms.delete(n); if (sel === n) sel = [...ms].pop() || null; } else { ms.add(n); sel = n; } attachSel(); drawHier(); drawProp(); }
    function markMs() { divOf.forEach((d, n) => d.classList.toggle('ms', ms.size > 1 && ms.has(n))); }
    const topOnly = () => [...ms].filter(n => { let c = parent(n); while (c) { if (ms.has(c)) return false; c = parent(c); } return true; });
    const pointers = new Map(); let gest = null;
    let ms = new Set(), multi = false;
    const marq = mk('div', { class: 'marq' }); viewEl.append(marq); let lpT = 0;
    function marqRect(g, x, y) { const vr = viewEl.getBoundingClientRect(); const l = Math.min(g.x0, x), t = Math.min(g.y0, y), w = Math.abs(x - g.x0), h = Math.abs(y - g.y0); marq.style.display = 'block'; marq.style.left = (l - vr.left) + 'px'; marq.style.top = (t - vr.top) + 'px'; marq.style.width = w + 'px'; marq.style.height = h + 'px'; return { l, t, r: l + w, b: t + h }; }
    function marqPick(R, add) { const hit = new Set(add ? ms : []); divOf.forEach((d, n) => { if (n.kind === 'container' || hide.has(n)) return; const r = d.getBoundingClientRect(); if (r.width && r.right >= R.l && r.left <= R.r && r.bottom >= R.t && r.top <= R.b) hit.add(n); }); ms = hit; sel = [...hit].pop() || null; attachSel(); markMs(); drawHier(); drawProp(); }
    viewEl.addEventListener('pointerdown', e => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) { clearTimeout(lpT); marq.style.display = 'none'; const [a, b] = [...pointers.values()]; gest = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; return; }
      const hd = e.target.closest && e.target.closest('.hd'); const wd = e.target.closest && e.target.closest('.w');
      if (hd && sel) { startHandle(e, hd.dataset.h); return; }
      if (wd && wd._n) {
        const n = wd._n, add = multi || e.shiftKey || e.ctrlKey || e.metaKey;
        if (add) { if (!ms.has(n)) { toggleSel(n); startMove(e); } else { startMove(e); gest.tap = n; } return; }
        if (ms.size > 1 && ms.has(n)) { startMove(e); gest.tapOnly = n; return; }
        if (sel !== n || ms.size !== 1) select(n); startMove(e); return;
      }
      if (multi || e.shiftKey) { gest = { type: 'marq', x0: e.clientX, y0: e.clientY, add: e.shiftKey || e.ctrlKey }; return; }
      gest = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
      clearTimeout(lpT); if (e.pointerType !== 'mouse') { const px = e.clientX, py = e.clientY; lpT = setTimeout(() => { if (gest && gest.type === 'pan' && !gest.moved) { if (navigator.vibrate) { try { navigator.vibrate(15); } catch (er) { } } gest = { type: 'marq', x0: px, y0: py, add: false }; } }, 450); }
    });
    addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return; pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!gest) return;
      if (gest.type === 'pinch' && pointers.size >= 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; view.x += mx - gest.mx; view.y += my - gest.my; gest.mx = mx; gest.my = my; zoomBy(d / gest.d, mx, my); gest.d = d; return; }
      if (gest.type === 'marq') { marqPick(marqRect(gest, e.clientX, e.clientY), gest.add); return; }
      if (gest.type === 'pan') { const dx = e.clientX - gest.sx, dy = e.clientY - gest.sy; if (Math.abs(dx) + Math.abs(dy) > 6) { gest.moved = true; clearTimeout(lpT); } if (gest.moved) { view.x = gest.vx + dx; view.y = gest.vy + dy; applyView(); } return; }
      if (gest.fn) gest.fn(e);
    });
    const up = e => {
      if (!pointers.has(e.pointerId)) return; clearTimeout(lpT); pointers.delete(e.pointerId); marq.style.display = 'none';
      if (gest && gest.type === 'marq') { gest = pointers.size ? gest : null; return; }
      if (gest) { if (gest.type === 'pan' && !gest.moved) select(null); if (gest.type === 'drag' && !dirtyDrag) { if (gest.tap) toggleSel(gest.tap); else if (gest.tapOnly) select(gest.tapOnly); }
      if (gest.type === 'drag' && dirtyDrag) { dirtyDrag = false; commit(); drawProp(); } if (gest.type === 'dup') { } gest = pointers.size ? gest : null; actF = -1; refreshCoords(); }
      if (pointers.size < 2 && gest && gest.type === 'pinch') gest = null;
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    viewEl.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX, e.clientY); }, { passive: false });

    const toLocal = (dx, dy, ang) => { const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [dx * c + dy * s, -dx * s + dy * c]; };
    function startMove(e) {
      const sx = e.clientX, sy = e.clientY; const items = (ms.size > 1 ? topOnly() : [sel]).map(n => ({ n, ox: n.x, oy: n.y, pa: parentAngle(n) }));
      gest = { type: 'drag', fn: ev => {
        if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 3 && !dirtyDrag) return;
        items.forEach(it => { const [lx, ly] = toLocal((ev.clientX - sx) / view.k, (ev.clientY - sy) / view.k, it.pa); it.n.x = Math.round(it.ox + lx); it.n.y = Math.round(it.oy - ly); touched(it.n); styleNode(it.n, divOf.get(it.n)); });
        dirtyDrag = true; actF = ev.shiftKey ? 1 : 0; refreshCoords();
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
    function delMany(list) {
      list = list.filter(n => parent(n) || roots.length > 1); if (!list.length) { alert('No puedes borrar el widget raíz.'); return; }
      list.forEach(n => { const l = siblings(n), i = l.indexOf(n); if (i >= 0) l.splice(i, 1); });
      sel = null; ms = new Set(); resetOrder(); commit(true); full();
    }
    function alignSel(kind) {
      const L = topOnly(); if (L.length < 1) return; const pr = sel && L.includes(sel) ? sel : L[0];
      const bb = n => ({ l: n.x - n.w / 2, r: n.x + n.w / 2, t: n.y + n.h / 2, b: n.y - n.h / 2 });
      const B = L.map(bb), minL = Math.min(...B.map(b => b.l)), maxR = Math.max(...B.map(b => b.r)), maxT = Math.max(...B.map(b => b.t)), minB = Math.min(...B.map(b => b.b));
      if (kind === 'l') L.forEach(n => n.x = minL + n.w / 2); if (kind === 'r') L.forEach(n => n.x = maxR - n.w / 2); if (kind === 'ch') L.forEach(n => n.x = (minL + maxR) / 2);
      if (kind === 't') L.forEach(n => n.y = maxT - n.h / 2); if (kind === 'b') L.forEach(n => n.y = minB + n.h / 2); if (kind === 'cv') L.forEach(n => n.y = (maxT + minB) / 2);
      if (kind === 'sw') L.forEach(n => n.w = pr.w); if (kind === 'sh') L.forEach(n => n.h = pr.h);
      if ((kind === 'dh' || kind === 'dv') && L.length > 2) {
        const h = kind === 'dh', S = L.slice().sort((a, b) => h ? a.x - b.x : b.y - a.y), sz = n => h ? n.w : n.h;
        const start = h ? Math.min(...B.map(b => b.l)) : Math.max(...B.map(b => b.t)), end = h ? Math.max(...B.map(b => b.r)) : Math.min(...B.map(b => b.b));
        const total = Math.abs(end - start), gap = (total - S.reduce((a, n) => a + sz(n), 0)) / (S.length - 1); let cur = start;
        S.forEach(n => { if (h) { n.x = cur + n.w / 2; cur += n.w + gap; } else { n.y = cur - n.h / 2; cur -= n.h + gap; } });
      }
      L.forEach(n => { n.x = Math.round(n.x * 100) / 100; n.y = Math.round(n.y * 100) / 100; n.w = Math.round(n.w); n.h = Math.round(n.h); touched(n); styleNode(n, divOf.get(n)); });
      refreshCoords(); commit(); drawProp();
    }
    const msCfg = { cols: 0, gx: 10, gy: 10, pct: 100, wp: true };
    function selBox(L) { const l = Math.min(...L.map(n => n.x - n.w / 2)), r = Math.max(...L.map(n => n.x + n.w / 2)), t = Math.max(...L.map(n => n.y + n.h / 2)), b = Math.min(...L.map(n => n.y - n.h / 2)); return { l, r, t, b, w: r - l, h: t - b, cx: (l + r) / 2, cy: (t + b) / 2 }; }
    function moveSelTo(L, x, y) { const bb = selBox(L); const dx = x == null ? 0 : x - bb.cx, dy = y == null ? 0 : y - bb.cy; L.forEach(n => { n.x = Math.round((n.x + dx) * 100) / 100; n.y = Math.round((n.y + dy) * 100) / 100; touched(n); styleNode(n, divOf.get(n)); }); refreshCoords(); commit(); drawProp(); }
    function sizeSelTo(L, w, h) { const bb = selBox(L); const fx = w == null || !bb.w ? 1 : Math.max(.01, w / bb.w), fy = h == null || !bb.h ? 1 : Math.max(.01, h / bb.h); L.forEach(n => { n.x = Math.round((bb.cx + (n.x - bb.cx) * fx) * 100) / 100; n.y = Math.round((bb.cy + (n.y - bb.cy) * fy) * 100) / 100; n.w = Math.max(1, Math.round(n.w * fx)); n.h = Math.max(1, Math.round(n.h * fy)); touched(n); styleNode(n, divOf.get(n)); }); refreshCoords(); commit(); drawProp(); }
    function gridSel(cols, gx, gy) {
      const L = topOnly(); if (L.length < 2) return; cols = Math.max(1, cols);
      const S = L.slice().sort((a, b) => (Math.abs(b.y - a.y) > Math.min(a.h, b.h) / 2) ? b.y - a.y : a.x - b.x);
      const cw = Math.max(...S.map(n => n.w)), ch = Math.max(...S.map(n => n.h));
      const left = Math.min(...S.map(n => n.x - n.w / 2)), top = Math.max(...S.map(n => n.y + n.h / 2));
      S.forEach((n, i) => { const c = i % cols, r = Math.floor(i / cols); n.x = Math.round(left + c * (cw + gx) + cw / 2); n.y = Math.round(top - r * (ch + gy) - ch / 2); touched(n); styleNode(n, divOf.get(n)); });
      refreshCoords(); commit(); drawProp();
    }
    function scaleSel(f, withPos) {
      const L = topOnly(); if (!L.length || !(f > 0)) return;
      const cx = L.reduce((a, n) => a + n.x, 0) / L.length, cy = L.reduce((a, n) => a + n.y, 0) / L.length;
      L.forEach(n => { n.w = Math.max(1, Math.round(n.w * f)); n.h = Math.max(1, Math.round(n.h * f)); if (withPos) { n.x = Math.round(cx + (n.x - cx) * f); n.y = Math.round(cy + (n.y - cy) * f); } touched(n); styleNode(n, divOf.get(n)); });
      refreshCoords(); commit(); drawProp();
    }
    function addMany(names, kind) {
      let host = sel && (sel.kind === 'container' || sel.kind === 'button') ? sel : (sel ? parent(sel) : roots[0]) || roots[0]; if (!host) host = roots[0];
      const cols = Math.min(4, names.length), sz = kind === 'button' ? 110 : 100, gap = 14, made = [];
      names.forEach((sp, i) => {
        const base = (sp.replace(/^(T_34_M_WS_ICON_|Icon_HUD_|ui_icon_skill_)/, '').replace(/^\*/, 'Item') || 'Icono').replace(/[^\w]/g, '_');
        const n = { kind, name: uniq(host.kids, base), x: 0, y: 0, kids: [], w: sz, h: sz, color: 'FFFFFFFF', sprite: sp };
        if (kind === 'button') n.kids.push({ kind: 'label', name: 'Texto', x: 0, y: 0, w: sz, h: sz, color: 'FFFFFFFF', text: '', font: 20, align: 2, kids: [] });
        const c = i % cols, r = Math.floor(i / cols); n.x = Math.round((c - (cols - 1) / 2) * (sz + gap)); n.y = Math.round(-r * (sz + gap) + 60);
        host.kids.push(n); made.push(n); pushRec(sp);
      });
      collapsed.delete(host); resetOrder(); sel = made[made.length - 1]; ms = new Set(made); commit(true); full(); markMs(); toast2(made.length + ' ' + (kind === 'button' ? 'botones' : 'imágenes') + ' agregados');
    }
    const toast2 = t => { const b = mk('div', { class: 'toast2', style: 'position:absolute;left:50%;top:10%;transform:translateX(-50%);background:#2d3340;padding:.5em 1em;z-index:60;border-radius:.3em' }, t); root.append(b); setTimeout(() => b.remove(), 2200); };
    function cenDlg(title, body, btns) {
      const ov = mk('div', { style: 'position:absolute;inset:0;z-index:80;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center', onclick: ev => { if (ev.target === ov) ov.remove(); } });
      const bx = mk('div', { style: 'background:#1c1f2a;color:#e8ecf4;border:1px solid #3a4054;border-radius:.6em;padding:1em;width:min(92%,26em);max-height:86%;overflow:auto;display:flex;flex-direction:column;gap:.7em' }, mk('b', { style: 'font-size:1.1em' }, title), body, mk('div', { style: 'display:flex;gap:.5em;flex-wrap:wrap;justify-content:flex-end' }, btns));
      ov.append(bx); root.append(ov); return ov;
    }
    function insertTpl(part) {
      if (!part.widgets) { toast2('Esa plantilla no tiene interfaz'); return; }
      const pw = CTS.parseWidgets(part.widgets); if (!pw.roots.length) { toast2('Plantilla vacía'); return; }
      const rt = pw.roots, hmax = Math.max(...rt.map(heightOf));
      const hosts = allNodes().filter(n => n.kind !== 'label' && depthOf(n) + 1 + hmax <= MAX_NIVELES);
      const sl = mk('select', { style: 'width:100%;padding:.4em' }, mk('option', { value: '-1' }, 'Raíz del HUD'), hosts.map(h => mk('option', { value: String(allNodes().indexOf(h)) }, '\u00a0'.repeat(depthOf(h) * 2) + h.name)));
      const sv = sel && hosts.includes(sel) ? allNodes().indexOf(sel) : -1; sl.value = String(sv);
      const dd = mk('div', { style: 'display:none;flex-direction:column;gap:.4em' }, mk('span', { style: 'font-size:.9em;opacity:.8' }, 'Dónde colocarlo (solo aparecen las entidades que no superan ' + MAX_NIVELES + ' niveles):'), sl);
      const ov = cenDlg('«' + (part.name || 'Plantilla') + '»', mk('div', {}, '¿Quieres agregarla al HUD actual o cargarla como un HUD nuevo?', dd), [
        mk('button', { onclick: () => ov.remove() }, 'Cancelar'),
        mk('button', { onclick: () => { if (!confirm('Esto reemplaza todo el HUD que estás editando. ¿Continuar?')) return; ov.remove(); roots.splice(0, roots.length, ...rt); roots.forEach(norm); collapsed.clear(); resetOrder(); sel = roots[0]; ms = new Set([sel]); commit(true); full(); markMs(); toast2('HUD «' + (part.name || '') + '» cargado como nuevo'); } }, 'Cargar como nuevo'),
        mk('button', { class: 'pri', style: 'background:#2f7d5b;color:#fff', onclick: () => { if (dd.style.display === 'none') { dd.style.display = 'flex'; ad.textContent = 'Agregar aquí'; return; } ov.remove(); const all = allNodes(), v = +sl.value; put(v >= 0 ? all[v] : roots[0], rt, part); } }, 'Agregar al HUD actual')]);
      const ad = ov.querySelector('button.pri');
    }
    function put(host, rt, part) {
      if (!host) { toast2('No hay dónde colocarlo'); return; }
      const made = [];
      rt.forEach(n => { norm(n); n.x = n.x || 0; n.name = uniq(host.kids, (n.name || 'Plantilla').replace(/\s+\d+$/, '')); host.kids.push(n); made.push(n); });
      collapsed.delete(host); resetOrder(); sel = made[0]; ms = new Set(made); commit(true); full(); markMs(); toast2('Plantilla «' + (part.name || '') + '» agregada');
    }
    function delNode(n) {
      const list = siblings(n); if (list === roots && roots.length === 1) { alert('No puedes borrar el widget raíz.'); return; }
      const i = list.indexOf(n); list.splice(i, 1); sel = null; resetOrder(); commit(true); full();
    }
    const MAX_NIVELES = 5;
    const depthOf = n => { let d = 0, c = parent(n); while (c) { d++; c = parent(c); } return d; };
    const heightOf = n => n.kids.length ? 1 + Math.max(...n.kids.map(heightOf)) : 0;
    function nivelOk(list, tgt, mode) {
      const dest = mode === 'in' ? tgt : parent(tgt); const base = dest ? depthOf(dest) + 1 : 0;
      for (const n of list) if (base + heightOf(n) > MAX_NIVELES) { alert('Máximo ' + MAX_NIVELES + ' niveles de hijos sin contar el padre principal.'); return false; }
      return true;
    }
    function moveMany(list, tgt, mode) {
      const L = list.filter(n => { let c = tgt; while (c) { if (c === n) return false; c = parent(c); } return true; });
      const dest = mode === 'in' ? tgt : parent(tgt); const cur = dest ? dest.kids : roots;
      if (!nivelOk(L, tgt, mode)) { drawHier(); return; }
      const order = flat().map(x => x.n).filter(n => L.includes(n));
      order.forEach(n => siblings(n).splice(siblings(n).indexOf(n), 1));
      if (mode === 'in') { tgt.kids.push(...order); collapsed.delete(tgt); }
      else { const l = siblings(tgt); l.splice(l.indexOf(tgt) + (mode === 'after' ? 1 : 0), 0, ...order); }
      resetOrder(); syncHide(); commit(true); full();
    }
    function moveNode(n, tgt, mode) { // mode: before | after | in
      let c = tgt; while (c) { if (c === n) return; c = parent(c); }
      siblings(n).splice(siblings(n).indexOf(n), 1);
      if (mode === 'in') { tgt.kids.push(n); collapsed.delete(tgt); }
      else { const list = siblings(tgt); list.splice(list.indexOf(tgt) + (mode === 'after' ? 1 : 0), 0, n); }
      resetOrder(); syncHide(); commit(true); full();
    }

    function panelHead(title, p, getCol, setCol) {
      const h = mk('div', { class: 'ph', onclick: () => { setCol(!getCol()); p.classList.toggle('col', getCol()); h.lastChild.textContent = getCol() ? '▼' : '▲'; } }, mk('b', {}, title), mk('span', {}, getCol() ? '▼' : '▲'));
      if (title === 'Hierarchy') h.insertBefore(mk('span', {}, '☰'), h.firstChild); else h.insertBefore(mk('span', {}, '⚙'), h.firstChild);
      return h;
    }
    function drawHier() {
      const keepTop = hier.querySelector('.pb') ? hier.querySelector('.pb').scrollTop : 0;
      hier.textContent = ''; hier.classList.toggle('col', hierCol);
      hier.append(panelHead('Hierarchy', hier, () => hierCol, v => hierCol = v), mk('div', { class: 'hint' }, 'Arrastra ⠿ (o mantén pulsado) para cambiar la capa. Con varios seleccionados, arrástralos juntos para hacerlos hijos.'));
      const pb = mk('div', { class: 'pb' }); hier.append(pb);
      flat().forEach(({ n, d }) => {
        const row = mk('div', { class: 'row' + (ms.has(n) ? ' on' : ''), style: `padding-left:${.5 + d * 1.6}em` });
        row._n = n;
        row.append(mk('span', { class: 'caret', onclick: ev => { ev.stopPropagation(); if (collapsed.has(n)) collapsed.delete(n); else collapsed.add(n); drawHier(); } }, n.kids.length ? (collapsed.has(n) ? '▶' : '▼') : ''),
          mk('span', { class: 'dh', title: 'Arrastra para cambiar la capa' }, '⠿'), mk('span', { class: 'ic' }, ICON[n.kind]), mk('span', { class: 'nm' }, n.name),
          mk('span', { class: 'eye', onclick: ev => { ev.stopPropagation(); if (hide.has(n)) hide.delete(n); else hide.add(n); syncHide(); styleNode(n, divOf.get(n)); drawHier(); } }, hide.has(n) ? '🙈' : '👁'));
        row.addEventListener('pointerdown', ev => rowDown(ev, row, n, !!(ev.target.closest && ev.target.closest('.dh'))));
        pb.append(row);
      });
      pb.scrollTop = keepTop;
    }
    function rowDown(ev, row, n, instant) {
      if (ev.target.closest('.eye') || ev.target.closest('.caret')) return;
      const sx = ev.clientY, sy = ev.clientX; let drag = false, tgt = null, mode = null; const pid = ev.pointerId;
      const clear = () => hier.querySelectorAll('.row').forEach(r => r.classList.remove('drop', 'dropin', 'dropaf'));
      const startDrag = () => { drag = true; rowDrag = true; row.style.opacity = .5; if (navigator.vibrate) { try { navigator.vibrate(15); } catch (er) { } } };
      const t = instant ? 0 : setTimeout(startDrag, 380); if (instant) startDrag();
      const mv = e => {
        if (e.pointerId !== pid) return;
        if (!drag) { if (Math.abs(e.clientY - sx) > 8 || Math.abs(e.clientX - sy) > 8) { clearTimeout(t); cleanup(); } return; }
        e.preventDefault(); clear(); const el = document.elementFromPoint(e.clientX, e.clientY); const r = el && el.closest && el.closest('.row');
        tgt = null; if (!r || !r._n) return; tgt = r._n; const b = r.getBoundingClientRect(), f = (e.clientY - b.top) / b.height;
        if (f < .3) { mode = 'before'; r.classList.add('drop'); } else if (f > .7 && !(tgt.kids.length && !collapsed.has(tgt))) { mode = 'after'; r.classList.add('dropaf'); }
        else { mode = 'in'; r.classList.add('dropin'); }
      };
      const end = e => {
        if (e.pointerId !== pid) return; clearTimeout(t); cleanup();
        if (drag) { clear(); const grp = ms.size > 1 && ms.has(n) ? topOnly() : null; if (tgt && grp && !grp.includes(tgt)) moveMany(grp, tgt, mode); else if (tgt && tgt !== n && !grp) { if (!nivelOk([n], tgt, mode)) drawHier(); else moveNode(n, tgt, mode); } else drawHier(); } else if (Math.abs(e.clientY - sx) < 8) { if (multi || e.shiftKey || e.ctrlKey || e.metaKey) toggleSel(n); else select(n); }
      };
      function cleanup() { rowDrag = false; removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }
      addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    }

    function stepper(label, get, set, min) {
      const inp = mk('input', { type: 'number', value: rnd(get()), onchange: () => { set(parseFloat(inp.value) || 0); } });
      const bump = d => { set(get() + d); inp.value = rnd(get()); };
      const hold = (btn, d) => { let tm, iv; const stop = () => { clearTimeout(tm); clearInterval(iv); }; btn.addEventListener('pointerdown', ev => { ev.preventDefault(); bump(d); tm = setTimeout(() => { iv = setInterval(() => bump(d), 60); }, 350); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => btn.addEventListener(t, stop)); return btn; };
      return mk('div', { class: 'lbl' }, mk('span', {}, label), mk('div', { class: 'stp' }, hold(mk('button', {}, '−'), -1), inp, hold(mk('button', {}, '+'), 1)));
    }
    const apply = (n, fn) => { fn(); touched(n); styleNode(n, divOf.get(n)); const d = divOf.get(n); if (d && (n.kind === 'image' || n.kind === 'button')) { setSpriteView(n, d); } refreshCoords(); commit(); };
    function drawProp() {
      prop.textContent = ''; prop.classList.toggle('col', propCol);
      prop.append(panelHead('Ajustes de propiedad', prop, () => propCol, v => propCol = v));
      const pb = mk('div', { class: 'pb' }); prop.append(pb);
      if (ms.size > 1) {
        pb.append(mk('div', { class: 'sec' }, ms.size + ' widgets seleccionados'));
        const g = (t, k, tt) => mk('button', { title: tt, onclick: () => alignSel(k) }, t);
        pb.append(mk('div', { class: 'blk' }, mk('div', {}, 'Alinear'), mk('div', { class: 'alg' }, g('⇤', 'l', 'Izquierda'), g('↔', 'ch', 'Centro horizontal'), g('⇥', 'r', 'Derecha'), g('⤒', 't', 'Arriba'), g('↕', 'cv', 'Centro vertical'), g('⤓', 'b', 'Abajo'))));
        pb.append(mk('div', { class: 'blk' }, mk('div', {}, 'Distribuir / igualar (usa el widget resaltado de referencia)'), mk('div', { class: 'alg' }, g('⇹ H', 'dh', 'Distribuir horizontal (3+)'), g('⇳ V', 'dv', 'Distribuir vertical (3+)'), g('= W', 'sw', 'Mismo ancho'), g('= H', 'sh', 'Mismo alto'))));
        { const L0 = topOnly(); const C = msCfg; if (!C.cols) C.cols = Math.min(4, L0.length);
          const bb = selBox(L0); const fld = (lab, v, f) => { const i = mk('input', { type: 'number', value: Math.round(v * 100) / 100 }); i.addEventListener('change', () => f(parseFloat(i.value) || 0)); return [mk('span', {}, lab), i]; };
          pb.append(mk('div', { class: 'blk' }, mk('div', {}, 'Coordenadas de la selección (cada widget conserva su posición relativa)'), mk('div', { class: 'gridf' }, ...fld('X', bb.cx, v => moveSelTo(L0, v, null)), ...fld('Y', bb.cy, v => moveSelTo(L0, null, v)), ...fld('W', bb.w, v => sizeSelTo(L0, v, null)), ...fld('H', bb.h, v => sizeSelTo(L0, null, v)))));
          const cols = mk('input', { type: 'number', min: 1, value: C.cols }), rows = mk('input', { type: 'number', min: 1, value: Math.ceil(L0.length / C.cols) }), gx = mk('input', { type: 'number', value: C.gx }), gy = mk('input', { type: 'number', value: C.gy });
          gx.addEventListener('input', () => C.gx = parseFloat(gx.value) || 0); gy.addEventListener('input', () => C.gy = parseFloat(gy.value) || 0);
          cols.addEventListener('input', () => { const c = Math.max(1, parseInt(cols.value) || 1); C.cols = c; rows.value = Math.ceil(L0.length / c); }); rows.addEventListener('input', () => { const r = Math.max(1, parseInt(rows.value) || 1); C.cols = Math.ceil(L0.length / r); cols.value = C.cols; });
          pb.append(mk('div', { class: 'blk' }, mk('div', {}, 'Ordenar en cuadrícula (como en una hoja de cálculo)'), mk('div', { class: 'gridf' }, mk('span', {}, 'Columnas'), cols, mk('span', {}, 'Filas'), rows, mk('span', {}, 'Separación X'), gx, mk('span', {}, 'Separación Y'), gy),
            mk('button', { style: 'width:100%;margin-top:.4em;padding:.5em;background:#f5a623;color:#111;border:0;font-weight:700', onclick: () => gridSel(parseInt(cols.value) || 1, parseFloat(gx.value) || 0, parseFloat(gy.value) || 0) }, 'Ordenar')));
          const pc = mk('input', { type: 'number', value: msCfg.pct, step: 5 }), wp = mk('input', { type: 'checkbox', checked: msCfg.wp }); pc.addEventListener('input', () => msCfg.pct = parseFloat(pc.value) || 100); wp.addEventListener('change', () => msCfg.wp = wp.checked);
          pb.append(mk('div', { class: 'blk' }, mk('div', {}, 'Escalar todos (%)'), mk('div', { class: 'gridf' }, mk('span', {}, 'Escala %'), pc), mk('label', { style: 'display:flex;gap:.5em;align-items:center;margin:.4em 0;font-size:1em;line-height:1.2;cursor:pointer' }, wp, mk('span', { style: 'font-size:1em' }, 'Mover también las posiciones')),
            mk('div', { class: 'alg' }, mk('button', { onclick: () => scaleSel((parseFloat(pc.value) || 100) / 100, wp.checked) }, 'Aplicar'), mk('button', { onclick: () => scaleSel(1.1, wp.checked) }, '+10%'), mk('button', { onclick: () => scaleSel(1 / 1.1, wp.checked) }, '−10%'))));
        }
        pb.append(mk('div', { class: 'blk' }, mk('button', { style: 'width:100%;padding:.5em;background:#8b2020;border:0', onclick: () => delMany(topOnly()) }, '🗑 Borrar selección')));
        pb.append(mk('div', { class: 'blk path' }, 'Se alinea con las coordenadas de cada widget; mejor si están dentro del mismo contenedor. Arrastra uno para mover todos. Flechas: 1px (Shift: 10px).'));
        return;
      }
      const n = sel; if (!n) { pb.append(mk('div', { class: 'hint' }, 'Toca un widget o elígelo en la jerarquía. Botón ☑ o Shift/Ctrl+clic: selección múltiple.')); return; }
      const kindName = { image: 'imagen', label: 'texto', button: 'botón', container: 'contenedor' }[n.kind];
      const nmI = mk('input', { type: 'text', value: n.name, style: 'flex:1;min-width:0', placeholder: 'Nombre del widget', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
      const nmW = mk('div', { class: 'path', style: 'color:#f5a623;display:none' }, 'Ya hay un hermano con ese nombre.');
      nmI.addEventListener('change', () => {
        const v = nmI.value.trim(); if (!v) { nmI.value = n.name; return; }
        const sib = (parent(n) ? parent(n).kids : roots).filter(x => x !== n);
        if (sib.some(x => x.name === v)) { nmW.style.display = 'block'; nmI.value = n.name; return; }
        nmW.style.display = 'none'; n.name = v; touched(n); commit(); drawHier();
      });
      nmI.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') nmI.blur(); });
      pb.append(mk('div', { class: 'blk lbl' }, mk('span', {}, ICON[n.kind]), nmI), nmW);
      pb.append(mk('div', { class: 'sec' }, 'Propiedad del ' + kindName));
      if (n.kind === 'image' || n.kind === 'button') {
        const used = [...new Set(allNodes().map(x => x.sprite).filter(Boolean))];
        const list = [...new Set([...favs(), ...recs().slice(0, 8), ...SPRITES, ...used])];
        const strip = mk('div', { class: 'sprites' }, list.map(sp => mk('button', { class: 'sb' + (n.sprite === sp ? ' on' : ''), title: sp, onclick: () => { apply(n, () => n.sprite = sp); drawProp(); } }, thumb(sp), mk('span', {}, sp === SQUARE ? 'cuadrado' : sp.length > 16 ? sp.slice(0, 15) + '…' : sp))));
        const inp = mk('input', { type: 'text', value: n.sprite || '', style: 'width:100%', placeholder: 'Nombre del sprite o *ID' });
        inp.addEventListener('change', () => { apply(n, () => n.sprite = inp.value.trim() || SQUARE); drawProp(); });
        const propName = n.kind === 'button' ? 'Recurso Sprite' : 'Forma del Sprite';
        if (n.kind === 'image') {
          const fb = (bit, txt, tt) => mk('button', { title: tt, style: 'padding:.4em .8em;margin-left:.4em;border:2px solid ' + ((n.flip || 0) & bit ? '#f5a623' : 'transparent') + ';background:#1c1f29;color:#f5a623;font-weight:700', onclick: () => { apply(n, () => { n.flip = ((n.flip || 0) ^ bit) || undefined; }); drawProp(); } }, txt);
          pb.append(mk('div', { class: 'blk', style: 'display:flex;align-items:center;justify-content:space-between' }, mk('div', {}, 'Contrarrestar (voltear)'), mk('div', {}, fb(1, '⇋', 'Voltear horizontal (reflejo izquierda↔derecha)'), fb(2, '⇅', 'Voltear vertical (reflejo arriba↔abajo)'))));
        }
        pb.append(mk('div', { class: 'blk' }, mk('div', {}, 'Gráficos · ' + propName), strip, inp, mk('button', { style: 'width:100%;margin-top:.4em;padding:.5em;background:#f5a623;color:#111;border:0;font-weight:700', onclick: () => pickSprite(root, n.sprite, v => { apply(n, () => n.sprite = v || SQUARE); drawProp(); }, addMany) }, 'Ver todos los sprites por categoría')));
      }
      if (n.kind === 'label') {
        const ta = mk('textarea', { rows: 2, maxlength: 200, style: 'width:100%' }, ''); ta.value = n.text; ta.addEventListener('input', () => apply(n, () => n.text = ta.value));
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
      const par = mk('div', { class: 'blk' });
      const F = [['X', () => n.x, v => { n.x = Math.round(v); }], ['Y', () => n.y, v => { n.y = Math.round(v); }], ['W', () => n.w, v => { n.w = Math.max(1, Math.round(v)); }], ['H', () => n.h, v => { n.h = Math.max(1, Math.round(v)); }], ['∠', () => n.rot || 0, v => { n.rot = ((Math.round(v) % 360) + 360) % 360; }]];
      par.append(mk('div', { class: 'sec' }, 'Parámetro'), mk('div', { class: 'par', onclick: () => { paramOpen = !paramOpen; drawProp(); } }, F.map(([k, g]) => mk('b', {}, k + rnd(g()))), mk('b', {}, paramOpen ? '▼' : '▲')));
      if (paramOpen) F.forEach(([k, g, s]) => par.append(stepper(k, g, v => { apply(n, () => s(v)); par.querySelector('.par').childNodes.forEach((b, i) => { if (F[i]) b.textContent = F[i][0] + rnd(F[i][1]()); }); })));
      pb.append(par);
      const cpB = mk('button', { style: 'background:#f5a623;color:#111;border:0;padding:.4em .9em;font-weight:700;flex:none' }, '📋 Copiar ruta');
      cpB.onclick = async () => { const t = pathOf(n); try { await navigator.clipboard.writeText(t); } catch (e) { const a = mk('textarea', {}); a.value = t; root.append(a); a.select(); try { document.execCommand('copy'); } catch (e2) { } a.remove(); } cpB.textContent = '✔ Copiada'; setTimeout(() => cpB.textContent = '📋 Copiar ruta', 1200); };
      pb.append(mk('div', { class: 'blk lbl' }, mk('div', { class: 'path', style: 'flex:1' }, 'Ruta para scripts: ' + pathOf(n)), cpB));
      if (n.rawhdr) pb.append(mk('div', { class: 'blk path' }, 'Este widget conserva datos originales del juego. Si lo mueves o cambias, se reconstruye con valores estándar.'));
    }

    function close(skip, keep) {
      clearTimeout(saveT); removeEventListener('resize', onResize); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      const t = serialize(); try { if (opts.onChange && t !== opts.text) opts.onChange(t); } catch (e) { }
      if (keep) { document.body.style.overflow = bodyOv; return () => root.remove(); }
      try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { }
      try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) { }
      document.body.style.overflow = bodyOv; root.remove(); if (!skip) opts.onClose && opts.onClose(t);
    }
    root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    let rowDrag = false;
    root.addEventListener('touchmove', e => { if (rowDrag || gest || (e.target.closest && e.target.closest('.w,.sel,.hd'))) e.preventDefault(); }, { passive: false });
    const bodyOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
    addEventListener('keydown', function ak(e) {
      if (!document.body.contains(root)) { removeEventListener('keydown', ak); return; }
      if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || !sel) return;
      const st = e.shiftKey ? 10 : 1, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key];
      if (d) { e.preventDefault(); (ms.size > 1 ? topOnly() : [sel]).forEach(n => { n.x += d[0]; n.y += d[1]; touched(n); styleNode(n, divOf.get(n)); }); refreshCoords(); commit(); if (ms.size <= 1) drawProp(); }
      else if (e.key === 'Delete' && ms.size > 1) { e.preventDefault(); delMany(topOnly()); }
    });
    root.tabIndex = 0; root.focus();
    addEventListener('keydown', function kd(e) { if (!document.body.contains(root)) { removeEventListener('keydown', kd); return; } if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); doRedo(); } else if (e.key === 'Delete' && sel && ms.size <= 1 && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) delNode(sel); });
    full(); fit();
    return { close };
  }
  const IMGC = new Map();
  G.CTSSprites = {
    get(sp, cb) {
      if (!isItem(sp) && !/^[\w.-]+$/.test(String(sp || ''))) return null; let e = IMGC.get(sp);
      if (!e) { e = { img: new Image(), ok: false, fail: false, cbs: [] }; IMGC.set(sp, e); const im = e.img; const done = () => { const c = e.cbs.splice(0); c.forEach(f => f()); };
        im.addEventListener('load', () => { e.ok = true; done(); }); loadInto(im, sp, () => { e.fail = true; });
      }
      if (e.ok) return e.img; if (cb && !e.fail && !e.cbs.includes(cb)) e.cbs.push(cb); return null;
    }
  };
  G.CTSEditor = { open };
})(typeof window !== 'undefined' ? window : globalThis);
