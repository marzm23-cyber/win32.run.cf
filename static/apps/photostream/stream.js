// Photostream. Reads the site photo library (/json/library.json). Newest photo first as the library orders them.
// Visitors click "+" on pictures to fill a 12-frame contact sheet, then print it or save it as a picture. Nothing leaves their browser.
(function () {
  var q = location.search, embed = /[?&](embed=1|chrome=0)/.test(q);
  if (embed) document.body.classList.add('embed');
  if (/[?&]phone=1/.test(q)) document.body.classList.add('phone'); /* the phone version: no contact sheet, no printing */
  var $ = function (id) { return document.getElementById(id); };
  var st = document.createElement('style'); st.textContent = Photos.SHEET_CSS; document.head.appendChild(st);
  var all = [], sets = [], view = 'stream', setName = '', cur = 0, picks = [];
  var owner = (new URLSearchParams(q).get('owner') || '').trim();
  var esc = Photos.esc;

  function list() { return setName ? all.filter(function (p) { return p.set === setName; }) : all; }
  function inSheet(p) { return picks.indexOf(p.id) >= 0; }
  function toggle(p) {
    var i = picks.indexOf(p.id); $('msg').textContent = '';
    if (i >= 0) picks.splice(i, 1);
    else if (picks.length < 12) picks.push(p.id);
    else { $('msg').textContent = 'The sheet is full. Click a frame to take it out.'; return; }
    renderSide(); renderMain();
  }
  function byId(id) { return all.filter(function (p) { return p.id === id; })[0]; }

  function photoEl(p, cls) {
    var d = document.createElement('div'); d.className = 'ph ' + (cls || '') + (inSheet(p) ? ' in' : '');
    d.innerHTML = '<div class="im"><img loading="lazy" alt="' + esc(p.alt || p.title) + '" src="' + esc(p.src) + '"><button class="add" title="Add to your contact sheet">' + (inSheet(p) ? 'Picked' : '+ Add') + '</button></div>' + (p.title ? '<div class="t">' + esc(p.title) + '</div>' : '');
    d.querySelector('.add').onclick = function (e) { e.stopPropagation(); toggle(p); };
    d.onclick = function () { cur = list().indexOf(p); renderMain(); $('main').scrollTop = 0; };
    return d;
  }

  function renderMain() {
    var m = $('main'); m.innerHTML = '';
    $('n-stream').classList.toggle('on', view === 'stream'); $('n-sets').classList.toggle('on', view === 'sets');
    if (!all.length) { m.innerHTML = '<div class="empty">No photos yet.</div>'; return; }
    if (view === 'sets') {
      var g = document.createElement('div'); g.className = 'setgrid';
      sets.forEach(function (s) {
        var d = document.createElement('div'); d.className = 's';
        d.innerHTML = '<img alt="" src="' + esc(s.cover) + '"><div class="n"><a href="#">' + esc(s.name) + '</a></div><div>' + s.count + ' photos</div>';
        d.onclick = function (e) { e.preventDefault(); pickSet(s.name); };
        g.appendChild(d);
      });
      m.appendChild(g); return;
    }
    var l = list(), p = l[cur] || l[0];
    if (setName) { var h = document.createElement('div'); h.className = 'ttl'; h.innerHTML = esc(setName) + ' &nbsp;<a href="#" id="all">Show everything</a>'; m.appendChild(h); h.querySelector('#all').onclick = function (e) { e.preventDefault(); pickSet(''); }; }
    var b = document.createElement('div');
    var meta = [p.set, p.year].filter(Boolean).join(', ');
    b.innerHTML = (p.title ? '<div class="ttl">' + esc(p.title) + '</div>' : '') + '<div class="big"><img alt="' + esc(p.alt || p.title) + '" src="' + esc(p.src) + '"><button class="add">' + (inSheet(p) ? 'Picked for your sheet' : '+ Add to your contact sheet') + '</button></div><div class="cap">' + esc([meta, p.caption].filter(Boolean).join('. ')) + '</div>';
    b.querySelector('.add').onclick = function () { toggle(p); };
    m.appendChild(b);
    var row = document.createElement('div'); row.className = 'row';
    l.forEach(function (x, i) { if (x === p) return; row.appendChild(photoEl(x, '')); });
    m.appendChild(row);
  }

  function renderSide() {
    var sh = $('sheet'); sh.innerHTML = '';
    for (var i = 0; i < 12; i++) {
      var p = byId(picks[i]), d = document.createElement('div');
      if (p) { d.className = 'f'; d.title = 'Take this frame out'; d.innerHTML = '<img alt="" src="' + esc(p.src) + '"><span>' + (i + 1) + '</span>'; (function (pp) { d.onclick = function () { toggle(pp); }; })(p); }
      sh.appendChild(d);
    }
    $('picked').textContent = picks.length + ' of 12 picked.';
    ['print', 'savepic', 'clear'].forEach(function (k) { $(k).classList.toggle('off', !picks.length); });
    var s = $('sets'); s.innerHTML = '';
    $('seth').hidden = sets.length < 1;
    sets.forEach(function (x) {
      var d = document.createElement('div'); d.className = 's' + (x.name === setName ? ' on' : '');
      d.innerHTML = '<img alt="" src="' + esc(x.cover) + '"><div><a class="n" href="#">' + esc(x.name) + '</a><div>' + x.count + ' photos</div></div>';
      d.onclick = function (e) { e.preventDefault(); pickSet(x.name); };
      s.appendChild(d);
    });
  }

  function pickSet(n) { setName = n; view = 'stream'; cur = 0; renderMain(); renderSide(); $('main').scrollTop = 0; }

  $('n-stream').onclick = function (e) { e.preventDefault(); pickSet(''); };
  $('n-sets').onclick = function (e) { e.preventDefault(); view = 'sets'; renderMain(); };
  $('clear').onclick = function (e) { e.preventDefault(); picks = []; renderSide(); renderMain(); };
  $('print').onclick = function (e) { e.preventDefault(); if (picks.length) Photos.print('contact', picks.map(byId), { name: owner }); };
  $('savepic').onclick = function (e) {
    e.preventDefault(); if (!picks.length) return;
    Photos.savePicture(picks.map(byId), owner).catch(function () { $('msg').textContent = 'This browser would not save the picture. Use Print it, then Save as PDF.'; });
  };

  // Corner pop-up, used rarely: only for a returning visitor when the newest photo is one they have not seen.
  function balloon() {
    var p = all.slice().sort(function (a, b) { return (b.added || '') < (a.added || '') ? -1 : (b.added || '') > (a.added || '') ? 1 : 0; })[0]; if (!p) return;
    var key = 'photostream-last', last = null;
    try { last = localStorage.getItem(key); localStorage.setItem(key, p.id); } catch (e) {}
    if (!/[?&]balloon=1/.test(q) && (last === null || last === p.id)) return;
    $('bimg').src = p.src; $('btxt').textContent = owner ? owner + ' added a photo' : 'New photo'; $('bname').textContent = p.title;
    $('balloon').hidden = false;
    $('bx').onclick = function () { $('balloon').hidden = true; };
    $('bopen').onclick = function (e) { e.preventDefault(); $('balloon').hidden = true; setName = ''; view = 'stream'; cur = 0; renderMain(); };
    setTimeout(function () { $('balloon').hidden = true; }, 12000);
  }

  Photos.load().then(function (d) {
    all = d.photos;
    var seen = {};
    all.forEach(function (p) { if (p.set) (seen[p.set] = seen[p.set] || { name: p.set, count: 0, cover: p.src }).count++; });
    sets = Object.keys(seen).map(function (k) { return seen[k]; });
    var h = owner && owner !== 'Your Name' ? owner + '\u2019s photos' : 'Photostream';
    if (h === 'Photostream') owner = ''; $('owner').textContent = h;
    $('count').textContent = all.length ? all.length + ' photos' : '';
    renderMain(); renderSide(); balloon();
  });
})();
