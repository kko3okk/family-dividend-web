/* ═══ 家的旅程 · 外殼（2026-12-27 Chang：照喜歡的那個家庭 app 的排版）═══
   上方膠囊：今天｜自選｜家。「家」＝入口頁；中間那格每支手機自己選（設定 → 中間的分頁，localStorage midTab）。
   底部輸入框只做本機搜尋（頁面、卡片），其他內容帶去 Claude App，網站不接 AI、不用金鑰。
   切換分頁仍走 Health.setMode；換人仍走 #traveler（舊導覽列藏起來但保留，其他程式還在用）。 */
(function(){
"use strict";
const $ = id => document.getElementById(id), B = document.body;
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
const S = p => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${p}</svg>`;
const L = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  fin:    ["#d6336c", S('<path d="M4 7.500A2.500 2.500 0 0 1 6.500 5H17a1 1 0 0 1 1 1v1.500h.500A2.500 2.500 0 0 1 21 10v7.500a2.500 2.500 0 0 1-2.500 2.500h-12A2.500 2.500 0 0 1 4 17.500Zm12.500 5a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z" fill-rule="evenodd"/>')],
  health: ["#3f9a53", S('<path d="M8.300 8.200C6.500 3 17.500 3 15.700 8.200c2 1.200 3.300 3.300 3.300 5.800 0 2.500-1.200 4.700-3 6H8c-1.800-1.300-3-3.500-3-6 0-2.500 1.300-4.600 3.300-5.800Zm2-.800a7 7 0 0 1 3.400 0c.700-2.400-4.100-2.400-3.400 0Z" fill-rule="evenodd"/>')],
  home:   ["#c27a0a", S('<path d="M11.200 3.800a1.300 1.300 0 0 1 1.600 0l7.400 5.900c.900.700.400 2.100-.700 2.100H19V19a1.500 1.500 0 0 1-1.500 1.500H14.500V15a1 1 0 0 0-1-1h-3a1 1 0 0 0-1 1v5.500h-3A1.500 1.500 0 0 1 5 19v-7.200h-.500c-1.100 0-1.600-1.400-.700-2.100Z"/>')],
  tcg:    ["#7a55c7", S('<path d="M3.200 8.400 6 7.600l2.700 11.700-1.200.300a1.500 1.500 0 0 1-1.800-1.100L2.200 10.200a1.500 1.500 0 0 1 1-1.800Z" opacity=".55"/><path d="M9.300 4.200 18.500 3a1.600 1.600 0 0 1 1.800 1.400l1.500 12.200a1.600 1.600 0 0 1-1.400 1.800l-9.200 1.100a1.600 1.600 0 0 1-1.800-1.400L7.900 6a1.600 1.600 0 0 1 1.400-1.800Zm5.300 3.600-1 2.500-2.600.500 2 1.700-.400 2.700 2.300-1.400 2.500 1-.700-2.600 1.700-2-2.700-.200Z" fill-rule="evenodd"/>')],
  ball:   ["#d9622b", S('<path d="M11.200 3.040a9 9 0 0 0-5 2.100c2.900 1.700 4.700 4.200 5 6.900Zm1.600 0v9c.300-2.700 2.100-5.200 5-6.900a9 9 0 0 0-5-2.100ZM5.100 6.300a9 9 0 0 0-2.100 5h6.600c-.200-2-1.800-3.800-4.500-5Zm13.800 0c-2.700 1.200-4.300 3-4.500 5H21a9 9 0 0 0-2.100-5ZM3 12.800a9 9 0 0 0 2.100 5c2.700-1.200 4.300-3 4.500-5Zm11.400 0c.200 2 1.800 3.800 4.500 5a9 9 0 0 0 2.100-5Zm-3.200-.800c-.300 2.700-2.100 5.200-5 6.900a9 9 0 0 0 5 2.100Zm1.600 0v9a9 9 0 0 0 5-2.100c-2.900-1.700-4.700-4.200-5-6.900Z"/>')],
  travel: ["#1f86b5", S('<path d="M20.800 3.200c-.900-.900-2.500-.700-3.500.300L14 6.800 5.200 4.600a1 1 0 0 0-.950.250l-.7.700a.8.8 0 0 0 .150 1.250L10.500 10.300 7 13.800l-2.600-.400a.8.8 0 0 0-.7.230l-.5.5a.7.7 0 0 0 .130 1.100l3.100 1.850 1.850 3.100a.7.7 0 0 0 1.100.130l.5-.5a.8.8 0 0 0 .230-.7L9.700 16.500l3.500-3.500 3.500 6.800a.8.8 0 0 0 1.250.150l.7-.7a1 1 0 0 0 .250-.950L16.700 9.500 20.500 6.700c1-1 1.200-2.600.3-3.500Z"/>')],
  todo:   ["#b8860b", S('<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm4.700 6.700-5.200 5.600a1 1 0 0 1-1.450.020L7.300 12.600a1 1 0 0 1 1.400-1.420l2 1.950 4.530-4.830a1 1 0 0 1 1.470 1.400Z" fill-rule="evenodd"/>')],
  hold:   ["#7a55c7", S('<rect x="4" y="12" width="4" height="8" rx="1.300"/><rect x="10" y="8" width="4" height="12" rx="1.300"/><rect x="16" y="4" width="4" height="16" rx="1.300"/>')],
  adv:    ["#d6476b", S('<path d="M12 5a10 10 0 0 0-9.600 12.700c.200.800.900 1.300 1.700 1.300h15.800c.800 0 1.500-.500 1.700-1.300A10 10 0 0 0 12 5Zm4.700 4.200c.300.300.300.700.100 1l-3 4.300a2 2 0 1 1-1.500-1.400l3.400-3.900c.300-.300.700-.300 1 0Z" fill-rule="evenodd"/>')],
  ex:     ["#2f74c9", S('<path d="M7 3a1 1 0 0 1 1 1v1h8V4a1 1 0 1 1 2 0v1a3 3 0 0 1 3 3v1H3V8a3 3 0 0 1 3-3V4a1 1 0 0 1 1-1ZM3 11h18v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Zm9 1.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z" fill-rule="evenodd"/>')],
  pay:    ["#2b8fd0", S('<path d="M6 3h12a1 1 0 0 1 1 1v16.200c0 .700-.800 1-1.300.600L15.800 19.300l-1.900 1.500-1.900-1.500-1.900 1.500-1.900-1.500-1.900 1.500c-.500.400-1.300.100-1.300-.600V4a1 1 0 0 1 1-1Zm2.500 5a1 1 0 0 0 0 2h7a1 1 0 1 0 0-2Zm0 4a1 1 0 0 0 0 2h5a1 1 0 1 0 0-2Z" fill-rule="evenodd"/>')],
  cal:    ["#c9503f", S('<path d="M7 3a1 1 0 0 1 1 1v1h8V4a1 1 0 1 1 2 0v1a3 3 0 0 1 3 3v1H3V8a3 3 0 0 1 3-3V4a1 1 0 0 1 1-1ZM3 11h18v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z"/>')],
  map:    ["#12968a", S('<path d="M12 2.500A7.500 7.500 0 0 0 4.500 10c0 5 5.300 9.700 6.900 11a1 1 0 0 0 1.200 0c1.600-1.300 6.900-6 6.900-11A7.500 7.500 0 0 0 12 2.500Zm0 4.800a2.700 2.700 0 1 1 0 5.400 2.700 2.700 0 0 1 0-5.400Z" fill-rule="evenodd"/>')],
  bowl:   ["#5661c9", S('<path d="M3 11h18a9 9 0 0 1-5 8.060V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-.940A9 9 0 0 1 3 11Z"/>')]
};
const PAGE = { today: "今天", hub: "家", fin: "財務", health: "健康", home: "買房", tcg: "收藏", travel: "旅遊" };
const cur = () => ["today", "hub", "health", "travel", "home", "tcg"].find(m => B.classList.contains("mode-" + m)) || "fin";
const mid = () => { let m = ""; try { m = localStorage.getItem("midTab"); } catch(e){} return PAGE[m] && m !== "today" && m !== "hub" ? m : "fin"; };
const txt = id => { const e = $(id), t = e ? e.textContent.trim() : ""; return t === "–" ? "" : t; };
const go = (m, card) => { window.Health.setMode(m, true); if (card) setTimeout(() => window.Layout.open(card), 60); };

/* ── 上方 ── */
const top = document.createElement("header"); top.className = "sh-top"; top.id = "shTop";
top.innerHTML = `<nav class="sh-pill sh-tabs" aria-label="分頁"><button data-m="today">今天</button><button data-m="mid"></button><button data-m="hub">家</button></nav>
<div class="sh-pill sh-tools"><button id="shSet" aria-label="設定">${L('<path d="M5 7h9M18 7h1M5 17h1M10 17h9"/><circle cx="16" cy="7" r="2.200"/><circle cx="8" cy="17" r="2.200"/>')}</button><button id="shWho"></button></div>`;
const page = document.createElement("div"); page.className = "sh-page"; page.innerHTML = `<h1></h1><button type="button">＋ 記一筆</button>`;
const nav = $("gnav"); nav.parentNode.insertBefore(top, nav); nav.parentNode.insertBefore(page, nav);
page.querySelector("button").onclick = () => $("addBtn").click();
const tip = document.createElement("div"); tip.className = "sh-tip"; tip.setAttribute("role", "status"); B.appendChild(tip); let tipT = null;
function tell(s){ tip.textContent = s; tip.classList.add("on"); clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove("on"), 1900); }
function who(){ return (typeof person !== "undefined" && person) || "chang"; }
function sync(){
  const m = cur(), mb = top.querySelector('[data-m="mid"]'), show = m === "today" || m === "hub" ? mid() : m;
  mb.textContent = PAGE[show]; mb.dataset.to = show;
  top.querySelectorAll(".sh-tabs button").forEach(b => { const on = b === mb ? b.dataset.to === m : b.dataset.m === m; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  const w = who() === "wife";
  $("shWho").innerHTML = `<span class="sh-av${w ? " wife" : ""}">${w ? "妻" : "C"}</span>`;
  $("shWho").setAttribute("aria-label", w ? "現在是老婆，點一下換成 Chang" : "現在是 Chang，點一下換成老婆");
  page.querySelector("h1").textContent = PAGE[m];
  art.style.setProperty("--art", `url(art/warm/${m === "today" ? "home" : m}.svg)`);
}
top.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "shSet"){ window.Settings.open(); return; }
  if (b.id === "shWho"){ const d = document.querySelector(`#traveler [data-p="${who() === "wife" ? "chang" : "wife"}"]`); if (d) d.click(); setTimeout(() => { sync(); hubData(); tell(who() === "wife" ? "現在看的是老婆的資料" : "現在看的是 Chang 的資料"); }, 60); return; }
  go(b.dataset.to || b.dataset.m);
});

