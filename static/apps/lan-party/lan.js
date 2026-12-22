/* LAN Party Archive. Plain script, no libraries. Reads data.json.
   Looks like a game server browser: pick a party, Join it, see its photos, clips and writing.
   Photos are links to the holder (nothing is copied). Clips marked playable open in Media Player 7. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var safe = function (u) { return /^https:\/\//i.test(u || "") ? u : "#"; };
  if (/[?&]embed=1/.test(location.search)) document.body.classList.add("embed");

  var FILTERS = [["all", "All parties"], ["seattle", "Seattle and Northwest"], ["clip", "Has a clip"]];
  var servers = [];
  var st = { view: "list", filter: "all", q: "", sortKey: "since", sortDir: 1, sel: null, tab: "photos", open: null };

  fetch("data.json").then(function (r) { return r.json(); }).then(function (d) { servers = d.servers || []; draw(); })
    .catch(function () { $("#main").innerHTML = '<div class="empty">Could not load the archive data.</div>'; });

  function rows() {
    var q = st.q.trim().toLowerCase();
    var out = servers.filter(function (s) {
      if (st.filter === "seattle" && !s.seattle) return false;
      if (st.filter === "clip" && !(s.clips || []).length) return false;
      return !q || (s.name + " " + s.place + " " + s.blurb).toLowerCase().indexOf(q) >= 0;
    });
    var k = st.sortKey, d = st.sortDir;
    function val(s) { return k === "photos" ? (s.photos || []).length : k === "clips" ? (s.clips || []).length : k === "notes" ? (s.writing || []).length : k === "since" ? s.since : String(s[k] || "").toLowerCase(); }
    out.sort(function (a, b) { var x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * d; });
    return out;
  }

  function draw() {
    if (st.view === "list") drawList();
    else if (st.view === "joining") drawJoining();
    else drawRoom();
  }

  function toolbar(list) {
    var t = $("#toolbar"); t.innerHTML = "";
    if (list) {
      var join = el("button", "xp", "Join"); join.id = "join"; join.disabled = !st.sel; join.onclick = function () { joinParty(st.sel); }; t.appendChild(join);
      var inp = el("input"); inp.placeholder = "Search the parties"; inp.value = st.q; inp.setAttribute("aria-label", "Search");
      inp.oninput = function () { st.q = inp.value; renderList(); }; t.appendChild(inp);
      FILTERS.forEach(function (f) { var c = el("button", "chip" + (st.filter === f[0] ? " on" : ""), f[1]); c.onclick = function () { st.filter = f[0]; draw(); }; t.appendChild(c); });
    } else {
      var back = el("button", "xp", "\u25C0 Server list"); back.onclick = function () { st.view = "list"; draw(); }; t.appendChild(back);
    }
  }

  function drawList() {
    toolbar(true);
    var m = $("#main"); m.innerHTML = "";
    var list = el("div", "list"); list.id = "list"; m.appendChild(list);
    var det = el("div", "detail"); det.id = "detail"; m.appendChild(det);
    renderList();
  }

  function renderList() {
    var rs = rows(), list = $("#list"); if (!list) return;
    if (st.sel && !rs.some(function (r) { return r.id === st.sel; })) st.sel = null;
    if (!st.sel && rs.length) st.sel = rs[0].id;
    var cols = [["name", "Party", "30%"], ["place", "Where", "28%"], ["since", "Since", "9%"], ["photos", "Photos", "10%"], ["clips", "Clips", "9%"], ["notes", "Writing", "14%"]];
    var h = "<table><thead><tr>" + cols.map(function (c) { return '<th data-k="' + c[0] + '" style="width:' + c[2] + '" class="' + (st.sortKey === c[0] ? "sorted" + (st.sortDir < 0 ? " desc" : "") : "") + '">' + c[1] + "</th>"; }).join("") + "</tr></thead><tbody>";
    rs.forEach(function (s) { h += '<tr data-id="' + esc(s.id) + '" class="' + (s.id === st.sel ? "sel" : "") + '"><td>' + esc(s.name) + "</td><td>" + esc(s.place) + '</td><td>' + esc(s.since) + '</td><td class="num">' + (s.photos || []).length + '</td><td class="num">' + (s.clips || []).length + '</td><td class="num">' + (s.writing || []).length + "</td></tr>"; });
    h += "</tbody></table>"; if (!rs.length) h += '<div class="empty">No parties match.</div>';
    list.innerHTML = h;
    [].forEach.call(list.querySelectorAll("th"), function (th) { th.onclick = function () { var k = th.dataset.k; st.sortDir = st.sortKey === k ? -st.sortDir : 1; st.sortKey = k; renderList(); }; });
    [].forEach.call(list.querySelectorAll("tr[data-id]"), function (tr) {
      tr.onclick = function () { st.sel = tr.dataset.id; renderList(); };
      tr.ondblclick = function () { joinParty(tr.dataset.id); };
    });
    var j = $("#join"); if (j) j.disabled = !st.sel;
    var s = byId(st.sel), det = $("#detail");
    det.innerHTML = s ? "<h3>" + esc(s.name) + '</h3><p>' + esc(s.blurb) + '</p><p class="muted small">' + esc(s.place) + " \u00B7 since " + esc(s.since) + (s.bring_own_computer ? " \u00B7 bring your own computer" : "") + "</p>" : '<p class="muted">Pick a party and press Join.</p>';
    $("#st-left").textContent = rs.length + (rs.length === 1 ? " party" : " parties");
  }

  function byId(id) { for (var i = 0; i < servers.length; i++) if (servers[i].id === id) return servers[i]; return null; }

  function joinParty(id) {
    var s = byId(id); if (!s) return;
    st.open = s; st.view = "joining"; st.tab = "photos"; draw();
    setTimeout(function () { if (st.view === "joining") { st.view = "room"; draw(); } }, 900);
  }

  function drawJoining() {
    toolbar(false);
    var m = $("#main"); m.innerHTML = '<div class="join"><div><b>Connecting to ' + esc(st.open.name) + '...</b><div class="bar"><i></i></div></div></div>';
    $("#st-left").textContent = "Connecting";
  }

  function drawRoom() {
    toolbar(false);
    var s = st.open, m = $("#main"); m.innerHTML = "";
    var room = el("div", "room");
    room.appendChild(el("div", "head", "<h2>" + esc(s.name) + '</h2><span class="muted">' + esc(s.place) + " \u00B7 since " + esc(s.since) + "</span>"));
    var tabs = el("div", "tabs");
    [["photos", "Photos (" + (s.photos || []).length + ")"], ["video", "Video (" + (s.clips || []).length + ")"], ["writing", "Writing (" + (s.writing || []).length + ")"]].forEach(function (t) {
      var b = el("button", "tab" + (st.tab === t[0] ? " on" : ""), esc(t[1])); b.onclick = function () { st.tab = t[0]; drawRoom(); }; tabs.appendChild(b);
    });
    room.appendChild(tabs);
    var pane = el("div", "pane");
    if (st.tab === "photos") pane.innerHTML = photos(s); else if (st.tab === "video") pane.innerHTML = video(s); else pane.innerHTML = writing(s);
    room.appendChild(pane); m.appendChild(room);
    [].forEach.call(pane.querySelectorAll("button[data-clip]"), function (b) { b.onclick = function () { play(s.clips[+b.dataset.clip]); }; });
    $("#st-left").textContent = "Joined " + s.name;
  }

  function photos(s) {
    if (!(s.photos || []).length) return '<p class="muted">No photos recorded for this party yet.</p>';
    return '<p class="muted small">These stay links. Each one opens at the place that holds it, and its rights are not yet checked.</p>' + s.photos.map(function (p) {
      return '<div class="item"><h3>' + esc(p.title) + '</h3><p>' + esc(p.holder) + (p.detail ? " \u00B7 " + esc(p.detail) : "") + '<span class="badge ask">Rights: not yet checked</span></p><p><a href="' + esc(safe(p.url)) + '" target="_blank" rel="noopener noreferrer">Open at the holder</a></p></div>';
    }).join("");
  }

  function video(s) {
    if (!(s.clips || []).length) return '<p class="muted">No clips for this party yet. A clip is only added once it is public domain or cleared.</p>';
    return s.clips.map(function (c, i) {
      return '<div class="item"><h3>' + esc(c.title) + '</h3><p>' + esc(c.by) + " \u00B7 " + esc(c.length) + '<span class="badge ' + (c.playable ? "cc" : "ask") + '">' + esc(c.rights) + '</span></p><div class="row-actions">' +
        (c.playable ? '<button class="xp" data-clip="' + i + '">Play in Media Player 7</button>' : "") +
        '<a href="' + esc(safe(c.holder_url)) + '" target="_blank" rel="noopener noreferrer">See it at the holder</a></div></div>';
    }).join("");
  }

  function writing(s) {
    if (!(s.writing || []).length) return '<p class="muted">Nothing written yet.</p>';
    return '<p>' + esc(s.blurb) + '</p>' + s.writing.map(function (w) {
      return '<div class="item"><h3>' + esc(w.title) + '</h3><p>' + esc(w.text) + '</p><p class="muted small">Source: ' + esc(w.source) + '</p></div>';
    }).join("");
  }

  // Opens the clip in the desktop's Media Player 7. Opened on its own (no desktop), the clip opens in a new tab.
  function play(c) {
    var msg = { type: "lan:play", clip: { title: c.title, by: c.by, src: c.src } };
    if (window.parent && window.parent !== window) { try { window.parent.postMessage(msg, location.origin); return; } catch (e) {} }
    window.open(safe(c.src), "_blank", "noopener");
  }
})();
