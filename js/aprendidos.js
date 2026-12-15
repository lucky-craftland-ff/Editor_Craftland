(function () {
  var base = document.currentScript ? new URL('../data/bloques-aprendidos.json', document.currentScript.src).href : 'data/bloques-aprendidos.json';
  CTS.REPO_LEARNED = {};
  CTS.ready = fetch(base + '?v=' + Date.now(), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (o) {
    if (!o || typeof o !== 'object') return;
    CTS.REPO_LEARNED = o;
    Object.keys(o).forEach(function (n) { if (!CTS.BLOCKS[n]) { var d = Object.assign({ cat: 'Aprendidos' }, o[n]); delete d.src; CTS.BLOCKS[n] = d; } });
  });
})();