/* ── 家：入口頁 ── */
const item = (k, name, attr, badge) => `<button type="button" class="hub-i" style="--c:${I[k][0]}" ${attr}><i>${I[k][1]}<em id="hb-${badge || k}"></em></i>${name}</button>`;
const hub = document.createElement("section"); hub.className = "hub"; hub.id = "hubApp";
hub.innerHTML = `<div class="hub-c"><span class="hub-art" role="img" aria-label="手繪插圖：貓坐在車頂上，旁邊是家"></span><div class="hub-t"><b>我們家</b><span>Chang 和老婆</span></div>
  <div class="hub-row">${item("travel", "旅遊", 'data-m="travel"')}${item("health", "健康", 'data-m="health"')}${item("home", "買房", 'data-m="home"')}${item("tcg", "收藏", 'data-m="tcg"')}${item("ball", "球隊", 'data-href="fantasy/"')}</div></div>
<div class="hub-c"><div class="hub-m"><b id="hubFam">–</b><span>家庭年股息</span></div><div class="sh-bar"><i id="hubBar"></i></div><p class="hub-l" id="hubMv"></p>
  <div class="hub-row">${item("fin", "財務", 'data-m="fin"')}${item("hold", "持股", 'data-m="fin" data-card="secHold"')}${item("adv", "指引", 'data-m="fin" data-card="secAdv"')}${item("ex", "除權息", 'data-m="fin" data-card="secEx"')}${item("pay", "入帳", 'data-m="fin" data-card="secPay"')}</div></div>
<div class="hub-c"><div class="hub-3">${item("cal", "日曆", 'data-m="travel" data-card="secTCal"')}${item("map", "找房地圖", 'data-href="housemap/"')}${item("todo", "待辦", 'data-m="fin" data-card="secTodo"')}<a class="hub-trip" id="hubTrip" href="#"></a></div></div>`;
$("todayApp").parentNode.insertBefore(hub, $("todayApp"));
hub.addEventListener("click", e => { const b = e.target.closest(".hub-i"); if (!b) return; if (b.dataset.href) location.href = b.dataset.href; else go(b.dataset.m, b.dataset.card); });
const badge = (k, t, hot) => { const e = $("hb-" + k); if (e){ e.textContent = t || ""; e.classList.toggle("hot", !!hot && !!t); } };
const D0 = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
const days = s => Math.round((Date.parse(s + "T00:00:00Z") - D0()) / 864e5);
let trip = null;
async function hubData(){
  $("hubFam").textContent = txt("famDiv") || "–"; $("hubMv").textContent = txt("trCount") ? "持股市值 " + txt("trCount") : "資料載入後顯示持股市值";
  $("hubBar").style.width = ($("mFill") && $("mFill").style.width) || "0";
  const n = (window.__finTodo || []).length; badge("todo", n ? n + " 件" : "", true);
  const h = document.querySelectorAll("#holdBody tr").length; badge("hold", h ? h + " 檔" : "");
  const a = document.querySelectorAll("#secAdv .stb.b-act").length; badge("adv", a ? a + " 買點" : "", true);
  try { const s = window.Health.todayStat(); if (s && !s.trip) badge("health", s.all ? "完成" : `${s.moves.filter(m => m.c >= m.t).length}/${s.moves.length}`); } catch(e){}
  const dt = new Date(); badge("cal", `${dt.getMonth() + 1}/${dt.getDate()}`);
  try {
    const list = await window.Travel.list();
    trip = list.filter(x => days(x.end) >= 0).sort((p, q) => p.start < q.start ? -1 : 1)[0] || null;
    const t = $("hubTrip"); t.hidden = !trip;
    if (trip){ const d = days(trip.start); t.href = trip.path ? trip.path + "index.html" : "#secTNext";
      t.innerHTML = `<span>下一趟</span><b>${esc(trip.title.split("・")[0])}</b><span>${d > 0 ? `還有 ${d} 天` : "旅行中"}</span>`; badge("travel", d > 0 ? d + " 天" : "旅行中", d <= 0); }
  } catch(e){}
  widgets();
}

