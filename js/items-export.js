/**
 * Exportador de IDs del catálogo -> plantillas de Craftland (.zip)
 * Usa el núcleo del Taller (js/core.js): mismos compilador, codificador de HUD y zip.
 *
 * Modos:
 *   hud-inyectado : HUD con una imagen por ID, sprite = *<ID>   (ejemplo "HUD Imagenes.zip")
 *   hud-script    : HUD con imágenes + script (Fn IDs, Poner Sprite, al iniciar) (ejemplo "HUD Imagenes 2.zip")
 *   script        : solo plantillas de script con la Fn IDs, IDs2, IDs3...      (todas en un .zip)
 */
(function (G) {
  'use strict';
  const CTS = G.CTS;
  const MAX_IDS = 150;                 // IDs por plantilla / por HUD
  const HUD_W = 1048, HUD_H = 590;
  const COVER_HUD = [172, 100], COVER_SCRIPT = [264, 172];

  /* ---------- utilidades ---------- */
  const tick = () => new Promise(r => setTimeout(r, 0));
  function chunk(list, n) {
    const out = [];
    for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
    return out;
  }
  // nombres de archivo/plantilla: solo letras, números, espacios y . _ -
  function cleanName(s, fallback) {
    const t = String(s || '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim();
    return t || fallback || 'Items';
  }
  const q = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';

  async function coverPng(title, sub, W, H, hud) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, hud ? '#1d2b4f' : '#2b1f4a');
    gr.addColorStop(1, hud ? '#0f6b6b' : '#a1365f');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.10)';
    for (let i = 0; i < 6; i++) g.fillRect(8 + i * (W / 6.5), H - 26 - (i % 3) * 10, 22, 8 + (i % 3) * 10);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold ' + Math.round(H / 9) + 'px system-ui,sans-serif';
    let t = title;
    while (g.measureText(t).width > W - 16 && t.length > 3) t = t.slice(0, -2);
    g.fillText(t, W / 2, H / 2 - H / 12);
    if (sub) {
      g.font = Math.round(H / 12) + 'px system-ui,sans-serif';
      g.fillStyle = 'rgba(255,255,255,.8)';
      g.fillText(sub, W / 2, H / 2 + H / 9);
    }
    const blob = await new Promise(res => c.toBlob(res, 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  }

  /* ---------- código del script ---------- */
  function idsFnCode(ids, fnName) {
    const L = ['fn ' + fnName + '() -> List:', '    var `Lista Temporal`: List = []'];
    for (const id of ids) L.push('    ListAppend(`Lista Temporal`, ' + q(id) + ')');
    L.push('    return `Lista Temporal`', '');
    return L.join('\n');
  }
  function hudScriptCode(ids) {
    return idsFnCode(ids, 'IDs') + '\n' +
      'fn `Poner Sprite`(`Imagen/Botón`: any, Sprite: any):\n' +
      '    set(`Imagen/Botón`, "HudImageWidget", "HudImageWidget.SpriteName", (Sprite as any))\n' +
      '    set(`Imagen/Botón`, "HudButtonWidget", "HudButtonWidget.SpriteName", (Sprite as any))\n\n' +
      'on awake:\n' +
      '    for i in range(0, ' + ids.length + ', 1):\n' +
      '        `Poner Sprite`(Widget("Box/Img" + ToString(i + 1)), IDs()[i])\n\n' +
      'fn Widget(Ruta: String) -> any:\n' +
      '    pass\n' +
      '    return GetWidgetFromCustomHudByString(GetEntityOwner(ThisEntity()), ThisEntity(), Ruta)\n';
  }
  function compile(code, opts) {
    const pr = CTS.parseProgram(code);
    const cp = CTS.compileProgram(pr.items, opts);
    const errs = [...pr.errors, ...cp.errors];
    if (errs.length) throw new Error('Error al compilar el script: ' + errs.slice(0, 3).map(e => (e.msg || e.message || e)).join(' | '));
    return cp;
  }

  /* ---------- plantillas ---------- */
  function widgetsText(name, hudId, ids, sprite) {
    const L = ['hud name="HUD" id=' + hudId + ' size=' + HUD_W + 'x' + HUD_H + ' treename=' + q(name),
      'container Box pos=0,0 size=100,100'];
    ids.forEach((id, i) => L.push('    image Img' + (i + 1) + ' pos=0,0 size=50,50 color=#FFFFFF sprite=' + (sprite ? sprite : '*' + id)));
    return L.join('\n') + '\n';
  }

  async function hudTemplate(name, hudId, ids, withScript, coverSub) {
    const pw = CTS.parseWidgets(widgetsText(name, hudId, ids, withScript ? 'T_34_M_WS_ICON_SQUARE' : null));
    const bad = pw.errors.filter(e => e.level === 'error');
    if (bad.length) throw new Error('HUD: ' + bad[0].msg);
    const meta = Object.assign({}, pw.meta, { name });
    const enc = CTS.encodeTree(pw.roots, meta);
    const gid = 'GR_' + CTS.uuid();
    let contents = [], gdefs = [];
    if (withScript) {
      const wid = {};
      (function w(n) { wid[n.path.join('/')] = n.id; n.kids.forEach(w); })(pw.roots[0]);
      const cp = compile(hudScriptCode(ids), { enc: 'l', widgets: wid, graphId: gid });
      contents = cp.contents; gdefs = cp.gdefs;
    }
    const graph = ['o', [['id', ['s', gid]], ['declare', ['i', 0]], ['lastEditTime', ['s', String(Math.floor(Date.now() / 1000))]],
      ['graphVarDefines', ['a', gdefs]], ['contents', ['a', contents]],
      ['canvas', ['o', [['positionX', ['f', -1200]], ['positionY', ['f', -300]], ['scale', ['f', 0.2]]]]]]];
    const top = [['version', ['i', 1]], ['graphs', ['a', [graph]]]];
    const cover = await coverPng(name, coverSub, COVER_HUD[0], COVER_HUD[1], true);
    const guid = CTS.uuid();
    const td = await CTS.buildTemplateData({ kind: 'hud', guid, name, cover, graphTop: top, treeBytes: enc.bytes,
      hudId, nxt: enc.nxt, nwidgets: enc.flat.length, graphId: gid });
    return { root: 'HudTemplate/', guid, td, cover };
  }

  async function scriptTemplate(name, fnName, ids, coverSub) {
    const cp = compile(idsFnCode(ids, fnName), { enc: 'byte' });
    const gid = 'BT_' + CTS.uuid();
    const graph = ['o', [['id', ['s', gid]], ['declare', ['i', 0]], ['lastEditTime', ['s', '']],
      ['graphVarDefines', ['a', []]], ['contents', ['a', cp.contents]]]];
    const top = [['version', ['i', 1]], ['graph', graph], ['name', ['s', '']], ['description', ['s', '']]];
    const cover = await coverPng(name, coverSub, COVER_SCRIPT[0], COVER_SCRIPT[1], false);
    const guid = CTS.uuid();
    const td = await CTS.buildTemplateData({ kind: 'script', guid, name, desc: '', cover, graphTop: top, nblocks: CTS.countTypeNames(graph) });
    return { root: 'BlockTemplate/', guid, td, cover };
  }

  /**
   * ids: array de IDs (número/cadena). mode: 'hud-inyectado' | 'hud-script' | 'script'
   * base: nombre base de la categoría. onProgress(done,total).
   * Devuelve {bytes, fileName, templates, ids}
   */
  async function build(ids, mode, base, onProgress) {
    ids = ids.map(String);
    if (!ids.length) throw new Error('No hay IDs para exportar.');
    const name = cleanName(base, 'Items');
    const groups = chunk(ids, MAX_IDS);
    const total = groups.length;
    const tpls = [];
    for (let i = 0; i < groups.length; i++) {
      const n = i + 1, g = groups[i];
      const sub = total > 1 ? n + '/' + total + ' · ' + g.length + ' IDs' : g.length + ' IDs';
      if (mode === 'script') {
        const fn = n === 1 ? 'IDs' : 'IDs' + n;
        tpls.push(await scriptTemplate(fn, fn, g, name + ' · ' + sub));
      } else {
        const nm = total > 1 ? name + ' ' + n : name;
        tpls.push(await hudTemplate(nm, n, g, mode === 'hud-script', sub));
      }
      if (onProgress) onProgress(n, total);
      if (n % 3 === 0) await tick();
    }
    const root = tpls[0].root;
    const ents = [{ name: root, dir: true }];
    for (const t of tpls) {
      ents.push({ name: root + t.guid + '/', dir: true },
        { name: root + t.guid + '/Cover.bytes', data: t.cover },
        { name: root + t.guid + '/TemplateData.bytes', data: t.td });
    }
    const bytes = await CTS.zipWrite(ents, true);
    const prefix = mode === 'hud-inyectado' ? 'HUD_Inyectado' : mode === 'hud-script' ? 'HUD_Script' : 'Script_IDs';
    return { bytes, fileName: prefix + '_' + name.replace(/ /g, '_') + '.zip', templates: tpls.length, ids: ids.length };
  }

  G.ItemsExport = { build, MAX_IDS, cleanName };
})(window);
