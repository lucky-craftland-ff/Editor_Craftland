/**
 * Taller de Plantillas Craftland - Mejoras y nuevas funciones
 * Se carga después de app.js e i18n.js
 * No modifica el núcleo original, solo lo extiende.
 */
(function (G) {
  'use strict';

  const LS_KEY_LIB = 'cts_personal_library_v1';
  const LS_KEY_RECENT = 'cts_recent_v1';
  const LS_KEY_SNIPPETS = 'cts_custom_snippets_v1';
  const LS_KEY_SETTINGS = 'cts_settings_v1';

  // ---------- Utilidades ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function el(tag, attrs, ...children) {
    const e = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') e.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
        else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of children.flat()) {
      if (c == null) continue;
      e.append(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(c) : c);
    }
    return e;
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { console.warn('localStorage full?', e); }
  }

  function toast(msg, type = 'ok') {
    if (typeof G.toast === 'function') return G.toast(msg, type);
    // fallback simple
    const t = el('div', { class: 'toast ' + type }, msg);
    const box = $('#toasts') || document.body;
    box.append(t);
    setTimeout(() => t.classList.add('out'), 2800);
    setTimeout(() => t.remove(), 3400);
  }

  // ---------- Ajustes ----------
  const settings = loadJSON(LS_KEY_SETTINGS, {
    autoSave: true,
    confirmLeave: true,
    showLineCount: true,
    compactMenu: false
  });

  // ---------- Biblioteca personal de plantillas ----------
  function getLibrary() {
    return loadJSON(LS_KEY_LIB, { scripts: [], huds: [] });
  }
  function saveLibrary(lib) {
    saveJSON(LS_KEY_LIB, lib);
  }

  function addToLibrary(type, item) {
    const lib = getLibrary();
    const list = type === 'hud' ? lib.huds : lib.scripts;
    // evitar duplicados por nombre
    const idx = list.findIndex(x => x.name === item.name);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    // límite razonable
    if (list.length > 40) list.length = 40;
    saveLibrary(lib);
    toast('Guardado en tu biblioteca personal', 'ok');
    renderLibraryPanel();
  }

  function removeFromLibrary(type, name) {
    const lib = getLibrary();
    const list = type === 'hud' ? lib.huds : lib.scripts;
    const i = list.findIndex(x => x.name === name);
    if (i >= 0) {
      list.splice(i, 1);
      saveLibrary(lib);
      toast('Eliminado de la biblioteca', 'ok');
      renderLibraryPanel();
    }
  }

  // ---------- Recientes ----------
  function pushRecent(entry) {
    const list = loadJSON(LS_KEY_RECENT, []);
    const filtered = list.filter(x => !(x.type === entry.type && x.name === entry.name));
    filtered.unshift({ ...entry, ts: Date.now() });
    if (filtered.length > 15) filtered.length = 15;
    saveJSON(LS_KEY_RECENT, filtered);
  }

  // ---------- Snippets predefinidos ----------
  const BUILTIN_SNIPPETS = [
    {
      id: 'fn-return',
      name: 'Fn con retorno',
      cat: 'Script',
      code: `fn Nombre(x: Int) -> Int:\n    return x * 2`
    },
    {
      id: 'fn-void',
      name: 'Fn sin retorno',
      cat: 'Script',
      code: `fn Saludar(nombre: String):\n    PrintString("Hola " + nombre)\n    wait(250)`
    },
    {
      id: 'on-awake',
      name: 'Evento OnAwake',
      cat: 'Script',
      code: `on awake:\n    wait_frame()\n    PrintString("Listo")`
    },
    {
      id: 'on-press',
      name: 'Botón HUD (on press)',
      cat: 'HUD',
      code: `on press("Box/Boton", jugador):\n    PrintString("Pulsado")`
    },
    {
      id: 'hud-basic',
      name: 'HUD básico',
      cat: 'HUD',
      code: `hud name="Mi HUD" id=2 size=1048x590\ncontainer Box pos=0,0 size=100,100\n    image Fondo pos=0,0 size=340,550 color=#1E1E2E sprite=T_34_M_WS_ICON_SQUARE\n    label Titulo pos=0,240 size=300,40 text="Hola" font=26 align=center color=#FFFFFF\n    button Boton pos=0,0 size=200,60 color=#FFFFFF01\n        label Texto pos=0,0 size=200,60 text="Tócame" font=22 align=center color=#FFFFFF`
    },
    {
      id: 'points',
      name: 'Sistema de puntos simple',
      cat: 'Script',
      code: `graphvar Puntos: Int = 0\n\nfn SumarPuntos(cantidad: Int):\n    @Puntos = @Puntos + cantidad\n    PrintString("Puntos: " + ToString(@Puntos))`
    },
    {
      id: 'foreach-list',
      name: 'Recorrer lista',
      cat: 'Script',
      code: `fn ProcesarLista(lista: List):\n    foreach (item: any, i: Int) in lista:\n        PrintString(ToString(i) + ": " + ToString(item))`
    },
    {
      id: 'wait-loop',
      name: 'Bucle con espera',
      cat: 'Script',
      code: `fn Contar(n: Int):\n    var i: Int = 0\n    while i < n:\n        PrintString(ToString(i))\n        wait(500)\n        i += 1`
    }
  ];

  function getAllSnippets() {
    const custom = loadJSON(LS_KEY_SNIPPETS, []);
    return [...BUILTIN_SNIPPETS, ...custom];
  }

  // ---------- Panel de biblioteca + snippets ----------
  let libraryOpen = false;

  function renderLibraryPanel() {
    let panel = $('#cts-lib-panel');
    if (!panel) return;

    const lib = getLibrary();
    const recent = loadJSON(LS_KEY_RECENT, []);
    const snippets = getAllSnippets();

    panel.innerHTML = '';

    // Header
    panel.append(
      el('div', { class: 'bar', style: { marginBottom: '10px' } },
        el('b', {}, 'Biblioteca y herramientas'),
        el('button', { class: 'ghost small', onclick: () => { libraryOpen = false; panel.style.display = 'none'; } }, 'Cerrar')
      )
    );

    // Recientes
    if (recent.length) {
      panel.append(el('h4', { class: 'cathead' }, 'Recientes'));
      const list = el('div', { class: 'flist' });
      recent.slice(0, 8).forEach(r => {
        list.append(el('div', { class: 'row', style: { cursor: 'default' } },
          el('span', {}, (r.type === 'map' ? '🗺️ ' : r.type === 'hud' ? '🖼️ ' : '📜 ') + r.name),
          el('small', { class: 'muted' }, new Date(r.ts).toLocaleString())
        ));
      });
      panel.append(list);
    }

    // Snippets
    panel.append(el('h4', { class: 'cathead' }, 'Snippets rápidos'));
    const snBox = el('div', { class: 'bp', style: { marginBottom: '12px' } });
    snippets.forEach(s => {
      snBox.append(el('button', {
        class: 'chip',
        title: s.code.slice(0, 120) + (s.code.length > 120 ? '…' : ''),
        onclick: () => insertSnippet(s)
      }, s.name));
    });
    panel.append(snBox);

    // Biblioteca personal
    panel.append(el('h4', { class: 'cathead' }, 'Mi biblioteca'));
    if (!lib.scripts.length && !lib.huds.length) {
      panel.append(el('p', { class: 'muted' }, 'Aún no tienes plantillas guardadas. Usa el botón “Guardar en biblioteca” desde las pestañas de Script o HUD.'));
    } else {
      if (lib.scripts.length) {
        panel.append(el('div', { class: 'muted', style: { margin: '6px 0' } }, 'Scripts'));
        lib.scripts.forEach(item => {
          panel.append(el('div', { class: 'bl' },
            el('div', { class: 'bh' },
              el('b', {}, item.name),
              el('button', { class: 'small', onclick: () => loadFromLibrary('script', item) }, 'Cargar'),
              el('button', { class: 'small ghost del', onclick: () => { if (confirm('¿Eliminar «' + item.name + '»?')) removeFromLibrary('script', item.name); } }, '✕')
            ),
            item.desc ? el('div', { class: 'bd' }, item.desc) : null
          ));
        });
      }
      if (lib.huds.length) {
        panel.append(el('div', { class: 'muted', style: { margin: '6px 0' } }, 'HUDs'));
        lib.huds.forEach(item => {
          panel.append(el('div', { class: 'bl' },
            el('div', { class: 'bh' },
              el('b', {}, item.name),
              el('button', { class: 'small', onclick: () => loadFromLibrary('hud', item) }, 'Cargar'),
              el('button', { class: 'small ghost del', onclick: () => { if (confirm('¿Eliminar «' + item.name + '»?')) removeFromLibrary('hud', item.name); } }, '✕')
            )
          ));
        });
      }
    }

    // Export / Import biblioteca
    panel.append(el('div', { class: 'bar', style: { marginTop: '14px' } },
      el('button', { class: 'ghost small', onclick: exportLibrary }, 'Exportar biblioteca .json'),
      el('label', { class: 'btn ghost small', style: { margin: 0 } }, 'Importar biblioteca…',
        el('input', {
          type: 'file', accept: '.json', hidden: true, onchange: e => {
            const f = e.target.files[0];
            if (f) importLibrary(f);
            e.target.value = '';
          }
        })
      )
    ));
  }

  function insertSnippet(s) {
    // Intentar insertar en el textarea activo o en el editor principal de la pestaña actual
    const active = document.activeElement;
    if (active && active.tagName === 'TEXTAREA' && active.classList.contains('code')) {
      const start = active.selectionStart;
      const end = active.selectionEnd;
      const val = active.value;
      active.value = val.slice(0, start) + s.code + val.slice(end);
      active.selectionStart = active.selectionEnd = start + s.code.length;
      active.dispatchEvent(new Event('input', { bubbles: true }));
      toast('Snippet insertado', 'ok');
      return;
    }
    // Fallback: copiar al portapapeles
    navigator.clipboard.writeText(s.code).then(() => {
      toast('Snippet copiado al portapapeles. Pégalo en el editor (Ctrl+V)', 'ok');
    }).catch(() => {
      toast('No se pudo insertar automáticamente. Copia el código manualmente.', 'warn');
    });
  }

  function loadFromLibrary(type, item) {
    // Avisar y dejar que el usuario lo pegue / use
    // Como no tenemos API pública estable del núcleo, usamos el portapapeles + mensaje
    const text = type === 'hud' ? (item.interface || '') + '\n\n' + (item.script || '') : (item.code || '');
    navigator.clipboard.writeText(text).then(() => {
      toast('Contenido copiado. Ve a la pestaña correspondiente y pégalo (Ctrl+V).', 'ok');
      // Cambiar a la pestaña adecuada si es posible
      try {
        const St = G.CTSApp && G.CTSApp.S && G.CTSApp.S();
        if (St) {
          St.tab = type === 'hud' ? 'hud' : 'script';
          if (G.CTSRender) G.CTSRender();
        }
      } catch (e) {}
    }).catch(() => toast('No se pudo copiar. Revisa permisos del portapapeles.', 'err'));
  }

  function exportLibrary() {
    const lib = getLibrary();
    const blob = new Blob([JSON.stringify(lib, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'biblioteca-plantillas-craftland.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Biblioteca exportada', 'ok');
  }

  function importLibrary(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data.scripts && !data.huds) throw new Error('Formato no reconocido');
        const lib = getLibrary();
        lib.scripts = [...(data.scripts || []), ...lib.scripts].slice(0, 40);
        lib.huds = [...(data.huds || []), ...lib.huds].slice(0, 40);
        saveLibrary(lib);
        toast('Biblioteca importada', 'ok');
        renderLibraryPanel();
      } catch (e) {
        toast('Error al importar: ' + e.message, 'err');
      }
    };
    reader.readAsText(file);
  }

  // ---------- Atajos de teclado ----------
  const SHORTCUTS = [
    { keys: 'Ctrl + S', desc: 'Aplicar cambios al mapa (si hay mapa abierto)' },
    { keys: 'Ctrl + Shift + H', desc: 'Buscar y reemplazar en todo el mapa' },
    { keys: 'Ctrl + Shift + L', desc: 'Seleccionar todas las coincidencias (multi-cursor)' },
    { keys: 'Ctrl + D', desc: 'Añadir siguiente coincidencia' },
    { keys: 'Ctrl + Shift + B', desc: 'Abrir / cerrar biblioteca y snippets' },
    { keys: 'Ctrl + Shift + /', desc: 'Mostrar esta ayuda de atajos' },
    { keys: 'Esc', desc: 'Cerrar paneles / salir de multi-cursor' }
  ];

  function showShortcutsHelp() {
    const existing = $('#cts-shortcuts-modal');
    if (existing) { existing.remove(); return; }

    const modal = el('div', {
      class: 'modal',
      id: 'cts-shortcuts-modal',
      onclick: e => {
        if (
          window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
          e.target === modal
        ) {
          modal.remove();
        }
      }
    },
      el('div', { class: 'card', style: { maxWidth: '480px', margin: '8vh auto', padding: '16px' } },
        el('h3', {}, 'Atajos de teclado'),
        ...SHORTCUTS.map(s => el('div', { style: { display: 'flex', gap: '12px', padding: '3px 0' } },
          el('b', { style: { minWidth: '150px' } }, s.keys), el('span', {}, s.desc))),
        el('button', { onclick: () => modal.remove() }, 'Cerrar')));
    document.body.append(modal);
  }

  // ---------- Barra de estado y botones extra ----------
  function injectUI() {
    const header = $('header');
    if (!header) return;

    // Botón de biblioteca
    const hr = header.querySelector('.hr');
    if (hr && !$('#cts-lib-btn')) {
      const libBtn = el('button', {
        id: 'cts-lib-btn',
        class: 'ghost',
        title: 'Biblioteca personal y snippets (Ctrl+Shift+B)',
        onclick: toggleLibrary
      }, '📚 Biblioteca');
      hr.insertBefore(libBtn, hr.firstChild);

      const helpBtn = el('button', {
        class: 'ghost',
        title: 'Atajos de teclado (Ctrl+Shift+/)',
        onclick: showShortcutsHelp
      }, '⌨ Atajos');
      hr.insertBefore(helpBtn, libBtn.nextSibling);
    }

    // Panel lateral de biblioteca (oculto por defecto)
    if (!$('#cts-lib-panel')) {
      const panel = el('div', {
        id: 'cts-lib-panel',
        class: 'card',
        style: {
          display: 'none',
          position: 'fixed',
          top: '60px',
          right: '14px',
          width: 'min(380px, 94vw)',
          maxHeight: '80vh',
          overflow: 'auto',
          zIndex: 40,
          boxShadow: '0 12px 40px rgba(0,0,0,.45)'
        }
      });
      document.body.append(panel);
    }

    // Indicador de auto-guardado / estado
    if (!$('#cts-status')) {
      const status = el('div', {
        id: 'cts-status',
        style: {
          position: 'fixed',
          bottom: '14px',
          left: '14px',
          fontSize: '12px',
          color: 'var(--mut)',
          background: 'var(--p2)',
          border: '1px solid var(--line)',
          borderRadius: '6px',
          padding: '4px 10px',
          zIndex: 30,
          pointerEvents: 'none'
        }
      }, 'Listo');
      document.body.append(status);
    }
  }

  function toggleLibrary() {
    const panel = $('#cts-lib-panel');
    if (!panel) return;
    libraryOpen = !libraryOpen;
    panel.style.display = libraryOpen ? 'block' : 'none';
    if (libraryOpen) renderLibraryPanel();
  }

  function setStatus(text, isWarn) {
    const s = $('#cts-status');
    if (!s) return;
    s.textContent = text;
    s.style.borderColor = isWarn ? 'var(--warn)' : 'var(--line)';
    s.style.color = isWarn ? 'var(--warn)' : 'var(--mut)';
  }

  // ---------- Guardar en biblioteca desde las pestañas actuales ----------
  function tryAddSaveButtons() {
    // Observamos cambios en #main para inyectar botones cuando se renderiza Script o HUD
    const main = $('#main');
    if (!main) return;

    const observer = new MutationObserver(() => {
      // Botón en plantillas de Script
      const scriptCard = main.querySelector('[data-tab-content="script"], .view');
      // Como no hay data-tab-content, buscamos botones existentes de "Generar plantilla"
      $$('button').forEach(btn => {
        const t = btn.textContent || '';
        if ((t.includes('Generar plantilla') || t.includes('Generate template')) && !btn.dataset.ctsLib) {
          btn.dataset.ctsLib = '1';
          // Añadir botón hermano
          const saveBtn = el('button', {
            class: 'ghost',
            style: { marginLeft: '8px' },
            onclick: () => {
              // Intentar obtener el nombre y el código del editor visible
              const nameInput = main.querySelector('input[type="text"]');
              const name = (nameInput && nameInput.value) || 'Plantilla sin nombre';
              const ta = main.querySelector('textarea.code');
              const code = ta ? ta.value : '';
              if (!code.trim()) {
                toast('No hay código para guardar', 'warn');
                return;
              }
              addToLibrary('script', { name, code, desc: '', savedAt: Date.now() });
              pushRecent({ type: 'script', name });
            }
          }, '📚 Guardar en biblioteca');
          btn.parentNode.insertBefore(saveBtn, btn.nextSibling);
        }
      });
    });
    observer.observe(main, { childList: true, subtree: true });
  }

  // ---------- Atajos globales ----------
  document.addEventListener('keydown', e => {
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.shiftKey && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      toggleLibrary();
    }
    if (ctrl && e.shiftKey && (e.key === '/' || e.key === '?')) {
      e.preventDefault();
      showShortcutsHelp();
    }
    // Ctrl+S → intentar aplicar (si existe el botón)
    if (ctrl && !e.shiftKey && e.key.toLowerCase() === 's') {
      const applyBtn = $$('button').find(b => /Aplicar al mapa|Apply to map/i.test(b.textContent || ''));
      if (applyBtn) {
        e.preventDefault();
        applyBtn.click();
        setStatus('Cambios aplicados (Ctrl+S)', false);
      }
    }
  });

  // ---------- Confirmación al salir ----------
  window.addEventListener('beforeunload', e => {
    if (!settings.confirmLeave) return;
    // Heurística simple: si hay texto “con cambios” o “unsaved” visible
    const hasChanges = $$('.banner, .bar, button').some(el =>
      /cambios sin|unsaved|sin guardar|with unsaved/i.test(el.textContent || '')
    );
    if (hasChanges) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // ---------- Inicialización ----------
  function initEnhancements() {
    injectUI();
    tryAddSaveButtons();
    setStatus('Mejoras cargadas · Ctrl+Shift+B = Biblioteca', false);

    // Registrar en el objeto global por si se necesita
    G.CTSEnhancements = {
      addToLibrary,
      getLibrary,
      pushRecent,
      showShortcutsHelp,
      toggleLibrary,
      setStatus,
      settings
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(initEnhancements, 300));
  } else {
    setTimeout(initEnhancements, 300);
  }

})(typeof window !== 'undefined' ? window : globalThis);
