(function () {
  var T = [['presupuesto', 'Presupuesto del mapa'], ['color', 'Conversor de color'], ['glosario', 'Glosario de bloques'], ['vectores', 'Calculadora de vectores']];
  function openUrl(url, title, host) {
    var old = document.getElementById('rap-ov'); if (old) old.remove();
    var ov = document.createElement('div'); ov.id = 'rap-ov';
    ov.innerHTML = '<div class="rap-box"><div class="rap-top"><b></b><button type="button" aria-label="Cerrar">✕</button></div><iframe title="" src="' + url + '"></iframe></div>';
    ov.querySelector('b').textContent = title; ov.querySelector('iframe').title = title;
    var close = function () { ov.remove(); document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('button').onclick = close; document.addEventListener('keydown', esc);
    (host || document.body).append(ov);
    return { frame: ov.querySelector('iframe'), close: close };
  }
  function open(name, title, host) { return openUrl('tools/rapidas/' + name + '.html', title, host); }
  var st = document.createElement('style');
  st.textContent = '#rap-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}.rap-box{width:60vw;height:60vh;min-width:min(95vw,340px);min-height:min(90vh,420px);background:var(--p1);border:1px solid var(--line);border-radius:12px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.6)}.rap-top{display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border-bottom:1px solid var(--line)}.rap-box iframe{flex:1;border:0;width:100%;background:transparent}@media(max-width:760px){.rap-box{width:96vw;height:86vh}}';
  document.head.append(st);
  function wire() {
    var host = document.getElementById('rap-list'); if (!host) return;
    T.forEach(function (t) { var a = document.createElement('a'); a.href = '#'; a.textContent = t[1]; a.addEventListener('click', function (e) { e.preventDefault(); var d = document.getElementById('rap-menu'); if (d) d.open = false; open(t[0], t[1]); }); host.append(a); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  window.CTE_RAPIDAS = { open: open, openUrl: openUrl };
})();