/* ── 今天：清單下面的小卡 ── */
const wid = document.createElement("div"); wid.className = "td-g"; $("todayApp").appendChild(wid);
function widgets(){
  const w = [], add = (k, name, body, attr) => w.push(`<button type="button" class="td-w" style="--c:${I[k][0]}" ${attr}><h3>${I[k][1]}${name}</h3>${body}</button>`);
  add("fin", "家庭年股息", `<b>${esc(txt("famDiv") || "–")}</b><div class="sh-bar"><i style="width:${esc($("hubBar").style.width)}"></i></div>`, 'data-m="fin"');
  const n = (window.__finTodo || []).length; add("todo", "財務待辦", `<b class="t">${n ? esc(window.__finTodo[0].t.replace(/^[^\p{L}\p{N}]+/u, "")) : "沒有要處理的事"}</b>${n > 1 ? `<span>還有 ${n - 1} 件</span>` : ""}`, 'data-m="fin" data-card="secTodo"');
  if (trip) add("travel", "下一趟", `<b class="t">${esc(trip.title)}</b><span>${days(trip.start) > 0 ? `還有 ${days(trip.start)} 天` : "旅行中"}</span>`, trip.path ? `data-href="${esc(trip.path)}index.html"` : 'data-m="travel"');
  const c = txt("cgLeft"); add("tcg", "收藏", `<b class="t">${c ? esc(c) : "看藏品牆"}</b><span>寶可夢、NBA、Lorcana</span>`, 'data-m="tcg" data-card="secCgShelf"');
  const h = w.join(""); if (wid.dataset.h !== h){ wid.innerHTML = h; wid.dataset.h = h; }
}
wid.addEventListener("click", e => { const b = e.target.closest(".td-w"); if (!b) return; e.stopPropagation(); if (b.dataset.href) location.href = b.dataset.href; else go(b.dataset.m, b.dataset.card); });

