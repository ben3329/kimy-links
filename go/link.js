// 공용 링크: 기기에 맞는 스토어로 보내고 출처(?s=)를 스토어 표시로 넘긴다. tools/promo/build_links.py가 만든다.
(function () {
  var g = window.KIMY_GAME, gc = window.KIMY_GC, pt = window.KIMY_PT;
  var q = new URLSearchParams(location.search);
  var s = (q.get('s') || q.get('utm_source') || q.get('ref') || 'direct').toLowerCase()
    .replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'direct';
  var src = s.split('-')[0];
  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  var webview = android && /; wv\)/.test(ua);
  var ko = /^ko/i.test(navigator.language || '');
  var ref = encodeURIComponent('utm_source=' + src + '&utm_medium=social&utm_campaign=' + s);
  var play = 'https://play.google.com/store/apps/details?id=' + g.play + '&referrer=' + ref;
  var intent = 'intent://details?id=' + g.play + '&referrer=' + ref +
    '#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=' + encodeURIComponent(play) + ';end';
  var appstore = g.ios ? 'https://apps.apple.com/app/apple-store/id' + g.ios + '?pt=' + pt + '&ct=' + s + '&mt=8' : null;
  var t = function (k) { return (ko ? g.t.ko : g.t.en)[k]; };

  document.documentElement.lang = ko ? 'ko' : 'en';
  document.getElementById('name').textContent = t('name');
  document.getElementById('sub').textContent = t('sub');
  var bp = document.getElementById('play'), ba = document.getElementById('appstore');
  bp.href = play; bp.textContent = t('play');
  if (appstore) { ba.href = appstore; ba.textContent = t('appstore'); } else { ba.remove(); }
  if (ios && !appstore) bp.remove();
  var note = document.getElementById('note');
  note.textContent = (ios && !appstore) ? t('ios_soon') : t('free');
  document.getElementById('privacy').textContent = t(gc ? 'privacy_gc' : 'privacy');

  var target = ios ? appstore : android ? (webview ? play : intent) : null;
  function go() { if (target) location.replace(target); }
  if (gc && window.goatcounter && window.goatcounter.count) {
    window.goatcounter.count({ path: location.pathname, referrer: s, title: g.id + (ios ? ' ios' : android ? ' android' : ' other') });
    setTimeout(go, 350);
  } else {
    go();
  }
})();
