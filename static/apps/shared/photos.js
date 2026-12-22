// Shared by Picture Viewer and Photostream: loads the photo list and builds printable sheets.
// Reads /json/library.json (format in content/LIBRARY.md): photos plus series. A series is called a set here.
// Nothing is shown to visitors for fields that are empty. ?demo=1 swaps in stand-in pictures so a preview works before real photos are in.
(function (g) {
  var DEMO = [
    ['Bliss', 'wallpapers/Bliss.jpg', 'one'], ['Ascent', 'wallpapers/Ascent.jpg', 'one'], ['Autumn', 'wallpapers/Autumn.jpg', 'one'], ['Azul', 'wallpapers/Azul.jpg', 'one'],
    ['Follow', 'wallpapers/Follow.jpg', 'two'], ['Friend', 'wallpapers/Friend.jpg', 'two'], ['Moonflower', 'wallpapers/Moonflower.jpg', 'two'], ['Radiance', 'wallpapers/Radiance.jpg', 'two'],
    ['Redmoondesert', 'wallpapers/Redmoondesert.jpg', 'three'], ['Tulips', 'wallpapers/Tulips.jpg', 'three'], ['Wind', 'wallpapers/Wind.jpg', 'three'], ['Winter', 'winter.jpg', 'three']
  ];

  function url(src, base) {
    if (!src) return '';
    if (/^(https?:)?\/\//i.test(src)) return src;
    if (base) return base.replace(/\/+$/, '') + '/' + src.replace(/^\/+/, '');
    return '/' + src.replace(/^\/+/, '');
  }

  // Turns one row of library.json into the shape the programs use.
  function norm(p, base) {
    var src = url(p.src, base);
    return { id: p.id || p.title || src, title: p.title || '', src: src, thumb: src, set: p.series || p.set || '', caption: p.caption || '', year: p.year || '', alt: p.alt || '', favorite: !!p.favorite, order: p.order || 0, added: p.added || '' };
  }

  function load() {
    var demo = /[?&]demo=1/.test(location.search);
    if (demo) {
      return Promise.resolve({
        sets: [{ name: 'Set one' }, { name: 'Set two' }, { name: 'Set three' }],
        photos: DEMO.map(function (d, i) { return norm({ id: d[0], title: d[0], src: '/files/' + d[1], series: 'Set ' + d[2], order: i, favorite: i % 5 === 0 }); })
      });
    }
    // The format is described in content/LIBRARY.md. A missing file or empty list is fine: callers show an empty state.
    return fetch('/json/library.json').then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (d) {
        var photos = (d.photos || []).filter(function (p) { return p && p.src && !p.outtake && (!p.sites || p.sites.indexOf('xp') >= 0); }).map(function (p) { return norm(p, d.media_base); });
        return { sets: d.series || [], photos: photos };
      });
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Layouts. "need" is how many pictures it uses. "page" is the paper in inches (Letter).
  var LAYOUTS = {
    zine: { label: 'Folded zine, 8 pages', need: 8, w: 11, h: 8.5, hint: 'One sheet, eight pages. Fold, make one cut, and it is a zine.', note: 'Dashed: fold. Red: cut.' },
    contact: { label: 'Contact sheet, 12 frames', need: 12, w: 8.5, h: 11, hint: 'Twelve frames on one page, numbered like a real contact sheet.', note: '' },
    fourbysix: { label: '4 x 6 with border', need: 1, w: 6, h: 4, hint: 'One picture, 4 x 6 inches, white border.', note: '' },
    wallet: { label: 'Wallets, 9 to a page', need: 1, w: 8.5, h: 11, hint: 'One picture nine times, wallet size. Cut on the dashed lines.', note: '' }
  };

  function img(p, style) { return p ? '<img src="' + esc(p.src) + '" alt="" style="' + (style || '') + '">' : ''; }

  // Returns the HTML of one sheet (inches), plus its size.
  function sheet(kind, photos, opts) {
    opts = opts || {};
    var L = LAYOUTS[kind], h = '';
    if (kind === 'zine') {
      // 4 x 2 panels. Top row upside down. Page order top: 5 4 3 2, bottom: 6 7 8 1.
      var order = [5, 4, 3, 2, 6, 7, 8, 1];
      for (var i = 0; i < 8; i++) {
        var page = order[i], col = i % 4, row = (i / 4) | 0, p = photos[page - 1];
        var cover = page === 1 && opts.name;
        h += '<div class="pn" style="left:' + col * 2.75 + 'in;top:' + row * 4.25 + 'in;' + (row === 0 ? 'transform:rotate(180deg)' : '') + '">' +
          '<div class="ph">' + img(p) + '</div>' + (cover ? '<div class="nm">' + esc(opts.name) + '</div>' : '') + '</div>';
      }
      h += '<div class="fold" style="left:0;top:4.25in;width:11in;height:0"></div>';
      for (var c = 1; c < 4; c++) h += '<div class="fold" style="left:' + c * 2.75 + 'in;top:0;width:0;height:8.5in"></div>';
      h += '<div class="cut" style="left:2.75in;top:4.25in;width:5.5in"></div>';
    } else if (kind === 'contact') {
      h += '<div class="cs-head">' + esc(opts.name || '') + '</div>';
      for (var j = 0; j < 12; j++) {
        var q = photos[j], x = 0.5 + (j % 3) * 2.5, y = 0.75 + ((j / 3) | 0) * 2.45;
        h += '<div class="fr" style="left:' + x + 'in;top:' + y + 'in"><div class="fi">' + img(q) + '</div><span>' + (q ? (j + 1) : '') + '</span></div>';
      }
    } else if (kind === 'fourbysix') {
      h += '<div class="b46">' + img(photos[0]) + '</div>';
    } else if (kind === 'wallet') {
      for (var k = 0; k < 9; k++) h += '<div class="wl" style="left:' + (0.5 + (k % 3) * 2.5) + 'in;top:' + (0.25 + ((k / 3) | 0) * 3.5) + 'in">' + img(photos[0]) + '</div>';
    }
    return '<div class="sheet ' + kind + '" style="width:' + L.w + 'in;height:' + L.h + 'in">' + h + '</div>';
  }

  var SHEET_CSS =
    '.sheet{position:relative;background:#fff;overflow:hidden;font:10pt Arial,Helvetica,sans-serif;color:#000}' +
    '.sheet img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.zine .pn{position:absolute;width:2.75in;height:4.25in}' +
    '.zine .ph{position:absolute;left:.15in;top:.15in;right:.15in;bottom:.15in;background:#eee}' +
    '.zine .nm{position:absolute;left:.15in;right:.15in;bottom:.15in;background:#fff;padding:.05in .08in;font-size:9pt}' +
    '.fold{position:absolute;border:0 dashed #888;border-top-width:1px;border-left-width:1px}' +
    '.cut{position:absolute;height:0;border-top:2px solid #d00}' +
    '.contact{background:#111;color:#e6e6e6}' +
    '.contact .cs-head{position:absolute;left:.5in;top:.3in;font-size:11pt}' +
    '.contact .fr{position:absolute;width:2.3in;height:2.35in}' +
    '.contact .fi{width:2.3in;height:1.9in;background:#222}' +
    '.contact .fr span{position:absolute;left:0;top:1.95in;font-size:9pt;color:#e8b44a}' +
    '.b46{position:absolute;inset:.2in}' +
    '.wl{position:absolute;width:2.5in;height:3.5in;padding:.08in;box-sizing:border-box;border:1px dashed #888}';

  // Opens the browser's print box (it also offers "Save as PDF") for a sheet.
  function print(kind, photos, opts) {
    var L = LAYOUTS[kind];
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>Print</title><style>@page{size:' + L.w + 'in ' + L.h + 'in;margin:0}html,body{margin:0}' +
      '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}' + SHEET_CSS + '</style></head><body>' + sheet(kind, photos, opts) + '</body></html>');
    d.close();
    var imgs = d.images, left = imgs.length, done = false;
    function go() { if (done) return; done = true; f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function () { f.remove(); }, 60000); }
    if (!left) return go();
    for (var i = 0; i < imgs.length; i++) { if (imgs[i].complete) left--; else imgs[i].onload = imgs[i].onerror = function () { if (--left <= 0) go(); }; }
    if (left <= 0) go();
    setTimeout(go, 8000);
  }

  // Draws a contact sheet to a canvas and saves it as a picture. Falls back to false if the browser blocks the pixels.
  function savePicture(photos, name) {
    var W = 1700, H = 2200, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    c.fillStyle = '#111'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#e6e6e6'; c.font = '28px Arial'; c.fillText(name || '', 100, 80);
    var loads = photos.slice(0, 12).map(function (p, i) {
      return new Promise(function (res, rej) {
        var im = new Image(); im.crossOrigin = 'anonymous';
        im.onload = function () {
          var x = 100 + (i % 3) * 500, y = 150 + ((i / 3) | 0) * 490, w = 460, h = 380;
          var s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
          c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
          c.fillStyle = '#e8b44a'; c.font = '22px Arial'; c.fillText(String(i + 1), x, y + 410);
          res();
        };
        im.onerror = rej; im.src = p.src;
      });
    });
    return Promise.all(loads).then(function () {
      return new Promise(function (res, rej) {
        try { cv.toBlob(function (b) { if (!b) return rej(); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'contact-sheet.png'; document.body.appendChild(a); a.click(); a.remove(); res(); }, 'image/png'); } catch (e) { rej(e); }
      });
    });
  }

  g.Photos = { load: load, esc: esc, LAYOUTS: LAYOUTS, sheet: sheet, SHEET_CSS: SHEET_CSS, print: print, savePicture: savePicture };
})(window);
