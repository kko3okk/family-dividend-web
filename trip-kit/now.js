/* trip-kit/now.js — 旅途模式（12/26）
   1. 旅行期間打開行程頁，最上面直接顯示「現在／下一站」：導航、怎麼去、備案、完成。平常不顯示。
      出發前想先看樣子：網址加 ?now=2027-04-19T12:30（當地時間）。
   2. 有 data-nav 的項目，標題後面加「導航」（開 Google 地圖）。
   項目屬性：data-nav="地圖搜尋字"；標題沒寫時間的用 data-t="13:00"（畫面顯示「約 13:00」）。
   判斷：標題或 data-t 的時間到了就算「現在」；打勾或過了結束時間（11:00–13:00）就往下一個走。
   要在 trip.js、日期切換程式之後載入。 */
(function () {
  if (typeof TRIP === "undefined" || !TRIP.days) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var gmap = function (q) { return "https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=" + encodeURIComponent(q); };
  var css = document.createElement("style");
  css.textContent =
    ".navbtn{display:inline-block;margin-left:5px;padding:1px 8px;border-radius:999px;background:var(--mizu,#CFE8F1);color:var(--brown,#5D3713)!important;font-size:11px;text-decoration:none!important;vertical-align:middle;white-space:nowrap}" +
    ".tn{margin:12px 0 14px;padding:14px;border-radius:20px;background:var(--card,#fff);color:var(--ink,#3E3A39);box-shadow:0 2px 10px rgba(93,55,19,.10)}" +
    ".tn-h{display:flex;align-items:baseline;gap:8px;font-size:13px;color:var(--brown,#5D3713);font-weight:600}.tn-h small{margin-left:auto;font-weight:600}" +
    ".tn-s{padding:10px 0 0}.tn-s+.tn-s{margin-top:12px;border-top:1px dashed #E3D6BC}" +
    ".tn-k{font-size:12.5px;font-weight:600;color:var(--brown,#5D3713)}.tn-k b{font-size:15px;margin-left:6px}" +
    ".tn-t{font-size:18px;font-weight:600;line-height:1.4;margin:2px 0 8px}.tn-s.next .tn-t{font-size:16px}" +
    ".tn-a{display:flex;flex-wrap:wrap;gap:8px}.tn-a a,.tn-a button,.tn-f a,.tn-f button{min-height:44px;padding:0 16px;border-radius:999px;border:1.5px solid #DCCBA6;background:transparent;color:var(--brown,#5D3713);font-family:inherit;font-size:14.5px;font-weight:600;line-height:1;gap:4px;display:inline-flex;align-items:center;text-decoration:none;cursor:pointer}" +
    ".tn-a a.go{background:var(--brown,#5D3713);border-color:var(--brown,#5D3713);color:#fff}" +
    ".tn details{margin-top:6px;font-size:13.5px;line-height:1.7}.tn summary{min-height:36px;display:flex;align-items:center;gap:4px;cursor:pointer;color:var(--brown,#5D3713);font-weight:600}.tn summary::after{content:'▾';margin-left:4px}.tn details .r{display:block}" +
    ".tn-f{display:flex;gap:8px;margin-top:12px}.tn-f>*{flex:1;justify-content:center;padding:0 8px!important}";
  document.head.appendChild(css);

  /* 每個項目的導航 */
  [].forEach.call(document.querySelectorAll(".item[data-nav]"), function (it) {
    var lb = it.querySelector(".label"); if (!lb || lb.querySelector(".navbtn")) return;
    var a = document.createElement("a"); a.className = "navbtn"; a.target = "_blank"; a.rel = "noopener";
    a.href = gmap(it.getAttribute("data-nav")); a.textContent = "📍 導航";
    a.addEventListener("click", function (e) { e.stopPropagation(); });
    lb.appendChild(a);
  });

  var tz = (TRIP.tz == null ? 9 : TRIP.tz), fake = (location.search.match(/[?&]now=(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?/) || null);
  function now() {
    if (fake) return { d: fake[1], m: (+(fake[2] || 9)) * 60 + (+(fake[3] || 0)) };
    var t = new Date(Date.now() + tz * 3600000);
    return { d: t.toISOString().slice(0, 10), m: t.getUTCHours() * 60 + t.getUTCMinutes() };
  }
  var min = function (h, m) { return +h * 60 + +m; };
  /* 標題文字：只取標籤前面的字 */
  function title(it) {
    var s = ""; [].forEach.call(it.querySelector(".label").childNodes, function (n) {
      if (n.nodeType === 3) s += n.nodeValue; else if (n.nodeType === 1 && !/\b(tag|trbtn|altbtn|paybtn|gdbtn|navbtn)\b/.test(n.getAttribute("class") || "")) s += n.textContent;
    });
    return s.replace(/\s+/g, " ").trim();
  }
  /* 出發當天還在台灣的項目：data-tz="8"，換成當地時間再比 */
  function shift(it) { var z = it.getAttribute("data-tz"); return z == null ? 0 : (tz - z) * 60; }
  function read(day) {
    var block = [].filter.call(document.querySelectorAll(".day-block"), function (b) { var x = b.querySelector(".day-badge"); return x && x.textContent.trim() === "D" + day; })[0];
    return !block ? [] : [].filter.call(block.querySelectorAll(".item"), function (it) { return it.querySelector(".cb") && it.querySelector(".label"); }).map(function (it) {
      var t = title(it), r = t.match(/(\d{1,2}):(\d{2})(?:\s*[–\-~]\s*(\d{1,2}):(\d{2}))?/), dt = (it.getAttribute("data-t") || "").match(/^(\d{1,2}):(\d{2})$/);
      return { el: it, t: t.replace(/^\s*\d{1,2}:\d{2}(\s*[–\-~]\s*\d{1,2}:\d{2})?\s*/, "").replace(/\s*\d{1,2}:\d{2}(\s*[–\-~]\s*\d{1,2}:\d{2})?\s*(起)?\s*/, " ").trim(),
        at: r ? min(r[1], r[2]) + shift(it) : dt ? min(dt[1], dt[2]) : null, end: r && r[3] ? min(r[3], r[4]) : null,
        lab: r ? r[0].replace(/\s/g, "") : dt ? "約 " + dt[0] : "", on: it.querySelector(".cb").classList.contains("checked") };
    });
  }
  function pick(list, m) {
    var i = -1, open = function (x) { return !x.on && !(x.end != null && x.end <= m); };
    list.forEach(function (x, k) { if (x.at != null && x.at <= m) i = k; });
    var cur = null, k;
    for (k = Math.max(i, 0); k < list.length; k++) if (open(list[k])) { cur = k; break; }
    if (cur == null) return {};
    if (list[cur].at != null && list[cur].at > m) return { next: list[cur] };      // 還沒到時間
    for (k = cur + 1; k < list.length; k++) if (open(list[k])) return { cur: list[cur], next: list[k] };
    return { cur: list[cur] };
  }
  function stop(x, k, cls) {
    var nav = x.el.getAttribute("data-nav"), tr = x.el.querySelector(".transit"), al = x.el.querySelector(".altbox");
    return '<div class="tn-s ' + cls + '"><div class="tn-k">' + k + (x.lab ? "<b>" + esc(x.lab) + "</b>" : "") + '</div><div class="tn-t">' + esc(x.t) + "</div>" +
      '<div class="tn-a">' + (nav ? '<a class="go" href="' + esc(gmap(nav)) + '" target="_blank" rel="noopener">📍 導航</a>' : "") +
      (cls === "cur" ? '<button type="button" data-act="done">完成 ✓</button>' : "") + (nav && window.tripGuide ? '<button type="button" data-near="' + day + '" data-near-at="' + esc(nav) + '">附近找</button>' : "") + "</div>" +
      (tr ? "<details><summary>🚇 怎麼去</summary>" + tr.innerHTML + "</details>" : "") + (al ? "<details><summary>🔁 備案</summary>" + al.innerHTML + "</details>" : "") + "</div>";
  }
  var box = null, sig = "", curItem = null, day = 0, timer = null;
  function draw() {
    var n = now(), i = TRIP.days.indexOf(n.d);
    if (i < 0) { if (box) box.style.display = "none"; return; }
    day = i + 1;
    if (!box) {
      box = document.createElement("div"); box.className = "tn"; box.id = "tripNow";
      var nav = document.querySelector("nav.pages"); nav.parentNode.insertBefore(box, nav.nextSibling);
      box.addEventListener("click", function (e) {
        var b = e.target.closest("[data-act]"); if (!b) return;
        if (b.dataset.act === "done" && curItem && typeof window.toggle === "function") window.toggle(curItem.el.querySelector(".cb"));
        if (b.dataset.act === "day") { var t = document.querySelector('.dtab[data-k="D' + day + '"]'); if (t) t.click(); }
      });
      if (!fake) timer = setInterval(draw, 60000);
    }
    box.style.display = "";
    var list = read(day), p = pick(list, n.m), done = list.filter(function (x) { return x.on; }).length;
    var s = [n.d, p.cur && p.cur.t, p.next && p.next.t, done].join("|"); if (s === sig) return; sig = s;
    curItem = p.cur || null;
    var h = '<div class="tn-h">🎒 第 ' + day + " 天" + (fake ? "（預覽）" : "") + "<small>" + done + " / " + list.length + " 完成</small></div>";
    if (p.cur) h += stop(p.cur, "現在", "cur");
    if (p.next) h += stop(p.next, p.cur ? "下一站" : "接下來", "next");
    if (!p.cur && !p.next) {
      var tm = read(day + 1)[0];
      h += '<div class="tn-s"><div class="tn-t">今天的行程都走完了</div>' + (tm ? '<div class="tn-k">明天第一站<b>' + esc(tm.lab) + "</b></div><div>" + esc(tm.t) + "</div>" : "") + "</div>";
    }
    h += '<div class="tn-f"><button type="button" data-act="day">📋 今天完整行程</button><a href="map.html' + (/[?&]guest=1/.test(location.search) ? "?guest=1" : "") + "#D" + day + '">🗺️ 今天地圖</a></div>' +
      (document.getElementById("guide-sos") ? '<div class="tn-f"><button type="button" data-guide="sos">📞 急用聯絡・日文地址</button></div>' : "");
    box.innerHTML = h;
  }
  draw();
  if (box || !fake) {
    var mo = new MutationObserver(function () { if (box) draw(); });
    [].forEach.call(document.querySelectorAll(".day-block .cb"), function (c) { mo.observe(c, { attributes: true, attributeFilter: ["class"] }); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) draw(); });
  }
})();
