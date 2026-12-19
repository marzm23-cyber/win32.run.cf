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

  var audio = $("audio");
  var state = { source: "Library", genre: null, artist: null, album: null, q: "", sortKey: "idx", sortDir: 1,
    list: [], selId: null, curId: null, shuffle: false, repeat: false };
  var wavCache = {};

  /* ---------- helpers ---------- */
  function fmt(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function stars(n) { return new Array(n + 1).join("\u2605") + new Array(6 - n).join("\u00b7"); }

  /* ---------- generated album art ---------- */
  var artCache = {};
  function artFor(album) {
    if (artCache[album.id]) return artCache[album.id];
    var c = document.createElement("canvas"); c.width = c.height = 240;
    var g = c.getContext("2d"), r = rng(album.seed * 9973), hue = Math.floor(r() * 360);
    var grad = g.createLinearGradient(0, 0, 240, 240);
    grad.addColorStop(0, "hsl(" + hue + ",70%,55%)"); grad.addColorStop(1, "hsl(" + ((hue + 70) % 360) + ",75%,22%)");
    g.fillStyle = grad; g.fillRect(0, 0, 240, 240);
    for (var i = 0; i < 7; i++) {
      g.beginPath(); g.fillStyle = "hsla(" + ((hue + 40 + i * 30) % 360) + ",80%," + (45 + r() * 30) + "%," + (0.25 + r() * 0.3) + ")";
      var x = r() * 240, y = r() * 240, s = 30 + r() * 90;
      if (i % 2) g.arc(x, y, s / 1.6, 0, 7); else g.rect(x - s / 2, y - s / 2, s, s);
      g.fill();
    }
    g.fillStyle = "rgba(255,255,255,.9)"; g.font = "bold 18px sans-serif"; g.textBaseline = "bottom";
    g.fillText(String(album.name).replace("Placeholder ", ""), 14, 226, 212);
    var g2 = g.createLinearGradient(0, 0, 0, 120); g2.addColorStop(0, "rgba(255,255,255,.35)"); g2.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = g2; g.fillRect(0, 0, 240, 120);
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
  function blankArt(canvas) { var g = canvas.getContext("2d"); g.fillStyle = "#9a9ea4"; g.fillRect(0, 0, canvas.width, canvas.height); }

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
    .concat(lib.playlists.map(function (p) { return { name: p.name, cls: p.rule ? "smart" : "pl", pl: p }; }));
  function baseList() {
    var s = state.source;
    if (s === "Library") return tracks.slice();
    if (s === "Party Shuffle") { var r = rng(Date.now() & 0xffff); return tracks.slice().sort(function () { return r() - 0.5; }).slice(0, 10); }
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
  function renderSources() {
    var ul = $("sources"); ul.textContent = "";
    sources.forEach(function (s) {
      var li = document.createElement("li");
      if (s.hd) { li.className = "hd"; li.textContent = s.hd; }
      else { li.textContent = s.name; li.className = s.cls + (state.source === s.name ? " sel" : "");
        li.onclick = function () { state.source = s.name; state.genre = state.artist = state.album = null; refresh(); }; }
      ul.appendChild(li);
    });
  }
  function renderRows() {
    var body = $("rows"); body.textContent = "";
    var k = state.sortKey;
    var list = state.list.slice();
    if (k !== "idx") list.sort(function (a, b) { var x = a[k], y = b[k]; return (x > y ? 1 : x < y ? -1 : 0) * state.sortDir; });
    state.list = list;
    list.forEach(function (t, i) {
      var tr = document.createElement("tr"); tr.dataset.id = t.id;
      if (t.id === state.selId) tr.className = "sel"; if (t.id === state.curId) tr.className += " playing";
      [i + 1, t.title, t.time ? fmt(t.time) : "", t.artist, t.albumName, t.genre, null, t.plays].forEach(function (v, c) {
        var td = document.createElement("td");
        if (c === 6) { td.className = "stars"; td.textContent = stars(t.rating); } else td.textContent = v;
        tr.appendChild(td);
      });
      tr.onclick = function () { state.selId = t.id; renderRows(); };
      tr.ondblclick = function () { play(t.id); };
      body.appendChild(tr);
    });
    var secs = list.reduce(function (a, t) { return a + (t.time || 0); }, 0);
    $("count").textContent = list.length + " song" + (list.length === 1 ? "" : "s") + ", " + fmt(secs) + " total time, " + (secs * 0.16).toFixed(1) + " MB";
    Array.prototype.forEach.call(document.querySelectorAll("th"), function (th) { var on = th.dataset.k === state.sortKey; th.classList.toggle("sorted", on); th.dataset.arrow = on && th.dataset.k !== "idx" ? (state.sortDir > 0 ? "\u25B2" : "\u25BC") : ""; });
  }
  function refresh() {
    var base = baseList(); renderSources(); renderBrowser(base);
    state.list = filtered(base); renderRows();
    var cur = byId[state.curId]; if (cur) drawArt($("bigart"), albums[cur.album]); else blankArt($("bigart"));
  }

  /* ---------- playback ---------- */
  function setIcon(playing) { $("playicon").innerHTML = playing ? '<path d="M5 3h4v14H5zM11 3h4v14h-4z"/>' : '<path d="M6 3l12 7-12 7z"/>'; $("play").title = playing ? "Pause" : "Play"; }
  function play(id) {
    var t = byId[id]; if (!t) return;
    state.curId = id; state.selId = id; t.plays++;
    audio.src = t.src || makeWav(t); audio.play().catch(function () {});
    $("lcdtitle").textContent = t.title; $("lcdsub").textContent = t.artist + " \u2014 " + t.albumName;
    drawArt($("lcdart"), albums[t.album]); drawArt($("bigart"), albums[t.album]); renderRows();
  }
  function step(dir) {
    var l = state.list; if (!l.length) return;
    var i = l.findIndex(function (t) { return t.id === state.curId; });
    if (state.shuffle) i = Math.floor(Math.random() * l.length); else i = (i + dir + l.length) % l.length;
    play(l[i].id);
  }
  $("play").onclick = function () {
    if (!state.curId) { var s = byId[state.selId] || state.list[0]; if (s) play(s.id); return; }
    if (audio.paused) audio.play(); else audio.pause();
  };
  $("next").onclick = function () { step(1); }; $("prev").onclick = function () { if (audio.currentTime > 3) audio.currentTime = 0; else step(-1); };
  audio.onplay = function () { setIcon(true); }; audio.onpause = function () { setIcon(false); };
  audio.onended = function () {
    var l = state.list, i = l.findIndex(function (t) { return t.id === state.curId; });
    if (state.repeat || state.shuffle || i < l.length - 1) step(state.repeat && !state.shuffle ? 0 : 1); else setIcon(false);
  };
  audio.onloadedmetadata = function () { var t = byId[state.curId]; if (t && !t.time && isFinite(audio.duration)) { t.time = audio.duration; renderRows(); } };
  audio.ontimeupdate = function () {
    var d = audio.duration || 0, c = audio.currentTime, p = d ? c / d * 100 : 0;
    $("seekfill").style.width = p + "%"; $("seekknob").style.left = p + "%";
    $("tcur").textContent = fmt(c); $("trem").textContent = "-" + fmt(d - c);
  };
  $("seek").onclick = function (e) { var r = this.getBoundingClientRect(); if (audio.duration) audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; };
  $("vol").oninput = function () { audio.volume = this.value / 100; }; audio.volume = 0.7;
  function toggle(id, key) { var b = $(id); b.onclick = function () { state[key] = !state[key]; b.setAttribute("aria-pressed", state[key]); }; }
  toggle("shuffle", "shuffle"); toggle("repeat", "repeat");
  $("q").oninput = function () { state.q = this.value; refresh(); };
  Array.prototype.forEach.call(document.querySelectorAll("th"), function (th) {
    th.onclick = function () { var k = th.dataset.k; if (state.sortKey === k) state.sortDir *= -1; else { state.sortKey = k; state.sortDir = 1; } renderRows(); };
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT" && e.target.type === "search") return;
    if (e.code === "Space") { e.preventDefault(); $("play").click(); }
    if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1);
  });

  var plCount = 0;
  $("addpl").onclick = function () { plCount++; var nm = "untitled playlist" + (plCount > 1 ? " " + plCount : ""); lib.playlists.push({ name: nm, ids: [] });
    sources.push({ name: nm, cls: "pl" }); state.source = nm; state.genre = state.artist = state.album = null; refresh(); };
  $("artbtn").onclick = function () { var on = this.getAttribute("aria-pressed") !== "true"; this.setAttribute("aria-pressed", on); $("artwrap").style.display = on ? "" : "none"; };
  $("browse").onclick = function () { $("browser").classList.toggle("on"); };
  blankArt($("lcdart")); refresh(); setIcon(false);
})();
