/* 行程頁「旅程預算」：已訂／旅途中／剩餘。資料讀同資料夾 journal-data.json
   （budget、budget_ref、fx 由 tools/sync_sheet.py 從 Google 試算表「旅程」分頁帶進來）。
   訪客連結看不到。頁面放 <div id="tripBudget"></div>，並在 trip.js 後面載入這支。 */
(function () {
  var box = document.getElementById('tripBudget');
  if (!box || !window.__tripAuthOK) return;
  function nt(n) { return 'NT$' + Math.round(n).toLocaleString('en-US'); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function draw(j) {
    var fx = +j.fx || 4.65, pre = 0, trip = 0;
    (j.prepaid || []).forEach(function (p) { pre += p.cur === 'JPY' ? p.amount / fx : +p.amount; });
    (j.receipts || []).forEach(function (r) { trip += (+r.total || 0) / fx; });
    var used = pre + trip, bud = +j.budget || 0, ref = j.budget_ref || null;
    if (!used && !bud) return;
    var max = Math.max(bud || (ref ? ref.total : 0), used) || 1, over = bud && used > bud;
    box.className = 'tbud';
    box.innerHTML = '<div class="tbud-h"><b>💰 旅程預算</b><span>' +
      (bud ? (over ? '超支 ' + nt(used - bud) : '還剩 ' + nt(bud - used)) : '還沒設定預算') + '</span></div>' +
      '<div class="tbud-bar"><i style="width:' + pre / max * 100 + '%;background:#A16207"></i><i style="width:' + trip / max * 100 + '%;background:' + (over ? '#BE123C' : '#16A34A') + '"></i></div>' +
      '<div class="tbud-r"><span>已訂 <b>' + nt(pre) + '</b></span><span>旅途中 <b>' + nt(trip) + '</b></span>' + (bud ? '<span>預算 <b>' + nt(bud) + '</b></span>' : '') + '</div>' +
      (ref ? '<div class="tbud-n">參考：' + esc(ref.name) + '全部花了 ' + nt(ref.total) + (bud ? '' : '（橫條先用這個當滿格）') + '</div>' : '');
  }
  function go() {
    fetch('journal-data.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(draw).catch(function () {});
  }
  if (window.tripIdle) window.tripIdle(go); else window.addEventListener('load', go);
})();
