(function (G) {
  'use strict';
  const CTS = G.CTS;
  const ALIAS = { print: 'PrintString', len: 'ArrayLength', str: 'ToString', color: 'ColorGetter', rand: 'RandomInt', floor: 'Floor', abs: 'Abs', round: 'Round', clamp: 'Clamp', strlen: 'StrLen', find: 'StrFind', replace: 'StrReplace', split: 'SplitString', join: 'StringJoin', strip: 'StringStrip', lower: 'StringLower', upper: 'StringUpper', append: 'ListAppend', clear: 'ListClear', contains: 'ListContains', indexof: 'ListIndexOf', isnil: 'IsNil', now: 'GetServerTime', this: 'ThisEntity', globalent: 'GetGlobalEntity', owner: 'GetEntityOwner', children: 'GetChildren', child: 'GetChildByName', parent: 'GetParent', clone: 'CloneEntity', remove: 'RemoveEntity', vec2: 'NewVector2', vec3: 'NewVector3', sub: 'StrSub' };
  const canon = n => String(ALIAS[n] || n).toLowerCase();
  const vec = (x, y, z) => ({ $: 'v', x: +x || 0, y: +y || 0, z: +z || 0 });
  const isVec = v => !!v && v.$ === 'v';
  const isW = v => !!v && v.$ === 'w';
  const isE = v => !!v && v.$ === 'e';
  const num = v => { const n = typeof v === 'number' ? v : typeof v === 'boolean' ? +v : parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const defaultFor = t => ({ Int: 0, Float: 0, String: '', Bool: false, List: [], Vector2: vec(0, 0, 0), Vector3: vec(0, 0, 0) }[t]);
  const fresh = t => { const d = defaultFor(t); return Array.isArray(d) ? [] : isVec(d) ? vec(0, 0, 0) : d === undefined ? null : d; };
  const colorInt = hex => { const h = String(hex || 'FFFFFFFF').replace('#', ''); const f = h.length === 6 ? h + 'FF' : h.padStart(8, 'F'); return parseInt(f, 16); };
  const colorCss = n => { n = num(n); const r = Math.floor(n / 16777216) % 256, g = Math.floor(n / 65536) % 256, b = Math.floor(n / 256) % 256, a = (n % 256) / 255; return 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')'; };

  function fmt(v, d) {
    d = d || 0;
    if (v === null || v === undefined) return 'nulo';
    if (typeof v === 'string') return d ? '"' + v + '"' : v;
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(+v.toFixed(4));
    if (typeof v === 'boolean') return v ? 'verdadero' : 'falso';
    if (Array.isArray(v)) return d > 1 ? '[…]' : '[' + v.slice(0, 12).map(x => fmt(x, d + 1)).join(', ') + (v.length > 12 ? ', … (' + v.length + ')' : '') + ']';
    if (isVec(v)) return '(' + fmt(v.x) + ', ' + fmt(v.y) + ', ' + fmt(v.z) + ')';
    if (isW(v)) return '‹widget ' + v.path + '›';
    if (isE(v)) return '‹' + v.name + '›';
    return String(v);
  }

  function walkWidgets(roots, cb) {
    (function w(list, pre) { (list || []).forEach(n => { const p = pre ? pre + '/' + n.name : n.name; cb(n, p); w(n.kids, p); }); })(roots, '');
  }

  function createEngine(code, hudText, hooks) {
    hooks = hooks || {};
    const log = (lv, t) => hooks.log && hooks.log(lv, t);
    const out = { errors: [], warnings: [] };
    let pr;
    try { pr = CTS.parseProgram(code || ''); } catch (e) { pr = { items: [], errors: [{ line: e.line || 1, msg: e.message, level: 'error' }] }; }
    out.errors = (pr.errors || []).filter(e => e.level === 'error');
    const items = pr.items || [];

    const fns = new Map(), gvars = new Map(), gtypes = new Map();
    const ev = { awake: [], update: [], press: [], release: [], custom: [], block: [], boot: [] };
    items.forEach(it => {
      if (it.k === 'fn') fns.set(it.name, it);
      else if (it.k === 'on') {
        if (it.event === 'press' || it.event === 'release') ev[it.event].push(it);
        else if (it.event === 'custom') ev.custom.push(it);
        else if (ev[it.event]) ev[it.event].push(it);
      } else if (it.k === 'start') { if (fns.has(it.name) || items.some(x => x.k === 'fn' && x.name === it.name)) ev.boot.push(it); else ev.block.push(it); }
    });

    const entity = (kind, name) => ({ $: 'e', kind, name, props: {} });
    const player = entity('Player', 'Jugador 1'), hudEnt = entity('Hud', 'HUD'), globalEnt = entity('Global', 'Global'), team = entity('Team', 'Equipo 1');
    const widgets = new Map();
    let meta = { width: 1048, height: 590 }, roots = [];
    if (hudText) {
      try { const pw = CTS.parseWidgets(hudText); if (pw.roots && pw.roots.length) { CTS.layout(pw.roots); roots = pw.roots; meta = Object.assign(meta, pw.meta || {}); } } catch (e) { }
      walkWidgets(roots, (n, p) => widgets.set(p, { $: 'w', path: p, node: n, kind: n.kind, props: {} }));
    }

    let epoch = 0, running = false, speed = 1, updTimer = null;
    const seenWarn = new Set();
    const warnOnce = (k, t) => { if (!seenWarn.has(k)) { seenWarn.add(k); log('w', t); } };
    class Abort extends Error { }
    class Fail extends Error { constructor(m, ln) { super(m); this.ln = ln; } }

    function resetVars() {
      gvars.clear();
      items.forEach(it => { if (it.k === 'graphvar') { gtypes.set(it.name, it.type); gvars.set(it.name, it.init ? evalSync(it.init) : fresh(it.type)); } });
    }
    function evalSync(e) {
      switch (e.k) {
        case 'num': return Number(e.v); case 'str': return e.v; case 'bool': return !!e.v; case 'null': return null;
        case 'list': return e.items.map(evalSync);
        case 'un': return e.op === '-' ? -num(evalSync(e.a)) : !evalSync(e.a);
        case 'call': { const a = e.args.map(evalSync); const n = canon(e.name); if (n === 'newvector2') return vec(a[0], a[1], 0); if (n === 'newvector3') return vec(a[0], a[1], a[2]); return null; }
        default: return null;
      }
    }
    resetVars();

    const eq = (a, b) => { if (isVec(a) && isVec(b)) return a.x === b.x && a.y === b.y && a.z === b.z; return a === b || (a == null && b == null); };
    const cmp = (a, b) => typeof a === 'string' && typeof b === 'string' ? (a < b ? -1 : a > b ? 1 : 0) : num(a) - num(b);

    function widgetDefault(W, key) {
      const n = W.node;
      switch (key) {
        case 'AnchorPosition': return vec(n.x || 0, n.y || 0, 0);
        case 'Size': return vec(n.w || 0, n.h || 0, 0);
        case 'Width': return n.w || 0; case 'Height': return n.h || 0;
        case 'ActiveSelf': return true;
        case 'Text': return n.text || '';
        case 'Color': case 'LabelColor': case 'NormalColor': return colorInt(n.color);
        case 'Alpha': return 1; case 'Angle': return n.rot || 0;
        case 'SpriteName': return n.sprite || '';
        case 'FontSize': return n.font || 20;
        default: return null;
      }
    }
    function setProp(t, prop, value) {
      const key = String(prop).split('.').pop();
      if (isW(t)) { t.props[key] = value; hooks.widget && hooks.widget(t, key, value); return; }
      if (isE(t)) { t.props[key] = value; return; }
      warnOnce('set:' + key, 'No se puede establecer «' + prop + '» en este valor.');
    }
    function getProp(t, prop) {
      const key = String(prop).split('.').pop();
      if (isW(t)) return key in t.props ? t.props[key] : widgetDefault(t, key);
      if (isE(t)) {
        if (key in t.props) return t.props[key];
        if (/Name$/.test(key)) return t.name;
        warnOnce('get:' + key, 'Propiedad «' + prop + '» sin valor simulado: devuelve nulo.');
        return null;
      }
      return null;
    }

    const B = {};
    const reg = (names, f) => names.forEach(n => B[n] = f);
    reg(['printstring', 'printwarning', 'printerror'], (a, c, n) => { log(n === 'printerror' ? 'e' : n === 'printwarning' ? 'w' : 'i', a.map(x => fmt(x)).join(' ')); return null; });
    reg(['arraylength'], a => Array.isArray(a[0]) ? a[0].length : 0);
    reg(['tostring'], a => fmt(a[0]));
    reg(['randomint'], a => { const lo = Math.ceil(num(a[0])), hi = Math.floor(num(a[1])); return lo + Math.floor(Math.random() * (hi - lo + 1)); });
    reg(['randomfloat'], a => num(a[0]) + Math.random() * (num(a[1]) - num(a[0])));
    reg(['floor'], a => Math.floor(num(a[0]))); reg(['ceil'], a => Math.ceil(num(a[0]))); reg(['round'], a => Math.round(num(a[0]))); reg(['abs'], a => Math.abs(num(a[0])));
    reg(['clamp'], a => Math.min(Math.max(num(a[0]), num(a[1])), num(a[2])));
    reg(['sqrt'], a => Math.sqrt(num(a[0]))); reg(['pow'], a => Math.pow(num(a[0]), num(a[1]))); reg(['min'], a => Math.min(...a.map(num))); reg(['max'], a => Math.max(...a.map(num)));
    reg(['sin'], a => Math.sin(num(a[0]))); reg(['cos'], a => Math.cos(num(a[0]))); reg(['tan'], a => Math.tan(num(a[0]))); reg(['atan2'], a => Math.atan2(num(a[0]), num(a[1])));
    reg(['strlen'], a => String(a[0] == null ? '' : a[0]).length);
    reg(['strfind'], a => String(a[0]).indexOf(String(a[1])));
    reg(['strreplace'], a => String(a[0]).split(String(a[1])).join(String(a[2])));
    reg(['splitstring'], a => String(a[0]).split(String(a[1])));
    reg(['stringjoin'], a => (Array.isArray(a[0]) ? a[0] : []).map(x => fmt(x)).join(String(a[1] == null ? '' : a[1])));
    reg(['stringstrip'], a => String(a[0]).trim()); reg(['stringlower'], a => String(a[0]).toLowerCase()); reg(['stringupper'], a => String(a[0]).toUpperCase());
    reg(['strsub'], a => a[2] == null ? String(a[0]).substr(num(a[1])) : String(a[0]).substr(num(a[1]), num(a[2])));
    reg(['strconcat'], a => a.map(x => fmt(x)).join(''));
    reg(['listappend'], a => { if (Array.isArray(a[0])) a[0].push(a[1]); return null; });
    reg(['listclear'], a => { if (Array.isArray(a[0])) a[0].length = 0; return null; });
    reg(['listcontains'], a => Array.isArray(a[0]) && a[0].some(x => eq(x, a[1])));
    reg(['listindexof'], a => Array.isArray(a[0]) ? a[0].findIndex(x => eq(x, a[1])) : -1);
    reg(['arrayelementbyindex'], a => Array.isArray(a[0]) ? (a[0][num(a[1])] === undefined ? null : a[0][num(a[1])]) : null);
    reg(['setarrayelementbyindex'], a => { if (Array.isArray(a[0])) a[0][num(a[1])] = a[2]; return null; });
    reg(['listremoveat'], a => { if (Array.isArray(a[0])) a[0].splice(num(a[1]), 1); return null; });
    reg(['listremove'], a => { if (Array.isArray(a[0])) { const i = a[0].findIndex(x => eq(x, a[1])); if (i >= 0) a[0].splice(i, 1); } return null; });
    reg(['listreverse'], a => { if (Array.isArray(a[0])) a[0].reverse(); return null; });
    reg(['emptylist'], () => []);
    reg(['isnil'], a => a[0] == null);
    reg(['getservertime'], () => Date.now() / 1000);
    reg(['inttofloat'], a => num(a[0]));
    reg(['string2int'], a => { const n = parseInt(a[0], 10); return [Number.isFinite(n), Number.isFinite(n) ? n : 0]; });
    reg(['string2float'], a => { const n = parseFloat(a[0]); return [Number.isFinite(n), Number.isFinite(n) ? n : 0]; });
    reg(['colorgetter'], a => num(a[0]));
    reg(['newvector2'], a => vec(a[0], a[1], 0)); reg(['newvector3'], a => vec(a[0], a[1], a[2]));
    reg(['vectorgetx'], a => isVec(a[0]) ? a[0].x : 0); reg(['vectorgety'], a => isVec(a[0]) ? a[0].y : 0); reg(['vectorgetz'], a => isVec(a[0]) ? a[0].z : 0);
    reg(['vector2getx'], a => isVec(a[0]) ? a[0].x : 0); reg(['vector2gety'], a => isVec(a[0]) ? a[0].y : 0);
    reg(['vectoradd'], a => vec(a[0].x + a[1].x, a[0].y + a[1].y, a[0].z + a[1].z)); reg(['vectorsub'], a => vec(a[0].x - a[1].x, a[0].y - a[1].y, a[0].z - a[1].z));
    reg(['vectormul'], a => vec(a[0].x * num(a[1]), a[0].y * num(a[1]), a[0].z * num(a[1])));
    reg(['vectordistance'], a => Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y, a[0].z - a[1].z));
    reg(['thisentity'], () => hudEnt); reg(['getglobalentity'], () => globalEnt); reg(['getentityowner'], () => player);
    reg(['allplayers'], () => [player]); reg(['allteams'], () => [team]);
    reg(['getrenderresolution'], () => vec(meta.width || 1048, meta.height || 590, 0));
    reg(['getwidgetfromcustomhudbystring'], a => { const W = widgets.get(String(a[2])); if (!W) { log('w', 'El widget «' + a[2] + '» no existe en este HUD.'); return null; } return W; });
    reg(['vector2add'], a => vec(a[0].x + a[1].x, a[0].y + a[1].y, 0)); reg(['vector2sub'], a => vec(a[0].x - a[1].x, a[0].y - a[1].y, 0));
    reg(['vector2mul'], a => vec(a[0].x * num(a[1]), a[0].y * num(a[1]), 0));
    reg(['as'], a => a[0]);
    reg(['getparent'], a => { const W = a[0]; if (!W || W.$ !== 'w') return null; const i = W.path.lastIndexOf('/'); return i < 0 ? null : (widgets.get(W.path.slice(0, i)) || null); });
    reg(['getchildren'], a => { const W = a[0]; if (!W || W.$ !== 'w') return []; const pre = W.path + '/'; return [...widgets.values()].filter(x => x.path.startsWith(pre) && x.path.indexOf('/', pre.length) < 0); });
    let dynN = 0;
    reg(['createcustomhudwidget'], a => { const P = a[2]; const base = P && P.$ === 'w' ? P.path : ''; const nm = 'Nuevo ' + (++dynN); const path = base ? base + '/' + nm : nm; const W = { $: 'w', path, node: { name: nm, kind: 'container', kids: [] }, kind: 'container', props: {}, dyn: true }; widgets.set(path, W); return W; });
    reg(['sethudwidgetparent'], a => { const P = a[0], C = a[1]; if (!P || !C || P.$ !== 'w' || C.$ !== 'w') return null; const old = C.path, np = P.path + '/' + old.split('/').pop(); widgets.delete(old); C.path = np; widgets.set(np, C); return null; });
    reg(['notifyshowtips'], a => { log('i', 'Aviso: ' + a.map(x => fmt(x)).join(' ')); return null; });
    reg(['dispatchusercustomevent'], async (a, c) => { const uid = String(a[0]); const hs = ev.custom.filter(h => h.args[0] && h.args[0].v === uid); if (!hs.length) warnOnce('ce:' + uid, 'Nadie escucha el evento «' + uid + '».'); hs.forEach(h => spawn(h, a.slice(1))); return null; });

    function binop(op, a, b) {
      switch (op) {
        case '+': if (isVec(a) && isVec(b)) return vec(a.x + b.x, a.y + b.y, a.z + b.z); if (typeof a === 'string' || typeof b === 'string') return fmt(a) + fmt(b); return num(a) + num(b);
        case '-': if (isVec(a) && isVec(b)) return vec(a.x - b.x, a.y - b.y, a.z - b.z); return num(a) - num(b);
        case '*': if (isVec(a)) return vec(a.x * num(b), a.y * num(b), a.z * num(b)); return num(a) * num(b);
        case '/': { const d = num(b); if (d === 0) throw new Fail('División entre cero'); return num(a) / d; }
        case '%': { const d = num(b); if (d === 0) throw new Fail('Módulo entre cero'); return num(a) % d; }
        case '**': return Math.pow(num(a), num(b));
        case '==': return eq(a, b); case '!=': return !eq(a, b);
        case '<': return cmp(a, b) < 0; case '>': return cmp(a, b) > 0; case '<=': return cmp(a, b) <= 0; case '>=': return cmp(a, b) >= 0;
        default: throw new Fail('Operador «' + op + '» no simulado');
      }
    }

    function newTask() { return { steps: 0, depth: 0, ln: 0, epoch }; }
    async function tick(t) {
      if (t.epoch !== epoch) throw new Abort();
      if (++t.steps > 300000) throw new Fail('Se superó el límite de pasos de la simulación (¿bucle infinito?)');
      if (t.steps % 400 === 0) { await sleep(0); if (t.epoch !== epoch) throw new Abort(); }
    }
    const scopeGet = (env, n) => { for (let i = env.length - 1; i >= 0; i--) if (env[i].has(n)) return env[i]; return null; };

    async function ex(e, env, t) {
      switch (e.k) {
        case 'num': return Number(e.v);
        case 'str': return e.v;
        case 'bool': return !!e.v;
        case 'null': return null;
        case 'var': { const s = scopeGet(env, e.name); if (s) return s.get(e.name); if (gvars.has(e.name)) return gvars.get(e.name); warnOnce('v:' + e.name, 'La variable «' + e.name + '» no tiene valor: se usa nulo.'); return null; }
        case 'paren': return ex(e.e, env, t);
        case 'as': return ex(e.e, env, t);
        case 'gvar': return gvars.has(e.name) ? gvars.get(e.name) : null;
        case 'list': { const r = []; for (const x of e.items) r.push(await ex(x, env, t)); return r; }
        case 'un': { const v = await ex(e.a, env, t); return e.op === '-' ? (isVec(v) ? vec(-v.x, -v.y, -v.z) : -num(v)) : !v; }
        case 'bin': {
          if (e.op === 'and') { const a = await ex(e.a, env, t); return a ? await ex(e.b, env, t) : a; }
          if (e.op === 'or') { const a = await ex(e.a, env, t); return a ? a : await ex(e.b, env, t); }
          return binop(e.op, await ex(e.a, env, t), await ex(e.b, env, t));
        }
        case 'idx': { const l = await ex(e.a, env, t), i = await ex(e.i, env, t); return Array.isArray(l) && l[num(i)] !== undefined ? l[num(i)] : null; }
        case 'call': return call(e, env, t);
        default: throw new Fail('Expresión «' + e.k + '» no simulada');
      }
    }

    async function callFn(f, args, t) {
      if (t.depth > 150) throw new Fail('Demasiadas llamadas anidadas en «' + f.name + '»');
      const sc = new Map(); f.params.forEach((p, i) => sc.set(p.n, args[i] !== undefined ? args[i] : fresh(p.t)));
      t.depth++;
      try { const r = await block(f.body, [sc], t, { ret: undefined }); return r && r.ret !== undefined ? r.ret : (f.ret ? fresh(f.ret) : null); } finally { t.depth--; }
    }

    async function call(e, env, t) {
      const name = e.name, args = [];
      if (fns.has(name)) { for (const a of e.args) args.push(await ex(a, env, t)); return callFn(fns.get(name), args, t); }
      for (const a of e.args) args.push(await ex(a, env, t));
      const n = canon(name);
      if (n === 'wait' || n === 'waitforseconds') { await sleep(Math.max(0, num(args[0])) / speed); if (t.epoch !== epoch) throw new Abort(); return null; }
      if (n === 'waitfornextframe' || n === 'wait_frame' || n === 'waitframe') { await sleep(16 / speed); if (t.epoch !== epoch) throw new Abort(); return null; }
      if (n === 'set' || n === 'setentityproperty') { setProp(args[0], args[2], args[3]); return null; }
      if (n === 'get' || n === 'getentityproperty') return getProp(args[0], args[2]);
      if (B[n]) return B[n](args, t, n);
      const d = CTS.blockDef && CTS.blockDef(name);
      warnOnce('b:' + n, 'Bloque no simulado: «' + name + '». Devuelve un valor de prueba.');
      return d && d.ret ? fresh(d.ret) : null;
    }

    async function assignTo(target, op, e, env, t) {
      let v = await ex(e, env, t);
      if (target.k === 'idx') {
        const l = await ex(target.a, env, t), i = num(await ex(target.i, env, t));
        if (!Array.isArray(l)) throw new Fail('Solo se puede asignar por índice en una lista');
        if (op !== '=') v = binop(op.slice(0, -1), l[i], v);
        l[i] = v; return;
      }
      const isG = target.k === 'gvar' || (target.k === 'var' && !scopeGet(env, target.name) && gvars.has(target.name));
      const cur = target.k === 'gvar' ? gvars.get(target.name) : (() => { const s = scopeGet(env, target.name); return s ? s.get(target.name) : gvars.get(target.name); })();
      if (op !== '=') v = binop(op.slice(0, -1), cur, v);
      if (isG) { const ty = gtypes.get(target.name); if (ty === 'Int' && typeof v === 'number') v = Math.trunc(v); gvars.set(target.name, v); }
      else { const s = scopeGet(env, target.name) || env[env.length - 1]; s.set(target.name, v); }
    }

    async function block(list, env, t, ctx) {
      for (const s of list) {
        await tick(t); t.ln = s.ln || t.ln;
        switch (s.k) {
          case 'pass': break;
          case 'var': {
            const top = env[env.length - 1];
            const v = s.init ? await ex(s.init, env, t) : undefined;
            if (s.names.length > 1 && Array.isArray(v)) s.names.forEach((nm, i) => top.set(nm.n, v[i] !== undefined ? v[i] : fresh(nm.t)));
            else s.names.forEach((nm, i) => top.set(nm.n, i === 0 && v !== undefined ? (nm.t === 'Int' && typeof v === 'number' ? Math.trunc(v) : v) : fresh(nm.t)));
            break;
          }
          case 'assign': await assignTo(s.target, s.op, s.e, env, t); break;
          case 'callstmt': await ex(s.e, env, t); break;
          case 'dispatch': log('i', 'Evento enviado'); break;
          case 'if': {
            let done = false;
            if (await ex(s.cond, env, t)) { done = true; const r = await block(s.body, env.concat([new Map()]), t, ctx); if (r) return r; }
            if (!done) for (const el of (s.elifs || [])) if (await ex(el.cond, env, t)) { done = true; const r = await block(el.body, env.concat([new Map()]), t, ctx); if (r) return r; break; }
            if (!done && s.else) { const r = await block(s.else, env.concat([new Map()]), t, ctx); if (r) return r; }
            break;
          }
          case 'while': {
            while (await ex(s.cond, env, t)) { await tick(t); const r = await block(s.body, env.concat([new Map()]), t, ctx); if (r) { if (r.brk) break; return r; } }
            break;
          }
          case 'for': {
            const a = num(await ex(s.args[0], env, t)), b = num(await ex(s.args[1], env, t)), st = s.args[2] ? num(await ex(s.args[2], env, t)) : 1;
            if (!st) throw new Fail('El paso del for no puede ser 0');
            for (let i = a; st > 0 ? i <= b : i >= b; i += st) { await tick(t); const sc = new Map([[s.v, i]]); const r = await block(s.body, env.concat([sc]), t, ctx); if (r) { if (r.brk) break; return r; } }
            break;
          }
          case 'foreach': {
            const l = await ex(s.list, env, t); if (!Array.isArray(l)) break;
            for (let i = 0; i < l.length; i++) { await tick(t); const sc = new Map([[s.vs[0].n, l[i]], [s.vs[1] ? s.vs[1].n : '_índice', i]]); const r = await block(s.body, env.concat([sc]), t, ctx); if (r) { if (r.brk) break; return r; } }
            break;
          }
          case 'break': return { brk: true };
          case 'return': return { ret: s.e ? await ex(s.e, env, t) : null };
          default: throw new Fail('Instrucción «' + s.k + '» no simulada');
        }
      }
      return null;
    }

    const tasks = new Set();
    function spawn(item, argv, label) {
      const t = newTask(); const sc = new Map();
      if (item.k === 'on') {
        if (item.event === 'press' || item.event === 'release') { const v = item.args[1]; if (v && v.k === 'var') sc.set(v.name, player); }
        else if (item.event === 'custom') item.args.slice(1).forEach((a, i) => { if (a.k === 'var') sc.set(a.name, argv && argv[i] !== undefined ? argv[i] : null); });
      } else if (item.k === 'start') {
        (item.outs || []).forEach(nm => sc.set(nm, player));
      }
      const p = (async () => {
        try { await block(item.body, [sc], t, {}); }
        catch (x) { if (x instanceof Abort) return; if (x instanceof Fail) log('e', x.message + (t.ln ? ' (línea ' + t.ln + ')' : '')); else log('e', 'Error: ' + (x && x.message)); }
      })();
      tasks.add(p); p.finally(() => { tasks.delete(p); hooks.after && hooks.after(); });
      return p;
    }

    const api = {
      errors: out.errors, roots, meta, widgets, fns, gvars, gtypes, events: ev, player, speed: s => { speed = Math.max(.1, s || 1); },
      get running() { return running; },
      start() {
        if (running) return; running = true; hooks.state && hooks.state(true);
        ev.awake.forEach(h => spawn(h)); ev.boot.forEach(h => spawn(h));
        if (ev.update.length) updTimer = setInterval(() => { if (tasks.size < 40) ev.update.forEach(h => spawn(h)); }, 100);
      },
      stop() { running = false; epoch++; clearInterval(updTimer); updTimer = null; tasks.clear(); hooks.state && hooks.state(false); hooks.after && hooks.after(); },
      reset() { api.stop(); resetVars(); widgets.forEach(W => { W.props = {}; }); hooks.reset && hooks.reset(); },
      press(path, release) { (release ? ev.release : ev.press).filter(h => h.args[0] && h.args[0].k === 'str' && h.args[0].v === path).forEach(h => spawn(h)); },
      hasPress(path) { return ev.press.concat(ev.release).some(h => h.args[0] && h.args[0].v === path); },
      custom(uid) { ev.custom.filter(h => h.args[0] && h.args[0].v === uid).forEach(h => spawn(h)); },
      block(item) { spawn(item); },
      async callFn(name, args) { const f = fns.get(name); if (!f) return; const t = newTask(); try { const r = await callFn(f, args, t); log('i', name + ' devolvió ' + fmt(r, 1)); hooks.after && hooks.after(); return r; } catch (x) { if (!(x instanceof Abort)) log('e', (x && x.message) + (t.ln ? ' (línea ' + t.ln + ')' : '')); } },
      parseArg(txt, type) {
        const s = String(txt).trim();
        if (type === 'String') return txt;
        if (type === 'Bool') return /^(true|1|verdadero|si|sí)$/i.test(s);
        if (type === 'Int') return Math.trunc(num(s));
        if (type === 'Float') return num(s);
        if (type === 'List') { try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : [v]; } catch (e) { return s ? s.split(',').map(x => x.trim()) : []; } }
        if (type === 'Vector2' || type === 'Vector3') { const p = s.replace(/[()]/g, '').split(',').map(Number); return vec(p[0], p[1], p[2]); }
        if (s === '') return null; const n = Number(s); return Number.isFinite(n) ? n : s;
      },
      fmt
    };
    return api;
  }

  const CSS = `
.csim{position:absolute;inset:0;z-index:60;background:rgba(6,8,14,.96);color:#e8ecf0;display:flex;flex-direction:column;font:14px/1.4 system-ui,sans-serif}
.csim *{box-sizing:border-box}
.csim button,.csim select,.csim input{font:inherit;color:inherit;background:#222a36;border:1px solid #38465a;border-radius:8px;padding:6px 10px;cursor:pointer}
.csim button:hover{border-color:#5eead4}
.csim button.go{background:linear-gradient(180deg,#34d399,#10b981);color:#04251a;border-color:transparent;font-weight:700}
.csim button.no{background:linear-gradient(180deg,#fb7185,#e11d48);color:#2a0710;border-color:transparent;font-weight:700}
.csim button:disabled{opacity:.4;cursor:not-allowed}
.csim .top{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #263041;flex-wrap:wrap}
.csim .top b{font-size:1.05em;margin-right:auto}
.csim .note{margin:8px 12px 0;padding:8px 12px;border:1px solid #f6c453;background:rgba(246,196,83,.1);color:#ffe9a8;border-radius:10px;font-size:.9em}
.csim .body{flex:1;min-height:0;display:flex;gap:10px;padding:10px 12px}
.csim .screen{flex:1;min-width:0;position:relative;border-radius:14px;background:#0b0f16;border:1px solid #263041;overflow:hidden;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:24px 24px}
.csim .stage{position:absolute;left:50%;top:50%;transform-origin:center center;background:#454a54;box-shadow:0 10px 40px rgba(0,0,0,.6);border-radius:6px}
.csim .stage .w{position:absolute;pointer-events:none}
.csim .stage .w.btn{pointer-events:auto;cursor:pointer;outline:1px dashed rgba(160,255,160,.45)}
.csim .stage .w.btn.dn{filter:brightness(.8);transform:scale(.97)}
.csim .stage .w.lab{display:flex;align-items:center;overflow:hidden;white-space:pre-wrap;word-break:break-word}
.csim .stage .w img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}
.csim .side{width:min(38%,380px);min-width:230px;display:flex;flex-direction:column;border:1px solid #263041;border-radius:14px;background:#10151d;min-height:0}
.csim .tabs{display:flex;gap:4px;padding:6px;border-bottom:1px solid #263041}
.csim .tabs button{flex:1;padding:5px 6px;font-size:.9em}
.csim .tabs button.on{background:#5eead4;color:#06201c;border-color:transparent;font-weight:700}
.csim .pane{flex:1;min-height:0;overflow:auto;padding:8px}
.csim h4{margin:10px 0 6px;font-size:.78em;text-transform:uppercase;letter-spacing:.06em;color:#8d99a7}
.csim h4:first-child{margin-top:0}
.csim .it{display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap}
.csim .it>span{flex:1 1 7em;min-width:0;overflow:hidden;text-overflow:ellipsis;font-family:ui-monospace,Consolas,monospace;font-size:.85em}
.csim .it input{flex:1 1 5em;min-width:3em;width:5em;padding:4px 6px;font-size:.85em}
.csim table{width:100%;border-collapse:collapse;font-size:.85em}
.csim td{padding:4px 6px;border-bottom:1px solid #1d2733;vertical-align:top;word-break:break-word}
.csim td:first-child{color:#8d99a7;font-family:ui-monospace,Consolas,monospace}
.csim .lg{font:12px/1.5 ui-monospace,Consolas,monospace}
.csim .lg div{padding:1px 0;border-bottom:1px solid #161e29}
.csim .lg .e{color:#ff8a8a}.csim .lg .w{color:#f6c453}.csim .lg .i{color:#cfe}
.csim .dot{width:10px;height:10px;border-radius:50%;background:#6b7686;display:inline-block;margin-right:6px}
.csim .dot.on{background:#34d399;box-shadow:0 0 8px #34d399}
.csim .empty{color:#8d99a7;font-size:.9em}
@media(max-width:760px){.csim .body{flex-direction:column}.csim .side{width:100%;min-width:0;max-height:46%}}
`;

  function open(o) {
    const host = o.host || document.body;
    if (!document.getElementById('csim-css')) { const st = document.createElement('style'); st.id = 'csim-css'; st.textContent = CSS; document.head.append(st); }
    const old = host.querySelector(':scope>.csim'); if (old) old.remove();
    const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (v !== undefined && v !== null) e.setAttribute(k, v); }); kids.flat().forEach(c => { if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); }); return e; };

    const logBox = el('div', { class: 'lg' });
    let logN = 0;
    const eng = createEngine(o.code, o.hudText, {
      log(lv, t) { logN++; if (logN > 600) logBox.firstChild && logBox.firstChild.remove(); logBox.append(el('div', { class: lv }, t)); logBox.parentNode && (logBox.parentNode.scrollTop = logBox.parentNode.scrollHeight); },
      widget(W, key, value) { paintW(W); },
      state(on) { dot.className = 'dot' + (on ? ' on' : ''); goB.disabled = on; stopB.disabled = !on; },
      after() { clearTimeout(refreshT); refreshT = setTimeout(refreshVars, 60); },
      reset() { stageRender(); refreshVars(); }
    });
    let refreshT = null;

    const dot = el('span', { class: 'dot' });
    const goB = el('button', { class: 'go', onclick: () => eng.start() }, '▶ Iniciar');
    const stopB = el('button', { class: 'no', onclick: () => eng.stop(), disabled: 'disabled' }, '■ Detener');
    const rstB = el('button', { onclick: () => { eng.reset(); } }, '↺ Reiniciar');
    const spd = el('select', { title: 'Velocidad de las esperas', onchange: () => eng.speed(+spd.value) }, [['1', 'Velocidad ×1'], ['4', '×4'], ['20', '×20']].map(([v, t]) => el('option', { value: v }, t)));
    const close = () => { eng.stop(); ro && ro.disconnect(); root.remove(); o.onClose && o.onClose(); };
    const root = el('div', { class: 'csim' },
      el('div', { class: 'top' }, dot, el('b', {}, 'Depurador simulado' + (o.title ? ' · ' + o.title : '')), goB, stopB, rstB, spd, el('button', { onclick: close }, '✕ Cerrar')),
      el('div', { class: 'note' }, '⚠ Esto es solo una simulación y nada es exacto. Los bloques del juego (jugadores, equipos, objetos, física, tiempos) devuelven valores de prueba o no se ejecutan, y el comportamiento real puede ser distinto. Pruébalo siempre en el juego.'));

    const screen = el('div', { class: 'screen' });
    const stage = el('div', { class: 'stage' });
    screen.append(stage);
    const side = el('div', { class: 'side' });
    const tabs = el('div', { class: 'tabs' });
    const panes = {};
    [['act', 'Acciones'], ['var', 'Variables'], ['log', 'Registro']].forEach(([k, t]) => {
      const b = el('button', { onclick: () => show(k) }, t); tabs.append(b); b._k = k;
      panes[k] = el('div', { class: 'pane', style: 'display:none' });
    });
    panes.log.append(logBox);
    function show(k) { [...tabs.children].forEach(b => b.classList.toggle('on', b._k === k)); Object.entries(panes).forEach(([n, p]) => p.style.display = n === k ? '' : 'none'); if (k === 'log') panes.log.scrollTop = panes.log.scrollHeight; if (k === 'var') refreshVars(); }
    side.append(tabs, panes.act, panes.var, panes.log);
    root.append(el('div', { class: 'body' }, screen, side));
    host.append(root);

    const dom = new Map();
    function paintW(W) {
      const d = dom.get(W.path); if (!d) return; const n = W.node, p = W.props;
      const g = k => (k in p ? p[k] : undefined);
      const act = g('ActiveSelf'); d.style.display = act === false ? 'none' : '';
      const pos = g('AnchorPosition') || { x: n.x || 0, y: n.y || 0 }, sz = g('Size') || { x: n.w || 0, y: n.h || 0 };
      const w = g('Width') != null ? num(g('Width')) : sz.x, h = g('Height') != null ? num(g('Height')) : sz.y;
      d.style.left = 'calc(50% + ' + pos.x + 'px)'; d.style.top = 'calc(50% - ' + pos.y + 'px)';
      d.style.width = w + 'px'; d.style.height = h + 'px'; d.style.marginLeft = (-w / 2) + 'px'; d.style.marginTop = (-h / 2) + 'px';
      const ang = g('Angle') != null ? num(g('Angle')) : (n.rot || 0); d.style.transform = ang ? 'rotate(' + (-ang) + 'deg)' : '';
      let col = g('Color') != null ? num(g('Color')) : colorInt(n.color);
      if (g('LabelColor') != null && n.kind === 'label') col = num(g('LabelColor'));
      const a = (col % 256) / 255, solid = 'rgb(' + (Math.floor(col / 16777216) % 256) + ',' + (Math.floor(col / 65536) % 256) + ',' + (Math.floor(col / 256) % 256) + ')';
      const al = g('Alpha') != null ? num(g('Alpha')) : 1;
      if (n.kind !== 'container') d.style.opacity = String(Math.max(0, Math.min(1, a * al))); else d.style.opacity = g('Alpha') != null ? String(al) : '';
      if (n.kind === 'label') {
        d.style.color = solid; d.style.fontSize = (g('FontSize') != null ? num(g('FontSize')) : (n.font || 20)) + 'px';
        d.style.justifyContent = n.align === 1 ? 'flex-start' : n.align === 3 ? 'flex-end' : 'center'; d.style.textAlign = n.align === 1 ? 'left' : n.align === 3 ? 'right' : 'center';
        d.firstChild && d.firstChild.nodeType === 3 ? (d.firstChild.nodeValue = fmt(g('Text') != null ? g('Text') : n.text || '')) : d.prepend(document.createTextNode(fmt(g('Text') != null ? g('Text') : n.text || '')));
      } else if (n.kind === 'image' || n.kind === 'button') d.style.background = solid;
    }
    function stageRender() {
      stage.textContent = ''; dom.clear();
      const W = eng.meta.width || 1048, H = eng.meta.height || 590; stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.marginLeft = (-W / 2) + 'px'; stage.style.marginTop = (-H / 2) + 'px';
      if (!eng.roots.length) { screen.append(el('div', { class: 'empty', style: 'position:absolute;left:0;right:0;top:45%;text-align:center' }, 'Este script no tiene HUD asociado. Usa las acciones y el registro.')); return; }
      (function build(list, host, pre) {
        list.forEach(n => {
          const p = pre ? pre + '/' + n.name : n.name, W0 = eng.widgets.get(p);
          const isBtn = n.kind === 'button';
          const d = el('div', { class: 'w' + (isBtn ? ' btn' : '') + (n.kind === 'label' ? ' lab' : '') });
          dom.set(p, d);
          if (isBtn) {
            const dn = () => { d.classList.add('dn'); eng.press(p, false); }, up = () => { if (d.classList.contains('dn')) { d.classList.remove('dn'); eng.press(p, true); } };
            d.addEventListener('pointerdown', ev2 => { ev2.preventDefault(); dn(); }); d.addEventListener('pointerup', up); d.addEventListener('pointerleave', up);
          }
          host.append(d); if (W0) paintW(W0);
          if (n.kind === 'image' || n.kind === 'button') { const sp = window.CTSSprites && n.sprite ? window.CTSSprites.get(n.sprite, () => addImg(d, n)) : null; if (sp) addImg(d, n); }
          build(n.kids || [], d, p);
        });
      })(eng.roots, stage, '');
    }
    function addImg(d, n) { if (d.querySelector(':scope>img')) return; const sp = window.CTSSprites.get(n.sprite); if (sp && sp.src) { const im = document.createElement('img'); im.src = sp.src; d.prepend(im); } }
    function fit() { const k = Math.min((screen.clientWidth - 16) / (eng.meta.width || 1048), (screen.clientHeight - 16) / (eng.meta.height || 590)); stage.style.transform = 'scale(' + Math.max(.1, k) + ')'; }
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(screen);
    stageRender(); setTimeout(fit, 0);

    function refreshVars() {
      const p = panes.var; p.textContent = '';
      const rows = [...eng.gvars.entries()];
      if (!rows.length) { p.append(el('div', { class: 'empty' }, 'No hay variables de grafo.')); return; }
      const t = el('table', {}); rows.forEach(([k, v]) => t.append(el('tr', {}, el('td', {}, k + ' : ' + (eng.gtypes.get(k) || '')), el('td', {}, fmt(v, 1))))); p.append(t);
    }

    const act = panes.act;
    const sec = (title, list) => { if (!list.length) return; act.append(el('h4', {}, title)); list.forEach(x => act.append(x)); };
    sec('Botones del HUD', [...new Set(eng.events.press.concat(eng.events.release).map(h => h.args[0] && h.args[0].v).filter(Boolean))].map(path => el('div', { class: 'it' }, el('span', { title: path }, path), el('button', { onclick: () => { eng.press(path, false); eng.press(path, true); } }, 'Pulsar'))));
    sec('Eventos personalizados', eng.events.custom.map(h => h.args[0] && h.args[0].v).filter(Boolean).map(uid => el('div', { class: 'it' }, el('span', {}, uid), el('button', { onclick: () => eng.custom(uid) }, 'Disparar'))));
    sec('Eventos del juego', eng.events.block.map(h => el('div', { class: 'it' }, el('span', {}, h.name), el('button', { onclick: () => eng.block(h) }, 'Disparar'))));
    const fnRows = [...eng.fns.values()].map(f => {
      const ins = f.params.map(p => el('input', { placeholder: p.n + (p.t ? ': ' + p.t : '') }));
      return el('div', { class: 'it' }, el('span', { title: f.name }, f.name), ins, el('button', { onclick: () => eng.callFn(f.name, f.params.map((p, i) => eng.parseArg(ins[i].value, p.t))) }, 'Llamar'));
    });
    sec('Funciones', fnRows);
    if (eng.errors.length) act.prepend(el('div', { class: 'note', style: 'margin:0 0 8px;border-color:#ff8a8a;color:#ffb3b3;background:rgba(255,100,100,.08)' }, 'El script tiene errores y puede no ejecutarse bien: línea ' + eng.errors[0].line + ': ' + eng.errors[0].msg));
    if (!act.querySelector('.it')) act.append(el('div', { class: 'empty' }, 'Este script no tiene botones, eventos ni funciones para probar.'));
    show('act'); refreshVars();
    return { close, engine: eng };
  }

  G.CTSSim = { open, createEngine, fmt };
})(typeof window !== 'undefined' ? window : globalThis);
