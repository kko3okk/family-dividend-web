/* 行程頁「出發前」的訂位卡：日期、時段、怎麼訂、訂好沒。資料讀同資料夾 bookings.json（Claude 維護）。
   訪客看不到；沒有資料就不出現。頁面放 <div id="tripBook"></div>，在 trip.js 後面載入。 */
(function () {
  var box = document.getElementById('tripBook'); if (!box || !window.__tripAuthOK) return;
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var css = document.createElement('style');
  css.textContent = '.tbk{padding:14px;margin-bottom:14px;border-radius:20px;background:var(--card,#fff);color:var(--ink,#3E3A39)}.tbk-h{display:flex;font-size:15px;color:var(--brown,#5D3713)}.tbk-h span{margin-left:auto;font-size:13px}' +
    '.tbk-i{padding:10px 0;border-top:1px dashed #E3D6BC;font-size:13.5px;line-height:1.6}.tbk-h+.tbk-i,.tbk-n+.tbk-i{margin-top:8px}.tbk-i b{display:block;font-size:15px}.tbk-i em{float:right;font-style:normal;font-size:12px;padding:1px 9px;border-radius:99px;background:#FFF3C4;color:#5D3713}.tbk-i.ok em{background:#DDF0C2}' +
    '.tbk-a{display:flex;gap:8px;margin-top:6px}.tbk-a a{min-height:40px;padding:0 14px;display:inline-flex;align-items:center;border:1.5px solid #DCCBA6;border-radius:99px;color:var(--brown,#5D3713);font-weight:700;text-decoration:none}.tbk-n{font-size:12.5px;margin-top:4px}';
  document.head.appendChild(css);
  var md = function (s) { var p = s.split('-'); return +p[1] + '/' + +p[2]; };
  function draw(j) {
    var L = j.items || []; if (!L.length) return;
    var ok = L.filter(function (x) { return x.status === 'booked'; }).length;
    box.className = 'tbk';
    box.innerHTML = '<div class="tbk-h"><b>🍽️ 餐廳訂位</b><span>' + ok + ' / ' + L.length + ' 訂好</span></div>' +
      (ok < L.length && j.open_from ? '<div class="tbk-n">' + md(j.open_from) + ' 起開始訂；訂好把截圖傳給 Claude 就會更新</div>' : '') +
      L.map(function (x) {
        var b = x.status === 'booked';
        return '<div class="tbk-i' + (b ? ' ok' : '') + '"><em>' + (b ? '已訂' : '還沒訂') + '</em>' + esc(x.day) + '｜' + md(x.date) + ' ' + esc(x.time) + '｜' + esc(x.people) + ' 人<b>' + esc(x.name) + '</b>' +
          (b ? '' : esc(x.how) + (x.say ? '｜' + esc(x.say) : '') + '<div class="tbk-a"><a href="' + esc(x.url) + '" target="_blank" rel="noopener">訂位頁 ↗</a><a href="tel:+81' + esc(x.tel.replace(/^0/, '').replace(/-/g, '')) + '">📞 ' + esc(x.tel) + '</a></div>') + '</div>';
      }).join('');
  }
  function go() { fetch('bookings.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(draw).catch(function () {}); }
  if (window.tripIdle) window.tripIdle(go); else window.addEventListener('load', go);
})();
