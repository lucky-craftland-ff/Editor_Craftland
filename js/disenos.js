(function () {
  var D = [['predeterminado', 'Predeterminado'], ['papel', 'Papel'], ['neon', 'Neón'], ['cyberpunk', 'Cyberpunk'], ['oceano', 'Océano'], ['bosque', 'Bosque'], ['atardecer', 'Atardecer']];
  var R = document.documentElement;
  var K = /items\.html$/.test(location.pathname) ? 'items' : 'taller';
  var get = function (k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  var put = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };
  function apply() {
    var d = get('cte_design_' + K, 'predeterminado'), m = get('cte_design_mode_' + K, 'claro');
    if (!D.some(function (x) { return x[0] === d; })) d = 'predeterminado';
    R.setAttribute('data-design', d); R.setAttribute('data-mode', m === 'oscuro' ? 'oscuro' : 'claro');
  }
  apply();
  function build(host) {
    var s = document.createElement('select'); s.title = 'Diseño de la página';
    D.forEach(function (x) { var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; s.append(o); });
    var m = document.createElement('select'); m.title = 'Modo del diseño Papel';
    [['claro', 'Modo claro'], ['oscuro', 'Modo oscuro']].forEach(function (x) { var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; m.append(o); });
    var sync = function () { s.value = R.getAttribute('data-design'); m.value = R.getAttribute('data-mode'); m.style.display = s.value === 'papel' ? '' : 'none'; };
    s.addEventListener('change', function () { put('cte_design_' + K, s.value); apply(); document.querySelectorAll('.dsg-ui').forEach(function (h) { h._sync && h._sync(); }); });
    m.addEventListener('change', function () { put('cte_design_mode_' + K, m.value); apply(); });
    host.classList.add('dsg-ui'); host.append(s, m); host._sync = sync; sync();
  }
  function wire() { document.querySelectorAll('[data-design-ui]').forEach(function (h) { if (!h._sync) build(h); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  window.CTE_DISENOS = { wire: wire, lista: D };
})();