/* ── 頁尾插圖＋底部輸入框 ── */
const art = document.createElement("div"); art.className = "sh-art"; art.setAttribute("aria-hidden", "true");
const foot = document.querySelector(".foot"); if (foot) foot.parentNode.insertBefore(art, foot); else B.appendChild(art);
const ask = document.createElement("form"); ask.className = "sh-ask"; ask.autocomplete = "off";
ask.innerHTML = `<div class="sh-res" id="shRes"></div><input id="shQ" aria-label="找頁面，或問 Claude" placeholder="找頁面，或問 Claude" enterkeyhint="go"><button aria-label="送出">${L('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button>`;
B.appendChild(ask);
const IDX = [];
const reg = (t, sub, fn, more) => IDX.push({ t, sub, fn, key: (t + sub + (more || "")).toLowerCase() });
Object.keys(PAGE).forEach(m => reg(PAGE[m], "頁面", () => go(m), { fin: "股票 股息 投資", health: "運動 壺鈴 猛健樂", home: "房子 社區 實價登錄", tcg: "寶可夢 卡片 卡牌", travel: "旅行 行程" }[m]));
reg("球隊", "頁面", () => { location.href = "fantasy/"; }, "fantasy 陣容"); reg("找房地圖", "頁面", () => { location.href = "housemap/"; }); reg("設定", "頁面", () => window.Settings.open(), "token 同步 排程");
reg("記一筆買進", "財務", () => { go("fin"); $("addBtn").click(); }, "股票 交易");
(window.Layout.cards || []).forEach(c => reg(c.t, PAGE[c.m] || "健康", () => { go(c.m === "mj" ? "health" : c.m); if (c.m === "mj" || c.m === "health") try { window.MJ.setSub(c.m === "mj" ? "mj" : "kb"); } catch(e){} setTimeout(() => c.hero ? $(c.id).scrollIntoView({ block: "start" }) : window.Layout.open(c.id), 80); }));
window.Travel.list().then(l => l.filter(x => x.path).forEach(x => reg(x.title, x.start.slice(0, 7).replace("-", "/"), () => { location.href = x.path + "index.html"; }, (x.place || "") + "旅行 行程"))).catch(() => {});
const q = $("shQ"), res = $("shRes"); let hits = [];
function find(){
  const v = q.value.trim().toLowerCase(); res.classList.toggle("on", !!v); if (!v) { hits = []; return; }
  hits = IDX.filter(x => v.split(/\s+/).every(w => x.key.includes(w))).slice(0, 5);
  res.innerHTML = hits.map((x, i) => `<button type="button" data-i="${i}">${esc(x.t)}<small>${esc(x.sub)}</small></button>`).join("") +
    `<a href="https://claude.ai/new?q=${encodeURIComponent(q.value.trim())}" target="_blank" rel="noopener noreferrer">${L('<path d="M5 6h14v10H10l-4 3.500V16H5Z"/>')}問 Claude<small>開 Claude App</small></a>`;
}
const done = () => { q.value = ""; q.blur(); find(); };
q.addEventListener("input", find);
res.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b){ const h = hits[+b.dataset.i]; done(); h.fn(); } else if (e.target.closest("a")) setTimeout(done, 50); });
ask.addEventListener("submit", e => { e.preventDefault(); if (!q.value.trim()) { q.focus(); return; } find(); const f = res.querySelector("button,a"); if (f) f.click(); });
document.addEventListener("click", e => { if (!ask.contains(e.target)) res.classList.remove("on"); });
document.addEventListener("keydown", e => { if (e.key === "Escape") res.classList.remove("on"); });

