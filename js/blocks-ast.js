/* Editor de bloques — parte 1: texto <-> AST (conserva comentarios) */
(function (G) {
  'use strict';
  const CTS = G.CTS;
  const KWS = CTS.KW;

  /* ---------- comentarios: se separan del código y se pegan a la instrucción que los sigue ---------- */
  function scanComments(src) {
    const raw = src.replace(/\r\n?/g, '\n').split('\n'), pre = {}, tail = {}, order = []; let buf = [];
    raw.forEach((line, i) => {
      const ln = i + 1, t = line.trim();
      if (!t) return;
      if (t.startsWith('#~')) return; // bloques sueltos: se leen aparte
      if (t[0] === '#') { buf.push(t.replace(/^#\s?/, '')); return; }
      // comentario al final de línea (fuera de textos y de `nombres`)
      let q = null, cut = -1;
      for (let j = 0; j < line.length; j++) {
        const c = line[j];
        if (q) { if (c === '\\' && q !== '`') j++; else if (c === q) q = null; continue; }
        if (c === '"' || c === "'" || c === '`') q = c; else if (c === '#') { cut = j; break; }
      }
      if (cut >= 0) tail[ln] = line.slice(cut).replace(/^#\s?/, '');
      if (buf.length) { pre[ln] = buf; buf = []; }
      order.push(ln);
    });
    return { pre, tail, rest: buf, order };
  }

  /* ---------- análisis: devuelve { items, errors } con comentarios enlazados ---------- */
  function parse(src) {
    const r = CTS.parseProgram(src);
    if (r.errors.length) return { items: [], errors: r.errors };
    const cm = scanComments(src); const seen = new Set();
    const nodes = [];
    (function walk(list) {
      list.forEach(s => {
        nodes.push(s);
        if (s.body) walk(s.body);
        (s.elifs || []).forEach(e => { nodes.push(e); walk(e.body); });
        if (s.else) walk(s.else);
      });
    })(r.items);
    nodes.sort((a, b) => a.ln - b.ln);
    nodes.forEach(n => { if (n.ln && !seen.has(n.ln)) { seen.add(n.ln); if (cm.pre[n.ln]) n.pre = cm.pre[n.ln]; if (cm.tail[n.ln]) n.tail = cm.tail[n.ln]; } });
    // comentarios cuyo destino no es una instrucción propia (p. ej. antes de «else:»): se anclan al anterior
    Object.keys(cm.pre).map(Number).forEach(ln => {
      if (seen.has(ln)) return;
      let prev = null; nodes.forEach(n => { if (n.ln < ln) prev = n; });
      if (prev) prev.post = (prev.post || []).concat(cm.pre[ln]); else r.items.unshift({ k: 'comment', text: cm.pre[ln].join('\n') });
    });
    if (cm.rest.length) r.items.push({ k: 'comment', text: cm.rest.join('\n') });
    return { items: r.items, errors: [], loose: parseLoose(src) };
  }

  /* ---------- bloques sueltos: se guardan como comentarios «#~» al final del script (el juego los ignora) ----------
   *   #~ @120,80 s        (pila de instrucciones)       #~ @300,40 e        (valor suelto)
   *   #~ var x: Int = 0                                  #~ x + 1                           */
  function parseLoose(src) {
    const out = []; let cur = null;
    const fin = () => {
      if (!cur) return; const txt = cur.lines.join('\n') + '\n'; cur = cur.h && cur;
      try {
        if (cur.t === 'e') { const r = CTS.parseProgram('__v = ' + cur.lines.join(' ') + '\n'); if (!r.errors.length && r.items[0] && r.items[0].e) out.push({ x: cur.x, y: cur.y, expr: r.items[0].e }); }
        else { const r = CTS.parseProgram(txt); if (!r.errors.length && r.items.length) out.push({ x: cur.x, y: cur.y, list: r.items }); }
      } catch (e) { }
      cur = null;
    };
    src.replace(/\r\n?/g, '\n').split('\n').forEach(line => {
      const t = line.trim(); if (!t.startsWith('#~')) return;
      const body = line.replace(/^\s*#~ ?/, ''); const m = /^@(-?\d+),(-?\d+) (s|e)\s*$/.exec(body);
      if (m) { fin(); cur = { h: true, x: +m[1], y: +m[2], t: m[3], lines: [] }; } else if (cur) cur.lines.push(body);
    });
    fin(); return out;
  }
  function printLoose(loose) {
    const out = [];
    (loose || []).forEach(l => {
      if (l.expr && !(l.expr.k === 'var' && l.expr.name === '_')) { out.push('#~ @' + Math.round(l.x) + ',' + Math.round(l.y) + ' e'); out.push('#~ ' + ex(l.expr)); }
      else if (l.list && l.list.length) { const t = print(l.list, null, true).replace(/\n$/, '').split('\n'); out.push('#~ @' + Math.round(l.x) + ',' + Math.round(l.y) + ' s'); t.forEach(x => out.push(x.trim() ? '#~ ' + x : '#~')); }
    });
    return out;
  }

  /* ---------- impresión ---------- */
  const idn = n => (/^[\p{L}_][\p{L}\p{N}_]*$/u.test(n) && !KWS.has(n)) ? n : '`' + String(n).replace(/`/g, "'") + '`';
  const qs = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t') + '"';
  const PREC = { or: 1, and: 2, not: 3, cmp: 4, add: 5, mul: 6, un: 7, post: 8, atom: 9, as: 0 };
  function precOf(e) {
    switch (e.k) {
      case 'as': return PREC.as;
      case 'bin': return e.op === 'or' ? PREC.or : e.op === 'and' ? PREC.and : ['==', '!=', '<', '<=', '>', '>='].includes(e.op) ? PREC.cmp : (e.op === '+' || e.op === '-') ? PREC.add : PREC.mul;
      case 'un': return e.op === 'not' ? PREC.not : PREC.un;
      case 'idx': return PREC.post;
      default: return PREC.atom;
    }
  }
  function px(e, min) { const s = ex(e); return precOf(e) < min ? '(' + s + ')' : s; }
  function ex(e) {
    if (!e) return '_';
    switch (e.k) {
      case 'num': return e.v;
      case 'str': return qs(e.v);
      case 'bool': return e.v ? 'true' : 'false';
      case 'null': return 'null';
      case 'var': return idn(e.name);
      case 'gvar': return '@' + idn(e.name);
      case 'paren': return '(' + ex(e.e) + ')';
      case 'list': return '[' + e.items.map(ex).join(', ') + ']';
      case 'idx': return px(e.a, PREC.post) + '[' + ex(e.i) + ']';
      case 'as': return px(e.e, PREC.or) + ' as ' + e.t;
      case 'un': return e.op === 'not' ? 'not ' + px(e.a, PREC.not) : '-' + px(e.a, PREC.un);
      case 'bin': {
        const p = precOf(e), l = px(e.a, p), r = px(e.b, p + 1);
        return l + ' ' + e.op + ' ' + r;
      }
      case 'call': return (e.name === 'range' ? 'range' : idn(e.name)) + '(' + e.args.map(a => (a.named ? a.named + '=' : '') + ex(a)).join(', ') + ')';
    }
    return '_';
  }
  const prm = ps => ps.map(p => idn(p.n) + (p.t && p.t !== 'any' ? ': ' + p.t : '')).join(', ');
  function print(items, loose, noLoose) {
    const out = []; let ln = 1; // ln: número de línea (1-based) de la siguiente salida
    const emit = (ind, text, node) => { if (node && !node._pl) node._pl = ln; out.push('    '.repeat(ind) + text); ln++; };
    const cmts = (ind, arr) => (arr || []).forEach(t => emit(ind, '# ' + t));
    function list(body, ind) { if (!body || !body.length) { emit(ind, 'pass'); return; } body.forEach(s => stmt(s, ind)); }
    function stmt(s, ind) {
      cmts(ind, s.pre); const tl = s.tail ? '  # ' + s.tail : ''; const dis = s.disabled ? 'disabled ' : '';
      s._pl = 0;
      switch (s.k) {
        case 'comment': cmts(ind, s.text.split('\n')); return;
        case 'graphvar': emit(ind, (s.extern ? 'extern ' : '') + 'graphvar ' + idn(s.name) + (s.type && s.type !== 'any' || s.extern ? ': ' + (s.type || 'any') : '') + (s.extern && s.idv ? ' id ' + qs(s.idv) : '') + (s.init ? ' = ' + ex(s.init) : '') + tl, s); break;
        case 'fn':
          emit(ind, (s.extern ? 'extern ' : '') + 'fn ' + idn(s.name) + '(' + prm(s.params) + ')' + (s.ret ? ' -> ' + s.ret : '') + (s.extern ? (s.idv ? ' id ' + qs(s.idv) : '') : ':') + tl, s);
          if (!s.extern) list(s.body, ind + 1); break;
        case 'on': emit(ind, 'on ' + s.event + (s.args && s.args.length ? '(' + s.args.map(ex).join(', ') + ')' : '') + ':' + tl, s); list(s.body, ind + 1); break;
        case 'start': emit(ind, 'start ' + (s.name === 'dispatch' ? 'dispatch' : idn(s.name)) + '(' + s.args.map(ex).join(', ') + ')' + (s.outs && s.outs.length ? ' -> ' + s.outs.map(idn).join(', ') : '') + ':' + tl, s); list(s.body, ind + 1); break;
        case 'var': emit(ind, dis + 'var ' + s.names.map(n => idn(n.n) + (n.t ? ': ' + n.t : '')).join(', ') + (s.init ? ' = ' + ex(s.init) : '') + tl, s); break;
        case 'assign': emit(ind, dis + ex(s.target) + ' ' + s.op + ' ' + ex(s.e) + tl, s); break;
        case 'if':
          emit(ind, dis + 'if ' + ex(s.cond) + ':' + tl, s); list(s.body, ind + 1);
          (s.elifs || []).forEach(e => { cmts(ind, e.pre); emit(ind, 'elif ' + ex(e.cond) + ':' + (e.tail ? '  # ' + e.tail : ''), e); list(e.body, ind + 1); });
          if (s.else) { emit(ind, 'else:'); list(s.else, ind + 1); } break;
        case 'while': emit(ind, dis + 'while ' + ex(s.cond) + ':' + tl, s); list(s.body, ind + 1); break;
        case 'for': emit(ind, dis + 'for ' + idn(s.v) + ' in range(' + s.args.map(ex).join(', ') + '):' + tl, s); list(s.body, ind + 1); break;
        case 'foreach': emit(ind, dis + 'foreach ' + (s.vs.length > 1 || s.vs[0].t ? '(' + s.vs.map(v => idn(v.n) + (v.t ? ': ' + v.t : '')).join(', ') + ')' : idn(s.vs[0].n)) + ' in ' + ex(s.list) + ':' + tl, s); list(s.body, ind + 1); break;
        case 'return': emit(ind, dis + 'return' + (s.e ? ' ' + ex(s.e) : '') + tl, s); break;
        case 'break': emit(ind, dis + 'break' + tl, s); break;
        case 'pass': emit(ind, dis + 'pass' + tl, s); break;
        case 'dispatch': emit(ind, dis + 'dispatch(' + s.args.map(ex).join(', ') + ')' + tl, s); break;
        case 'callstmt': emit(ind, dis + ex(s.e) + tl, s); break;
        default: emit(ind, '# (instrucción no soportada: ' + s.k + ')');
      }
      cmts(ind, s.post);
    }
    items.forEach((s, i) => { if (i && s.k !== 'graphvar' && s.k !== 'comment') { out.push(''); ln++; } stmt(s, 0); });
    if (!noLoose) { const lo = printLoose(loose); if (lo.length) { if (out.length) out.push(''); out.push(...lo); } }
    return out.join('\n') + '\n';
  }

  /* ---------- utilidades ---------- */
  const strip = n => JSON.parse(JSON.stringify(n, (k, v) => (k === 'ln' || k === 'col' || k === '_pl' || k === '_id') ? undefined : v));
  const NEXT = { id: 1 };
  function tag(n) { // _id único para cada nodo (ayuda al arrastrar)
    (function w(x) { if (x && typeof x === 'object') { if (!Array.isArray(x) && x.k && !x._id) x._id = NEXT.id++; for (const k in x) if (k !== '_id' && k !== 'named') w(x[k]); } })(n); return n;
  }
  G.CTSAst = { parse, print, ex, strip, tag, idn, qs, scanComments };
})(typeof window !== 'undefined' ? window : globalThis);
