/* Shared Folder. Plain script, no libraries.
   Searches the archive records already on the site (the Steam Plant data) and "downloads" a record card.
   Nothing is copied: a card holds the title, holder, rights label and the link to the holder. The picture stays where it is.
   Sample records are hidden from visitors. Add ?sample=1 to the address to preview with them. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  if (/[?&](embed=1|chrome=0)/.test(location.search)) document.body.classList.add("embed");
  var SHOW_SAMPLE = /[?&]sample=1/.test(location.search);

  // Add an archive here when its data file exists. Every file uses the Steam Plant record fields.
  var ARCHIVES = [{ name: "Steam Plant Archive", data: "/apps/steam-plant/data.json" }];

  var rows = [], st = { q: "", where: "all", key: "title", dir: 1, sel: null }, busy = {};
  var CLASS = { public: "Public domain", cc: "CC licensed", ask: "Ask before use", link: "Link only" };

  function loadAll() {
    return Promise.all(ARCHIVES.map(function (a) {
      return fetch(a.data).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
        .then(function (d) {
          if (d.sample && !SHOW_SAMPLE) return [];
          return (d.records || []).filter(function (r) { return r && r.title && /^https?:\/\//i.test(r.url || ""); })
            .map(function (r) { r.archive = a.name; return r; });
        });
    })).then(function (parts) { rows = [].concat.apply([], parts); });
  }
  function loadIntro() {
    return fetch("/json/library.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (d) {
      var w = ((d.words || {})["Shared Folder"] || []).filter(function (x) { return x && x.text && /^intro$/i.test(x.key); });
      if (w.length) { var b = $("#intro"); b.textContent = w[0].text; b.hidden = false; }
    });
  }

  function filtered() {
    var q = st.q.trim().toLowerCase();
    var out = rows.filter(function (r) {
      if (st.where !== "all" && r.archive !== st.where) return false;
      return !q || (r.title + " " + r.holder + " " + r.rights_label + " " + (r.note || "")).toLowerCase().indexOf(q) >= 0;
    });
    var k = st.key, d = st.dir;
    out.sort(function (a, b) { return String(a[k] || "").localeCompare(String(b[k] || ""), undefined, { sensitivity: "base" }) * d; });
    return out;
  }

  function draw() {
    var list = filtered(), box = $("#results");
    if (st.sel && !list.some(function (r) { return r.id === st.sel; })) st.sel = null;
    if (!rows.length) {
      box.innerHTML = ""; box.appendChild(el("div", "xp-empty", "No archives are shared yet."));
    } else if (!list.length) {
      box.innerHTML = ""; box.appendChild(el("div", "xp-empty", "No files match your search."));
    } else {
      var cols = [["title", "File name", "38%"], ["holder", "Held by", "24%"], ["rights_label", "Rights label", "26%"], ["kind", "Type", "12%"]];
      var h = "<table><thead><tr>" + cols.map(function (c) { return '<th data-k="' + c[0] + '" style="width:' + c[2] + '" class="' + (st.key === c[0] ? "sorted" + (st.dir < 0 ? " desc" : "") : "") + '">' + c[1] + "</th>"; }).join("") + "</tr></thead><tbody></tbody></table>";
      box.innerHTML = h;
      var tb = $("tbody", box);
      list.forEach(function (r) {
        var tr = el("tr", r.id === st.sel ? "sel" : ""); tr.dataset.id = r.id; tr.tabIndex = 0;
        [r.title, r.holder, r.rights_label, r.kind === "set" ? "Set" : r.kind === "document" ? "Document" : "Image"].forEach(function (t) { var td = el("td", "", t); td.title = t; tr.appendChild(td); });
        tr.onclick = function () { st.sel = r.id; draw(); };
        tr.ondblclick = function () { st.sel = r.id; download(r); };
        tr.onkeydown = function (e) { if (e.key === "Enter") download(r); else if (e.key === " ") { e.preventDefault(); st.sel = r.id; draw(); } };
        tb.appendChild(tr);
      });
      box.querySelectorAll("th").forEach(function (t) { t.onclick = function () { var k = t.dataset.k; if (st.key === k) st.dir = -st.dir; else { st.key = k; st.dir = 1; } draw(); }; });
    }
    var s = rows.filter(function (r) { return r.id === st.sel; })[0];
    $("#dl").disabled = !s; $("#open").disabled = !s;
    $("#sel-note").textContent = s ? (CLASS[s.rights_class] || "") + (s.people_possible ? " - people may appear" : "") : "";
    $("#st-left").textContent = rows.length ? list.length + " of " + rows.length + " files" : "0 files";
  }

  function card(r) {
    return ["RECORD CARD", "",
      "Title:   " + r.title,
      "Held by: " + r.holder,
      "Archive: " + r.archive,
      "Rights:  " + r.rights_label + (CLASS[r.rights_class] ? " (" + CLASS[r.rights_class] + ")" : ""),
      r.people_possible ? "People may appear in this record. Ask before any use." : "",
      r.note ? "Note:    " + r.note : "",
      "Link:    " + r.url, "",
      "This card is a record only. The original stays with " + r.holder + ". The rights label is the holder's statement, not a clearance.",
      "Saved " + new Date().toLocaleDateString()].filter(function (x, i, a) { return x !== "" || a[i - 1] !== ""; }).join("\r\n") + "\r\n";
  }
  function saveCard(r) {
    var a = el("a"); a.href = URL.createObjectURL(new Blob([card(r)], { type: "text/plain" }));
    a.download = (r.title.replace(/[^\w &.()-]/g, "").slice(0, 60).trim() || "record") + " - record card.txt";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function download(r) {
    if (busy[r.id]) return;
    busy[r.id] = true;
    var tr = el("tr"); var n = el("td", "", r.title); n.title = r.title; tr.appendChild(n);
    var pc = el("td"); var bar = el("div", "xp-bar"); var fill = el("i"); bar.appendChild(fill); pc.appendChild(bar); tr.appendChild(pc);
    var status = el("td", "", "Connecting..."); tr.appendChild(status);
    $("#xbody").insertBefore(tr, $("#xbody").firstChild);
    var t0 = Date.now(), total = 1100 + Math.random() * 700;
    var iv = setInterval(function () {
      var f = Math.min(1, (Date.now() - t0) / total);
      fill.style.width = Math.round(f * 100) + "%"; status.textContent = f < 0.15 ? "Connecting..." : Math.round(f * 100) + "%";
      if (f >= 1) { clearInterval(iv); busy[r.id] = false; status.textContent = "Saved record card"; saveCard(r); }
    }, 60);
  }
  function openHolder(r) { window.open(r.url, "_blank", "noopener,noreferrer"); }

  function sel() { return rows.filter(function (r) { return r.id === st.sel; })[0]; }
  $("#dl").onclick = function () { var r = sel(); if (r) download(r); };
  $("#open").onclick = function () { var r = sel(); if (r) openHolder(r); };
  $("#find").onsubmit = function (e) { e.preventDefault(); st.q = $("#q").value; draw(); };
  $("#q").oninput = function () { st.q = this.value; draw(); };
  $("#where").onchange = function () { st.where = this.value; draw(); };
  var sw = $("#where"); var o = el("option", "", "All archives"); o.value = "all"; sw.appendChild(o);
  ARCHIVES.forEach(function (a) { var x = el("option", "", a.name); x.value = a.name; sw.appendChild(x); });
  Promise.all([loadAll(), loadIntro()]).then(draw);
  draw();
})();
