/* Standalone music player. No libraries, no build step. Data comes from tracks.js. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var lib = window.PLAYER_LIBRARY;
  var albums = {}; lib.albums.forEach(function (a) { albums[a.id] = a; });
  var tracks = lib.tracks.map(function (t) {
    var a = albums[t.album];
    return Object.assign({}, t, { artist: a.artist, albumName: a.name, genre: a.genre, year: a.year,
      time: t.duration || (t.src ? 0 : 24) });
  });
  var byId = {}; tracks.forEach(function (t) { byId[t.id] = t; });

  /* ---------- remembered between visits (play counts, ratings, your playlists, volume) ---------- */
  var KEY = "musicplayer.v1", saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; }
  tracks.forEach(function (t) {
    if (saved.plays && saved.plays[t.id] != null) t.plays = saved.plays[t.id];
    if (saved.ratings && saved.ratings[t.id] != null) t.rating = saved.ratings[t.id];
    if (saved.off && saved.off[t.id]) t.off = true;
  });
  (saved.userPl || []).forEach(function (p) { lib.playlists.push({ name: p.name, ids: p.ids.filter(function (i) { return byId[i]; }), user: true }); });
  function save() {
    var s = { plays: {}, ratings: {}, off: {}, vol: +$("vol").value,
      userPl: lib.playlists.filter(function (p) { return p.user; }).map(function (p) { return { name: p.name, ids: p.ids }; }) };
    tracks.forEach(function (t) { s.plays[t.id] = t.plays; s.ratings[t.id] = t.rating; if (t.off) s.off[t.id] = 1; });
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  var audio = $("audio");
  var state = { source: "Library", genre: null, artist: null, album: null, q: "", sortKey: "idx", sortDir: 1,
    list: [], selId: null, curId: null, shuffle: false, repeat: false };
  var wavCache = {};

  /* ---------- helpers ---------- */
  function fmt(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function stars(n) { return new Array(n + 1).join("\u2605") + new Array(6 - n).join(""); }

  /* ---------- generated album art ---------- */
  var artCache = {};
  function artFor(album) {
    if (artCache[album.id]) return artCache[album.id];
    var c = document.createElement("canvas"); c.width = c.height = 320;
    var g = c.getContext("2d"), r = rng(album.seed * 9973), hue = Math.floor(r() * 360);
    var grad = g.createLinearGradient(0, 0, 320, 320);
    grad.addColorStop(0, "hsl(" + hue + ",70%,55%)"); grad.addColorStop(1, "hsl(" + ((hue + 70) % 360) + ",75%,22%)");
    g.fillStyle = grad; g.fillRect(0, 0, 320, 320);
    for (var i = 0; i < 7; i++) {
      g.beginPath(); g.fillStyle = "hsla(" + ((hue + 40 + i * 30) % 360) + ",80%," + (45 + r() * 30) + "%," + (0.25 + r() * 0.3) + ")";
      var x = r() * 320, y = r() * 320, s = 40 + r() * 120;
      if (i % 2) g.arc(x, y, s / 1.6, 0, 7); else g.rect(x - s / 2, y - s / 2, s, s);
      g.fill();
    }
    g.fillStyle = "rgba(255,255,255,.9)"; g.font = "bold 24px sans-serif"; g.textBaseline = "bottom";
    g.fillText(String(album.name).replace("Placeholder ", ""), 18, 300, 284);
    var g2 = g.createLinearGradient(0, 0, 0, 160); g2.addColorStop(0, "rgba(255,255,255,.35)"); g2.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = g2; g.fillRect(0, 0, 320, 160);
    return (artCache[album.id] = c);
  }
  var artImgs = {};
  function drawArt(canvas, album) {
    var g = canvas.getContext("2d");
    if (album.art) {
      var im = artImgs[album.id] || (artImgs[album.id] = Object.assign(new Image(), { src: album.art }));
      var go = function () { g.drawImage(im, 0, 0, canvas.width, canvas.height); };
      if (im.complete) go(); else im.onload = go;
    } else g.drawImage(artFor(album), 0, 0, canvas.width, canvas.height);
  }
  function blankArt(canvas) { var g = canvas.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, canvas.width, canvas.height); }

  /* ---------- placeholder tune (synthesized WAV so seek/volume behave like real files) ---------- */
  function makeWav(t) {
    if (wavCache[t.id]) return wavCache[t.id];
    var sr = 16000, dur = t.time || 24, n = sr * dur, r = rng(hash(t.id));
    var data = new Int16Array(n), scale = [0, 2, 4, 7, 9, 12, 14, 16], root = 48 + Math.floor(r() * 7);
    var beat = 0.3 + r() * 0.2, pos = 0;
    function note(semi, start, len, vol) {
      var f = 440 * Math.pow(2, (semi - 69) / 12), s0 = Math.floor(start * sr), ln = Math.floor(len * sr);
      for (var i = 0; i < ln && s0 + i < n; i++) {
        var tt = i / sr, env = Math.min(1, i / (0.01 * sr)) * Math.exp(-tt * 3.2 / Math.max(len, .2));
        var v = Math.sin(6.2832 * f * tt) + 0.35 * Math.sin(6.2832 * f * 2 * tt) + 0.12 * Math.sin(6.2832 * f * 3 * tt);
        data[s0 + i] += v * env * vol * 7000;
      }
    }
    var step = 0;
    while (pos < dur - 0.2) {
      if (step % 8 === 0) note(root - 12 + [0, 5, 7, 3][(step / 8) % 4 | 0], pos, beat * 7.5, 0.55);
      if (r() > 0.18) note(root + 12 + scale[Math.floor(r() * scale.length)], pos, beat * (r() > 0.6 ? 2 : 1), 0.6);
      pos += beat; step++;
    }
    var fade = sr * 1.2; for (var i = 0; i < fade; i++) data[n - 1 - i] *= i / fade;
    var buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    function ws(o, s) { for (var k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); }
    ws(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); ws(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    ws(36, "data"); v.setUint32(40, n * 2, true); for (var j = 0; j < n; j++) v.setInt16(44 + j * 2, Math.max(-32768, Math.min(32767, data[j])), true);
    return (wavCache[t.id] = URL.createObjectURL(new Blob([buf], { type: "audio/wav" })));
  }

  /* ---------- sources & filtering ---------- */
  var sources = [{ hd: "LIBRARY" }, { name: "Library", cls: "" }, { name: "Party Shuffle", cls: "smart" }, { hd: "PLAYLISTS" }]
    .concat(lib.playlists.map(function (p) { return { name: p.name, cls: p.rule ? "smart" : "pl" }; }));
  var partyIds = null;
  function baseList() {
    var s = state.source;
    if (s === "Library") return tracks.slice();
    if (s === "Party Shuffle") {
      if (!partyIds) { var r = rng(Date.now() & 0xffff); partyIds = tracks.slice().sort(function () { return r() - 0.5; }).slice(0, 15).map(function (t) { return t.id; }); }
      return partyIds.map(function (i) { return byId[i]; });
    }
    var p = lib.playlists.filter(function (x) { return x.name === s; })[0];
    if (p.ids) return p.ids.map(function (i) { return byId[i]; });
    var m = /(\w+)>=(\d+)/.exec(p.rule); return tracks.filter(function (t) { return t[m[1]] >= +m[2]; });
  }
  function uniq(list, k) { var o = {}; list.forEach(function (t) { o[t[k]] = 1; }); return Object.keys(o).sort(); }
  function renderBrowser(base) {
    var cols = [["genre", "bgenre", "Genres"], ["artist", "bartist", "Artists"], ["albumName", "balbum", "Albums"]];
    var pool = base;
    cols.forEach(function (c, i) {
      var key = c[0], ul = $(c[1]), sel = state[i === 2 ? "album" : key];
      var vals = uniq(pool, key); ul.textContent = "";
      var all = document.createElement("li"); all.textContent = "All (" + vals.length + " " + c[2] + ")"; if (!sel) all.className = "sel";
      all.onclick = function () { state[i === 2 ? "album" : key] = null; if (i < 2) { state.artist = i === 0 ? null : state.artist; state.album = null; } refresh(); };
      ul.appendChild(all);
      vals.forEach(function (v) {
        var li = document.createElement("li"); li.textContent = v; if (sel === v) li.className = "sel";
        li.onclick = function () { state[i === 2 ? "album" : key] = v; if (i === 0) { state.artist = null; state.album = null; } if (i === 1) state.album = null; refresh(); };
        ul.appendChild(li);
      });
      if (sel) pool = pool.filter(function (t) { return t[key] === sel; });
    });
  }
  function filtered(base) {
    var q = state.q.toLowerCase();
    return base.filter(function (t) {
      return (!state.genre || t.genre === state.genre) && (!state.artist || t.artist === state.artist) &&
        (!state.album || t.albumName === state.album) &&
        (!q || (t.title + " " + t.artist + " " + t.albumName + " " + t.genre).toLowerCase().indexOf(q) > -1);
    });
  }

  /* ---------- rendering ---------- */
  var srcClass = { "Library": "lib", "Party Shuffle": "party" };
  function playlistByName(n) { return lib.playlists.filter(function (x) { return x.name === n; })[0]; }
  function renderSources() {
    var ul = $("sources"); ul.textContent = "";
    sources.forEach(function (s) {
      if (s.hd) return;
      var li = document.createElement("li"), pl = playlistByName(s.name);
      li.textContent = s.name; li.className = (srcClass[s.name] || s.cls) + (state.source === s.name ? " sel" : "");
      li.onclick = function () { if (li.isContentEditable || state.source === s.name) return; state.source = s.name; state.genre = state.artist = state.album = null; refresh(); };
      if (pl && pl.ids) {   /* ordinary playlists accept dragged songs; ones you made can be renamed */
        li.ondragover = function (e) { e.preventDefault(); li.classList.add("drop"); };
        li.ondragleave = function () { li.classList.remove("drop"); };
        li.ondrop = function (e) { e.preventDefault(); li.classList.remove("drop"); var id = e.dataTransfer.getData("text/plain");
          if (byId[id] && pl.ids.indexOf(id) < 0) { pl.ids.push(id); save(); if (state.source === s.name) refresh(); } };
        if (pl.user) li.ondblclick = function () { rename(li, s, pl); };
      }
      if (s.editNow) { delete s.editNow; setTimeout(function () { rename(li, s, pl); }, 0); }
      ul.appendChild(li);
    });
  }
  function rename(li, s, pl) {
    li.contentEditable = "true"; li.classList.add("editing"); li.focus();
    var r = document.createRange(); r.selectNodeContents(li); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    var done = false;
    function commit(keep) {
      if (done) return; done = true;
      var n = li.textContent.replace(/\s+/g, " ").trim();
      if (keep && n && n !== s.name && !sources.some(function (x) { return x.name === n; })) { if (state.source === s.name) state.source = n; s.name = n; pl.name = n; save(); }
      refresh();
    }
    li.onkeydown = function (e) { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); commit(true); } if (e.key === "Escape") commit(false); };
    li.onblur = function () { commit(true); };
  }
  function renderRows() {
    var body = $("rows"); body.textContent = "";
    var k = state.sortKey, list = state.list.slice();
    if (k !== "idx") list.sort(function (a, b) { var x = a[k], y = b[k]; return (x > y ? 1 : x < y ? -1 : 0) * state.sortDir; });
    state.list = list;
    list.forEach(function (t) {
      var tr = document.createElement("tr"); tr.dataset.id = t.id;
      tr.className = (t.id === state.selId ? "sel " : "") + (t.id === state.curId ? "playing" : "");
      var cells = [["c-idx", ""], ["c-name", t.title], ["c-time", t.time ? fmt(t.time) : ""], ["", t.artist], ["", t.albumName], ["c-genre", t.genre], ["stars", stars(t.rating)], ["c-plays", t.plays || ""], ["c-fill", ""]];
      cells.forEach(function (c, i) {
        var td = document.createElement("td"); if (c[0]) td.className = c[0];
        if (i === 1) { var ck = document.createElement("span"); ck.className = "ck" + (t.off ? "" : " on");
          ck.onclick = function (e) { e.stopPropagation(); t.off = !t.off; ck.classList.toggle("on", !t.off); save(); }; td.appendChild(ck); td.appendChild(document.createTextNode(c[1])); }
        else td.textContent = c[1];
        if (i === 6) { td.dataset.d = new Array(6 - t.rating).join("\u00b7");
          td.onclick = function (e) {   /* like the original: click in My Rating on the selected song to rate it */
            if (state.selId !== t.id) return; e.stopPropagation();
            var x = e.clientX - td.getBoundingClientRect().left - 4; t.rating = Math.max(0, Math.min(5, Math.ceil(x / 12))); save(); renderRows(); }; }
        tr.appendChild(td);
      });
      tr.onclick = function () { state.selId = t.id; Array.prototype.forEach.call(body.children, function (r) { r.classList.toggle("sel", r === tr); }); if (phone()) play(t.id); };
      tr.ondblclick = function () { play(t.id); };
      tr.draggable = true;
      tr.ondragstart = function (e) { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "copy"; };
      body.appendChild(tr);
    });
    var secs = list.reduce(function (a, t) { return a + (t.time || 0); }, 0);
    var dur = secs >= 3600 ? (secs / 3600).toFixed(1) + " hours" : secs >= 600 ? (secs / 60).toFixed(1) + " minutes" : fmt(secs) + " total time";
    $("count").textContent = list.length ? list.length + " song" + (list.length === 1 ? "" : "s") + ", " + dur + ", " + (secs * 0.16).toFixed(1) + " MB" : "0 songs";
    Array.prototype.forEach.call(document.querySelectorAll("th[data-k]"), function (th) {
      var on = th.dataset.k === state.sortKey && th.dataset.k !== "idx"; th.classList.toggle("sorted", on); th.classList.toggle("desc", on && state.sortDir < 0); });
  }
  function refresh() {
    var base = baseList(); renderSources(); renderBrowser(base);
    state.list = filtered(base); renderRows();
    var cur = byId[state.curId]; if (cur) drawArt($("bigart"), albums[cur.album]); else blankArt($("bigart"));
  }

  /* ---------- playback ---------- */
  var lcdMode = 0, showRemain = false;
  function setIcon(playing) { $("play").classList.toggle("on", playing); $("play").title = playing ? "Pause" : "Play"; }
  function lcdText() {
    var t = byId[state.curId]; if (!t) return;
    $("lcdtitle").textContent = [t.title, t.artist, t.albumName][lcdMode];
    var d = audio.duration || t.time || 0, c = audio.currentTime || 0;
    $("lcdsub").textContent = showRemain ? "Remaining Time: " + fmt(d - c) : "Elapsed Time: " + fmt(c);
    $("seekknob").style.left = (d ? c / d * 100 : 0) + "%";
  }
  function play(id) {
    var t = byId[id]; if (!t) return;
    state.curId = id; state.selId = id; applyVol();
    /* Songs hosted on another site must be fetched "anonymously" or the equalizer and visualizer would silence them. */
    var url = t.src || makeWav(t), foreign = /^https?:/i.test(url) && url.indexOf(location.origin + "/") !== 0;
    if (foreign) audio.crossOrigin = "anonymous"; else audio.removeAttribute("crossorigin");
    audio.src = url; audio.play().catch(function () {});
    $("lcd").classList.remove("idle"); lcdMode = 0; lcdText();
    drawArt($("bigart"), albums[t.album]); renderRows();
  }
  function step(dir) {
    var l = state.list.filter(function (t) { return !t.off || t.id === state.curId; }); if (!l.length) return;
    var i = l.findIndex(function (t) { return t.id === state.curId; });
    if (state.shuffle) i = Math.floor(Math.random() * l.length); else i = (i + dir + l.length) % l.length;
    play(l[i].id);
  }
  /* on a phone one tap plays (same sizes as the phone rules in player.css) */
  function phone() { return matchMedia("(max-width:600px),(pointer:coarse) and (max-height:500px)").matches; }
  if (phone()) $("lcdsub").textContent = "Tap a song to play";
  $("play").onclick = function () {
    if (!state.curId) { var s = byId[state.selId] || state.list[0]; if (s) play(s.id); return; }
    if (audio.paused) audio.play(); else audio.pause();
  };
  $("next").onclick = function () { step(1); }; $("prev").onclick = function () { if (audio.currentTime > 3) audio.currentTime = 0; else step(-1); };
  var xpChan = null; try { xpChan = new BroadcastChannel('xp-media'); xpChan.onmessage = function (e) { if (e.data && e.data.from !== 'music' && !audio.paused) audio.pause(); }; } catch (e) {} /* a film starting in Media Player 7 pauses the song */
  audio.onplay = function () { setIcon(true); if (xpChan) try { xpChan.postMessage({ from: 'music' }); } catch (e) {} }; audio.onpause = function () { setIcon(false); };
  audio.onended = function () {
    var done = byId[state.curId]; if (done) { done.plays++; save(); }   /* a play counts when the song finishes, as in the original */
    var l = state.list, i = l.findIndex(function (t) { return t.id === state.curId; });
    if (state.repeat || state.shuffle || i < l.length - 1) step(state.repeat && !state.shuffle ? 0 : 1); else setIcon(false);
  };
  /* Some hosts (Cloudflare Pages included) send a whole file and cannot start at the middle, so the browser refuses to jump
     ("seekable" is empty). When that happens, fetch the song once and play it from memory, where jumping always works. */
  var swapping = 0, wantPos = null;
  function freeSeek() { var r = audio.seekable, d = audio.duration; return !!(r.length && isFinite(d) && r.end(r.length - 1) >= d - 1); }
  function makeSeekable() {
    var src = audio.src, id = state.curId;
    if (!src || /^blob:/i.test(src) || freeSeek() || swapping === id) return;
    swapping = id;
    fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
      if (state.curId !== id || audio.src !== src) return;
      var pos = wantPos != null ? wantPos : audio.currentTime, was = !audio.paused, old = null, u = URL.createObjectURL(b);
      audio.addEventListener("loadedmetadata", function once() {
        audio.removeEventListener("loadedmetadata", once);
        try { audio.currentTime = pos; } catch (e) {}
        if (was) audio.play().catch(function () {});
      });
      wantPos = null; audio.src = u;
    }).catch(function () {}).then(function () { swapping = 0; });
  }
  audio.onloadedmetadata = function () { var t = byId[state.curId]; if (t && !t.time && isFinite(audio.duration)) { t.time = audio.duration; renderRows(); } makeSeekable(); };
  audio.ontimeupdate = function () { if (!scrubbing) lcdText(); };
  setInterval(function () { if (state.curId && !audio.paused) { lcdMode = (lcdMode + 1) % 3; lcdText(); } }, 4000);
  $("lcdleft").onclick = function () { lcdMode = (lcdMode + 1) % 3; lcdText(); };
  $("lcdsub").onclick = function () { showRemain = !showRemain; lcdText(); };
  /* Scrub: click or drag along the bar (or drag the diamond) to jump anywhere in the song. */
  var scrubbing = false;
  function scrubTo(e) {
    var d = audio.duration; if (!d || !isFinite(d)) return; if (!freeSeek()) makeSeekable();
    var r = $("seek").getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    wantPos = f * d; audio.currentTime = f * d; $("seekknob").style.left = f * 100 + "%";
    $("lcdsub").textContent = showRemain ? "Remaining Time: " + fmt(d - f * d) : "Elapsed Time: " + fmt(f * d);
  }
  $("seek").addEventListener("pointerdown", function (e) { scrubbing = true; try { this.setPointerCapture(e.pointerId); } catch (x) {} scrubTo(e); e.preventDefault(); });
  $("seek").addEventListener("pointermove", function (e) { if (scrubbing) scrubTo(e); });
  $("seek").addEventListener("pointerup", function () { scrubbing = false; });
  $("seek").addEventListener("pointercancel", function () { scrubbing = false; });
  /* Inside the desktop, the taskbar's volume control scales ours (it sends a message to this page). */
  var systemVol = 1;
  /* Songs can carry a "gain" (decibels, zero or less) that turns loud songs down so they match quiet ones. Files are never changed. */
  function songGain() { var t = byId[state.curId]; return t && t.gain < 0 ? Math.pow(10, t.gain / 20) : 1; }
  function applyVol() { audio.volume = Math.max(0, Math.min(1, $("vol").value / 100 * systemVol * songGain())); }
  $("vol").oninput = function () { applyVol(); save(); };
  if (saved.vol != null) $("vol").value = saved.vol; applyVol();
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data || e.data.type !== "music:system-volume") return;
    var v = +e.data.value; if (isFinite(v)) { systemVol = v; applyVol(); }
  });
  function toggle(id, key) { var b = $(id); b.onclick = function () { state[key] = !state[key]; b.setAttribute("aria-pressed", state[key]); }; }
  toggle("shuffle", "shuffle"); toggle("repeat", "repeat");
  $("q").oninput = function () { state.q = this.value; refresh(); };
  Array.prototype.forEach.call(document.querySelectorAll("th[data-k]"), function (th) {
    th.onclick = function () { var k = th.dataset.k; if (state.sortKey === k) state.sortDir *= -1; else { state.sortKey = k; state.sortDir = 1; } renderRows(); };
  });
  function moveSel(d) {
    var l = state.list; if (!l.length) return;
    var i = l.findIndex(function (t) { return t.id === state.selId; });
    i = Math.max(0, Math.min(l.length - 1, i < 0 ? 0 : i + d)); state.selId = l[i].id;
    Array.prototype.forEach.call($("rows").children, function (r) { var on = r.dataset.id === state.selId; r.classList.toggle("sel", on); if (on) r.scrollIntoView({ block: "nearest" }); });
  }
  document.addEventListener("keydown", function (e) {
    var el = e.target; if (el.tagName === "INPUT" && el.type !== "range" || el.tagName === "SELECT" || el.isContentEditable) return;
    if (e.ctrlKey || e.metaKey || e.altKey) { if (api.combo && api.combo(e)) e.preventDefault(); return; }
    if (e.code === "Space") { e.preventDefault(); $("play").click(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); moveSel(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); moveSel(-1); }
    else if (e.key === "Enter") { if (state.selId) play(state.selId); }
    else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); $("prev").click(); }
    else if (e.key === "Delete" || e.key === "Backspace") {   /* removes the song from a playlist you can edit, never from the library */
      var pl = playlistByName(state.source);
      if (pl && pl.ids && state.selId) { var k = pl.ids.indexOf(state.selId); if (k > -1) { pl.ids.splice(k, 1); save(); refresh(); } }
    }
  });

  $("addpl").onclick = function () {
    var n = 1, nm = "untitled playlist"; while (sources.some(function (x) { return x.name === nm; })) nm = "untitled playlist " + (++n);
    lib.playlists.push({ name: nm, ids: [], user: true }); sources.push({ name: nm, cls: "pl", editNow: true });
    state.source = nm; state.genre = state.artist = state.album = null; save(); refresh();
  };
  /* File > Add File to Library: songs from the visitor's own computer, for this visit only. Nothing is uploaded. */
  var fileSeq = 0;
  function addFiles(files) {
    var added = 0;
    Array.prototype.forEach.call(files, function (f) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|wav|ogg|oga|flac)$/i.test(f.name)) return;
      if (!albums.added) albums.added = { id: "added", name: "Added Songs", artist: "Unknown Artist", genre: "Unknown", year: "", seed: 77 };
      var t = { id: "file" + (++fileSeq), title: f.name.replace(/\.[^.]+$/, ""), album: "added", src: URL.createObjectURL(f), rating: 0, plays: 0,
        artist: "Unknown Artist", albumName: "Added Songs", genre: "Unknown", year: "", time: 0 };
      tracks.push(t); byId[t.id] = t; added++; state.selId = t.id;
      var probe = new Audio(); probe.preload = "metadata";
      probe.onloadedmetadata = function () { if (isFinite(probe.duration)) { t.time = probe.duration; renderRows(); } };
      probe.src = t.src;
    });
    if (added) { state.source = "Library"; state.genre = state.artist = state.album = null; state.q = $("q").value = ""; refresh();
      var row = document.querySelector('#rows tr.sel'); if (row) row.scrollIntoView({ block: "nearest" }); }
    return added;
  }
  /* What menus.js (menus, equalizer, visualizer) is allowed to reach. */
  var api = window.MUSIC_PLAYER = { audio: audio, state: state, byId: byId, albums: albums, play: play, step: step, refresh: refresh,
    renderRows: renderRows, save: save, addFiles: addFiles, playlistByName: playlistByName, setVol: function (v) { $("vol").value = v; $("vol").oninput(); } };
  $("artbtn").onclick = function () { var on = this.getAttribute("aria-pressed") !== "true"; this.setAttribute("aria-pressed", on); $("artwrap").style.display = on ? "" : "none"; };
  $("browse").onclick = function () { $("browser").classList.toggle("on"); };
  if (/[?&](chrome=0|embed=1)/.test(location.search)) document.body.classList.add("nochrome");
  $("lcd").classList.add("idle"); refresh(); setIcon(false);
})();
