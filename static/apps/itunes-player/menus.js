/* Menus, equalizer and visualizer for the music player. No libraries: the sound work uses the browser's built-in Web Audio. */
(function () {
  "use strict";
  var P = window.MUSIC_PLAYER, audio = P.audio, state = P.state;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var embedded = window.parent !== window;

  /* ---------- remembered equalizer settings ---------- */
  var KEY = "musicplayer.eq.v1", FREQS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  var eq = { on: true, preset: "Flat", pre: 0, bands: FREQS.map(function () { return 0; }) };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.bands && s.bands.length === 10) eq = s; } catch (e) {}
  function saveEq() { try { localStorage.setItem(KEY, JSON.stringify(eq)); } catch (e) {} }
  var PRESETS = {
    "Flat": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "Acoustic": [5, 5, 4, 1, 2, 2, 3, 4, 3, 2], "Bass Booster": [6, 5, 4, 3, 1, 0, 0, 0, 0, 0],
    "Bass Reducer": [-6, -5, -4, -3, -1, 0, 0, 0, 0, 0], "Classical": [5, 4, 3, 2, -1, -1, 0, 2, 3, 4], "Dance": [4, 6, 5, 0, 2, 3, 5, 4, 3, 0],
    "Electronic": [4, 4, 1, 0, -2, 2, 1, 1, 4, 5], "Hip-Hop": [5, 4, 1, 3, -1, -1, 1, -1, 2, 3], "Jazz": [4, 3, 1, 2, -2, -2, 0, 1, 3, 4],
    "Pop": [-2, -1, 0, 2, 4, 4, 2, 0, -1, -2], "Rock": [5, 4, 3, 1, -1, -1, 0, 2, 3, 4], "Spoken Word": [-3, -1, 0, 1, 3, 4, 5, 4, 2, 0],
    "Treble Booster": [0, 0, 0, 0, 0, 1, 2, 4, 5, 6], "Vocal Booster": [-2, -3, -3, 1, 4, 4, 3, 1, 0, -2]
  };

  /* ---------- sound chain: song -> preamp -> 10 tone bands -> analyser -> speakers ---------- */
  var ctx = null, pre = null, filters = [], analyser = null;
  function ensureAudio() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try {
      ctx = new AC(); var src = ctx.createMediaElementSource(audio); pre = ctx.createGain(); var node = pre; src.connect(pre);
      FREQS.forEach(function (f, i) {
        var b = ctx.createBiquadFilter(); b.type = i === 0 ? "lowshelf" : i === 9 ? "highshelf" : "peaking"; b.frequency.value = f; b.Q.value = 1.1;
        node.connect(b); node = b; filters.push(b);
      });
      analyser = ctx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.8;
      node.connect(analyser); analyser.connect(ctx.destination); applyEq();
    } catch (e) { ctx = null; return false; }
    return true;
  }
  function applyEq() {
    if (!ctx) return;
    pre.gain.value = eq.on ? Math.pow(10, eq.pre / 20) : 1;
    filters.forEach(function (f, i) { f.gain.value = eq.on ? eq.bands[i] : 0; });
  }
  audio.addEventListener("play", ensureAudio);

  /* ---------- equalizer window ---------- */
  var eqwin = el("div"); eqwin.id = "eqwin"; eqwin.hidden = true;
  var eqbar = el("div", "fw-bar"); eqbar.appendChild(el("span", "", "Equalizer")); var eqx = el("i", "fw-x"); eqx.title = "Close"; eqbar.appendChild(eqx);
  var eqtop = el("div", "eq-top"), onLbl = el("label"), onBox = el("input"); onBox.type = "checkbox"; onBox.id = "eqon";
  onLbl.appendChild(onBox); onLbl.appendChild(document.createTextNode(" On"));
  var sel = el("select"); sel.id = "eqpreset"; sel.setAttribute("aria-label", "Equalizer preset");
  ["Manual"].concat(Object.keys(PRESETS)).forEach(function (n) { var o = el("option", "", n); o.value = n; sel.appendChild(o); });
  eqtop.appendChild(onLbl); eqtop.appendChild(sel);
  var eqbody = el("div", "eq-body"), sliders = [];
  function vslider(label, get, set) {   /* an up-and-down slider from -12 to +12 dB */
    var col = el("div", "eq-col"), track = el("div", "eq-track"), knob = el("i", "eq-knob"); track.appendChild(knob);
    track.tabIndex = 0; track.setAttribute("role", "slider"); track.setAttribute("aria-label", label); track.setAttribute("aria-valuemin", -12); track.setAttribute("aria-valuemax", 12);
    function draw() { var v = get(); knob.style.top = (12 - v) / 24 * 100 + "%"; track.setAttribute("aria-valuenow", v); }
    function fromY(y) { var r = track.getBoundingClientRect(); set(Math.max(-12, Math.min(12, Math.round((12 - (y - r.top) / r.height * 24) * 2) / 2))); draw(); }
    track.onpointerdown = function (e) { e.preventDefault(); track.focus(); track.setPointerCapture(e.pointerId); fromY(e.clientY);
      track.onpointermove = function (m) { fromY(m.clientY); }; };
    track.onpointerup = track.onpointercancel = function () { track.onpointermove = null; };
    track.ondblclick = function () { set(0); draw(); };
    track.onkeydown = function (e) { var d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (!d) return;
      e.preventDefault(); e.stopPropagation(); set(Math.max(-12, Math.min(12, get() + d))); draw(); };
    col.appendChild(track); col.appendChild(el("span", "eq-lbl", label)); sliders.push(draw); return col;
  }
  function manual() { eq.preset = "Manual"; sel.value = "Manual"; applyEq(); saveEq(); }
  var preCol = vslider("Preamp", function () { return eq.pre; }, function (v) { eq.pre = v; applyEq(); saveEq(); }); preCol.classList.add("pre");
  eqbody.appendChild(preCol);
  var scale = el("div", "eq-scale"); ["+12 dB", "0 dB", "-12 dB"].forEach(function (t) { scale.appendChild(el("span", "", t)); }); eqbody.appendChild(scale);
  FREQS.forEach(function (f, i) {
    eqbody.appendChild(vslider(f >= 1000 ? f / 1000 + "K" : String(f), function () { return eq.bands[i]; }, function (v) { eq.bands[i] = v; manual(); }));
  });
  eqwin.appendChild(eqbar); eqwin.appendChild(eqtop); eqwin.appendChild(eqbody); $("app").appendChild(eqwin);
  function drawEq() { onBox.checked = eq.on; sel.value = eq.preset; sliders.forEach(function (d) { d(); }); }
  onBox.onchange = function () { eq.on = onBox.checked; applyEq(); saveEq(); };
  sel.onchange = function () { eq.preset = sel.value; if (PRESETS[sel.value]) eq.bands = PRESETS[sel.value].slice(); applyEq(); saveEq(); drawEq(); };
  function showEq(on) { eqwin.hidden = !on; $("eqbtn").setAttribute("aria-pressed", on); if (on) drawEq(); }
  $("eqbtn").onclick = function () { showEq(eqwin.hidden); }; eqx.onclick = function () { showEq(false); };
  floating(eqwin, eqbar);

  /* small windows inside the player can be dragged by their title strip */
  function floating(win, bar) {
    bar.onpointerdown = function (e) {
      if (e.target.classList.contains("fw-x")) return;
      var a = $("app").getBoundingClientRect(), r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      bar.setPointerCapture(e.pointerId);
      bar.onpointermove = function (m) {
        win.style.left = Math.max(0, Math.min(a.width - r.width, m.clientX - a.left - dx)) + "px";
        win.style.top = Math.max(0, Math.min(a.height - r.height, m.clientY - a.top - dy)) + "px"; win.style.transform = "none";
      };
    };
    bar.onpointerup = bar.onpointercancel = function () { bar.onpointermove = null; };
  }

  /* ---------- message boxes (Help) ---------- */
  var dlg = el("div"); dlg.id = "dlg"; dlg.hidden = true;
  var dbar = el("div", "fw-bar"), dttl = el("span"), dx2 = el("i", "fw-x"); dbar.appendChild(dttl); dbar.appendChild(dx2);
  var dtext = el("div", "dlg-text"), dok = el("button", "dlg-ok", "OK"); dlg.appendChild(dbar); dlg.appendChild(dtext); dlg.appendChild(dok); $("app").appendChild(dlg);
  dok.onclick = dx2.onclick = function () { dlg.hidden = true; }; floating(dlg, dbar);
  function message(title, lines) {
    dttl.textContent = title; dtext.textContent = "";
    lines.forEach(function (l) { var p = el("p"); if (Array.isArray(l)) { p.className = "kv"; p.appendChild(el("b", "", l[0])); p.appendChild(el("span", "", l[1])); } else p.textContent = l; dtext.appendChild(p); });
    dlg.hidden = false; dok.focus();
  }

  /* ---------- visualizer ---------- */
  var viz = $("viz"), g = viz.getContext("2d"), vizOn = false, vizSize = "Large", raf = 0, hue = 200, bannerUntil = 0, freq = null, wave = null;
  function fitViz() {
    var box = $("main").getBoundingClientRect(), full = document.fullscreenElement === viz;
    var k = full ? 1 : { Small: 0.5, Medium: 0.75, Large: 1 }[vizSize];
    var w = Math.max(50, Math.round((full ? innerWidth : box.width - 2) * k)), h = Math.max(50, Math.round((full ? innerHeight : box.height - 2) * k));
    if (viz.width !== w || viz.height !== h) { viz.width = w; viz.height = h; }
    viz.style.width = w + "px"; viz.style.height = h + "px";
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); fitViz();
    var w = viz.width, h = viz.height, live = analyser && !audio.paused;
    g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, 0, w, h);
    if (live) { if (!freq) { freq = new Uint8Array(analyser.frequencyBinCount); wave = new Uint8Array(analyser.fftSize); }
      analyser.getByteFrequencyData(freq); analyser.getByteTimeDomainData(wave); }
    hue = (hue + 0.4) % 360;
    var bars = 48, bw = w / bars, cy = h / 2, energy = 0;
    for (var i = 0; i < bars; i++) {   /* mirrored bars: low notes in the middle, high notes at the edges */
      var v = live ? freq[Math.floor(Math.pow(i / bars, 1.7) * 300) + 1] / 255 : 0.03 + 0.02 * Math.sin(now / 700 + i / 3);
      energy += v; var bh = v * cy * 0.9;
      g.fillStyle = "hsl(" + ((hue + i * 5) % 360) + ",95%," + (35 + v * 35) + "%)";
      [w / 2 + i * bw / 2, w / 2 - (i + 1) * bw / 2].forEach(function (x) { g.fillRect(x + 0.5, cy - bh, Math.max(1, bw / 2 - 1), bh * 2); });
    }
    energy /= bars;
    g.beginPath(); g.lineWidth = 2; g.strokeStyle = "hsla(" + ((hue + 150) % 360) + ",100%,78%,.95)";   /* a ring that wobbles with the sound wave */
    var R = Math.min(w, h) * (0.16 + energy * 0.22), n = 180;
    for (var j = 0; j <= n; j++) {
      var a = j / n * 6.2832 + now / 4000, d = live ? (wave[(j % n) * Math.floor(wave.length / n)] - 128) / 128 : 0, rr = R * (1 + d * 0.7);
      var x = w / 2 + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (j) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
    var t = P.byId[state.curId];
    if (t && now < bannerUntil) {   /* song title shows for a few seconds when a song starts */
      g.globalAlpha = Math.min(1, (bannerUntil - now) / 1000); g.fillStyle = "#fff"; g.textBaseline = "top";
      g.font = "bold 15px Tahoma, sans-serif"; g.fillText(t.title, 14, 12, w - 28);
      g.font = "12px Tahoma, sans-serif"; g.fillText(t.artist + " \u2014 " + t.albumName, 14, 32, w - 28); g.globalAlpha = 1;
    }
  }
  function banner() { bannerUntil = performance.now() + 6000; }
  audio.addEventListener("play", banner);
  function setViz(on) {
    vizOn = on; viz.hidden = !on; $("main").classList.toggle("vizon", on); $("vizbtn").setAttribute("aria-pressed", on);
    cancelAnimationFrame(raf); if (on) { g.fillStyle = "#000"; fitViz(); g.fillRect(0, 0, viz.width, viz.height); banner(); raf = requestAnimationFrame(frame); }
    else if (document.fullscreenElement === viz) document.exitFullscreen();
  }
  $("vizbtn").onclick = function () { setViz(!vizOn); };
  viz.ondblclick = function () { fullScreen(); };
  function fullScreen() {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (!vizOn) setViz(true); if (viz.requestFullscreen) viz.requestFullscreen().catch(function () {});
  }

  /* ---------- menus ---------- */
  function vol(d) { P.setVol(Math.max(0, Math.min(100, +$("vol").value + d))); }
  var beforeMute = null;
  function mute() { if (beforeMute == null) { beforeMute = +$("vol").value; P.setVol(0); } else { P.setVol(beforeMute || 70); beforeMute = null; } }
  function editablePl() { var p = P.playlistByName(state.source); return p && p.ids ? p : null; }
  function removeSel() { var p = editablePl(), k = p ? p.ids.indexOf(state.selId) : -1; if (k > -1) { p.ids.splice(k, 1); P.save(); P.refresh(); } }
  function click(id) { return function () { $(id).click(); }; }
  var MENUS = [
    ["File", [
      { t: "New Playlist", f: click("addpl") },
      { t: "Add File to Library\u2026", f: click("filepick") },
      "-",
      { t: "Exit", f: function () { parent.postMessage({ type: "music:close" }, location.origin); }, off: function () { return !embedded; } }]],
    ["Edit", [
      { t: "Remove from Playlist", k: "Delete", f: removeSel, off: function () { var p = editablePl(); return !p || p.ids.indexOf(state.selId) < 0; } },
      "-",
      { t: function () { return $("browser").classList.contains("on") ? "Hide Browser" : "Show Browser"; }, k: "Ctrl+B", f: click("browse") },
      { t: function () { return $("artbtn").getAttribute("aria-pressed") === "true" ? "Hide Artwork" : "Show Artwork"; }, k: "Ctrl+G", f: click("artbtn") }]],
    ["Controls", [
      { t: function () { return audio.paused ? "Play" : "Pause"; }, k: "Space", f: click("play") },
      { t: "Next Song", k: "Ctrl+Right", f: function () { P.step(1); } },
      { t: "Previous Song", k: "Ctrl+Left", f: click("prev") },
      "-",
      { t: "Shuffle", f: click("shuffle"), on: function () { return state.shuffle; } },
      { t: "Repeat", f: click("repeat"), on: function () { return state.repeat; } },
      "-",
      { t: "Volume Up", k: "Ctrl+Up", f: function () { vol(10); } },
      { t: "Volume Down", k: "Ctrl+Down", f: function () { vol(-10); } },
      { t: "Mute", k: "Ctrl+Alt+Down", f: mute, on: function () { return beforeMute != null; } }]],
    ["Visualizer", [
      { t: function () { return vizOn ? "Turn Visualizer Off" : "Turn Visualizer On"; }, k: "Ctrl+Y", f: function () { setViz(!vizOn); } },
      "-",
      { t: "Small", f: function () { vizSize = "Small"; }, on: function () { return vizSize === "Small"; } },
      { t: "Medium", f: function () { vizSize = "Medium"; }, on: function () { return vizSize === "Medium"; } },
      { t: "Large", f: function () { vizSize = "Large"; }, on: function () { return vizSize === "Large"; } },
      "-",
      { t: "Full Screen", f: fullScreen, off: function () { return !document.fullscreenEnabled; } }]],
    ["Advanced", [
      { t: "Equalizer", f: function () { showEq(eqwin.hidden); }, on: function () { return !eqwin.hidden; } },
      "-",
      { t: "Reset Play Count", f: function () { var t = P.byId[state.selId]; t.plays = 0; P.save(); P.refresh(); }, off: function () { var t = P.byId[state.selId]; return !t || !t.plays; } },
      { t: "Clear My Rating", f: function () { var t = P.byId[state.selId]; t.rating = 0; P.save(); P.refresh(); }, off: function () { var t = P.byId[state.selId]; return !t || !t.rating; } }]],
    ["Help", [
      { t: "Keyboard Shortcuts", f: function () { message("Keyboard Shortcuts", [["Space", "Play or pause"], ["Enter", "Play the selected song"], ["Up / Down", "Move the selection"],
        ["Left / Right", "Previous or next song"], ["Ctrl+Up / Down", "Volume"], ["Ctrl+Alt+Down", "Mute"], ["Ctrl+B", "Show or hide the browser"], ["Ctrl+G", "Show or hide artwork"],
        ["Ctrl+Y", "Visualizer on or off"], ["Delete", "Remove a song from a playlist"]]); } },
      "-",
      { t: "About Music Player", f: function () { message("About Music Player", ["Music Player", "A 2005-style jukebox made for this site.", "Your play counts, ratings and playlists stay in your own browser."]); } }]]
  ];
  var bar = $("menubar"), openI = -1, drop = el("div"); drop.id = "menudrop"; drop.hidden = true; drop.setAttribute("role", "menu"); $("app").appendChild(drop);
  var tops = MENUS.map(function (m, i) {
    var sp = el("span", "", m[0]); sp.setAttribute("role", "menuitem");
    sp.onpointerdown = function (e) { e.preventDefault(); if (openI === i) closeMenu(); else openMenu(i); };
    sp.onpointerenter = function () { if (openI > -1 && openI !== i) openMenu(i); };
    bar.appendChild(sp); return sp;
  });
  function val(x) { return typeof x === "function" ? x() : x; }
  function openMenu(i) {
    closeMenu(); openI = i; tops[i].classList.add("open"); drop.textContent = "";
    MENUS[i][1].forEach(function (it) {
      if (it === "-") { drop.appendChild(el("div", "sep")); return; }
      var row = el("div", "mi"), off = it.off && it.off(); row.setAttribute("role", "menuitem");
      row.appendChild(el("i", "tick", it.on && it.on() ? "\u2713" : "")); row.appendChild(el("span", "mt", val(it.t))); row.appendChild(el("span", "mk", it.k || ""));
      if (off) { row.classList.add("off"); row.setAttribute("aria-disabled", "true"); }
      else row.onclick = function () { closeMenu(); it.f(); };
      drop.appendChild(row);
    });
    var a = $("app").getBoundingClientRect(), r = tops[i].getBoundingClientRect();
    drop.style.left = (r.left - a.left) + "px"; drop.style.top = (r.bottom - a.top) + "px"; drop.hidden = false;
  }
  function closeMenu() { if (openI < 0) return; tops[openI].classList.remove("open"); openI = -1; drop.hidden = true; }
  document.addEventListener("pointerdown", function (e) { if (openI > -1 && !drop.contains(e.target) && !bar.contains(e.target)) closeMenu(); });
  window.addEventListener("blur", closeMenu);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeMenu(); dlg.hidden = true; } });

  $("filepick").onchange = function () { P.addFiles(this.files); this.value = ""; };

  /* Ctrl shortcuts, handed over by player.js. Returns true when the key was used. */
  P.combo = function (e) {
    if (!(e.ctrlKey || e.metaKey)) return false;
    var k = e.key.toLowerCase();
    if (k === "arrowdown" && e.altKey) mute();
    else if (k === "arrowright") P.step(1); else if (k === "arrowleft") $("prev").click();
    else if (k === "arrowup") vol(10); else if (k === "arrowdown") vol(-10);
    else if (k === "b") $("browse").click(); else if (k === "g") $("artbtn").click(); else if (k === "y") setViz(!vizOn);
    else return false;
    return true;
  };
  /* for the automatic checks */
  P.debug = { analyser: function () { return analyser; }, filters: filters, eq: function () { return eq; }, ctx: function () { return ctx; } };
})();
