// Picture Viewer. Standalone it reads /json/library.json; inside the desktop window the shell hands it the folder's pictures.
(function () {
  var embed = /[?&](embed=1|chrome=0)/.test(location.search);
  if (embed) document.body.classList.add('embed');
  if (/[?&]phone=1/.test(location.search)) document.body.classList.add('phone'); /* the phone version: no printing, bigger buttons */
  var $ = function (id) { return document.getElementById(id); };
  var photos = [], cur = 0, scale = 1, tx = 0, ty = 0, picks = [], layout = 'zine';

  // sheet css for the preview
  var st = document.createElement('style'); st.textContent = Photos.SHEET_CSS; document.head.appendChild(st);

  function set(list, start) {
    photos = list || [];
    cur = Math.min(Math.max(start || 0, 0), Math.max(photos.length - 1, 0));
    buildStrip(); show();
  }

  function show() {
    var p = photos[cur], none = !p;
    $('empty').hidden = !none;
    $('pan').style.visibility = none ? 'hidden' : 'visible';
    ['prev', 'next', 'zin', 'zout', 'wall', 'save', 'zine'].forEach(function (b) { $(b).disabled = none; });
    $('prev').disabled = $('next').disabled = photos.length < 2;
    $('wall').hidden = !embed;
    scale = 1; tx = ty = 0; apply();
    if (none) { $('caption').textContent = ''; return; }
    var big = $('big'); big.src = p.src; big.alt = p.alt || p.title;
    var parts = [];
    if (p.set) parts.push(p.set);
    parts.push((cur + 1) + ' of ' + photos.length);
    if (p.title) parts.push(p.title + (p.year ? ' (' + p.year + ')' : ''));
    var cap = parts.join('  |  ') + (p.caption ? '  |  ' + p.caption : '');
    $('caption').textContent = cap;
    if (embed) parent.postMessage({ type: 'picture:title', title: p.title || 'Picture Viewer' }, location.origin);
    Array.prototype.forEach.call($('strip').children, function (b, i) { b.classList.toggle('on', i === cur); if (i === cur) b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); });
  }

  function buildStrip() {
    var s = $('strip'); s.innerHTML = '';
    if (photos.length < 2) return;
    photos.forEach(function (p, i) {
      var b = document.createElement('button'); b.title = p.title;
      var im = document.createElement('img'); im.src = p.thumb; im.alt = p.alt || p.title; im.loading = 'lazy';
      b.appendChild(im); b.onclick = function () { cur = i; show(); };
      s.appendChild(b);
    });
  }

  function go(d) { if (photos.length < 2) return; cur = (cur + d + photos.length) % photos.length; show(); }
  function apply() { $('big').style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')'; $('pan').classList.toggle('zoomed', scale > 1); }
  function zoom(f) { scale = Math.min(6, Math.max(1, scale * f)); if (scale === 1) tx = ty = 0; apply(); }

  $('prev').onclick = function () { go(-1); };
  $('next').onclick = function () { go(1); };
  $('zin').onclick = function () { zoom(1.4); };
  $('zout').onclick = function () { zoom(1 / 1.4); };
  $('big').ondblclick = function () { scale > 1 ? zoom(0.0001) : zoom(2); };
  $('pan').addEventListener('wheel', function (e) { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2); }, { passive: false });
  var drag = null;
  $('pan').addEventListener('pointerdown', function (e) { if (scale > 1) { drag = { x: e.clientX - tx, y: e.clientY - ty }; $('pan').setPointerCapture(e.pointerId); } });
  $('pan').addEventListener('pointermove', function (e) { if (drag) { tx = e.clientX - drag.x; ty = e.clientY - drag.y; apply(); } });
  $('pan').addEventListener('pointerup', function () { drag = null; });
  document.addEventListener('keydown', function (e) {
    if (!$('wiz').hidden) { if (e.key === 'Escape') closeWiz(); return; }
    if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
  });
  $('wall').onclick = function () { var p = photos[cur]; if (p) parent.postMessage({ type: 'picture:wallpaper', src: new URL(p.src, location.href).href, name: p.title }, location.origin); };
  $('save').onclick = function () { var p = photos[cur]; if (!p) return; var a = document.createElement('a'); a.href = p.src; a.download = (p.title || 'picture').replace(/[^\w .-]/g, '') + '.jpg'; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };

  // ---- Photo Printing Wizard ----
  function need() { return Photos.LAYOUTS[layout].need; }
  function openWiz() {
    picks = [];
    // start with this picture and the ones after it, as many as the layout uses
    for (var i = 0; i < Math.min(need(), photos.length); i++) picks.push((cur + i) % photos.length);
    $('wiz').hidden = false; renderWiz(); $('wprint').focus();
  }
  function closeWiz() { $('wiz').hidden = true; }
  function setLayout(k) {
    layout = k;
    var n = need();
    if (picks.length > n) picks = picks.slice(0, n);
    else { for (var i = 0; picks.length < Math.min(n, photos.length) && i < photos.length * 2; i++) { var c = (cur + i) % photos.length; if (picks.indexOf(c) < 0) picks.push(c); } }
    renderWiz();
  }
  function renderWiz() {
    var L = Photos.LAYOUTS[layout], n = L.need;
    $('wh1').textContent = L.label;
    $('wh2').textContent = L.hint;
    var lay = $('lay'); lay.innerHTML = '';
    Object.keys(Photos.LAYOUTS).forEach(function (k) {
      var d = document.createElement('div'); d.textContent = Photos.LAYOUTS[k].label; d.className = k === layout ? 'on' : ''; d.onclick = function () { setLayout(k); }; lay.appendChild(d);
    });
    var named = layout === 'zine' || layout === 'contact';
    $('name').disabled = !named; $('namelab').style.opacity = named ? 1 : .5;
    $('namelab').textContent = layout === 'contact' ? 'Your name at the top' : 'Your name on the cover';
    var list = picks.map(function (i) { return photos[i]; });
    var pv = $('pvin'); pv.innerHTML = Photos.sheet(layout, list, { name: $('name').value });
    // scale the sheet to fit the preview box
    var box = $('pv'), avail = Math.max(box.clientWidth - 16, 160), sh = pv.firstChild;
    var w = L.w * 96, sc = Math.min(avail / w, 330 / (L.h * 96));
    pv.style.transform = 'translateX(' + (-w * sc / 2) + 'px) scale(' + sc + ')'; pv.style.width = w + 'px'; pv.style.height = (L.h * 96) + 'px';
    box.style.height = (L.h * 96 * sc + 16) + 'px';
    $('pvnote').textContent = L.note;
    $('cnt').textContent = picks.length + ' of ' + n + ' picked.';
    $('wprint').disabled = picks.length === 0;
    var pk = $('pick'); pk.innerHTML = '';
    photos.forEach(function (p, i) {
      var b = document.createElement('button'), at = picks.indexOf(i); b.title = p.title; b.className = at >= 0 ? 'on' : '';
      b.innerHTML = '<img alt="" src="' + Photos.esc(p.thumb) + '">' + (at >= 0 ? '<b>' + (at + 1) + '</b>' : '');
      b.onclick = function () {
        var j = picks.indexOf(i);
        if (j >= 0) picks.splice(j, 1);
        else if (picks.length < n) picks.push(i);
        else if (n === 1) picks = [i];
        renderWiz();
      };
      pk.appendChild(b);
    });
  }
  $('zine').onclick = openWiz;
  $('wx').onclick = $('wcancel').onclick = closeWiz;
  $('clr').onclick = function () { picks = []; renderWiz(); };
  $('name').oninput = renderWiz;
  $('wprint').onclick = function () { Photos.print(layout, picks.map(function (i) { return photos[i]; }), { name: $('name').value }); };

  // ---- start ----
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'picture:list') return;
    set(e.data.photos.map(function (p) { return { id: p.id, title: p.title, src: p.src, thumb: p.src, set: p.set || '', caption: p.caption || '', year: '', alt: p.alt || '' }; }), e.data.start);
  });
  if (embed) parent.postMessage({ type: 'picture:ready' }, location.origin);
  // standalone, or opened from the Start menu with no folder: use the site library
  setTimeout(function () {
    if (photos.length || (embed && window.__got)) return;
    Photos.load().then(function (d) { if (!photos.length) set(d.photos, 0); });
  }, embed ? 400 : 0);
  window.addEventListener('message', function () { window.__got = true; });
})();
