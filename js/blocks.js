(function (G) {
  'use strict';
  const CTS = G.CTS, AST = G.CTSAst;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FONT = '"Bahnschrift","Roboto Condensed","Arial Narrow",system-ui,sans-serif';
  const C = { evento: '#b24a4a', accion: '#7f8c2b', juego: '#2b7fa6', datos: '#a8508f', logica: '#1f7a58', variable: '#3558a8', func: '#6a45b0', gris: '#555' };

  const CSS = `
.cbe{position:fixed;inset:0;z-index:99999;background:radial-gradient(120% 120% at 80% 0%,#3a2f45 0%,#221c2c 50%,#15121b 100%);color:#eee;font-family:${FONT};font-stretch:condensed;font-size:clamp(7px,1.9vh,15px);-webkit-text-size-adjust:100%;user-select:none;-webkit-user-select:none;overflow:hidden;touch-action:none}
.cbe *{box-sizing:border-box}
.cbe button{font:inherit;color:inherit;cursor:pointer}
.cbe input,.cbe select,.cbe textarea{font:inherit;color:#fff;user-select:text;-webkit-user-select:text;touch-action:auto}
.cbe .cv{position:absolute;inset:0;overflow:hidden}
.cbe .stage{position:absolute;left:0;top:0;transform-origin:0 0}
.cbe .stack{position:absolute;white-space:nowrap}
.cbe .hint{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;color:#777;font-size:1.5em;pointer-events:none;width:60%;line-height:1.5}
.cbe .hint b{color:#d4a017;font-weight:400}
.cbe .stack.lse{z-index:3}
.cbe .swb{background:#f5b400;color:#111;border:0;border-radius:.3em;padding:0 .9em;font-weight:700;font-size:1.15em;min-height:2.2em}
.cbe .cswatch{width:2.2em;height:1.6em;border:2px solid #fff;border-radius:.3em;padding:0}
.cbe .cgrid{display:grid;grid-template-columns:repeat(6,1fr);gap:.4em}.cbe .cchip{height:2.4em;border:2px solid #fff6;border-radius:.3em;padding:0}
.cbe .pal .body,.cbe .rail,.cbe .cv{scrollbar-width:thin;scrollbar-color:#f5b400 transparent}
.cbe .pal .body::-webkit-scrollbar,.cbe .rail::-webkit-scrollbar{width:.7em;height:.7em}
.cbe .pal .body::-webkit-scrollbar-track,.cbe .rail::-webkit-scrollbar-track{background:rgba(255,255,255,.04);border-radius:1em;margin:.4em 0}
.cbe .pal .body::-webkit-scrollbar-thumb,.cbe .rail::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#ffd54a,#e09a00);border-radius:1em;border:.18em solid #17171f}
.cbe .pal .body::-webkit-scrollbar-thumb:hover{background:#ffe27a}
.cbe .sb{position:relative;display:block}
.cbe .bh{position:relative;isolation:isolate;display:flex;align-items:center;gap:.5em;min-height:2.9em;padding:.2em .7em;color:#fff;font-size:1.25em;width:max-content;max-width:none;--clip:polygon(0 0,.9em 0,1.1em .28em,1.9em .28em,2.1em 0,100% 0,100% 100%,0 100%)}
.cbe .bh::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--c);border-radius:.25em;clip-path:var(--clip)}
.cbe .sb.bt>.bh::after,.cbe .cfoot.bt::after{content:"";position:absolute;left:.9em;bottom:-.28em;width:1.2em;height:.28em;background:var(--c);clip-path:polygon(0 0,100% 0,83% 100%,17% 100%)}
.cbe .cb>.bh::after,.cbe .cmid::after{content:"";position:absolute;left:1.78em;bottom:-.28em;width:1.2em;height:.28em;background:var(--c);clip-path:polygon(0 0,100% 0,83% 100%,17% 100%)}

.cbe .sb.hatb>.bh{--clip:none;min-height:2.6em}
.cbe .sb.hatb>.bh::before{border-radius:.6em .6em .1em .1em}
.cbe .sb.sel>.bh,.cbe .eb.sel{outline:2px solid #ffd54a}
.cbe .sb.err>.bh,.cbe .eb.err{box-shadow:0 0 0 2px #ff3b3b inset}
.cbe .sb.warn>.bh{box-shadow:0 0 0 2px #e8b400 inset}
.cbe .sb.dis>.bh{opacity:.45}
.cbe .stmts{display:block;min-height:.9em;position:relative}
.cbe .cbody{margin-left:0;border-left:1.1em solid var(--c);min-height:1.9em;padding-left:0}
.cbe .cfoot{position:relative;display:flex;align-items:center;gap:.5em;height:1.2em;font-size:1.25em;min-width:9em;width:max-content;background:var(--c);border-radius:0 0 .4em .4em;padding:0 .6em}
.cbe .cfoot.big{height:auto;min-height:2.2em;padding:.2em .6em}
.cbe .cmid{position:relative;display:flex;align-items:center;gap:.5em;min-height:2.3em;padding:.1em .7em;background:var(--c);width:max-content;min-width:9em;font-size:1.25em}
.cbe .pm.dk{background:rgba(0,0,0,.28);border-radius:.25em;padding:.1em .6em;font-size:1em}
.cbe .vh{cursor:grab;padding:0 .2em;font-size:.95em;touch-action:none;opacity:.95}
.cbe .outv{display:inline-flex;align-items:center;gap:.25em;background:rgba(0,0,0,.25);border-radius:.3em;padding:.1em .4em}
.cbe .vchip{cursor:grab;touch-action:none}
.cbe .ptabs{display:flex;margin-bottom:.7em}.cbe .ptabs button{flex:1;background:#1f1f27;border:0;padding:.6em;font-size:1.25em}.cbe .ptabs button.on{background:#f5b400;color:#111}
.cbe .ybtn{display:block;width:100%;background:#f5b400;color:#111;border:0;padding:.7em;font-size:1.3em;margin:.7em 0}
.cbe .vrow{display:flex;align-items:center;gap:.7em;margin:.55em 0;font-size:1.1em}.cbe .vrow .ty{opacity:.75;min-width:5em}.cbe .vrow .x{margin-left:auto;background:none;border:0;font-size:1.3em;opacity:.7}
.cbe .fld{display:flex;align-items:center;gap:.6em;margin:.5em 0}.cbe .fld label{min-width:7em;opacity:.85}.cbe .fld input,.cbe .fld select{flex:1;min-width:0;background:#08080c;border:1px solid #333;padding:.4em .6em}.cbe .fld.hd{margin-top:1em;border-top:1px solid #2a2a33;padding-top:.6em}.cbe .pm.sq{background:#2d3340;margin-left:auto;padding:.1em .7em}
.cbe .fhead{display:flex;align-items:flex-start;gap:.6em;justify-content:space-between;background:#1a1a24;padding:.5em .7em;margin-bottom:.5em;font-size:1.1em}
.cbe.dragx .slot.empty.ok{outline:1px dashed #ffd54a;background:rgba(255,213,74,.14)}.cbe.dragx .slot.empty.no{opacity:.3}
.cbe .setb{background:rgba(0,0,0,.28);border:0;border-radius:.25em;padding:.2em .45em;display:inline-flex;align-items:center;margin-left:.3em}
.cbe .lb{opacity:.85;font-size:.88em;white-space:nowrap}
.cbe .eb{display:inline-flex;align-items:center;gap:.4em;min-height:2.1em;padding:.1em .5em;border-radius:.3em;background:var(--c);vertical-align:middle;white-space:nowrap}
.cbe .slot{display:inline-flex;align-items:center;vertical-align:middle;min-height:2.1em;position:relative}
.cbe .slot.empty{min-width:2.4em;background:rgba(0,0,0,.35);border:1px dashed rgba(255,255,255,.35);border-radius:.3em;justify-content:center;cursor:pointer;font-size:1.1em;color:#ddd}
.cbe .slot.hot,.cbe .ins.hot{outline:2px solid #ffd54a;background:rgba(255,213,74,.25)}
.cbe .ins{height:.7em;margin:-.35em 0;position:relative;z-index:2}
.cbe .ins.hot{height:1.1em;margin:-.55em 0;border-radius:.3em}
.cbe input.lit,.cbe select.lit,.cbe .lit{box-sizing:content-box;flex:none;background:#2a2a33;color:#fff;border:1px solid #444;border-radius:.25em;padding:.1em .45em;min-width:2em;height:1.7em;max-width:20em;font-size:1em}
.cbe .lit.str{color:#ddd;font-style:normal}
.cbe select.lit{padding-right:.2em}
.cbe .pm{background:none;border:0;padding:0 .3em;font-size:1.2em;opacity:.8}
.cbe .dg{position:fixed;pointer-events:none;z-index:100000;opacity:.9;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5))}
.cbe .notes{background:#f2e6a0;color:#333;font-size:1.1em;padding:.2em .6em;border-radius:.2em;display:block;width:max-content}
.cbe .notes textarea{background:transparent;border:0;color:#333;width:22em;height:2.4em;resize:both}
.cbe .tb{position:absolute;z-index:9;display:flex;gap:.3em;background:#0d0f14;padding:.25em;border-radius:.4em;transform:translate(0,-115%)}
.cbe .tb button{background:#2d3340;border:0;width:2.4em;height:2.4em;font-size:1.2em;border-radius:.3em}
.cbe .pal{position:absolute;left:.9em;top:0;bottom:0;width:36%;min-width:260px;max-width:460px;background:#0e0e14;display:flex;flex-direction:column;z-index:6;box-shadow:4px 0 14px rgba(0,0,0,.5)}
.cbe .pal.mini{width:8.6em;min-width:0}
.cbe .pal .top{display:flex;align-items:center;gap:.5em;padding:.6em .8em;background:#17171f;height:4em;flex:none}
.cbe .pal.mini .top{padding:.6em}
.cbe .pal .top input{flex:1;min-width:0;background:#08080c;border:0;padding:.5em .6em;font-size:1.3em}
.cbe .pal.mini .top input,.cbe .pal.mini .top .pin,.cbe .pal.mini .body{display:none}
.cbe .pal .sr{background:none;border:0;font-size:1.8em}
.cbe .pal .pin{background:none;border:0;font-size:1.6em;opacity:.6}.cbe .pal .pin.on{opacity:1;color:#ffd54a}
.cbe .pal .mid{display:flex;flex:1;min-height:0}
.cbe .rail{width:8.6em;flex:none;background:#10101a;overflow:auto;padding-top:1em}
.cbe .rail button{display:flex;flex-direction:column;align-items:center;gap:.2em;background:none;border:0;width:100%;padding:.5em 0 .7em;font-size:1.2em}
.cbe .rail button i{width:3em;height:3em;border-radius:.2em;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:1.4em;color:#fff;border:2px solid transparent}
.cbe .rail button.on i{border-color:#ffd54a}
.cbe .pal .body{flex:1;overflow:auto;min-width:0;padding:.6em .8em;-webkit-overflow-scrolling:touch}
.cbe .pal h3{margin:.2em 0 .6em;font-weight:400;font-size:1.5em;color:#ddd}
.cbe .grp{background:#dcdcdf;color:#111;font-size:1.3em;padding:.55em .8em;margin:.45em 0;display:flex;align-items:center;gap:.7em;text-transform:uppercase;cursor:pointer;border-bottom:3px dashed #555}
.cbe .pi{display:flex;align-items:center;gap:.6em;margin:.55em 0}
.cbe .pi .q{flex:none;width:1.9em;height:1.9em;background:#fff;color:#111;border:0;border-radius:.2em;font-weight:700}
.cbe .pi .pv{pointer-events:none;overflow:hidden}
.cbe .topr{position:absolute;right:10em;top:.6em;display:flex;gap:.6em;z-index:7}
.cbe .sel1{display:flex;align-items:center;gap:.7em;background:#0e0e14;border:2px solid transparent;padding:.55em .9em;font-size:1.3em;text-transform:uppercase;min-width:11em;justify-content:space-between;cursor:pointer}
.cbe .sel1.on{border-color:#ffd54a}
.cbe .dd{position:absolute;right:0;top:100%;margin-top:.2em;background:#0e0e14;min-width:100%;z-index:20;max-height:70vh;overflow:auto;box-shadow:0 6px 18px rgba(0,0,0,.6)}
.cbe .dd .it{display:flex;align-items:center;gap:.9em;padding:.8em 1em;font-size:1.3em;background:#1f1f27;margin:.2em;cursor:pointer;text-transform:none}
.cbe .dd .it.on{background:#f5b400;color:#111}
.cbe .dd .it .n{margin-left:auto}
.cbe .xb{position:absolute;right:0;top:0;width:4.4em;height:2.3em;background:rgba(10,10,15,.85);border:0;font-size:2em;z-index:8;line-height:1;padding:0 0 0 1.4em}
.cbe .rr{position:absolute;right:.7em;top:5.6em;bottom:11.5em;justify-content:center;overflow:auto;width:5.4em;background:#16161e;display:flex;flex-direction:column;align-items:center;padding:.5em 0;z-index:7;border-radius:.2em}
.cbe .rr button{background:none;border:0;display:flex;flex-direction:column;align-items:center;font-size:1.1em;padding:.6em 0;width:100%}
.cbe .rr button b{font-size:2em;line-height:1.1;font-weight:400}
.cbe .rr button:disabled{opacity:.3}
.cbe .rr hr{width:70%;border:0;border-top:1px solid #333;margin:.2em 0}
.cbe .dbg{position:absolute;right:.7em;bottom:.7em;background:none;border:0;display:flex;flex-direction:column;align-items:center;font-size:1.3em;z-index:7}
.cbe .dbg b{font-size:2.6em;font-weight:400;line-height:1}
.cbe .zm{position:absolute;right:11.4em;bottom:.8em;display:flex;gap:.3em;z-index:7}
.cbe .zm button{width:2.4em;height:2.4em;background:rgba(20,20,30,.85);border:0;font-size:1.3em}
.cbe .modal{position:absolute;inset:0;background:rgba(0,0,0,.55);z-index:30;display:flex;align-items:center;justify-content:center}
.cbe .modal .box{background:#17171f;border:1px solid #3d4455;width:min(80%,48em);max-height:80%;display:flex;flex-direction:column}
.cbe .modal .box h4{margin:0;padding:.7em 1em;background:#222633;font-weight:400;font-size:1.4em;display:flex;justify-content:space-between}
.cbe .modal .box .bd{padding:.8em 1em;overflow:auto;font-size:1.15em;line-height:1.5}
.cbe .modal textarea{width:100%;height:50vh;background:#0b0b10;border:1px solid #3d4455;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:1em;white-space:pre}
.cbe .modal .row2{display:flex;gap:.6em;padding:.6em 1em;justify-content:flex-end}
.cbe .modal .row2 button,.cbe .mn button{background:#2d3340;border:0;padding:.6em 1.2em}
.cbe .modal .row2 button.pri{background:#f5a623;color:#111}
.cbe .lg .l{padding:.4em .2em;border-bottom:1px solid #2a2a33;cursor:pointer}
.cbe .lg .l.error{color:#ff8a8a}.cbe .lg .l.warning{color:#ffd27a}
.cbe .mn{position:absolute;z-index:40;background:#17171f;border:1px solid #3d4455;max-height:60vh;overflow:auto;box-shadow:0 8px 24px rgba(0,0,0,.6);min-width:13em}
.cbe .mn button{display:block;width:100%;text-align:left;background:none;padding:.6em 1em;font-size:1.2em;border-bottom:1px solid #262630}
.cbe .mn button:hover{background:#2d3340}
.cbe .mn .t{padding:.4em 1em;font-size:1em;opacity:.6;background:#0e0e14}
.cbe .rot{position:absolute;inset:0;z-index:50;background:rgba(10,10,20,.96);display:none;align-items:center;justify-content:center;text-align:center;font-size:1.6em;padding:2em}
.cbe.portrait .rot{display:flex}
.cbe .cv .eb,.cbe .cv .eb *,.cbe .cv .bh,.cbe .cv .bh *{touch-action:none}
.cbe .pal .sb,.cbe .pal .sb *,.cbe .pal .eb,.cbe .pal .eb *{touch-action:pan-y}
.cbe .bin{position:absolute;left:50%;bottom:.9em;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;justify-content:center;gap:.1em;width:6.5em;height:5.6em;background:rgba(20,20,28,.92);border:2px dashed #888;border-radius:.6em;z-index:12;font-size:1.1em;pointer-events:none}
.cbe .bin b{font-size:2em;font-weight:400;line-height:1}
.cbe.dragx .bin{display:flex}
.cbe .bin.hot{background:#8b2020;border-color:#ffd54a;border-style:solid}
.cbe .tr .row{display:flex;align-items:center;gap:.7em;padding:.5em 0;border-bottom:1px solid #2a2a33}
.cbe .tr .row .pv{flex:1;overflow:auto;min-width:0;padding:.3em 0}
.cbe .tr .row button,.cbe .tr .top2 button{background:#2d3340;border:0;padding:.5em .8em;font-size:1em}
.cbe .tr .top2{display:flex;gap:.6em;margin-bottom:.6em;flex-wrap:wrap}
.cbe .pk .lst{max-height:46vh;overflow:auto;margin-top:.5em}
.cbe .pk .lst .it{padding:.5em .6em;border-bottom:1px solid #2a2a33;cursor:pointer;display:flex;flex-direction:column}
.cbe .pk .lst .it small{opacity:.55;font-size:.8em}
.cbe .pk .lst .it:hover,.cbe .pk .lst .it.on{background:#2d3340}
.cbe .pk input.q{width:100%;background:#08080c;border:1px solid #333;padding:.5em .7em;font-size:1.1em}
.cbe .pk .crumb{display:flex;gap:.5em;align-items:center;margin-bottom:.4em;opacity:.85}
.cbe.mob .rail{width:7.2em}.cbe.mob .pal.mini{width:7.2em}
.cbe.mob .rail button{font-size:1.05em;padding:.3em 0 .45em}
.cbe.mob .rail button i{width:2.8em;height:2.8em;font-size:1.25em}
.cbe.mob .pal .top{height:3em;padding:.4em .6em}
.cbe.mob .pal .sr,.cbe.mob .pal .pin{font-size:1.4em}
.cbe.mob .grp{font-size:1.1em;padding:.4em .6em}
.cbe.mob .pal h3{font-size:1.25em}
.cbe .banner{position:absolute;left:50%;top:5em;transform:translateX(-50%);background:#8b2020;padding:.5em 1em;z-index:9;font-size:1.2em;max-width:70%}
@media (max-height:520px){.cbe{font-size:clamp(6px,1.7vh,9px)}.cbe input,.cbe select,.cbe textarea{font-size:12px}}
`;

  function mk(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
    kids.flat(Infinity).forEach(c => { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return e;
  }

  const ALIAS = { print: 'PrintString', len: 'ArrayLength', str: 'ToString', color: 'ColorGetter', rand: 'RandomInt', floor: 'Floor', abs: 'Abs', round: 'Round', clamp: 'Clamp', strlen: 'StrLen', find: 'StrFind', replace: 'StrReplace', split: 'SplitString', join: 'StringJoin', strip: 'StringStrip', lower: 'StringLower', upper: 'StringUpper', append: 'ListAppend', clear: 'ListClear', contains: 'ListContains', indexof: 'ListIndexOf', isnil: 'IsNil', now: 'GetServerTime', this: 'ThisEntity', globalent: 'GetGlobalEntity', owner: 'GetEntityOwner', children: 'GetChildren', child: 'GetChildByName', parent: 'GetParent', clone: 'CloneEntity', remove: 'RemoveEntity', vec2: 'NewVector2', sub: 'StrSub', wait: 'WaitForSeconds', wait_frame: 'WaitForNextFrame', set: 'SetEntityProperty', get: 'GetEntityProperty', vec3: 'NewVector3' };
  const REV = {}; Object.entries(ALIAS).forEach(([a, b]) => REV[b] = a);
  const ES = {
    WaitForSeconds: 'Esperar milisegundos', WaitForNextFrame: 'Esperar al siguiente fotograma', SetEntityProperty: 'Establecer propiedad', GetEntityProperty: 'Obtener propiedad',
    PrintString: 'Registrar información', PrintWarning: 'Registrar advertencia', PrintError: 'Registrar error', ThisEntity: 'Esta entidad', GetGlobalEntity: 'Obtener global', AllPlayers: 'Obtener todos los jugadores', AllTeams: 'Obtener todos los equipos',
    NewVector3: 'Vector3', NewVector2: 'Vector2', ArrayLength: 'Longitud de lista', ToString: 'A cadena', RandomInt: 'Entero aleatorio', RandomFloat: 'Flotante aleatorio', Floor: 'Redondear abajo', Round: 'Redondear', Clamp: 'Limitar', Abs: 'Valor absoluto',
    GetEntityOwner: 'Dueño de entidad', GetChildren: 'Hijos', GetChildByName: 'Hijo por nombre', GetParent: 'Padre', CloneEntity: 'Clonar entidad', RemoveEntity: 'Eliminar entidad', ListAppend: 'Añadir a lista', ListClear: 'Vaciar lista', ListContains: 'Lista contiene',
    ListIndexOf: 'Índice en lista', StrLen: 'Longitud de cadena', StrFind: 'Buscar en cadena', StrReplace: 'Reemplazar en cadena', SplitString: 'Dividir cadena', StringJoin: 'Unir cadenas', StringUpper: 'A mayúsculas', StringLower: 'A minúsculas', StringStrip: 'Recortar cadena', StrSub: 'Subcadena',
    IsNil: 'Es nulo', GetServerTime: 'Hora del servidor', ColorGetter: 'Color', DispatchUserCustomEvent: 'Enviar evento personalizado', SetPlayerSkills: 'Establecer habilidades', GetPlayerSkills: 'Obtener habilidades', CreateCustomHudWidget: 'Crear widget HUD',
    ArrayElementByIndex: 'Elemento de lista', SetArrayElementByIndex: 'Cambiar elemento de lista', ListRemoveAt: 'Quitar de lista (índice)', ListRemove: 'Quitar de lista', ListReverse: 'Invertir lista', EmptyList: 'Lista vacía', VectorAdd: 'Sumar vectores', VectorSub: 'Restar vectores',
    VectorDistance: 'Distancia', VectorMul: 'Multiplicar vector', VectorGetX: 'X del vector', VectorGetY: 'Y del vector', VectorGetZ: 'Z del vector', Sin: 'Seno', Cos: 'Coseno', Tan: 'Tangente', IntToFloat: 'Entero a flotante', String2Int: 'Cadena a entero', String2Float: 'Cadena a flotante',
    AddTag: 'Añadir etiqueta', RemoveTag: 'Quitar etiqueta', HasTag: 'Tiene etiqueta', FilterEntities: 'Filtrar entidades', GetWidgetFromCustomHud: 'Widget del HUD', CreateInternalHud: 'Crear HUD interno', NotifyShowTips: 'Mostrar aviso'
  };
  const nice = k => String(k).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
  const blockKey = n => ALIAS[n] || n;
  const defOf = n => CTS.blockDef(blockKey(n)) || null;
  const labelOf = n => ES[blockKey(n)] || (G.CTSEs ? G.CTSEs.es(blockKey(n)) : nice(blockKey(n)));
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const PL = { wait: ['Duración (ms)'], set: ['Entidad', 'Clase', 'Propiedad', 'Valor', 'Subíndice'], get: ['Entidad', 'Clase', 'Propiedad'], print: ['Contenido'], vec3: ['X', 'Y', 'Z'], vec2: ['X', 'Y'] };
  function paramLabels(name, n) {
    const out = (PL[name] || (defOf(name) ? (defOf(name).params || []).map(p => cap(String(p.n).replace(/^p(\d+)$/, '$1'))) : [])).slice();
    while (out.length < n) out.push(''); return out;
  }
  const TYPES = [['Int', 'Entero'], ['Float', 'Flotante'], ['String', 'Cadena'], ['Bool', 'Booleano'], ['List', 'Lista'], ['Vector2', 'Vector2'], ['Vector3', 'Vector3'], ['any', 'Cualquiera']];
  const tES = t => (TYPES.find(x => x[0] === t) || [t, t])[1];
  const catColor = cat => ({ 'Entidades': C.accion, 'Depuración': C.accion, 'Tiempo': C.accion, 'Otros': C.accion, 'Control': C.accion, 'HUD': C.accion, 'Sonido y cámara': C.accion, 'Jugador': C.accion, 'Craftland': C.juego, 'Cliente': C.juego, 'Matemática': C.datos, 'Valores': C.datos, 'Listas': C.datos, 'Texto': C.datos, 'Vectores': C.datos, 'Lógica': C.logica, 'Funciones': C.func, 'Variables': C.variable, 'Eventos': C.evento })[cat] || C.accion;

  const EMPTY = () => ({ k: 'var', name: '_' });
  const isEmpty = e => !e || (e.k === 'var' && e.name === '_');
  const NUM = (v = '0') => ({ k: 'num', v: String(v), isInt: !/[.eE]/.test(String(v)) });
  const STR = (v = '') => ({ k: 'str', v });
  function defaultFor(p) {
    const vt = p && p.vt, kd = p && p.k;
    if (kd === 'rawstr' || vt === 'String') return STR('');
    if (vt === 'Int' || vt === 'Float' || kd === 'rawint') return NUM('0');
    if (vt === 'Bool') return { k: 'bool', v: true };
    return EMPTY();
  }
  function mkCall(name, n) {
    const d = defOf(name), ps = PL[name] ? PL[name].map(() => null) : (d ? d.params || [] : []);
    let args = ps.map(p => p ? defaultFor(p) : EMPTY());
    if (name === 'set') args = [EMPTY(), STR(''), STR(''), EMPTY()];
    if (name === 'get') args = [EMPTY(), STR(''), STR('')];
    if (name === 'vec3') args = [NUM('0'), NUM('0'), NUM('0')];
    if (name === 'vec2') args = [NUM('0'), NUM('0')];
    if (name === 'wait') args = [NUM('1000')];
    if (name === 'ColorGetter' || name === 'color') args = [NUM('4294967295')];
    if (n != null) args = Array.from({ length: n }, (_, i) => args[i] || EMPTY());
    return { k: 'call', name, args };
  }
  const STRUCT = new Set(['ConstFloatOrInt', 'ConstString', 'ConstBool', 'Null', 'EmptyList', 'DefLocalVar', 'GetLocalVar', 'SetLocalVar', 'Arithmetic', 'Comparer', 'LogicalOperation', 'Not', 'Negate', 'StrConcat', 'If', 'IfElse', 'For', 'While', 'ForEach', 'ProcessCtlBreak', 'ProcessCtlReturnVoid', 'DefFuncWithoutReturn', 'DefFuncWithReturn', 'CallActionFunc', 'CallDataFunc', 'ConstVector3', 'UserCustomEvent', 'OnAwake', 'OnUpdate', 'OnPressHudButton', 'OnReleaseHudButton', 'DispatchUserCustomEvent', 'GetSelfGraphProperty', 'SetSelfGraphProperty']);

  function catalog(ctx) {
    const itemOf = ([n, d]) => {
      const nm = REV[n] || n;
      return { label: labelOf(nm), key: nm, color: catColor(d.cat), desc: d.desc, mk: () => d.kind === 'event' ? { k: 'start', name: n, args: (d.params || []).filter(p => p.k !== 'outvar').map(defaultFor), outs: [], body: [] } : d.kind === 'action' ? { k: 'callstmt', e: mkCall(nm) } : mkCall(nm), expr: d.kind === 'expr', hat: d.kind === 'event' };
    };
    const blk = (names, kinds, cats, label) => Object.entries(CTS.BLOCKS).filter(([n, d]) => !STRUCT.has(n) && kinds.includes(d.kind) && cats.includes(d.cat)).sort((a, b) => labelOf(a[0]).localeCompare(labelOf(b[0]))).map(itemOf);
    const extra = Object.entries(Object.assign({}, CTS.BLOCKS, CTS.CUSTOM || {})).filter(([n, d]) => !STRUCT.has(n) && (d.cat === 'Aprendidos' || (CTS.CUSTOM && CTS.CUSTOM[n]))).sort((a, b) => a[0].localeCompare(b[0]));
    const extraItems = extra.filter(([n, d]) => d.kind !== 'event').map(itemOf), extraEvents = extra.filter(([n, d]) => d.kind === 'event').map(itemOf);
    const T = (label, color, make, extra) => Object.assign({ label, color, mk: make }, extra || {});
    const op = (o, l) => T(l || ('a ' + o + ' b'), o === 'or' || o === 'and' || ['==', '!=', '<', '<=', '>', '>='].includes(o) ? C.logica : C.datos, () => ({ k: 'bin', op: o, a: EMPTY(), b: EMPTY() }), { expr: true });
    const fnsDef = ctx.fns();
    const act = blk(null, ['action', 'expr'], ['Entidades', 'Control', 'Depuración', 'Tiempo']);
    return [
      { id: 'evento', name: 'EVENTO', col: C.evento, ic: '▤', groups: [
        { name: 'Evento personalizado', items: [
          T('Al iniciar (awake)', C.evento, () => ({ k: 'on', event: 'awake', args: [], body: [] }), { hat: true }),
          T('Cada fotograma (update)', C.evento, () => ({ k: 'on', event: 'update', args: [], body: [] }), { hat: true }),
          T('Al pulsar botón', C.evento, () => ({ k: 'on', event: 'press', args: [STR(''), { k: 'var', name: 'jugador' }], body: [] }), { hat: true }),
          T('Al soltar botón', C.evento, () => ({ k: 'on', event: 'release', args: [STR(''), { k: 'var', name: 'jugador' }], body: [] }), { hat: true }),
          T('Al recibir evento personalizado', C.evento, () => ({ k: 'on', event: 'custom', args: [STR('mi_evento')], body: [] }), { hat: true }),
          T('Enviar evento personalizado', C.accion, () => ({ k: 'dispatch', args: [STR('mi_evento')] }))] },
        { name: 'Evento global', items: blk(null, ['event'], ['Eventos', 'Craftland', 'Otros', 'Cliente']).filter(x => x.hat).concat(extraEvents) }] },
      { id: 'accion', name: 'ACCIÓN', col: C.accion, ic: '⬢', groups: [
        { name: 'Librería est.', items: act },
        { name: 'UI', items: blk(null, ['action', 'expr'], ['HUD']) },
        { name: 'Jugable', items: blk(null, ['action', 'expr'], ['Jugador']) },
        { name: 'Escenario', items: blk(null, ['action', 'expr'], ['Otros', 'Sonido y cámara']) }] },
      { id: 'juego', name: 'JUEGO', col: C.juego, ic: '🎮', groups: [
        { name: 'Craftland', items: blk(null, ['action', 'expr'], ['Craftland']) },
        { name: 'Cliente', items: blk(null, ['action', 'expr'], ['Cliente']) }].concat(extraItems.length ? [{ name: 'Aprendidos y agregados', items: extraItems }] : []) },
      { id: 'datos', name: 'DATOS', col: C.datos, ic: '▦', groups: [
        { name: 'Básico', items: [T('Número', C.datos, () => NUM('0'), { expr: true }), T('Cadena', C.datos, () => STR(''), { expr: true }), T('Verdadero', C.datos, () => ({ k: 'bool', v: true }), { expr: true }), T('Falso', C.datos, () => ({ k: 'bool', v: false }), { expr: true }), T('Nulo', C.datos, () => ({ k: 'null' }), { expr: true }), T('Color', C.datos, () => mkCall('ColorGetter'), { expr: true }), T('Convertir a tipo', C.datos, () => ({ k: 'as', e: EMPTY(), t: 'Int' }), { expr: true })] },
        { name: 'Matemáticas', items: [op('+', 'a + b'), op('-', 'a − b'), op('*', 'a × b'), op('/', 'a ÷ b'), op('%', 'a % b'), T('Negativo', C.datos, () => ({ k: 'un', op: '-', a: EMPTY() }), { expr: true }), ...blk(null, ['expr'], ['Matemática'])] },
        { name: 'Lista', items: [T('Lista', C.datos, () => ({ k: 'list', items: [EMPTY()] }), { expr: true }), T('Elemento [índice]', C.datos, () => ({ k: 'idx', a: EMPTY(), i: NUM('0') }), { expr: true }), ...blk(null, ['expr', 'action'], ['Listas'])] },
        { name: 'Vector', items: blk(null, ['expr', 'action'], ['Vectores']) },
        { name: 'Cadenas', items: blk(null, ['expr', 'action'], ['Texto']) }] },
      { id: 'logica', name: 'LÓGICA', col: C.logica, ic: '⚯', groups: [
        { name: 'Control', items: [
          T('Si', C.logica, () => ({ k: 'if', cond: EMPTY(), body: [], elifs: [], else: null })),
          T('Si / si no', C.logica, () => ({ k: 'if', cond: EMPTY(), body: [], elifs: [], else: [] })),
          T('Mientras', C.logica, () => ({ k: 'while', cond: EMPTY(), body: [] })),
          T('Para (rango)', C.logica, () => ({ k: 'for', v: 'i', args: [NUM('0'), NUM('10')], body: [] })),
          T('Para cada', C.logica, () => ({ k: 'foreach', vs: [{ n: 'elemento', t: null }], list: EMPTY(), body: [] })),
          T('Romper', C.logica, () => ({ k: 'break' })), T('Devolver', C.logica, () => ({ k: 'return', e: null })), T('Nada (pass)', C.logica, () => ({ k: 'pass' }))] },
        { name: 'Operadores', items: [op('==', 'a = b'), op('!=', 'a ≠ b'), op('<', 'a < b'), op('<=', 'a ≤ b'), op('>', 'a > b'), op('>=', 'a ≥ b'), op('and', 'a y b'), op('or', 'a o b'), T('no', C.logica, () => ({ k: 'un', op: 'not', a: EMPTY() }), { expr: true })] }] },
      { id: 'var', name: 'VAR', col: C.variable, ic: '⫴', groups: [] },
      { id: 'func', name: 'FUNC', col: C.func, ic: 'Fn', groups: [] }
    ];
  }

  function open(opts) {
    if (G.CTSEs && !G.CTSEs._ld) { G.CTSEs._ld = 1; G.CTSEs.load('data/nombres-es.json'); }
    if (!document.getElementById('cbe-css')) document.head.append(mk('style', { id: 'cbe-css' }, CSS));
    const scripts = opts.scripts; let si = clamp(opts.start || 0, 0, scripts.length - 1), clientMode = false;
    const root = mk('div', { class: 'cbe' });
    let items = [], loose = [], pos = [], undo = [], redo = [], curText = '', parseErr = null, sel = null, errs = [], pinned = false, palCat = 'evento', saveT, checkT, drag = null;
    const view = { x: 0, y: 0, k: 1 };
    const tgt = () => { const s = scripts[si]; return clientMode && s.client ? s.client : s; };
    const stage = mk('div', { class: 'stage' }), cv = mk('div', { class: 'cv' }, stage);
    const hint = mk('div', { class: 'hint' }, mk('span', {}, 'Arrastra una '), mk('b', {}, 'plantilla'), mk('span', {}, ' desde el panel de la izquierda para empezar.'), mk('br'), mk('span', {}, 'Arrastra un '), mk('b', {}, 'bloque'), mk('span', {}, ' para personalizar la lógica del script.'));
    const trash = [];
    const bin = mk('div', { class: 'bin' }, mk('b', {}, '🗑'), mk('span', {}, 'Papelera'));
    const trashB = mk('button', { onclick: () => showTrash() }, mk('b', { style: 'font-size:1.6em' }, '🗑'), mk('span', {}, 'Papelera'));
    const toast = (t) => { const b = mk('div', { class: 'banner' }, t); root.append(b); setTimeout(() => b.remove(), 2600); };

    const allStmts = cb => { const w = l => l.forEach(s => { cb(s); if (s.body) w(s.body); (s.elifs || []).forEach(e => w(e.body)); if (s.else) w(s.else); }); w(items); loose.forEach(L => L.list && w(L.list)); };
    const fnList = () => items.filter(s => s.k === 'fn');
    const fnMap = () => { const m = {}; fnList().forEach(f => m[f.name] = f); return m; };
    function declared() {
      const loc = new Set(), glob = new Set(), types = {}, gtypes = {}; const L = (n, t) => { loc.add(n); if (t && t !== 'any') types[n] = t; };
      allStmts(s => {
        if (s.k === 'var') s.names.forEach((n, i) => { let t = n.t; if ((!t || t === 'any') && s.names.length === 1 && s.init) { const x = s.init; t = x.k === 'num' ? (/[.eE]/.test(String(x.v)) ? 'Float' : 'Int') : x.k === 'str' ? 'String' : x.k === 'bool' ? 'Bool' : null; } L(n.n, t); }); if (s.k === 'fn') s.params.forEach(p => L(p.n, p.t)); if (s.k === 'for') L(s.v, 'Int');
        if (s.k === 'foreach') s.vs.forEach(v => L(v.n, v.t)); if (s.k === 'graphvar') { glob.add(s.name); if (s.type && s.type !== 'any') gtypes[s.name] = s.type; }
        if (s.k === 'on') (s.args || []).forEach(a => { if (a.k === 'var' && a.name !== '_') L(a.name); });
        if (s.k === 'start') (s.outs || []).forEach(o => L(o));
      });
      return { loc: [...loc], glob: [...glob], types, gtypes };
    }

    function savedTpl() {
      const A = G.CTSApp; if (!A || !A.pickSaved) { toast('No disponible'); return; }
      A.pickSaved(root, ['script', 'hud'], part => {
        let code = clientMode ? (part.clientCode || part.code) : (part.code || part.clientCode);
        if (!code || !code.trim()) { toast('Esa plantilla no tiene script'); return; }
        const r = AST.parse(code); if (r.errors.length) { toast('No se pudo leer el script de la plantilla: línea ' + r.errors[0].line); return; }
        const addNow = () => {
          r.items.forEach(it => { AST.tag(it); items.push(it); pos.push({ x: 0, y: 0 }); });
          (r.loose || []).forEach(l => loose.push(l)); AST.tag(loose);
          autoLayout(true); commit(true); toast(r.items.length + ' bloque(s) de «' + (part.name || 'plantilla') + '» agregados');
        };
        const m = modal('«' + (part.name || 'Plantilla') + '»', mk('div', { style: 'padding:.3em 0' }, '¿Quieres agregarlo al script actual o cargarlo como uno nuevo?'), [
          mk('button', { onclick: () => m.remove() }, 'Cancelar'),
          mk('button', { onclick: () => { if (items.length && !confirm('Esto reemplaza el script que estás editando. ¿Continuar?')) return; m.remove(); tgt().set(code); load(); toast('Script «' + (part.name || 'plantilla') + '» cargado como nuevo'); } }, 'Cargar como nuevo'),
          mk('button', { class: 'pri', onclick: () => { m.remove(); addNow(); } }, 'Agregar al diseño actual')]);
      });
    }
    function load() {
      const t = tgt().get() || ''; const r = AST.parse(t); parseErr = r.errors[0] || null;
      items = r.errors.length ? [] : r.items; loose = r.errors.length ? [] : (r.loose || []); AST.tag(items); AST.tag(loose); pos = []; undo = []; redo = []; curText = parseErr ? t : AST.print(items, loose); sel = null;
      render(); updUndo(); scheduleCheck(); if (!pos.length) autoLayout(true);
      if (parseErr) { const b = mk('div', { class: 'banner' }, 'Este script tiene un error de sintaxis (línea ' + parseErr.line + '): ' + parseErr.msg + '. Corrígelo en Más → Código.'); root.append(b); setTimeout(() => b.remove(), 6000); }
    }
    function commit(rerender) {
      if (parseErr) return;
      loose = loose.filter(l => l.expr ? !isEmpty(l.expr) : (l.list && l.list.length)); const t = AST.print(items, loose); if (t !== curText) { undo.push({ text: curText, pos: JSON.parse(JSON.stringify(pos)) }); if (undo.length > 150) undo.shift(); redo = []; curText = t; updUndo(); clearTimeout(saveT); saveT = setTimeout(() => { try { tgt().set(curText); } catch (e) { } }, 120); scheduleCheck(); }
      if (rerender) render();
    }
    function flush() { clearTimeout(saveT); if (!parseErr) { try { tgt().set(curText); } catch (e) { } } }
    function restore(snap) { const rr = AST.parse(snap.text); items = rr.items; loose = rr.loose || []; AST.tag(items); AST.tag(loose); curText = AST.print(items, loose); pos = snap.pos; sel = null; clearTimeout(saveT); tgt().set(curText); render(); scheduleCheck(); updUndo(); }
    const doUndo = () => { if (!undo.length) return; redo.push({ text: curText, pos: JSON.parse(JSON.stringify(pos)) }); restore(undo.pop()); };
    const doRedo = () => { if (!redo.length) return; undo.push({ text: curText, pos: JSON.parse(JSON.stringify(pos)) }); restore(redo.pop()); };
    function scheduleCheck() { clearTimeout(checkT); checkT = setTimeout(runCheck, 450); }
    function runCheck() { const c = tgt().check; if (!c || parseErr) { errs = []; return; } try { errs = c(curText) || []; } catch (e) { errs = []; } markErrors(); logBtnBadge(); }
    function markErrors() {
      const by = {}; errs.forEach(e => { if (!by[e.line] || e.level === 'error') by[e.line] = e; });
      stage.querySelectorAll('.sb').forEach(el => { const n = el._node, e = n && by[n._pl]; el.classList.toggle('err', !!(e && e.level === 'error')); el.classList.toggle('warn', !!(e && e.level !== 'error')); if (el.firstChild) el.firstChild.title = e ? e.msg : ''; });
    }

    const callColor = e => { const m = fnMap(); if (m[e.name]) return C.func; const d = defOf(e.name); return d ? catColor(d.cat) : C.accion; };
    const stmtColor = s => ({ on: C.evento, start: C.evento, fn: C.func, graphvar: C.variable, var: C.variable, assign: C.variable, if: C.logica, while: C.logica, for: C.logica, foreach: C.logica, return: C.logica, break: C.logica, pass: C.logica, dispatch: C.accion })[s.k] || (s.k === 'callstmt' ? callColor(s.e) : C.accion);
    function exprColor(e) { switch (e.k) { case 'var': case 'gvar': return C.variable; case 'bin': return ['+', '-', '*', '/', '%'].includes(e.op) ? C.datos : C.logica; case 'un': return e.op === 'not' ? C.logica : C.datos; case 'call': return callColor(e); case 'paren': return exprColor(e.e); default: return C.datos; } }

    const redraw = () => commit(true), touch = () => commit(false);
    const esn = x => G.CTSEs ? G.CTSEs.es(x) : x;
    const dl = (id, arr) => mk('datalist', { id }, arr.map(v => mk('option', { value: v })));
    function lit(obj, key, cls, o) {
      o = o || {}; const ES_ = v => o.tr && G.CTSEs ? G.CTSEs.es(v) : v; const i = mk('input', { class: 'lit ' + (cls || ''), type: 'text', value: ES_(obj[key]), spellcheck: 'false', autocomplete: 'off', list: o.list, placeholder: o.ph, style: 'width:' + clamp((String(ES_(obj[key])).length + 2) * .68 + (o.list ? 1.5 : 0), 3.4, 26) + 'em' });
      if (cls === 'str') i.maxLength = 500;
      i.addEventListener('input', () => { i.style.width = clamp((i.value.length + 2) * .68 + (o.list ? 1.5 : 0), 3.4, 26) + 'em'; if (o.num && !/^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(i.value)) return; obj[key] = o.tr && G.CTSEs ? G.CTSEs.en(i.value) : i.value; if (o.num) obj.isInt = !/[.eE]/.test(i.value); touch(); });
      i.addEventListener('change', () => { if (o.num && !/^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(i.value)) { i.value = obj[key]; return; } if (o.after) o.after(); });
      i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); });
      return i;
    }
    function sel2(obj, key, opts2, after, allowNone) {
      const s = mk('select', { class: 'lit' }, (allowNone ? [mk('option', { value: '' }, '—')] : []), opts2.map(([v, l]) => mk('option', { value: v }, l)));
      s.value = obj[key] == null ? '' : obj[key]; s.addEventListener('change', () => { obj[key] = s.value === '' ? null : s.value; after ? after() : touch(); }); return s;
    }
    const typeSel = (obj, key, allowNone) => sel2(obj, key, TYPES, null, allowNone);
    const OPS = [['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷'], ['%', '%'], ['==', '='], ['!=', '≠'], ['<', '<'], ['<=', '≤'], ['>', '>'], ['>=', '≥'], ['and', 'y'], ['or', 'o']];

    function slot(ref, o) {
      o = o || {}; const e = ref.o[ref.k]; const empty = isEmpty(e);
      const s = mk('span', { class: 'slot' + (empty ? ' empty' : '') }); s._ref = ref; s._exp = o.exp || null;
      if (empty) { s.append('＋'); s.addEventListener('click', ev => { ev.stopPropagation(); openFilter(ref, s._exp); }); }
      else s.append(expr(e, ref, o));
      return s;
    }
    function exprBox(e, ref, kids, col) {
      const b = mk('span', { class: 'eb', style: '--c:' + (col || exprColor(e)) }, kids); b._ref = ref; b._expr = e;
      b.addEventListener('pointerdown', ev => blockDown(ev, 'expr', { ref }));
      return b;
    }
    function expr(e, ref, o) {
      o = o || {};
      switch (e.k) {
        case 'num': return lit(e, 'v', '', { num: true });
        case 'str': return mk('span', { style: 'display:inline-flex;align-items:center' }, mk('span', { class: 'lb' }, '‘'), lit(e, 'v', 'str', { list: o.list, ph: '…', tr: o.tr }), mk('span', { class: 'lb' }, '’'));
        case 'bool': { const s = mk('select', { class: 'lit' }, mk('option', { value: '1' }, 'Verdadero'), mk('option', { value: '0' }, 'Falso')); s.value = e.v ? '1' : '0'; s.addEventListener('change', () => { e.v = s.value === '1'; touch(); }); return s; }
        case 'null': return exprBox(e, ref, [mk('span', {}, 'Nulo')]);
        case 'var': return exprBox(e, ref, [mk('span', { class: 'lb' }, '◆'), lit(e, 'name', '', { list: 'cbe-loc' })]);
        case 'gvar': return exprBox(e, ref, [mk('span', { class: 'lb' }, '◆@'), lit(e, 'name', '', { list: 'cbe-glob' })]);
        case 'paren': return exprBox(e, ref, [mk('span', {}, '('), slot({ o: e, k: 'e' }), mk('span', {}, ')')]);
        case 'bin': return exprBox(e, ref, [slot({ o: e, k: 'a' }, { exp: binExp(e) }), sel2(e, 'op', OPS, () => redraw()), slot({ o: e, k: 'b' }, { exp: binExp(e) })]);
        case 'un': return exprBox(e, ref, [mk('span', {}, e.op === 'not' ? 'no' : '−'), slot({ o: e, k: 'a' }, { exp: e.op === 'not' ? EXP_BOOL : EXP_NUM })]);
        case 'as': return exprBox(e, ref, [slot({ o: e, k: 'e' }), mk('span', { class: 'lb' }, 'como'), typeSel(e, 't')]);
        case 'idx': return exprBox(e, ref, [slot({ o: e, k: 'a' }, { exp: EXP_LIST }), mk('span', { class: 'lb' }, 'elemento'), slot({ o: e, k: 'i' }, { exp: EXP_INT })]);
        case 'list': return exprBox(e, ref, [mk('span', {}, 'Lista'), e.items.map((_, i) => slot({ o: e.items, k: i })), mk('button', { class: 'pm', onclick: ev => { ev.stopPropagation(); e.items.push(EMPTY()); AST.tag(e); redraw(); } }, '＋'), e.items.length ? mk('button', { class: 'pm', onclick: ev => { ev.stopPropagation(); e.items.pop(); redraw(); } }, '−') : null]);
        case 'call': if ((e.name === 'ColorGetter' || e.name === 'color') && e.args.length === 1 && e.args[0].k === 'num') return exprBox(e, ref, [mk('span', {}, 'Color'), colorPick(e.args[0])]); return exprBox(e, ref, callParts(e));
      }
      return mk('span', {}, '?');
    }
    const PALETA = ['#FFFFFF', '#C0C0C0', '#808080', '#404040', '#000000', '#FF0000', '#FF6B00', '#FFB400', '#FFE600', '#9BE000', '#00C853', '#00BFA5', '#00B8FF', '#0066FF', '#3D3DFF', '#7A3DFF', '#C400FF', '#FF00B8', '#FF5C8A', '#8B4A2B', '#F5D7B0', '#5A8F3C', '#1B5E20', '#0D1B4F'];
    const toHex = v => '#' + (Number(v) >>> 0).toString(16).padStart(8, '0').slice(0, 6).toUpperCase();
    const alphaOf = v => (Number(v) >>> 0) & 255;
    function colorPick(n) {
      const sw = mk('button', { class: 'cswatch', title: 'Elegir color' }); const paint = () => { sw.style.background = toHex(n.v); sw.style.opacity = Math.max(.15, alphaOf(n.v) / 255); }; paint();
      const set = hex => { n.v = String(((parseInt(hex.slice(1), 16) * 256) + alphaOf(n.v)) >>> 0); n.isInt = true; paint(); touch(); };
      sw.addEventListener('pointerdown', ev => ev.stopPropagation());
      sw.addEventListener('click', ev => {
        ev.stopPropagation(); const nat = mk('input', { type: 'color', value: toHex(n.v) }); nat.style.cssText = 'width:100%;height:2.6em;border:0;padding:0;background:none';
        nat.addEventListener('input', () => set(nat.value.toUpperCase()));
        const al = mk('input', { type: 'range', min: 0, max: 255, value: alphaOf(n.v), style: 'width:100%' }); al.addEventListener('input', () => { n.v = String((((Number(n.v) >>> 0) - alphaOf(n.v)) + Number(al.value)) >>> 0); paint(); touch(); });
        const grid = mk('div', { class: 'cgrid' }, PALETA.map(c => mk('button', { class: 'cchip', style: 'background:' + c, onclick: () => { set(c); nat.value = c.toLowerCase(); } })));
        modal('Color', mk('div', {}, grid, mk('div', { class: 'lb', style: 'margin:.6em 0 .2em' }, 'Personalizado'), nat, mk('div', { class: 'lb', style: 'margin:.6em 0 .2em' }, 'Opacidad'), al));
      });
      return sw;
    }
    function callParts(e) {
      const labels = fnMap()[e.name] ? fnMap()[e.name].params.map(p => cap(p.n)) : paramLabels(e.name, e.args.length), isP = e.name === 'set' || e.name === 'get';
      const out = [mk('span', {}, fnMap()[e.name] ? e.name : labelOf(e.name))];
      e.args.forEach((a, i) => {
        if (labels[i]) out.push(mk('span', { class: 'lb' }, labels[i]));
        const o = {}; if (isP && i === 1) { o.list = 'cbe-cls'; o.tr = true; } if (isP && i === 2) { const cls = e.args[1] && e.args[1].k === 'str' ? e.args[1].v : ''; o.list = 'cbe-prop-' + cls.replace(/\W/g, '_'); o.tr = true; }
        if ((e.name === 'press' || e.name === 'release') && i === 0 && opts.widgets) o.list = 'cbe-w';
        o.exp = expOfParam(e, i); out.push(slot({ o: e.args, k: i }, o));
        if (isP && (i === 1 || i === 2)) out.push(mk('button', { class: 'pm', title: 'Buscar entidades y propiedades', onclick: ev => { ev.stopPropagation(); pickProp(e, i); } }, '🔎'));
      });
      return out;
    }

    const SVG_SET = '<svg viewBox="0 0 26 16" width="26" height="16" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M3 3l7 10M10 3L3 13"/><path d="M15 6h8M15 11h8"/></svg>';
    const vh = (name, g) => { const h = mk('span', { class: 'vh', title: 'Arrastra para usar esta variable' }, '◆'); h.addEventListener('pointerdown', ev => blockDown(ev, 'new', { item: { expr: true, label: typeof name === 'function' ? name() : name, mk: () => ({ k: g ? 'gvar' : 'var', name: typeof name === 'function' ? name() : name }) } })); return h; };
    function renameUses(kind, from, to, scope) {
      if (!from || from === to) return;
      (function w(x) { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(w); return; } if (x.k === kind && x.name === from) x.name = to; for (const k in x) if (k !== '_id' && k !== '_pl') w(x[k]); })(scope || [items, loose]);
    }
    const walkAll = cb => (function w(x) { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(w); return; } cb(x); for (const k in x) if (k !== '_id' && k !== '_pl') w(x[k]); })([items, loose]);
    const scopeAfter = s => { const l = findList(s); return l ? l.slice(l.indexOf(s)) : [s]; };
    function nameLit(obj, key, kind, scope, taken) {
      let old = obj[key]; const i = lit(obj, key, '', {});
      i.addEventListener('focus', () => { old = obj[key]; });
      i.addEventListener('change', () => {
        const nw = obj[key];
        if (!String(nw).trim() || (taken && taken(nw))) { obj[key] = old; i.value = old; toast(!String(nw).trim() ? 'El nombre no puede estar vacío' : 'Ya existe «' + nw + '»'); touch(); return; }
        if (old !== nw) { if (kind === 'fn') walkAll(x => { if (x.k === 'call' && x.name === old) x.name = nw; }); else renameUses(kind, old, nw, scope && scope()); old = nw; redraw(); }
      });
      return i;
    }
    const takenLocal = (s, self) => nm => { const l = findList(s) || []; return l.some(x => x !== s && x.k === 'var' && x.names.some(n => n.n === nm)); };
    function retNodeOf(f) { const l = f.body; const last = l[l.length - 1]; if (last && last.k === 'return') return last; const r = { k: 'return', e: EMPTY() }; AST.tag(r); l.push(r); return r; }
    function retChanged(f) { if (!f.ret) { const l = f.body, last = l[l.length - 1]; if (last && last.k === 'return' && (!last.e || isEmpty(last.e))) l.pop(); } redraw(); }
    function expOfParam(e, i) {
      const f = fnMap()[e.name]; if (f) { const p = f.params[i]; return p && p.t && p.t !== 'any' ? { alts: [p.t], label: p.n } : null; }
      const d = defOf(e.name); const p = d && d.params && d.params[i]; if (!p) return null;
      return { alts: p.alts || (p.vt ? [p.vt] : []), vt: p.vt, label: p.n, ent: p.vt === 'Entity' };
    }
    const EXP_BOOL = { alts: ['Bool'], label: 'Condición' }, EXP_NUM = { alts: ['Number', 'Int', 'Float'], label: 'Número' }, EXP_INT = { alts: ['Int'], label: 'Entero' }, EXP_LIST = { alts: ['List'], label: 'Lista' };
    const expT = t => t && t !== 'any' ? { alts: [t], label: tES(t) } : null;
    function binExp(e) { return e.op === 'and' || e.op === 'or' ? EXP_BOOL : ['+', '-', '*', '/', '%'].includes(e.op) ? EXP_NUM : null; }

    function stmtHead(s, list) {
      const ev = { awake: 'Al iniciar', update: 'Cada fotograma', press: 'Al pulsar botón', release: 'Al soltar botón', custom: 'Al recibir evento' };
      const sl = (o, k, exp, op) => slot({ o, k }, Object.assign({ exp }, op || {}));
      const outChip = (a, i) => a && a.k === 'var' ? mk('span', { class: 'outv' }, vh(() => a.name), lit(a, 'name', '', {})) : sl(s.args, i);
      switch (s.k) {
        case 'on': return [mk('span', {}, ev[s.event] || ('Evento ' + s.event)), s.event === 'press' || s.event === 'release' ? [mk('span', { class: 'lb' }, 'Botón'), sl(s.args, 0, null, { list: opts.widgets ? 'cbe-w' : null }), mk('span', { class: 'lb' }, 'Jugador'), outChip(s.args[1], 1)] : s.event === 'custom' ? [mk('span', { class: 'lb' }, 'Id'), sl(s.args, 0), s.args.slice(1).map((a, i) => outChip(a, i + 1)), mk('button', { class: 'pm', onclick: ev => { ev.stopPropagation(); s.args.push({ k: 'var', name: 'param' + s.args.length }); AST.tag(s); redraw(); } }, '＋')] : null];
        case 'start': return [mk('span', {}, 'Al ocurrir ' + labelOf(s.name)), s.args.map((_, i) => sl(s.args, i, expOfParam({ name: s.name }, i))), s.outs && s.outs.length ? [mk('span', { class: 'lb' }, 'Salidas'), s.outs.map((o, i) => mk('span', { class: 'outv' }, vh(() => s.outs[i]), lit(s.outs, i, '', {})))] : null];
        case 'fn': return [mk('span', {}, s.extern ? 'Función externa' : 'Función'), nameLit(s, 'name', 'fn', null, nm => fnList().some(f => f !== s && f.name === nm)), mk('span', { class: 'lb' }, 'parámetros'), s.params.map((p, i) => mk('span', { class: 'outv' }, vh(() => p.n), nameLit(p, 'n', 'var', () => s.body), typeSel(p, 't'))), mk('button', { class: 'pm', onclick: ev => { ev.stopPropagation(); s.params.push({ n: 'p' + (s.params.length + 1), t: 'any' }); walkAll(x => { if (x.k === 'call' && x.name === s.name) x.args.push(EMPTY()); }); AST.tag(s); redraw(); } }, '＋'), s.params.length ? mk('button', { class: 'pm', onclick: ev => { ev.stopPropagation(); s.params.pop(); walkAll(x => { if (x.k === 'call' && x.name === s.name) x.args.pop(); }); redraw(); } }, '−') : null, mk('span', { class: 'lb' }, 'devuelve'), sel2(s, 'ret', TYPES, () => retChanged(s), true), s.extern ? null : mk('button', { class: 'pm', title: 'Editar función', onclick: ev => { ev.stopPropagation(); fnModal(s); } }, '⚙')];
        case 'graphvar': return [mk('span', {}, s.extern ? 'Variable global externa' : 'Variable'), vh(() => s.name, true), nameLit(s, 'name', 'gvar', null, nm => declared().glob.length && allGv().some(g => g !== s && g.name === nm)), typeSel(s, 'type'), s.extern ? null : [mk('span', { class: 'lb' }, 'Valor'), sl(s, 'init', expT(s.type))]];
        case 'var': return [mk('span', {}, 'Variable temporal'), s.names.map(n => mk('span', { class: 'outv' }, vh(() => n.n), nameLit(n, 'n', 'var', () => scopeAfter(s), takenLocal(s)), typeSel(n, 't', true))), mk('span', { class: 'lb' }, 'Valor'), sl(s, 'init', expT(s.names[0] && s.names[0].t)),
          mk('button', { class: 'setb', title: 'Crear bloque para cambiar el valor', onclick: ev => { ev.stopPropagation(); const l = findList(s); if (!l) return; const n = { k: 'assign', target: { k: 'var', name: s.names[0].n }, op: '=', e: EMPTY() }; AST.tag(n); l.splice(l.indexOf(s) + 1, 0, n); sel = n; redraw(); placeTb(); } }, (() => { const x = mk('span', { style: 'display:inline-flex' }); x.innerHTML = SVG_SET; return x; })())];
        case 'assign': {
          const t = s.target, tt = t && (t.k === 'var' || t.k === 'gvar') ? typeOf(t) : 'any', numT = tt === 'Int' || tt === 'Float' || tt === 'Number', AO = [['=', '='], ['+=', '+='], ['-=', '−='], ['*=', '×='], ['/=', '÷=']], ops = sel2(s, 'op', numT ? AO : AO.filter(x => x[0] === '=' || x[0] === s.op));
          if (t && t.k === 'var' && t.name !== '_') { const names = declared().loc; const v = mk('select', { class: 'lit' }, (names.includes(t.name) ? names : [t.name, ...names]).map(n => mk('option', { value: n }, n))); v.value = t.name; v.addEventListener('change', () => { t.name = v.value; redraw(); }); return [mk('span', {}, 'Establecer variable temporal'), v, mk('span', { class: 'lb' }, 'Operación'), ops, sl(s, 'e', expT(declared().types[t.name]))]; }
          if (t && t.k === 'gvar') { const names = declared().glob; const v = mk('select', { class: 'lit' }, (names.includes(t.name) ? names : [t.name, ...names]).map(n => mk('option', { value: n }, n))); v.value = t.name; v.addEventListener('change', () => { t.name = v.value; redraw(); }); return [mk('span', {}, 'Modificar variable'), v, mk('span', { class: 'lb' }, 'Operación'), ops, sl(s, 'e', expT(declared().gtypes[t.name]))]; }
          return [mk('span', {}, 'Asignar'), sl(s, 'target'), ops, sl(s, 'e')];
        }
        case 'if': return [mk('span', {}, 'Si'), sl(s, 'cond', EXP_BOOL)];
        case 'while': return [mk('span', {}, 'Bucle condicional'), sl(s, 'cond', EXP_BOOL)];
        case 'for': return [mk('span', {}, 'Bucle de rango'), mk('span', { class: 'outv' }, vh(() => s.v), nameLit(s, 'v', 'var', () => s.body)), ...s.args.map((_, i) => [mk('span', { class: 'lb' }, s.args.length === 1 ? 'hasta' : ['desde', 'hasta', 'paso'][i]), sl(s.args, i, EXP_NUM)])];
        case 'foreach': return [mk('span', {}, 'Bucle de cada elemento'), s.vs.map((v, i) => mk('span', { class: 'outv' }, vh(() => v.n), nameLit(v, 'n', 'var', () => s.body))), mk('span', { class: 'lb' }, 'en'), sl(s, 'list', EXP_LIST)];
        case 'return': return s.e === null ? [mk('span', {}, 'Regresar')] : [mk('span', {}, 'Regresar'), sl(s, 'e')];
        case 'break': return [mk('span', {}, 'Romper bucle')];
        case 'pass': return [mk('span', {}, 'Nada')];
        case 'dispatch': return [mk('span', {}, 'Enviar evento'), s.args.map((_, i) => sl(s.args, i)), mk('button', { class: 'pm', onclick: ev => { ev.stopPropagation(); s.args.push(EMPTY()); AST.tag(s); redraw(); } }, '＋'), s.args.length > 1 ? mk('button', { class: 'pm', onclick: ev => { ev.stopPropagation(); s.args.pop(); redraw(); } }, '−') : null];
        case 'callstmt': return callParts(s.e);
      }
      return [mk('span', {}, s.k)];
    }
    const allGv = () => { const r = []; allStmts(s => { if (s.k === 'graphvar') r.push(s); }); return r; };
    function stmtsEl(list, color, o) {
      o = o || {}; const n = list.length - (o.hideLast ? 1 : 0);
      const box = mk('div', { class: 'stmts' }); box._list = list;
      const ins = i => { const d = mk('div', { class: 'ins' }); d._list = list; d._idx = i; return d; };
      for (let i = 0; i < n; i++) box.append(ins(i), stmtEl(list[i], list)); box.append(ins(n)); if (!n) box.firstChild.style.minHeight = '1.6em';
      return box;
    }
    function stmtEl(s, list, top) {
      if (s.k === 'comment') { const t = mk('textarea', { class: 'lit', spellcheck: 'false' }); t.value = s.text; t.addEventListener('input', () => { s.text = t.value; touch(); }); const d = mk('div', { class: 'sb notes' }, '📝', t); d._node = s; d._list = list; d.addEventListener('pointerdown', ev => blockDown(ev, top ? 'hat' : 'stmt', { node: s, list })); return d; }
      const col = stmtColor(s), isHat = top || ['on', 'fn', 'graphvar', 'start'].includes(s.k);
      const isC = ['if', 'while', 'for', 'foreach'].includes(s.k) || (['on', 'fn', 'start'].includes(s.k) && !s.extern);
      const term = s.k === 'return' || s.k === 'break';
      const sb = mk('div', { class: 'sb' + (isHat ? ' hatb' : '') + (isC ? ' cb' : '') + (!isC && !isHat && !term ? ' bt' : '') + (s.disabled ? ' dis' : ''), style: '--c:' + col }); sb._node = s; sb._list = list;
      const head = mk('div', { class: 'bh' }, stmtHead(s, list)); sb.append(head);
      head.addEventListener('pointerdown', ev => blockDown(ev, top ? 'hat' : 'stmt', { node: s, list }));
      if (isC) sb.addEventListener('pointerdown', ev => {
        const t = ev.target; if (ev.defaultPrevented || !t.closest || t.closest('.bh,.slot,input,select,button,textarea') || t.closest('.sb') !== sb) return;
        let own = !!t.closest('.cfoot,.cmid'); if (!own && t.classList.contains('cbody')) own = ev.clientX - t.getBoundingClientRect().left < (parseFloat(getComputedStyle(t).borderLeftWidth) || 0);
        if (own) blockDown(ev, top ? 'hat' : 'stmt', { node: s, list });
      });
      if (isC) {
        const rn = s.k === 'fn' && s.ret ? retNodeOf(s) : null;
        sb.append(mk('div', { class: 'cbody' }, stmtsEl(s.body, col, { hideLast: !!rn })));
        const btn = (t, f, st) => mk('button', { class: 'pm dk', style: st || '', onclick: ev => { ev.stopPropagation(); f(); } }, t);
        if (s.k === 'if') {
          (s.elifs || []).forEach((e, i) => { sb.append(mk('div', { class: 'cmid', style: '--c:' + col }, mk('span', {}, 'Si no, si'), slot({ o: e, k: 'cond' }, { exp: EXP_BOOL }), btn('✕', () => { s.elifs.splice(i, 1); redraw(); }))); sb.append(mk('div', { class: 'cbody' }, stmtsEl(e.body, col))); });
          if (s.else) { sb.append(mk('div', { class: 'cmid', style: '--c:' + col }, mk('span', {}, 'Otro'), btn('✕', () => { s.else = null; redraw(); }))); sb.append(mk('div', { class: 'cbody' }, stmtsEl(s.else, col))); }
        }
        const foot = mk('div', { class: 'cfoot' + (isHat ? '' : ' bt') });
        if (rn) { foot.classList.add('big'); foot.append(mk('span', { class: 'lb' }, 'Valor de retorno'), slot({ o: rn, k: 'e' }, { exp: expT(s.ret) })); }
        if (s.k === 'if') { foot.classList.add('big'); foot.append(btn('＋ si no, si', () => { s.elifs = s.elifs || []; s.elifs.push({ cond: EMPTY(), body: [] }); AST.tag(s); redraw(); })); if (!s.else) foot.append(btn('＋ otro', () => { s.else = []; redraw(); })); }
        sb.append(foot);
      }
      return sb;
    }

    const tb = mk('div', { class: 'tb' });
    function render() {
      stage.textContent = ''; stage.append(dl('cbe-loc', declared().loc), dl('cbe-glob', declared().glob), dl('cbe-cls', [...new Set((CTS.PROPS || []).map(p => esn(p.c)))]), dl('cbe-w', opts.widgets || []));
      const cl = new Set(); (CTS.PROPS || []).forEach(p => cl.add(p.c)); cl.forEach(c => stage.append(dl('cbe-prop-' + c.replace(/\W/g, '_'), (CTS.PROPS || []).filter(p => p.c === c).map(p => esn(p.p)))));
      loose.forEach(l => { if (l.expr ? isEmpty(l.expr) : !(l.list && l.list.length)) return; const st = mk('div', { class: 'stack lse' }); st._loose = l; st.style.left = l.x + 'px'; st.style.top = l.y + 'px'; st.append(l.expr ? expr(l.expr, { o: l, k: 'expr' }) : stmtsEl(l.list)); stage.append(st); });
      items.forEach((it, i) => { const st = mk('div', { class: 'stack' }); st._i = i; const p = pos[i]; if (p) { st.style.left = p.x + 'px'; st.style.top = p.y + 'px'; } st.append(stmtEl(it, items, true)); stage.append(st); });
      hint.style.display = items.length || loose.length ? 'none' : ''; applyView(); autoLayout(); markErrors(); placeTb();
    }
    function autoLayout(force) {
      const sts = [...stage.querySelectorAll(':scope>.stack:not(.lse)')]; let y = 40;
      if (!force) sts.forEach((st, i) => { if (pos[i]) y = Math.max(y, pos[i].y + st.offsetHeight + 40); });
      sts.forEach((st, i) => { if (force || !pos[i]) { pos[i] = { x: 40, y }; y += st.offsetHeight + 40; } st.style.left = pos[i].x + 'px'; st.style.top = pos[i].y + 'px'; });
      pos.length = items.length;
    }
    function applyView() { stage.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.k + ')'; }
    function placeTb() {
      tb.remove(); if (!sel) return; const el = [...stage.querySelectorAll('.sb')].find(x => x._node === sel) || [...stage.querySelectorAll('.eb')].find(x => x._expr === sel); if (!el) return;
      el.classList.add('sel'); const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      tb.style.left = ((r.left - sr.left) / view.k) + 'px'; tb.style.top = ((r.top - sr.top) / view.k) + 'px'; tb.style.transform = 'translate(0,-115%) scale(' + (1 / view.k) + ')'; tb.style.transformOrigin = '0 100%';
      tb.textContent = ''; const isE = !!el._expr, isTop = el._list === items;
      const B = (t, ti, f) => mk('button', { title: ti, onclick: ev => { ev.stopPropagation(); f(); } }, t);
      if (!isE) { tb.append(B('⧉', 'Duplicar', dupSel), B('⏻', 'Activar/desactivar', () => { sel.disabled = !sel.disabled; redraw(); }), ...(!isTop ? [B('↑', 'Subir', () => mvSel(-1)), B('↓', 'Bajar', () => mvSel(1))] : [])); }
      const cn = isE ? (sel.k === 'call' ? sel : null) : (sel.k === 'callstmt' ? sel.e : null); if (cn && fnMap()[cn.name]) tb.append(B('ƒ', 'Ir a la definición', () => goDef(cn.name)));
      tb.append(B('🗑', 'Eliminar', delSel)); stage.append(tb);
    }
    function selectNode(n) { sel = n; stage.querySelectorAll('.sel').forEach(e => e.classList.remove('sel')); placeTb(); }
    const findList = n => { let r = null; const w = l => l.forEach(s => { if (s === n) r = l; if (s.body) w(s.body); (s.elifs || []).forEach(e => w(e.body)); if (s.else) w(s.else); }); w(items); loose.forEach(L => L.list && w(L.list)); return r; };
    function dupSel() {
      const n = sel; if (!n || n.k === undefined) return; const c = JSON.parse(JSON.stringify(n, (k, v) => k === '_id' || k === '_pl' ? undefined : v)); AST.tag(c);
      const l = findList(n); if (!l) return; if (l === items) { items.splice(items.indexOf(n) + 1, 0, c); const p = pos[items.indexOf(n)] || { x: 40, y: 40 }; pos.splice(items.indexOf(n) + 1, 0, { x: p.x + 40, y: p.y + 40 }); } else l.splice(l.indexOf(n) + 1, 0, c);
      sel = c; redraw(); placeTb();
    }
    function mvSel(d) { const l = findList(sel); if (!l || l === items) return; const i = l.indexOf(sel), j = i + d; if (j < 0 || j >= l.length) return;[l[i], l[j]] = [l[j], l[i]]; redraw(); placeTb(); }
    function delSel() {
      const n = sel; if (!n) return; sel = null;
      if (n.k && ['num', 'str', 'bool', 'null', 'var', 'gvar', 'bin', 'un', 'call', 'list', 'idx', 'as', 'paren'].includes(n.k) && !findList(n)) { // expresión
        const ref = findRef(n); if (ref) { if (!['num', 'str', 'bool', 'null'].includes(n.k)) trashAdd({ t: 'expr', expr: n }); ref.o[ref.k] = EMPTY(); } redraw(); return; }
      const l = findList(n); if (!l) return; const i = l.indexOf(n); l.splice(i, 1); if (l === items) { pos.splice(i, 1); trashAdd({ t: 'hat', hat: n }); } else trashAdd({ t: 'stmts', nodes: [n] }); redraw();
    }
    function findRef(n) { let r = null; const test = (o, k) => { if (o[k] === n) r = { o, k }; }; (function w(x) { if (!x || typeof x !== 'object' || r) return; if (Array.isArray(x)) { x.forEach((v, i) => { test(x, i); w(v); }); return; } for (const k in x) { if (k === '_id') continue; test(x, k); w(x[k]); } })([items, loose]); return r; }

    function popMenu(anchor, title, rows) {
      root.querySelectorAll('.mn').forEach(m => m.remove());
      const m = mk('div', { class: 'mn' }, title ? mk('div', { class: 't' }, title) : null, rows.map(([t, f]) => mk('button', { onclick: ev => { ev.stopPropagation(); m.remove(); f(); } }, t)));
      const r = anchor.getBoundingClientRect(), rr = root.getBoundingClientRect(); root.append(m);
      m.style.left = clamp(r.left - rr.left, 8, rr.width - m.offsetWidth - 8) + 'px'; m.style.top = clamp(r.bottom - rr.top + 4, 8, rr.height - m.offsetHeight - 8) + 'px';
      setTimeout(() => addEventListener('pointerdown', function cl(e) { if (!m.contains(e.target)) { m.remove(); removeEventListener('pointerdown', cl, true); } }, true), 0);
      return m;
    }
    function slotMenu(el, ref) {
      const put = n => { AST.tag(n); ref.o[ref.k] = n; redraw(); };
      const d = declared();
      popMenu(el, 'Poner en la ranura', [
        ['Número', () => put(NUM('0'))], ['Cadena', () => put(STR(''))], ['Verdadero / Falso', () => put({ k: 'bool', v: true })], ['Nulo', () => put({ k: 'null' })],
        ['Variable…', () => popMenu(el, 'Variable', (d.loc.length ? d.loc : ['x']).map(n => [n, () => put({ k: 'var', name: n })]))],
        ['Variable global…', () => popMenu(el, 'Variable global', (d.glob.length ? d.glob : ['g']).map(n => [n, () => put({ k: 'gvar', name: n })]))],
        ['Operación…', () => popMenu(el, 'Operación', OPS.map(([o, l]) => [l + '  (a ' + l + ' b)', () => put({ k: 'bin', op: o, a: EMPTY(), b: EMPTY() })]))],
        ['Lista', () => put({ k: 'list', items: [EMPTY()] })], ['Vector3', () => put(mkCall('vec3'))], ['Esta entidad', () => put(mkCall('this'))],
        ['Buscar bloque…', () => { setPal(true); searchIn.focus(); pendingSlot = ref; }]]);
    }
    let pendingSlot = null, pendingExp = null, filterOn = false;

    const BASIC = new Set(['Int', 'Float', 'Number', 'String', 'Bool', 'Vector2', 'Vector3', 'List']), ENT_T = /Hud|Entity|Player|Skeleton|Widget|Team|Object/;
    function typeOf(n) {
      switch (n.k) {
        case 'num': return /[.eE]/.test(String(n.v)) ? 'Float' : 'Int'; case 'str': return 'String'; case 'bool': return 'Bool'; case 'null': return 'null'; case 'list': return 'List';
        case 'var': return declared().types[n.name] || 'any'; case 'gvar': return declared().gtypes[n.name] || 'any';
        case 'paren': return typeOf(n.e); case 'as': return n.t || 'any'; case 'idx': return 'any';
        case 'bin': return ['and', 'or', '==', '!=', '<', '<=', '>', '>='].includes(n.op) ? 'Bool' : 'Number';
        case 'un': return n.op === 'not' ? 'Bool' : 'Number';
        case 'call': { const f = fnMap()[n.name]; if (f) return f.ret || 'any'; const d = defOf(n.name); return (d && d.ret) || 'any'; }
      }
      return 'any';
    }
    const TALIAS = { Text: 'String', string: 'String', Cadena: 'String', Str: 'String', Entero: 'Int', int: 'Int', Integer: 'Int', Flotante: 'Float', float: 'Float', Double: 'Float', Booleano: 'Bool', Boolean: 'Bool', bool: 'Bool', Lista: 'List', list: 'List', Array: 'List', Numero: 'Number', Número: 'Number', Any: 'any', 'Cualquier Tipo': 'any', any: 'any' };
    const tn = t => TALIAS[t] || t;
    function compat(n, exp) {
      if (!exp || !exp.alts || !exp.alts.length) return true;
      const alts = [...new Set(exp.alts.map(tn))], entSlot = exp.ent || alts.some(a => ENT_T.test(a));
      if (!entSlot && !alts.some(a => BASIC.has(a))) return true;
      const t = tn(typeOf(n)); if (t === 'any' || alts.includes('any')) return true; if (alts.includes(t)) return true;
      const num = x => x === 'Int' || x === 'Float' || x === 'Number';
      if (num(t) && alts.some(num)) return true;
      if (entSlot && ENT_T.test(t)) return true;
      if (entSlot && alts.includes('String') && t === 'String') return true;
      return false;
    }
    const expText = exp => { if (!exp) return ''; const l = exp.label && !/^p\d+$/.test(exp.label) ? CTSEs_es(exp.label) : ''; const ty = (exp.alts || []).map(a => ENT_T.test(a) && !/^(Hud|Entity)$/.test(a) ? CTSEs_es(a) : tES(a)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6).join(', '); return (l ? l + ' — ' : '') + ty; };
    const CTSEs_es = x => G.CTSEs ? G.CTSEs.es(x) : x;

    function openFilter(ref, exp) { pendingSlot = ref; pendingExp = exp || null; filterOn = true; searchIn.value = ''; selectNode(null); setPal(true); }
    function renderFiltered() {
      const q = searchIn.value.trim().toLowerCase(), exp = pendingExp, d = declared(), out = [];
      const add = (grp, it) => { const n = it.mk(); if (n && compat(n, exp)) out.push(Object.assign({ grp }, it)); };
      d.loc.forEach(n => add('Variables temporales', { label: n, color: C.variable, expr: true, key: n, mk: () => ({ k: 'var', name: n }) }));
      d.glob.forEach(n => add('Variables', { label: '@' + n, color: C.variable, expr: true, key: n, mk: () => ({ k: 'gvar', name: n }) }));
      fnList().filter(f => f.ret && !f.extern).forEach(f => add('Funciones', { label: f.name, color: C.func, expr: true, key: f.name, mk: () => ({ k: 'call', name: f.name, args: f.params.map(() => EMPTY()) }) }));
      cat.forEach(c => c.groups.forEach(g => g.items.forEach(it => { if (it.expr && !it.hat && !it.dead) { try { add(g.name, it); } catch (e) { } } })));
      const hits = out.filter(it => !q || it.label.toLowerCase().includes(q) || (it.key || '').toLowerCase().includes(q));
      palBody.append(mk('div', { class: 'fhead' }, mk('div', {}, mk('b', {}, 'Compatibles con el hueco'), mk('div', { class: 'lb', style: 'white-space:normal' }, expText(exp) || 'cualquier valor')), mk('button', { class: 'pm dk', onclick: () => { filterOn = false; pendingSlot = null; renderPal(); } }, '✕ Ver todo')));
      let last = ''; hits.slice(0, 220).forEach(it => { if (it.grp !== last) { last = it.grp; palBody.append(mk('h3', { style: 'font-size:1.15em;margin-top:.8em' }, it.grp)); } palBody.append(palItem(it)); });
      if (!hits.length) palBody.append(mk('div', { class: 'lb', style: 'padding:1em 0;white-space:normal' }, 'No hay bloques compatibles' + (q ? ' con esa búsqueda' : '') + '.'));
    }

    let scopeTab = 'actual';
    const T2 = (label, color, make, extra) => Object.assign({ label, color, mk: make }, extra || {});
    const VT = [['Bool', 'Booleano'], ['Int', 'Entero'], ['Float', 'Flotante'], ['String', 'Cadena'], ['List', 'Lista'], ['any', 'Cualquier tipo'], ['Vector2', 'Vector2'], ['Vector3', 'Vector3']];
    const defInit = t => t === 'Bool' ? { k: 'bool', v: false } : t === 'Int' ? NUM('0') : t === 'Float' ? NUM('0.0') : t === 'String' ? STR('') : t === 'List' ? { k: 'list', items: [] } : t === 'Vector2' ? mkCall('vec2') : t === 'Vector3' ? mkCall('vec3') : { k: 'null' };
    const cleanId = s => String(s || '').trim().replace(/\s+/g, '_');
    const uniq = (base, taken) => { let n = base, i = 1; while (taken(n)) n = base + (++i); return n; };
    const ptabs = () => mk('div', { class: 'ptabs' }, ['actual', 'global'].map(t => mk('button', { class: scopeTab === t ? 'on' : '', onclick: () => { scopeTab = t; renderPal(); } }, t === 'actual' ? 'ACTUAL' : 'GLOBAL')));
    const chipOf = (name, g) => { const c = mk('span', { class: 'eb vchip', style: '--c:' + C.variable }, '◆ ', (g ? '@' : '') + name); c.addEventListener('pointerdown', ev => blockDown(ev, 'new', { item: { expr: true, label: name, mk: () => ({ k: g ? 'gvar' : 'var', name }) } })); return c; };
    function insertGraphvar(n) { let idx = 0; items.forEach((s, i) => { if (s.k === 'graphvar') idx = i + 1; }); AST.tag(n); items.splice(idx, 0, n); pos.splice(idx, 0, undefined); commit(true); }
    function varPanel() {
      const d = declared(); palBody.append(ptabs());
      if (scopeTab === 'global') {
        palBody.append(mk('h3', {}, 'Variables globales')); const ex = allGv().filter(s => s.extern);
        if (!ex.length) palBody.append(mk('div', { class: 'lb', style: 'padding:.5em 0;white-space:normal' }, 'Este script no tiene variables globales enlazadas (extern).'));
        ex.forEach(s => palBody.append(mk('div', { class: 'vrow' }, mk('span', { class: 'ty' }, tES(s.type || 'any')), chipOf(s.name, true))));
        return;
      }
      palBody.append(mk('h3', {}, 'Variable'));
      palBody.append(palItem(T2('Variable temporal', C.variable, () => ({ k: 'var', names: [{ n: uniq('variable', x => d.loc.includes(x)), t: 'Bool' }], init: EMPTY() }))));
      palBody.append(mk('button', { class: 'ybtn', onclick: varModal }, 'CREAR VARIABLE'));
      const gv = allGv().filter(s => !s.extern);
      gv.forEach(s => palBody.append(mk('div', { class: 'vrow' }, mk('span', { class: 'ty' }, tES(s.type || 'any')), chipOf(s.name, true), mk('button', { class: 'x', title: 'Eliminar variable', onclick: () => { const l = items.indexOf(s); items.splice(l, 1); pos.splice(l, 1); commit(true); renderPal(); } }, 'ⓧ'))));
      if (gv.length) { palBody.append(mk('h3', { style: 'font-size:1.15em;margin-top:.8em' }, 'Modificar variable')); gv.forEach(s => palBody.append(palItem(T2('Modificar variable ' + s.name, C.variable, () => ({ k: 'assign', target: { k: 'gvar', name: s.name }, op: '=', e: EMPTY() }))))); }
      if (d.loc.length) { palBody.append(mk('h3', { style: 'font-size:1.15em;margin-top:.8em' }, 'Variables temporales')); d.loc.forEach(n => palBody.append(mk('div', { class: 'vrow' }, mk('span', { class: 'ty' }, tES(d.types[n] || 'any')), chipOf(n, false)))); }
    }
    function varModal() {
      const nm = mk('input', { type: 'text', placeholder: 'Nombre', spellcheck: 'false', value: uniq('variable', x => declared().glob.includes(x)) }), ty = mk('select', {}, VT.map(([v, l]) => mk('option', { value: v }, l))), msg = mk('div', { style: 'color:#ff8a8a;min-height:1.4em' });
      const m = modal('CREAR VARIABLE', [mk('div', { class: 'fld' }, mk('label', {}, 'NOMBRE'), nm), mk('div', { class: 'fld' }, mk('label', {}, 'TIPO'), ty), msg], [mk('button', { class: 'pri', onclick: () => {
        const n = cleanId(nm.value); if (!n) { msg.textContent = 'Escribe un nombre.'; return; } if (declared().glob.includes(n)) { msg.textContent = 'Ya existe una variable con ese nombre.'; return; }
        insertGraphvar({ k: 'graphvar', name: n, type: ty.value, init: defInit(ty.value) }); m.remove(); renderPal();
      } }, 'CONFIRMAR')]);
      setTimeout(() => { nm.focus(); nm.select(); }, 30);
    }

    function fnPanel() {
      palBody.append(ptabs());
      if (scopeTab === 'global') {
        palBody.append(mk('h3', {}, 'Funciones globales')); const ex = fnList().filter(f => f.extern);
        if (!ex.length) palBody.append(mk('div', { class: 'lb', style: 'padding:.5em 0;white-space:normal' }, 'Este script no tiene funciones globales enlazadas (extern).'));
        ex.forEach(f => { palBody.append(palItem(f.ret ? T2('Función ' + f.name, C.func, () => callOf(f, true), { expr: true }) : T2('Función ' + f.name, C.func, () => callOf(f, false)))); });
        return;
      }
      palBody.append(mk('h3', {}, 'Función'));
      palBody.append(palItem(T2('Regresar [Valor de retorno]', C.func, () => ({ k: 'return', e: EMPTY() }))), palItem(T2('Regresar', C.func, () => ({ k: 'return', e: null }))));
      palBody.append(mk('button', { class: 'ybtn', onclick: () => fnModal(null) }, 'CREAR FUNCIÓN'));
      fnList().filter(f => !f.extern).forEach(f => {
        const r = palItem(f.ret ? T2('Función ' + f.name, C.func, () => callOf(f, true), { expr: true, desc: 'Función con retorno: se coloca en una ranura' }) : T2('Función ' + f.name, C.func, () => callOf(f, false), { desc: 'Llama a la función ' + f.name }));
        r.append(mk('button', { class: 'pm', title: 'Editar función', onclick: ev => { ev.stopPropagation(); fnModal(f); } }, '⚙'), mk('button', { class: 'pm', title: 'Eliminar función', onclick: ev => { ev.stopPropagation(); const i = items.indexOf(f); items.splice(i, 1); pos.splice(i, 1); commit(true); renderPal(); } }, 'ⓧ'));
        palBody.append(r);
      });
    }
    const callOf = (f, asExpr) => { const c = { k: 'call', name: f.name, args: f.params.map(() => EMPTY()) }; return asExpr ? c : { k: 'callstmt', e: c }; };
    function fnModal(f) {
      const st = f ? { name: f.name, params: f.params.map(p => ({ n: p.n, t: p.t || 'any' })), ret: f.ret || null } : { name: uniq('funcion', x => fnList().some(g => g.name === x)), params: [], ret: null };
      const old = f ? { name: f.name, params: f.params.map(p => p.n) } : null;
      const nm = mk('input', { type: 'text', value: st.name, spellcheck: 'false' }); nm.addEventListener('input', () => st.name = nm.value);
      const plist = mk('div'), rlist = mk('div'), msg = mk('div', { style: 'color:#ff8a8a;min-height:1.4em' });
      const inp = (o, k) => { const i = mk('input', { type: 'text', value: o[k], spellcheck: 'false' }); i.addEventListener('input', () => o[k] = i.value); return i; };
      const sl2 = (o, k) => { const s = mk('select', {}, VT.map(([v, l]) => mk('option', { value: v }, l))); s.value = o[k] || 'any'; s.addEventListener('change', () => o[k] = s.value); return s; };
      const draw = () => {
        plist.textContent = ''; if (!st.params.length) plist.append(mk('div', { class: 'lb' }, 'Sin parámetros personalizados'));
        st.params.forEach((p, i) => plist.append(mk('div', { class: 'fld' }, inp(p, 'n'), sl2(p, 't'), mk('button', { class: 'pm', onclick: () => { st.params.splice(i, 1); draw(); } }, 'ⓧ'))));
        rlist.textContent = ''; if (st.ret) rlist.append(mk('div', { class: 'fld' }, sl2(st, 'ret'), mk('button', { class: 'pm', onclick: () => { st.ret = null; draw(); } }, 'ⓧ'))); else rlist.append(mk('div', { class: 'lb' }, 'Sin valor de retorno'));
      };
      draw();
      const body = [mk('div', { class: 'fld' }, mk('label', {}, 'NOMBRE'), nm), mk('div', { class: 'fld hd' }, mk('label', {}, 'PARÁMETROS'), mk('button', { class: 'pm sq', onclick: () => { st.params.push({ n: uniq('param', x => st.params.some(p => p.n === x)), t: 'any' }); draw(); } }, '＋')), plist,
        mk('div', { class: 'fld hd' }, mk('label', {}, 'VALOR DE RETORNO'), mk('button', { class: 'pm sq', onclick: () => { if (!st.ret) st.ret = 'Int'; draw(); } }, '＋')), rlist, msg];
      const m = modal(f ? 'EDITAR FUNCIÓN' : 'CREAR FUNCIÓN', body, [mk('button', { class: 'pri', onclick: () => {
        const n = cleanId(nm.value); if (!n) { msg.textContent = 'Escribe un nombre.'; return; }
        if (fnList().some(g => g !== f && g.name === n) || (!f && CTS.blockDef && CTS.blockDef(n))) { msg.textContent = 'Ya existe una función o bloque con ese nombre.'; return; }
        const names = st.params.map(p => cleanId(p.n)); if (names.some(x => !x) || new Set(names).size !== names.length) { msg.textContent = 'Los parámetros necesitan nombres distintos y no vacíos.'; return; }
        const params = st.params.map((p, i) => ({ n: names[i], t: p.t || 'any' }));
        if (!f) { const node = { k: 'fn', name: n, params, ret: st.ret || null, body: st.ret ? [{ k: 'return', e: EMPTY() }] : [] }; m.remove(); addHat(node); renderPal(); return; }
        walkAll(x => { if (x.k === 'call' && x.name === old.name) { x.name = n; while (x.args.length < params.length) x.args.push(EMPTY()); x.args.length = params.length; } });
        params.forEach((p, i) => { if (old.params[i] && old.params[i] !== p.n) renameUses('var', old.params[i], p.n, f.body); });
        f.name = n; f.params = params; f.ret = st.ret || null; AST.tag(f); m.remove(); retChanged(f); renderPal();
      } }, 'CONFIRMAR')]);
      setTimeout(() => { nm.focus(); nm.select(); }, 30);
    }
    function goDef(name) { const f = fnList().find(x => x.name === name); if (!f) { toast('No hay definición de «' + name + '» en este script'); return; } const el = [...stage.querySelectorAll('.sb')].find(x => x._node === f); if (!el) return; selectNode(f); const r = el.getBoundingClientRect(), cr = cv.getBoundingClientRect(); view.x += cr.left + cr.width * .55 - r.left; view.y += cr.top + cr.height * .2 - r.top; applyView(); placeTb(); }

    const toStage = (cx, cy) => { const r = cv.getBoundingClientRect(); return { x: (cx - r.left - view.x) / view.k, y: (cy - r.top - view.y) / view.k }; };
    function blockDown(ev, kind, info) {
      if (ev.button > 0) return; const isTouch = ev.pointerType === 'touch' || ev.pointerType === 'pen';
      if (ev.target.closest && (ev.target.closest('button,.slot.empty') || (!isTouch && ev.target.closest('input,select,textarea')))) return;
      ev.stopPropagation(); const sx = ev.clientX, sy = ev.clientY, el = ev.currentTarget; let started = false, maxD = 0;
      const mv = e => {
        if (!started) { const dx = e.clientX - sx, dy = e.clientY - sy; maxD = Math.max(maxD, Math.hypot(dx, dy)); if (Math.hypot(dx, dy) > (isTouch ? 4 : 7) && !(kind === 'new' && isTouch && !(Math.abs(dx) > 10 && Math.abs(dy) < Math.abs(dx) * .7))) { started = true; try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch (er) { } begin(e); } return; }
        e.preventDefault(); moveDrag(e);
      };
      const up = e => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (started) endDrag(e, e.type === 'pointercancel'); else if (e.type === 'pointercancel' || maxD > 10) return; else if (kind === 'new') tapNew(info.item); else selectNode(kind === 'expr' ? info.ref.o[info.ref.k] : info.node); };
      addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      function begin(e) {
        const r = el.getBoundingClientRect(); let offX = sx - r.left, offY = sy - r.top, nodes, origin = null, type;
        if (kind === 'hat') { const i = items.indexOf(info.node); drag = { type: 'hat', i, sx, sy, p0: { ...pos[i] }, st: stage.children[[...stage.children].findIndex(c => c._i === i)] }; root.classList.add('dragx'); return; }
        if (kind === 'stmt') { const l = info.list, i = l.indexOf(info.node); let cnt = l.length - i; const own = items.find(x => x.k === 'fn' && x.ret && x.body === l); if (own && l.length && l[l.length - 1].k === 'return' && i < l.length - 1) cnt--; nodes = l.splice(i, cnt); origin = { list: l, idx: i }; type = 'stmt'; }
        else if (kind === 'expr') { nodes = [info.ref.o[info.ref.k]]; info.ref.o[info.ref.k] = EMPTY(); origin = { ref: info.ref }; type = 'expr'; }
        else { const n = info.item.mk(); if (!n) return; nodes = [n]; type = info.item.hat ? 'newhat' : (info.item.expr ? 'expr' : 'stmt'); offX = 16; offY = 16; AST.tag(n); }
        const g = mk('div', { class: 'dg' }); g.style.cssText += ';transform-origin:0 0;transform:scale(' + view.k + ')';
        if (type === 'expr') { const n = nodes[0]; g.append(isLit(n) ? expr(n, { o: { x: n }, k: 'x' }) : expr(n, { o: { x: n }, k: 'x' })); }
        else nodes.forEach(n => g.append(stmtEl(n, [], type === 'newhat')));
        root.append(g); selectNode(null);
        drag = { type, nodes, origin, g, offX, offY, hot: null, kind }; root.classList.add('dragx'); if (kind !== 'new') render(); else if (!pinned) setPal(false);
        computeTargets(); moveDrag(e);
      }
    }
    const isLit = n => ['num', 'str', 'bool'].includes(n.k);
    function computeTargets() {
      const rc = el => { const r = el.getBoundingClientRect(); return { el, l: r.left, t: r.top, w: r.width, h: r.height }; };
      drag.ins = drag.type === 'stmt' ? [...stage.querySelectorAll('.ins')].map(rc) : [];
      drag.slots = [];
      if (drag.type === 'expr') stage.querySelectorAll('.slot').forEach(sl => { const ok = compat(drag.nodes[0], sl._exp); if (sl.classList.contains('empty')) { sl.classList.toggle('ok', ok); sl.classList.toggle('no', !ok); } if (ok) drag.slots.push(rc(sl)); });
    }
    const overBin = e => { const r = bin.getBoundingClientRect(); return e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8; };
    const binHot = e => bin.classList.toggle('hot', overBin(e));
    function moveDrag(e) {
      if (!drag) return;
      binHot(e); if (drag.type === 'hat') { const dx = (e.clientX - drag.sx) / view.k, dy = (e.clientY - drag.sy) / view.k; pos[drag.i] = { x: Math.round(drag.p0.x + dx), y: Math.round(drag.p0.y + dy) }; const st = [...stage.querySelectorAll(':scope>.stack:not(.lse)')][drag.i]; st.style.left = pos[drag.i].x + 'px'; st.style.top = pos[drag.i].y + 'px'; placeTb(); return; }
      drag.g.style.left = (e.clientX - drag.offX) + 'px'; drag.g.style.top = (e.clientY - drag.offY) + 'px';
      if (drag.hot) drag.hot.el.classList.remove('hot'); drag.hot = null;
      const gx = e.clientX - drag.offX, gy = e.clientY - drag.offY; let best = null, bd = 1e9;
      if (drag.type === 'stmt') drag.ins.forEach(c => { const d = Math.hypot(gx - c.l, gy - (c.t + c.h / 2)); if (d < bd && d < 90) { bd = d; best = c; } });
      else if (drag.type === 'expr') {
        drag.slots.forEach(c => { if (e.clientX >= c.l && e.clientX <= c.l + c.w && e.clientY >= c.t && e.clientY <= c.t + c.h) { const a = c.w * c.h; if (a < bd) { bd = a; best = c; } } });
        if (!best) { bd = 1e9; drag.slots.forEach(c => { const d = Math.hypot(e.clientX - (c.l + c.w / 2), e.clientY - (c.t + c.h / 2)); if (d < bd && d < 28) { bd = d; best = c; } }); }
      }
      if (best) { drag.hot = best; best.el.classList.add('hot'); }
      const pr = pal.getBoundingClientRect(); drag.g.style.opacity = !pal.classList.contains('mini') && e.clientX < pr.right ? .35 : .92;
    }
    function endDrag(e, cancel) {
      const d = drag; drag = null; if (!d) return; const onBin = !cancel && overBin(e); root.classList.remove('dragx'); bin.classList.remove('hot');
      if (d.type === 'hat') { if (onBin) { const h = items[d.i]; items.splice(d.i, 1); pos.splice(d.i, 1); trashAdd({ t: 'hat', hat: h, p: d.p0 }); commit(true); } else commit(false); return; }
      d.g.remove(); if (d.hot) d.hot.el.classList.remove('hot'); root.classList.remove('dragx'); stage.querySelectorAll('.slot.ok,.slot.no').forEach(x => x.classList.remove('ok', 'no'));
      const pr = pal.getBoundingClientRect(), del = onBin || (!cancel && !pal.classList.contains('mini') && e.clientX < pr.right); let placed = false;
      if (del && d.kind !== 'new') trashAdd(d.type === 'expr' ? { t: 'expr', expr: d.nodes[0] } : { t: 'stmts', nodes: d.nodes });
      if (!cancel && !del) {
        const p = toStage(e.clientX - d.offX, e.clientY - d.offY), P2 = { x: Math.round(p.x), y: Math.round(p.y) };
        if (d.type === 'stmt' && d.hot) { const l = d.hot.el._list; l.splice(d.hot.el._idx, 0, ...d.nodes); placed = true; }
        else if (d.type === 'expr' && d.hot) { const r = d.hot.el._ref; const old = r.o[r.k]; if (old && !isEmpty(old) && !['num', 'str', 'bool', 'null'].includes(old.k)) loose.push({ x: P2.x + 30, y: P2.y + 40, expr: old }); r.o[r.k] = d.nodes[0]; placed = true; }
        else if (d.type === 'newhat') { items.push(d.nodes[0]); pos.push(P2); placed = true; }
        else if (d.type === 'stmt') { loose.push({ x: P2.x, y: P2.y, list: d.nodes }); placed = true; }
        else if (d.type === 'expr') { loose.push({ x: P2.x, y: P2.y, expr: d.nodes[0] }); placed = true; }
      }
      if (!placed && !del && d.origin) { if (d.origin.list) d.origin.list.splice(d.origin.idx, 0, ...d.nodes); else d.origin.ref.o[d.origin.ref.k] = d.nodes[0]; }
      AST.tag(d.nodes); pendingSlot = null; commit(true);
    }
    const center = () => { const r = cv.getBoundingClientRect(), c = toStage(r.left + cv.clientWidth * .55, r.top + cv.clientHeight * .3), k = (loose.length % 8) * 26; return { x: Math.round(c.x + k), y: Math.round(c.y + k) }; };
    function tapNew(item) {
      if (item.dead) return; const n = item.mk(); if (!n) return; AST.tag(n);
      if (item.hat) { const c = toStage(cv.getBoundingClientRect().left + cv.clientWidth * .55, cv.getBoundingClientRect().top + cv.clientHeight * .3); items.push(n); pos.push({ x: Math.round(c.x), y: Math.round(c.y) }); if (!pinned) setPal(false); commit(true); return; }
      if (item.expr) {
        if (pendingSlot) { pendingSlot.o[pendingSlot.k] = n; pendingSlot = null; filterOn = false; if (!pinned) setPal(false); commit(true); return; }
        const el = sel && [...stage.querySelectorAll('.sb')].find(x => x._node === sel); const s0 = el && [...el.firstChild.querySelectorAll('.slot.empty')].find(x => compat(n, x._exp));
        if (s0) { s0._ref.o[s0._ref.k] = n; commit(true); return; }
        const c = center(); loose.push({ x: c.x, y: c.y, expr: n }); if (!pinned) setPal(false); commit(true); return;
      }
      let l, idx;
      if (sel && sel.k && findList(sel) && findList(sel) !== items) { l = findList(sel); idx = l.indexOf(sel) + 1; if (l.length && l[l.length - 1].k === 'return' && idx > l.length - 1 && l === (items.find(x => x.body === l) || {}).body && items.find(x => x.body === l).ret) idx = l.length - 1; }
      else { const hat = (sel && items.includes(sel)) ? sel : null; if (!hat) { const c = center(); loose.push({ x: c.x, y: c.y, list: [n] }); sel = n; if (!pinned) setPal(false); commit(true); placeTb(); return; } l = hat.body; idx = l.length - (hat.k === 'fn' && hat.ret && l.length ? 1 : 0); if (l.length === 1 && l[0].k === 'pass') { l.length = 0; idx = 0; } }
      l.splice(idx, 0, n); sel = n; commit(true); placeTb();
    }

    const searchIn = mk('input', { placeholder: 'Busca bloques', type: 'text', spellcheck: 'false' });
    const rail = mk('div', { class: 'rail' }), palBody = mk('div', { class: 'body', style: 'touch-action:pan-y' });
    const pinB = mk('button', { class: 'pin', title: 'Fijar panel', onclick: () => { pinned = !pinned; pinB.classList.toggle('on', pinned); } }, '📌');
    const pal = mk('div', { class: 'pal' }, mk('div', { class: 'top' }, mk('button', { class: 'sr', onclick: () => { setPal(true); searchIn.focus(); } }, '🔍'), searchIn, pinB), mk('div', { class: 'mid' }, rail, palBody));
    pal.addEventListener('pointerdown', ev => { if (pal.classList.contains('mini') && ev.target.closest('.rail')) { } });
    let cat = null, openG = {}, palItem = null;
    function setPal(open) { pal.classList.toggle('mini', !open); if (open) renderPal(); }
    function renderPal() {
      cat = catalog({ fns: () => fnList().map(f => ({ name: f.name, params: f.params, ret: f.ret })) });
      rail.textContent = ''; cat.forEach(c => rail.append(mk('button', { class: c.id === palCat && !filterOn ? 'on' : '', onclick: () => { palCat = c.id; filterOn = false; searchIn.value = ''; if (pal.classList.contains('mini')) pal.classList.remove('mini'); renderPal(); } }, mk('i', { style: 'background:' + c.col }, c.ic), mk('span', {}, c.name))));
      palBody.textContent = ''; const q = searchIn.value.trim().toLowerCase();
      const item = palItem = it => {
        const pv = mk('div', { class: 'pv' }); try { const n = it.mk(); if (n) { AST.tag(n); if (it.expr) pv.append(isLit(n) ? expr(n, { o: { x: n }, k: 'x' }) : expr(n, { o: { x: n }, k: 'x' })); else pv.append(stmtEl(n, [], !!it.hat)); } else pv.append(mk('span', { class: 'lb' }, it.label)); } catch (e) { pv.append(it.label); }
        const row = mk('div', { class: 'pi' }, mk('button', { class: 'q', onclick: ev => { ev.stopPropagation(); toast(it.label + (it.desc ? ' — ' + it.desc : '')); } }, '?'), pv);
        row.addEventListener('pointerdown', ev => blockDown(ev, 'new', { item: it })); return row;
      };
      if (filterOn && pendingSlot) { renderFiltered(); return; }
      if (q) {
        const hits = []; cat.forEach(c => c.groups.forEach(g => g.items.forEach(it => { if (!it.dead && (it.label.toLowerCase().includes(q) || (it.key || '').toLowerCase().includes(q) || (it.desc || '').toLowerCase().includes(q))) hits.push(it); })));
        palBody.append(mk('h3', {}, 'Resultados (' + hits.length + ')'), ...hits.slice(0, 80).map(item)); return;
      }
      const c = cat.find(x => x.id === palCat) || cat[0]; if (c.id === 'var') { varPanel(); return; } if (c.id === 'func') { fnPanel(); return; } palBody.append(mk('h3', {}, c.name));
      c.groups.forEach((g, gi) => {
        const key = c.id + gi, op = key in openG ? openG[key] : gi === 0; const box = mk('div', {});
        const h = mk('div', { class: 'grp', onclick: () => { openG[key] = !op; renderPal(); } }, mk('span', {}, op ? '⌄' : '›'), mk('span', {}, g.name + ' (' + g.items.length + ')')); palBody.append(h, box);
        if (op) g.items.slice(0, 150).forEach(it => box.append(item(it))); if (op && g.items.length > 150) box.append(mk('div', { class: 'lb' }, 'Usa el buscador para ver el resto…'));
      });
    }
    searchIn.addEventListener('input', () => { if (pal.classList.contains('mini')) pal.classList.remove('mini'); renderPal(); });
    searchIn.addEventListener('keydown', e => e.stopPropagation());

    const GI = { Global: '🌐', Equipo: '👥', Jugador: '🏃', 'Script HUD': '▣', HUD: '▣', 'Punto de Inicio': '⚑' };
    const gOpen = new Set();
    const GORD = ['Global', 'Equipo', 'Jugador', 'Script HUD', 'HUD', 'Componentes', 'Otros', 'Script de cliente', 'Objetos'];
    const gRank = n => { const i = GORD.indexOf(n); return i < 0 ? GORD.length : i; };
    const gSave = () => { try { localStorage.setItem('cte_gopen', JSON.stringify([...gOpen])); } catch (e) { } };
    try { const st = JSON.parse(localStorage.getItem('cte_gopen') || 'null'); if (Array.isArray(st)) st.forEach(x => gOpen.add(x)); else if (scripts[si]) gOpen.add(scripts[si].group); } catch (e) { if (scripts[si]) gOpen.add(scripts[si].group); }
    const grpOf = () => { const g = []; scripts.forEach((s, i) => { let x = g.find(y => y.name === s.group); if (!x) g.push(x = { name: s.group, ix: [], get open() { return gOpen.has(this.name); }, set open(v) { v ? gOpen.add(this.name) : gOpen.delete(this.name); gSave(); } }); x.ix.push(i); }); return g.map((x, i) => [x, i]).sort((a, b) => gRank(a[0].name) - gRank(b[0].name) || a[1] - b[1]).map(x => x[0]); };
    const dd1 = mk('div', { class: 'dd', style: 'display:none' }), dd2 = mk('div', { class: 'dd', style: 'display:none' });
    const s1 = mk('div', { class: 'sel1', style: 'position:relative' }), s2 = mk('div', { class: 'sel1', style: 'position:relative' });
    const lab1 = mk('span', {}), lab2 = mk('span', {});
    function updTop() { lab1.textContent = (GI[scripts[si].group] || '📄') + '  ' + scripts[si].group + (scripts[si].label && scripts[si].label !== scripts[si].group ? ' · ' + scripts[si].label : ''); lab2.textContent = clientMode ? 'Script de cliente' : 'Script de bloque'; }
    s1.append(lab1, mk('span', {}, '⇄'), dd1); s2.append(lab2, mk('span', {}, '⇄'), dd2);
    s1.addEventListener('click', e => { if (e.target.closest('.dd')) return; dd2.style.display = 'none'; s2.classList.remove('on'); const o = dd1.style.display === 'none'; dd1.style.display = o ? 'block' : 'none'; s1.classList.toggle('on', o); if (o) fillDd1(); });
    s2.addEventListener('click', e => {
      if (e.target.closest('.dd')) return; dd1.style.display = 'none'; s1.classList.remove('on'); const o = dd2.style.display === 'none'; dd2.style.display = o ? 'block' : 'none'; s2.classList.toggle('on', o);
      if (o) { dd2.textContent = ''; [['Script de bloque', false], ['Script de cliente', true]].forEach(([t, v]) => { dd2.append(mk('div', { class: 'it' + (clientMode === v ? ' on' : ''), onclick: ev => {
        ev.stopPropagation();
        if (v && !scripts[si].client) { // si no existe el script de cliente, se crea
          if (!scripts[si].mkClient) { toast('Este tipo de script no admite versión de cliente'); return; }
          let c = null; try { c = scripts[si].mkClient(); } catch (err) { c = null; } if (!c) { toast('No se pudo crear el script de cliente'); return; }
          scripts[si].client = c; toast('Script de cliente creado');
        }
        flush(); clientMode = v; dd2.style.display = 'none'; s2.classList.remove('on'); updTop(); load();
      } }, t)); }); }
    });
    function fillDd1() {
      dd1.textContent = ''; grpOf().forEach(g => {
        const on = g.ix.includes(si); dd1.append(mk('div', { class: 'it' + (on ? ' on' : ''), onclick: ev => { ev.stopPropagation(); if (g.ix.length === 1) pickScript(g.ix[0]); else { g.open = !g.open; fillDd1(); } } }, mk('span', {}, GI[g.name] || '📄'), mk('span', {}, g.name), g.ix.length > 1 ? mk('span', { class: 'n' }, g.ix.length + ' ' + (g.open ? '⌃' : '⌄')) : null));
        if (g.ix.length > 1 && g.open) g.ix.forEach(i => dd1.append(mk('div', { class: 'it' + (i === si ? ' on' : ''), style: 'margin-left:2em', onclick: ev => { ev.stopPropagation(); pickScript(i); } }, scripts[i].label || ('#' + (i + 1)))));
      });
    }
    function pickScript(i) { flush(); si = i; if (!scripts[si].client) clientMode = false; dd1.style.display = 'none'; s1.classList.remove('on'); updTop(); load(); }
    const swB = opts.switchTo ? mk('button', { class: 'swb', onclick: () => { const f = opts.switchTo.fn; const rm = close(true, true); f(); rm(); } }, opts.switchTo.label) : null;
    const topr = mk('div', { class: 'topr' }, swB, s1, s2), xb = mk('button', { class: 'xb', onclick: () => close() }, '✕');
    const undoB = mk('button', { onclick: doUndo }, mk('b', {}, '↶')), redoB = mk('button', { onclick: doRedo }, mk('b', {}, '↷'));
    function updUndo() { undoB.disabled = !undo.length; redoB.disabled = !redo.length; undoB.style.opacity = undo.length ? 1 : .3; redoB.style.opacity = redo.length ? 1 : .3; }
    const logB = mk('button', { onclick: showLog }, mk('b', { style: 'font-size:1.6em' }, '📋'), mk('span', { style: 'font-size:.8em' }, 'Registro de salida'));
    function logBtnBadge() { const n = errs.filter(e => e.level === 'error').length; logB.style.color = n ? '#ff8a8a' : ''; logB.lastChild.textContent = 'Registro de salida' + (errs.length ? ' (' + errs.length + ')' : ''); }
    function openSim() { if (!G.CTSSim) { toast('El simulador no cargó'); return; } G.CTSSim.open({ host: root, code: curText, hudText: opts.hudText ? opts.hudText() : '', title: scripts[si].label || scripts[si].name || '' }); }
    function openTool(n, t) { if (!G.CTE_RAPIDAS) { toast('No se pudo abrir la herramienta'); return; } G.CTE_RAPIDAS.open(n, t, root); }
    function openTrad() {
      if (!G.CTE_RAPIDAS) { toast('No se pudo abrir la herramienta'); return; }
      const cli = clientMode && !!scripts[si].client, v = G.CTE_RAPIDAS.openUrl('tools/traductor/index.html', 'Traductor de HUD', root);
      const on = e => {
        if (e.origin !== location.origin || !e.data || e.data.cte !== 'trad') return;
        if (e.data.type === 'ready') v.frame.contentWindow.postMessage({ cte: 'trad', type: 'init', code: curText, hudText: opts.hudText ? opts.hudText() : '', mode: cli ? 'client' : 'server' }, location.origin);
        else if (e.data.type === 'apply') { removeEventListener('message', on); tgt().set(e.data.code); v.close(); load(); toast('Traducción aplicada al script'); }
        else if (e.data.type === 'close') { removeEventListener('message', on); v.close(); }
      };
      addEventListener('message', on);
    }
    const isHudScript = () => scripts[si].group === 'Script HUD';
    const toolsB = mk('button', { onclick: ev => popMenu(ev.currentTarget, 'Herramientas', [['▶ Simular', openSim]].concat(isHudScript() ? [['🌐 Traducir', openTrad]] : [], [['Conversor de color', () => openTool('color', 'Conversor de color')], ['Glosario de bloques', () => openTool('glosario', 'Glosario de bloques')]])) }, mk('b', { style: 'font-size:1.6em' }, '🧰'), mk('span', {}, 'Herramientas'));
    const rr = mk('div', { class: 'rr' }, undoB, mk('hr'), redoB, mk('hr'),
      mk('button', { onclick: ev => popMenu(ev.currentTarget, 'Plantilla', [['📂 Plantillas guardadas…', () => savedTpl()], ['Al iniciar (awake)', () => addHat({ k: 'on', event: 'awake', args: [], body: [] })], ['Cada fotograma (update)', () => addHat({ k: 'on', event: 'update', args: [], body: [] })], ['Al pulsar botón', () => addHat({ k: 'on', event: 'press', args: [STR(''), { k: 'var', name: 'jugador' }], body: [] })], ['Función', () => addHat({ k: 'fn', name: 'mi_funcion', params: [], ret: null, body: [] })], ['Variable', () => varModal()]]) }, mk('b', { style: 'font-size:1.6em' }, '👤'), mk('span', {}, 'Plantilla')),
      toolsB, mk('button', { onclick: showHelp }, mk('b', { style: 'font-size:1.6em' }, '❓'), mk('span', {}, 'Tutorial')), logB, trashB,
      mk('button', { onclick: ev => popMenu(ev.currentTarget, 'Más', [['Ver / editar código', showCode], ['Copiar código', copyCode], ['Ordenar bloques', () => { autoLayout(true); render(); }], ['Ajustar vista', fitView], ['Pantalla completa', () => { try { root.requestFullscreen && root.requestFullscreen(); } catch (e) { } }]]) }, mk('b', { style: 'font-size:1.6em' }, '▦'), mk('span', {}, 'Más')));
    const dbg = mk('button', { class: 'dbg', onclick: () => { runCheck(); setTimeout(() => { if (errs.length) showLog(); else toast('✓ Sin errores ni avisos'); }, 30); } }, mk('b', {}, '🎮'), mk('span', {}, 'Depurar'));
    const zm = mk('div', { class: 'zm' }, mk('button', { onclick: () => zoomBy(1.2) }, '+'), mk('button', { onclick: () => zoomBy(1 / 1.2) }, '−'), mk('button', { onclick: fitView }, '⤢'));
    function addHat(n) { AST.tag(n); const c = toStage(cv.getBoundingClientRect().left + cv.clientWidth * .55, cv.getBoundingClientRect().top + cv.clientHeight * .3); items.push(n); pos.push({ x: Math.round(c.x), y: Math.round(c.y) }); commit(true); }

    function updTrashBtn() { trashB.lastChild.textContent = 'Papelera' + (trash.length ? ' (' + trash.length + ')' : ''); }
    function trashAdd(e) { if (e.t === 'stmts' && !e.nodes.length) return; trash.push(e); updTrashBtn(); }
    function restoreOne(e) {
      const c = center();
      if (e.t === 'hat') { AST.tag(e.hat); items.push(e.hat); pos.push(e.p ? { x: e.p.x, y: e.p.y } : { x: c.x, y: c.y }); }
      else if (e.t === 'expr') { AST.tag(e.expr); loose.push({ x: c.x, y: c.y, expr: e.expr }); }
      else { AST.tag(e.nodes); loose.push({ x: c.x, y: c.y, list: e.nodes }); }
    }
    function restoreAll() { const n = trash.length; trash.splice(0).forEach(restoreOne); updTrashBtn(); commit(true); if (n) toast('Restaurados ' + n); }
    function clearAll() {
      if (!items.length && !loose.length) { toast('No hay bloques'); return; }
      const n = items.length + loose.length;
      items.forEach((h, i) => trashAdd({ t: 'hat', hat: h, p: pos[i] })); loose.forEach(l => trashAdd(l.expr ? { t: 'expr', expr: l.expr } : { t: 'stmts', nodes: l.list }));
      items = []; loose = []; pos = []; sel = null; commit(true); toast('Se enviaron ' + n + ' bloques a la papelera');
    }
    function showTrash() {
      const body = mk('div', { class: 'tr' });
      const m = modal('Papelera (' + trash.length + ')', body);
      const draw = () => {
        body.textContent = ''; m.querySelector('h4 span').textContent = 'Papelera (' + trash.length + ')';
        body.append(mk('div', { class: 'top2' }, mk('button', { onclick: () => { restoreAll(); draw(); } }, 'Restaurar todos'), mk('button', { onclick: () => { trash.length = 0; updTrashBtn(); draw(); } }, 'Vaciar papelera')));
        if (!trash.length) { body.append(mk('div', { class: 'lb', style: 'padding:1em 0' }, 'La papelera está vacía. Lo que borres o arrastres aquí se guarda hasta que cierres el editor.')); return; }
        trash.forEach((e, i) => {
          const pv = mk('div', { class: 'pv' });
          try { if (e.t === 'expr') pv.append(expr(e.expr, { o: { x: e.expr }, k: 'x' })); else if (e.t === 'hat') pv.append(stmtEl(e.hat, [], true)); else e.nodes.forEach(n => pv.append(stmtEl(n, [], false))); } catch (er) { pv.append(mk('span', { class: 'lb' }, '(bloque)')); }
          body.append(mk('div', { class: 'row' }, pv, mk('button', { onclick: () => { const x = trash.splice(i, 1)[0]; restoreOne(x); updTrashBtn(); commit(true); draw(); } }, 'Restaurar'), mk('button', { onclick: () => { trash.splice(i, 1); updTrashBtn(); draw(); } }, '✕')));
        });
      };
      draw();
    }
    function pickProp(call, mode) { // mode 1 = entidad (clase), 2 = propiedad
      const PR = CTS.PROPS || []; const classes = [...new Set(PR.map(p => p.c))];
      let cur = call.args[1] && call.args[1].k === 'str' ? call.args[1].v : '';
      const body = mk('div', { class: 'pk' }); const q = mk('input', { class: 'q', placeholder: 'Buscar entidad o propiedad (ej. apodo, color, sprite)…', spellcheck: 'false' }); const lst = mk('div', { class: 'lst' });
      const m = modal('Entidades y propiedades', body); body.append(q, lst);
      let level = mode === 2 && cur && classes.includes(cur) ? 'props' : 'classes';
      const setC = c => { call.args[1] = STR(c); AST.tag(call.args[1]); };
      const draw = () => {
        lst.textContent = ''; const t = q.value.trim().toLowerCase();
        const row = (main, sub, f, on) => lst.append(mk('div', { class: 'it' + (on ? ' on' : ''), onclick: f }, mk('span', {}, main), mk('small', {}, sub)));
        if (t) { // búsqueda global clase › propiedad
          const hits = PR.filter(p => (esn(p.c) + ' ' + esn(p.p) + ' ' + p.c + ' ' + p.p).toLowerCase().includes(t)).slice(0, 120);
          hits.forEach(p => row(esn(p.c) + ' › ' + esn(String(p.p).split('.').pop()), p.p, () => { setC(p.c); call.args[2] = STR(p.p); AST.tag(call.args[2]); m.remove(); redraw(); }));
          if (!hits.length) lst.append(mk('div', { class: 'lb', style: 'padding:.6em' }, 'Sin resultados'));
          return;
        }
        if (level === 'props') {
          lst.append(mk('div', { class: 'crumb' }, mk('button', { class: 'pm dk', onclick: () => { level = 'classes'; draw(); } }, '‹ Entidades'), mk('b', {}, esn(cur) + '  (' + cur + ')')));
          PR.filter(p => p.c === cur).forEach(p => row(esn(String(p.p).split('.').pop()), p.p, () => { setC(cur); call.args[2] = STR(p.p); AST.tag(call.args[2]); m.remove(); redraw(); }, call.args[2] && call.args[2].v === p.p));
        } else classes.forEach(c => row(esn(c), c + ' · ' + PR.filter(p => p.c === c).length + ' propiedades', () => { cur = c; setC(c); if (mode === 1) { m.remove(); redraw(); } else { level = 'props'; draw(); } }, c === cur));
      };
      q.addEventListener('input', draw); q.addEventListener('keydown', e => e.stopPropagation()); draw(); setTimeout(() => { try { q.focus(); } catch (e) { } }, 50);
    }

    function modal(title, body, btns) { const m = mk('div', { class: 'modal', onclick: e => { if (e.target === m) m.remove(); } }, mk('div', { class: 'box' }, mk('h4', {}, mk('span', {}, title), mk('button', { style: 'background:none;border:0;font-size:1.2em', onclick: () => m.remove() }, '✕')), mk('div', { class: 'bd' }, body), btns ? mk('div', { class: 'row2' }, btns) : null)); root.append(m); return m; }
    function showLog() {
      runCheck(); const body = mk('div', { class: 'lg' }, errs.length ? errs.map(e => mk('div', { class: 'l ' + e.level, onclick: () => { m.remove(); goLine(e.line); } }, 'línea ' + e.line + ' — ' + e.msg)) : mk('div', {}, '✓ Sin errores ni avisos'));
      const m = modal('Registro de salida', body);
    }
    function goLine(line) {
      let f = null; allStmts(s => { if (s._pl === line) f = s; }); items.forEach(s => { if (s._pl === line) f = s; }); if (!f) return;
      selectNode(f); const el = [...stage.querySelectorAll('.sb')].find(x => x._node === f); if (el) { const r = el.getBoundingClientRect(), cr = cv.getBoundingClientRect(); view.x += cr.left + cr.width * .55 - r.left; view.y += cr.top + cr.height * .35 - r.top; applyView(); placeTb(); }
    }
    function showHelp() {
      modal('Cómo usar el editor de bloques', mk('div', {}, mk('p', {}, '• Arrastra un bloque desde la paleta (izquierda) al lienzo. Los eventos y funciones (cabeceras) se sueltan en un espacio libre; el resto, dentro de ellos.'), mk('p', {}, '• Los bloques se pueden soltar en cualquier parte del lienzo (se guardan como comentarios «#~» al final del código y no afectan al juego). Toca una ranura ＋ y el panel izquierdo muestra solo los bloques compatibles.'), mk('p', {}, '• Toca un bloque para seleccionarlo: aparecen duplicar, desactivar, mover y borrar. Arrastrar un bloque mueve también los que van debajo.'), mk('p', {}, '• Arrastra la paleta sobre el lienzo para soltar; suelta un bloque sobre la paleta para borrarlo.'), mk('p', {}, '• Todo se convierte al código del Taller (Más → Ver / editar código) y viceversa; los comentarios # se conservan.'), mk('p', {}, '• Dos dedos o rueda: zoom. Arrastra el fondo para mover el lienzo.')));
    }
    function showCode() {
      const ta = mk('textarea', { spellcheck: 'false' }); ta.value = parseErr ? tgt().get() : curText; const msg = mk('div', { style: 'color:#ff8a8a;margin-top:.4em' });
      const m = modal('Código del script', [ta, msg], [mk('button', { onclick: () => m.remove() }, 'Cancelar'), mk('button', { class: 'pri', onclick: () => { const r = AST.parse(ta.value); if (r.errors.length) { msg.textContent = 'Línea ' + r.errors[0].line + ': ' + r.errors[0].msg; return; } tgt().set(ta.value); m.remove(); load(); } }, 'Aplicar')]);
    }
    function copyCode() { const t = curText; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Código copiado'), () => { const a = mk('textarea'); a.value = t; root.append(a); a.select(); try { document.execCommand('copy'); toast('Código copiado'); } catch (e) { } a.remove(); }); }

    function zoomBy(f, cx, cy) { const r = cv.getBoundingClientRect(); cx = cx == null ? r.width / 2 : cx - r.left; cy = cy == null ? r.height / 2 : cy - r.top; const nk = clamp(view.k * f, .25, 2.5); view.x = cx - (cx - view.x) * (nk / view.k); view.y = cy - (cy - view.y) * (nk / view.k); view.k = nk; applyView(); placeTb(); }
    function fitView() { view.k = 1; view.x = pal.offsetWidth + 24; view.y = 24; applyView(); placeTb(); }
    const PAINT = '.bh,.cfoot,.cmid,.eb,.tb,.slot,.notes,input,select,button,textarea,.dg';
    function isPaint(t, e) {
      if (!t || !t.closest) return false; if (t.closest(PAINT)) return true;
      if (t.classList && t.classList.contains('cbody')) { const bw = parseFloat(getComputedStyle(t).borderLeftWidth) || 0; return e.clientX - t.getBoundingClientRect().left < bw; }
      return false;
    }
    const pointers = new Map(); let gest = null;
    cv.addEventListener('pointerdown', e => {
      if (isPaint(e.target, e)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; gest = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
      gest = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
      clearTimeout(lpT); if (e.pointerType !== 'mouse') { const px = e.clientX, py = e.clientY; lpT = setTimeout(() => { if (gest && gest.type === 'pan' && !gest.moved && pointers.size === 1) { gest.moved = true; canvasMenu(px, py); } }, 550); }
    });
    let lpT = 0;
    function canvasMenu(x, y) { popMenu({ getBoundingClientRect: () => ({ left: x, top: y, right: x, bottom: y, width: 0, height: 0 }) }, 'Lienzo', [['Borrar todo', clearAll], ['Ordenar bloques', () => { autoLayout(true); render(); }], ['Restaurar todos (papelera)', restoreAll], ['Abrir papelera', showTrash]]); }
    cv.addEventListener('contextmenu', e => { if (isPaint(e.target, e)) return; e.preventDefault(); canvasMenu(e.clientX, e.clientY); });
    addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return; pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!gest) return;
      if (gest.type === 'pinch' && pointers.size >= 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); zoomBy(d / gest.d, (a.x + b.x) / 2, (a.y + b.y) / 2); gest.d = d; return; }
      if (gest.type === 'pan') { const dx = e.clientX - gest.sx, dy = e.clientY - gest.sy; if (Math.abs(dx) + Math.abs(dy) > 6) { gest.moved = true; clearTimeout(lpT); } if (gest.moved) { view.x = gest.vx + dx; view.y = gest.vy + dy; applyView(); placeTb(); } }
    });
    const up = e => { if (!pointers.has(e.pointerId)) return; clearTimeout(lpT); pointers.delete(e.pointerId); if (gest && gest.type === 'pan' && !gest.moved) { selectNode(null); pendingSlot = null; if (!pinned) setPal(false); dd1.style.display = dd2.style.display = 'none'; s1.classList.remove('on'); s2.classList.remove('on'); } if (!pointers.size) gest = null; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX, e.clientY); }, { passive: false });

    const rotMsg = mk('div', { class: 'rot' }, 'Gira el teléfono a horizontal para usar el editor de bloques.');
    const chkOri = () => { root.classList.toggle('portrait', innerHeight > innerWidth * 1.05 && innerWidth < 800); root.classList.toggle('mob', innerHeight < 560 || (matchMedia && matchMedia('(pointer:coarse)').matches)); };
    const t0 = Date.now(); const onResize = () => { chkOri(); if (Date.now() - t0 > 900 && root.classList.contains('portrait')) close(); }; addEventListener('resize', onResize); chkOri();
    root.append(cv, hint, pal, topr, rr, dbg, zm, bin, xb, rotMsg);
    root.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
    const bodyOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
    document.body.append(root); try { root.requestFullscreen && root.requestFullscreen().catch(() => { }); } catch (e) { }
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
    function close(skip, keep) {
      flush(); clearTimeout(checkT); removeEventListener('resize', onResize); removeEventListener('keydown', kd, true); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (keep) { document.body.style.overflow = bodyOv; return () => root.remove(); }
      try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { } try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) { }
      document.body.style.overflow = bodyOv; root.remove(); if (!skip) opts.onClose && opts.onClose();
    }
    function kd(e) {
      if (!document.body.contains(root)) return; const inp = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
      if (e.key === 'Escape') { if (root.querySelector('.modal')) root.querySelector('.modal').remove(); else close(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inp) { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !inp) { e.preventDefault(); doRedo(); }
      else if (e.key === 'Delete' && sel && !inp) { e.preventDefault(); delSel(); }
    }
    addEventListener('keydown', kd, true);
    updTop(); renderPal(); pal.classList.add('mini'); fitView(); load();
    return { close, reload: load };
  }
  G.CTSBlocks = { open };
})(typeof window !== 'undefined' ? window : globalThis);
