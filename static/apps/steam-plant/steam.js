/* Steam Plant Archive. Plain script, no libraries. Reads data.json (replace that file with the real export). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  if (/[?&](embed=1|chrome=0)/.test(location.search)) document.body.classList.add("embed");

  var ROOMS = ["Image Room", "Timeline & Record", "Rights check", "Sources", "About"];
  var FILTERS = [["all", "All"], ["public", "Public domain"], ["cc", "CC licensed"], ["ask", "Ask before use"], ["link", "Link only"]];
  var CLASS_NAME = { public: "Public domain / no known restrictions", cc: "CC licensed", ask: "Ask before use", link: "Link only" };
  var data = { records: [], timeline: [], counts: {} };
  var st = { room: 0, filter: "all", q: "", sortKey: "title", sortDir: 1, sel: null };

  function load() {
    fetch("data.json").then(function (r) { return r.json(); }).then(function (d) { data = d; drawSide(); draw(); })
      .catch(function () { $("#room").innerHTML = '<div class="page">Could not load the archive data.</div>'; });
  }

  function drawSide() {
    var s = $("#side"); s.innerHTML = "";
    ROOMS.forEach(function (name, i) {
      var b = el("button", i === st.room ? "on" : "", esc(name)); b.onclick = function () { st.room = i; st.sel = null; drawSide(); draw(); }; s.appendChild(b);
    });
    var c = data.counts || {};
    s.appendChild(el("div", "count", (c.records || data.records.length).toLocaleString() + " records<br>" + (c.sets || 0) + " sets"));
    if (data.sample) s.appendChild(el("div", "sample", "Sample data. The real records replace this file."));
  }

  function filtered() {
    var q = st.q.trim().toLowerCase();
    var rows = data.records.filter(function (r) {
      if (st.filter !== "all" && r.rights_class !== st.filter) return false;
      return !q || (r.title + " " + r.holder + " " + r.rights_label + " " + (r.note || "")).toLowerCase().indexOf(q) >= 0;
    });
    var k = st.sortKey, d = st.sortDir;
    rows.sort(function (a, b) { return String(a[k] || "").localeCompare(String(b[k] || ""), undefined, { sensitivity: "base" }) * d; });
    return rows;
  }

  function imageRoom(room) {
    var tool = el("div", "tool"); var inp = el("input"); inp.placeholder = "Search the archive"; inp.value = st.q; inp.setAttribute("aria-label", "Search");
    inp.oninput = function () { st.q = inp.value; renderList(); }; tool.appendChild(inp); room.appendChild(tool);
    var chips = el("div", "chips");
    FILTERS.forEach(function (f) { var c = el("button", "chip" + (st.filter === f[0] ? " on" : ""), f[1]); c.onclick = function () { st.filter = f[0]; draw(); }; chips.appendChild(c); });
    room.appendChild(chips);
    var list = el("div", "list"); list.id = "list"; room.appendChild(list);
    var det = el("div", "detail"); det.id = "detail"; room.appendChild(det);
    renderList();
  }

  function renderList() {
    var rows = filtered(), list = $("#list"); if (!list) return;
    if (st.sel && !rows.some(function (r) { return r.id === st.sel; })) st.sel = null;
    if (!st.sel && rows.length) st.sel = rows[0].id;
    var cols = [["title", "Title", "35%"], ["holder", "Holder", "24%"], ["rights_label", "Rights label", "23%"], ["use", "Use", "18%"]];
    var h = "<table><thead><tr>" + cols.map(function (c) { return '<th data-k="' + c[0] + '" style="width:' + c[2] + '" class="' + (st.sortKey === c[0] ? "sorted" + (st.sortDir < 0 ? " desc" : "") : "") + '">' + c[1] + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r) { h += '<tr data-id="' + esc(r.id) + '" class="' + (r.id === st.sel ? "sel" : "") + '" tabindex="-1"><td>' + esc(r.title) + "</td><td>" + esc(r.holder) + "</td><td>" + esc(r.rights_label) + "</td><td>" + esc(r.use) + "</td></tr>"; });
    h += "</tbody></table>"; if (!rows.length) h += '<div class="empty">No records match.</div>';
    list.innerHTML = h;
    list.querySelectorAll("th").forEach(function (t) { t.onclick = function () { var k = t.dataset.k; if (st.sortKey === k) st.sortDir = -st.sortDir; else { st.sortKey = k; st.sortDir = 1; } renderList(); }; });
    list.querySelectorAll("tbody tr").forEach(function (tr) { tr.onclick = function () { st.sel = tr.dataset.id; renderList(); }; });
    $("#st-left").textContent = rows.length + " of " + data.records.length + " records shown";
    detail(rows);
  }

  function detail(rows) {
    var d = $("#detail"), r = rows.filter(function (x) { return x.id === st.sel; })[0];
    if (!r) { d.innerHTML = '<div class="thumb">no image<br>embedded</div><div>Select a record to see its details.</div>'; return; }
    d.innerHTML = thumbHtml(r, "thumb") + '<div><h3>' + esc(r.title) + "</h3><p>" + esc(r.holder) + ' &middot; <span class="badge ' + esc(r.rights_class) + '">' + esc(r.rights_label) + "</span></p><p>" + esc(r.note || "") + "</p>" +
      (r.people_possible ? '<p><span class="badge ask">People may appear</span></p>' : "") +
      '<p><a href="' + esc(r.url) + '" class="open-link" data-id="' + esc(r.id) + '" target="_blank" rel="noopener noreferrer">Preview &amp; open at the holder &rarr;</a></p></div>';
    var a = $(".open-link", d); if (a) a.onclick = function (e) { e.preventDefault(); preview(r); };
  }

  /* Link preview. Opens before a visitor is sent to the holder. Thumbnails only for public / CC records that carry a "thumb" address;
     everything else gets the original placeholder drawing. Nothing is copied from the holder. */
  var PLACEHOLDER = '<svg viewBox="0 0 74 74" width="100%" height="100%" aria-hidden="true"><rect width="74" height="74" fill="#cfe0f5"/><rect y="52" width="74" height="22" fill="#9db3c9"/><rect x="14" y="26" width="34" height="28" fill="#7a5a48"/><rect x="48" y="14" width="9" height="40" fill="#6a4c3b"/><rect x="47" y="11" width="11" height="4" fill="#4d362a"/><g fill="#e8d9a8"><rect x="19" y="32" width="5" height="7"/><rect x="28" y="32" width="5" height="7"/><rect x="37" y="32" width="5" height="7"/></g><circle cx="58" cy="8" r="4" fill="#fff" opacity=".8"/><circle cx="64" cy="4" r="3" fill="#fff" opacity=".6"/></svg>';
  function thumbHtml(r, cls) {
    var ok = r.thumb && (r.rights_class === "public" || r.rights_class === "cc") && /^(https:\/\/|\.?\.?\/)/.test(r.thumb);
    return '<div class="' + cls + '">' + (ok ? '<img src="' + esc(r.thumb) + '" alt="" referrerpolicy="no-referrer" loading="lazy">' : PLACEHOLDER) + "</div>";
  }
  function preview(r) {
    closePreview();
    var ov = el("div", "ov"); ov.id = "ov";
    var kindText = r.kind === "set" ? "A set of images" : r.kind === "document" ? "A document" : "An image";
    ov.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-label="Link preview"><div class="dtitle"><span>Opening a link outside this archive</span><button class="x" aria-label="Close">x</button></div>' +
      '<div class="dbody">' + thumbHtml(r, "pthumb") + '<div class="ptext"><h3>' + esc(r.title) + "</h3><p class=\"muted\">" + esc(kindText) + " &middot; held by " + esc(r.holder) + "</p><p>" + esc(r.note || "No description yet.") + "</p>" +
      '<p><span class="badge ' + esc(r.rights_class) + '">' + esc(r.rights_label) + "</span>" + (r.people_possible ? ' <span class="badge ask">People may appear</span>' : "") + "</p>" +
      '<p class="muted small">This opens ' + esc(hostOf(r.url)) + " in a new tab. Nothing from it is copied here.</p></div></div>" +
      '<div class="dbtns"><button class="xp go">Open at the holder</button><button class="xp cancel">Cancel</button></div></div>';
    document.body.appendChild(ov);
    var go = $(".go", ov); go.focus();
    go.onclick = function () { window.open(r.url, "_blank", "noopener,noreferrer"); closePreview(); };
    $(".cancel", ov).onclick = closePreview; $(".x", ov).onclick = closePreview;
    ov.onclick = function (e) { if (e.target === ov) closePreview(); };
  }
  function closePreview() { var o = $("#ov"); if (o) o.remove(); }
  function hostOf(u) { try { return new URL(u).hostname; } catch (e) { return "the holder's page"; } }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePreview(); });

  function timeline(room) {
    var h = '<div class="list"><table><thead><tr><th style="width:16%">When</th><th>What</th><th style="width:14%">Status</th><th style="width:28%">Source</th></tr></thead><tbody>';
    data.timeline.forEach(function (t) { h += "<tr><td>" + esc(t.when) + "</td><td>" + esc(t.what) + '</td><td><span class="badge ' + esc(t.status) + '">' + esc(t.status) + "</span></td><td>" + esc(t.source) + "</td></tr>"; });
    room.innerHTML = h + "</tbody></table></div>" + '<div class="detail"><div>Facts are read from a source. Inferences are guesses from other evidence. Conflicts are open questions where sources disagree.</div></div>';
    $("#st-left").textContent = data.timeline.length + " entries";
  }

  function rightsCheck(room) {
    var counts = {}; data.records.forEach(function (r) { counts[r.rights_class] = (counts[r.rights_class] || 0) + 1; });
    var max = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }).concat([1]));
    var h = '<div class="page"><h2>Rights check</h2><p>Every record carries the rights label printed on its source page. The label is a statement from the holder, never a clearance. Nothing in the archive is copied or embedded.</p><div class="bars">';
    Object.keys(CLASS_NAME).forEach(function (k) { var n = counts[k] || 0; h += "<div><span style='width:230px'>" + esc(CLASS_NAME[k]) + "</span><i style='width:" + Math.round(n / max * 160) + "px'></i> " + n + "</div>"; });
    var ppl = data.records.filter(function (r) { return r.people_possible; }).length;
    room.innerHTML = h + "</div><p>Records flagged <b>People may appear</b>: " + ppl + ". Ask before any use.</p></div>";
    $("#st-left").textContent = data.records.length + " records checked";
  }

  function sources(room) {
    var by = {}; data.records.forEach(function (r) { by[r.holder] = (by[r.holder] || 0) + 1; });
    var h = '<div class="list"><table><thead><tr><th>Holder</th><th style="width:20%">Records</th></tr></thead><tbody>';
    Object.keys(by).sort().forEach(function (k) { h += "<tr><td>" + esc(k) + "</td><td>" + by[k] + "</td></tr>"; });
    room.innerHTML = h + "</tbody></table></div>";
    $("#st-left").textContent = Object.keys(by).length + " holders";
  }

  function about(room) {
    room.innerHTML = '<div class="page"><h2>Steam Plant Archive</h2><p>An archive of the history and images of the Georgetown Steam Plant. Each record points to the place that holds it, with the rights label found there.</p><p>Nothing is copied here. If a record is marked <b>Ask before use</b> or <b>Link only</b>, treat it that way.</p></div>';
    $("#st-left").textContent = "";
  }

  function draw() {
    var room = $("#room"); room.innerHTML = "";
    [imageRoom, timeline, rightsCheck, sources, about][st.room](room);
  }
  drawSide(); draw(); load();
})();