/* ── 跟著資料和分頁更新 ── */
let t = null; const later = () => { clearTimeout(t); t = setTimeout(hubData, 200); };
["famDiv", "trCount", "mFill", "todoBox", "holdBody", "hRows", "cardsApp", "tNextBox"].forEach(id => { const e = $(id); if (e) new MutationObserver(later).observe(e, { childList: true, subtree: true, characterData: true, attributes: id === "mFill" }); });
new MutationObserver(sync).observe(B, { attributes: true, attributeFilter: ["class"] });
const navh = () => document.documentElement.style.setProperty("--navh", top.offsetHeight + "px"); navh(); addEventListener("resize", navh); setTimeout(navh, 400);
window.Shell = { sync, pages: PAGE, mid };

/* ── 手機的「返回」：先關滑出視窗／設定，再回上一頁，不會直接離開網站 ── */
const want = () => ({ m: cur(), o: B.classList.contains("ly-sheet-open") ? "sheet" : B.classList.contains("set-open") ? "set" : "" });
let skip = false;
function track(){
  if (skip) return;
  const w = want(), s = history.state && history.state.m ? history.state : null, put = (o, fn) => { try { history[fn](o, ""); } catch(e){} };
  if (!s) { put(w, "replaceState"); return; }
  if (s.m === w.m && s.o === w.o) return;
  if (s.o && !w.o){                                   // 用 ✕ 關掉的：把那一格歷史一起退掉
    if (s.m === w.m){ skip = true; history.back(); } else put(w, "replaceState");
    return;
  }
  if (s.o && w.o){ put(w, "replaceState"); return; }
  if (s.m !== w.m) put({ m: w.m, o: "" }, "pushState");
  if (w.o) put(w, "pushState");
}
addEventListener("popstate", e => {
  const s = e.state;
  if (skip){ skip = false; track(); return; }
  if (!s || !s.m) return;
  skip = true;
  if (!s.o){ if (B.classList.contains("ly-sheet-open")) window.Layout.close(); if (B.classList.contains("set-open")) window.Settings.close(); }
  if (s.m !== cur()) window.Health.setMode(s.m, true);
  skip = false;
  if (s.o && !want().o) try { history.replaceState(want(), ""); } catch(err){}
});
{ const s = history.state; if (s && s.m && PAGE[s.m] && s.m !== cur() && !location.hash) window.Health.setMode(s.m, false);   // 從旅程頁回來，停在原本那一頁
  try { history.replaceState({ m: cur(), o: "" }, ""); } catch(e){} }
new MutationObserver(track).observe(B, { attributes: true, attributeFilter: ["class"] });

/* 鍵盤跳出來時，輸入框跟著移到鍵盤上面 */
if (window.visualViewport){
  const vv = window.visualViewport, mv = () => { const k = document.activeElement === q ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; ask.style.bottom = k > 60 ? k + 10 + "px" : ""; };
  vv.addEventListener("resize", mv); vv.addEventListener("scroll", mv); q.addEventListener("blur", () => setTimeout(mv, 80)); q.addEventListener("focus", () => setTimeout(mv, 250));
}
sync(); hubData();
})();
