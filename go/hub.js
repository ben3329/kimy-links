// 게임 모음 첫 화면: 출처(?s=)를 게임 페이지로 넘긴다. tools/promo/build_links.py가 만든다.
(function () {
  var h = window.KIMY_HUB, gc = window.KIMY_GC;
  var q = new URLSearchParams(location.search);
  var s = (q.get('s') || q.get('utm_source') || q.get('ref') || h.source).toLowerCase()
    .replace(/[^a-z0-9-]/g, '').slice(0, 30) || h.source;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(navigator.userAgent);
  var lang = /^ko/i.test(navigator.language || '') ? 'ko' : 'en', t = h.t[lang];
  document.documentElement.lang = lang;
  document.getElementById('sub').textContent = t.sub;
  document.getElementById('privacy').textContent = t.privacy;
  var list = document.getElementById('list');
  [].slice.call(list.querySelectorAll('a.game')).forEach(function (a) {
    var g = h.games[a.dataset.id], soon = ios && !g.ios;
    a.href = a.dataset.id + '/?s=' + s;
    a.querySelector('b').textContent = g.name[lang];
    a.querySelector('small').textContent = g.sub[lang];
    a.querySelector('em').textContent = soon ? t.soon : t.get;
    if (soon) { a.className += ' soon'; list.appendChild(a); }
  });
  if (gc && window.goatcounter && window.goatcounter.count) {
    window.goatcounter.count({ path: '/', referrer: s, title: 'hub' + (ios ? ' ios' : android ? ' android' : ' other') });
  }
})();
