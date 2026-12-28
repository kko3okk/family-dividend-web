/* trip-kit/near.js — 附近找（12/28）
   行程頁每天標題下、旅途模式卡片上的「附近找」：選在哪裡、找什麼 → 開 Google 地圖（評分、營業時間都是即時的），
   或把地點、時間、當天行程整理成一句話帶去 Claude App 問。
   不放金鑰、不接 AI、不存地圖資料；也不把手機定位寫進網址（「我現在的位置」交給 Google 地圖自己定位）。
   網址加 #near 會直接打開。訪客只看得到 Google 地圖那一半。要在 trip.js、now.js 之後載入。 */
(function () {
  if (typeof TRIP === "undefined" || !TRIP.days || !window.tripGuide) return;
  var JP = (TRIP.tz == null ? 9 : TRIP.tz) === 9, guest = /[?&]guest=1/.test(location.search);
  try { guest = guest || sessionStorage.getItem("tripGuest") === "1"; } catch (e) {}
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  /* [按鈕, 日文搜尋字, 中文搜尋字, 是不是吃的] */
  var KIND = [["🍜 拉麵", "ラーメン", "拉麵", 1], ["🍽️ 吃飯", "レストラン", "餐廳", 1], ["☕ 咖啡", "カフェ", "咖啡廳", 1], ["🍰 甜點", "スイーツ", "甜點", 1],
    ["🏪 超商", "コンビニ", "便利商店"], ["💊 藥妝", "ドラッグストア", "藥妝店"], ["🧸 扭蛋", "ガチャガチャ専門店", "扭蛋"], ["🎁 卡牌", "トレカ ショップ", "卡牌店"],
    ["🛍️ 百貨", "デパート", "百貨公司"], ["🧳 寄物櫃", "コインロッカー", "寄物櫃"], ["💴 提款機", "ATM", "提款機"], ["🚇 車站", "駅", "車站"]];
  var css = document.createElement("style");
  css.textContent =
    ".nr-open{display:inline-flex;align-items:center;gap:5px;min-height:42px;padding:0 16px;margin:0 0 10px;border:0;border-radius:999px;background:rgba(255,255,255,.86);color:var(--ink);font:inherit;font-size:14px;font-weight:500;cursor:pointer}" +
    ".nr h5{font-size:14px;font-weight:500;color:var(--mut);margin:14px 0 8px}" +
    ".nr-p{display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:0 16px 4px;scrollbar-width:none}.nr-p::-webkit-scrollbar{display:none}" +
    ".nr-p button{flex:none;max-width:230px;min-height:42px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}" +
    ".nr-p button[aria-pressed=true]{background:#19191C;border-color:#19191C;color:#fff}" +
    ".nr-k{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}" +
    ".nr-k a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:72px;border-radius:16px;background:#fff;color:var(--ink)!important;font-size:13.5px;text-decoration:none;text-align:center}.nr-k a span{display:grid;place-items:center}.nr-k a svg{width:24px;height:24px;margin:0!important}#gdBox .gd:has(.nr){background:var(--paper)}#gdBox .gd:has(.nr) .gd-x{background:#fff;color:var(--ink)}" +
    ".nr-q{display:flex;gap:8px}.nr-q input{flex:1;min-width:0;min-height:46px;border:1px solid var(--line);border-radius:14px;background:#fff;padding:0 14px;font:inherit;font-size:16px;color:var(--ink)}" +
    ".nr-b{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.nr-b.one{grid-template-columns:1fr}.nr-b a{display:flex;align-items:center;justify-content:center;gap:5px;min-height:48px;border-radius:999px;font-size:15px;font-weight:500;text-decoration:none;background:#fff;color:var(--ink)!important;border:1px solid var(--line)}.nr-b a.go{background:#19191C;border-color:#19191C;color:#fff!important}" +
    ".nr-n{font-size:13px;line-height:1.6;color:var(--mut);margin-top:10px}";
  document.head.appendChild(css);

  var tpl = document.createElement("template"); tpl.id = "guide-near"; tpl.setAttribute("data-title", "附近找"); tpl.innerHTML = '<div class="nr"></div>'; document.body.appendChild(tpl);
  var S = { day: 1, at: "", q: "" };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  function now() {
    var f = location.search.match(/[?&]now=(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/); if (f) return { d: f[1], t: f[2] || "09:00" };
    var t = new Date(Date.now() + (TRIP.tz == null ? 9 : TRIP.tz) * 3600000); return { d: t.toISOString().slice(0, 10), t: pad(t.getUTCHours()) + ":" + pad(t.getUTCMinutes()) };
  }
  var today = function () { return TRIP.days.indexOf(now().d) + 1; };
  function name(it) {     // 標題：去掉標籤、時間、「晚餐：」和圖示
    var s = ""; [].forEach.call(it.querySelector(".label").childNodes, function (n) { if (n.nodeType === 3) s += n.nodeValue; else if (n.nodeType === 1 && !(n.getAttribute("class") || "") && !/svg/i.test(n.tagName)) s += n.textContent; });
    return s.replace(/\d{1,2}:\d{2}(\s*[–\-~]\s*\d{1,2}:\d{2})?/g, "").replace(/\s+/g, " ").trim();
  }
  function stops(day) {
    var b = [].filter.call(document.querySelectorAll(".day-block"), function (x) { var g = x.querySelector(".day-badge"); return g && g.textContent.trim() === "D" + day; })[0], seen = {}, out = [];
    if (b) [].forEach.call(b.querySelectorAll(".item[data-nav]"), function (it) {
      var q = it.getAttribute("data-nav"); if (seen[q]) return; seen[q] = 1;
      var t = name(it), m = it.querySelector(".label").textContent.match(/\d{1,2}:\d{2}/), cb = it.querySelector(".cb");
      out.push({ q: q, t: /→/.test(t) ? q : t, full: t, at: m ? m[0] : (it.getAttribute("data-t") || ""), on: !!cb && cb.classList.contains("checked") });
    });
    return out;
  }
  function hotel() { var c = {}, top = ""; [].forEach.call(document.querySelectorAll(".item[data-nav]"), function (i) { var q = i.getAttribute("data-nav"); c[q] = (c[q] || 0) + 1; if (!top || c[q] > c[top]) top = q; }); return c[top] >= 3 ? top : ""; }
  var gmap = function (k) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent((S.at ? S.at + (JP ? " 付近 " : " 附近 ") : "") + k); };
  function ask(k, food) {
    var live = today() === S.day, n = now(), d = TRIP.days[S.day - 1] || n.d, w = "日一二三四五六"[new Date(d + "T00:00:00Z").getUTCDay()];
    var list = stops(S.day), at = list.filter(function (x) { return x.q === S.at; })[0], rest = list.filter(function (x) { return !x.on && x.q !== S.at && x.q !== hotel() && !(live && x.at && ("0" + x.at).slice(-5) < n.t); }).map(function (x) { return (x.at ? x.at + " " : "") + x.full; });
    return "https://claude.ai/new?q=" + encodeURIComponent(
      (live ? "我們兩個人正在旅行，當地時間 " + d + "（" + w + "）" + n.t + "。" : "幫我們兩個人規劃旅行，日期是 " + d + "（" + w + "）" + (at && at.at ? "，" + at.at + " 左右" : "") + "。") +
      "位置：" + (S.at ? "「" + S.at + "」附近" : "我現在的位置（請用手機定位，讀不到就問我）") + "。想找：" + k + "。\n" +
      "請查 Google 地圖的評分、評論數、營業時間和步行時間，列 3 個，先排除那個時間沒開的。" + (JP && food ? "吃的要附 Tabelog 分數，查不到分數的不要推薦。" : JP ? "如果是吃的，要附 Tabelog 分數，查不到分數的不要推薦。" : "") +
      "每個附 Google 地圖連結，最後說你會選哪一個。" + (rest.length ? (live ? "\n今天接下來的行程：" : "\n當天其他行程：") + rest.slice(0, 8).join("、") + "。不要跟這些重複，也不要耽誤到。" : ""));
  }
  function draw() {
    var box = document.querySelector("#gdBox .nr"); if (!box) return;
    var h = hotel(), list = stops(S.day).filter(function (x) { return x.q !== h; });
    var chip = function (v, t) { return '<button type="button" data-at="' + esc(v) + '" aria-pressed="' + (S.at === v) + '">' + esc(t) + "</button>"; };
    box.innerHTML = "<h5>在哪裡（第 " + S.day + " 天）</h5><div class=\"nr-p\">" + chip("", "我現在的位置") + (h ? chip(h, "飯店") : "") + list.map(function (x) { return chip(x.q, x.t); }).join("") + "</div>" +
      '<h5>找什麼</h5><div class="nr-k">' + KIND.map(function (k) { var i = k[0].indexOf(" "); return '<a href="' + esc(gmap(JP ? k[1] : k[2])) + '" target="_blank" rel="noopener"><span>' + k[0].slice(0, i) + "</span>" + esc(k[0].slice(i + 1)) + "</a>"; }).join("") + "</div>" +
      '<h5>自己打</h5><div class="nr-q"><input id="nrQ" aria-label="想找什麼" placeholder="例如：不用排隊的湯咖哩" value="' + esc(S.q) + '"></div>' +
      '<div class="nr-b' + (guest ? " one" : "") + '"><a data-go="map" target="_blank" rel="noopener">📍 Google 地圖</a>' + (guest ? "" : '<a class="go" data-go="ask" target="_blank" rel="noopener noreferrer">💬 問 Claude</a>') + "</div>" +
      '<p class="nr-n">上面的圖示直接開 Google 地圖，評分和營業時間以地圖顯示為準。' + (guest ? "" : "問 Claude 會一起帶上地點、時間和當天行程，請它挑 3 個。") + "</p>";
    links(); var on = box.querySelector("[aria-pressed=true]"); if (on && S.at) on.parentNode.scrollLeft = on.offsetLeft - 60;
  }
  function links() {
    var m = document.querySelector('#gdBox [data-go="map"]'), a = document.querySelector('#gdBox [data-go="ask"]'), k = S.q.trim();
    if (m) m.href = gmap(k || (JP ? "レストラン" : "餐廳")); if (a) a.href = ask(k || "好吃的餐廳", !k);
  }
  function open(day, at) {
    var t = today(), tab = document.querySelector(".dtab.on[data-k^=D]");
    S.day = day || t || (tab ? +tab.getAttribute("data-k").slice(1) : 1) || 1;
    var l = stops(S.day), h = hotel(); S.at = at != null ? at : t === S.day ? "" : ((l.filter(function (x) { return x.q !== h; })[0] || {}).q || h || "");
    window.tripGuide("near"); draw();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-near]");
    if (b) { e.preventDefault(); open(+b.getAttribute("data-near") || 0, b.hasAttribute("data-near-at") ? b.getAttribute("data-near-at") : null); return; }
    var c = e.target.closest && e.target.closest("#gdBox [data-at]"); if (c) { var x = c.parentNode.scrollLeft; S.at = c.getAttribute("data-at"); draw(); document.querySelector("#gdBox .nr-p").scrollLeft = x; }
  });
  document.addEventListener("input", function (e) { if (e.target.id === "nrQ") { S.q = e.target.value; links(); } });
  document.addEventListener("keydown", function (e) { if (e.target.id === "nrQ" && e.key === "Enter" && !e.isComposing) e.target.blur(); });
  [].forEach.call(document.querySelectorAll(".day-block"), function (b) {
    var g = b.querySelector(".day-badge"), m = g && g.textContent.trim().match(/^D(\d+)$/), hd = b.querySelector(".day-header"); if (!m || !hd || !b.querySelector("[data-nav]")) return;
    var n = document.createElement("button"); n.type = "button"; n.className = "nr-open"; n.setAttribute("data-near", m[1]); n.textContent = "📍 附近找"; hd.parentNode.insertBefore(n, hd.nextSibling);
  });
  if (location.hash === "#near") open();
})();
