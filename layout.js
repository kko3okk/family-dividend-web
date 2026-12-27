/* ═══ 家的旅程 · 新排版（2026-12-21 定案：「今天」首頁＋總覽磚塊）═══
   - 每個分頁：最上面一張重點卡（原本的卡片，留在原位），其餘卡片收成兩欄「磚塊」；
     點磚塊從底部滑出完整卡片（把原本那張卡片暫時搬進滑出視窗，關掉再搬回去，
     所以卡片裡的按鈕、表單、各模組的重繪都照舊運作）。
   - 「今天」分頁（#todayApp）：把各分頁接下來的事排成時間線。
   樣式在 layout.css；配色全部走 themes.css 的變數。 */
(function(){
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
const cut = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const md = s => { const d = parse(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
const WD = "日一二三四五六";

document.body.classList.add("ly");

/* ── 磚塊設定：hero＝留在原位的重點卡；tiles＝收成磚塊的卡片 ── */
const txt = id => { const el = $(id); return el ? el.textContent.trim() : ""; };
const SUM = {
  secTodo: () => { const n = (window.__finTodo || []).length; return n ? `${n} 件要處理` : "今天沒有要處理的事"; },
  secAdv: c => { const n = c.querySelectorAll(".stb.b-act").length; return n ? `${n} 檔到買點` : "目前沒有到買點"; },
  secHold: () => { const n = document.querySelectorAll("#holdBody tr").length; return n ? `${n} 檔` : ""; },
  secEx: () => { const r = document.querySelector("#exBox .exrow"); if (!r) return "";
    const nm = r.querySelector(".nm"), n = r.querySelector(".cd .n");
    return cut(`${nm ? nm.childNodes[0].textContent : ""} ${n ? n.textContent : ""}`, 26); },
  secPay: c => { const y = txt("payYear"), p = c.querySelectorAll(".payrow.pend").length;
    return (y && y !== "–" ? `今年 ${y}` : "") + (p ? ` · ${p} 筆待確認` : ""); },
  secTx: () => txt("txLab").replace(/月(\d)/, "月 $1"),
  secSpend: c => { const b = c.querySelector(".sp-big"), d = b && b.previousElementSibling; return b ? `${d ? d.textContent + " " : ""}${b.textContent}` : ""; },
  yrCard: () => "逐年股息",
  secMap: () => { const v = txt("famDiv"); return v && v !== "–" ? `家庭合計 ${v}` : "存股里程碑地圖"; },
  secTPick: c => { const n = c.querySelector(".tp-top strong"), s = c.querySelector(".tp-score"); return n && s ? `${n.textContent} ${s.textContent} 分` : ""; },
  secHsMap: () => "用總價和距離找社區",
  secHBody: () => "今天練到的部位",
  secHMoves: () => "動作圖解與每日目標",
};
const CONF = {
  fin:    { tiles: [["secTodo","y"],["secAdv"],["secHold"],["secEx"],["secPay","g"],["secSpend"],["yrCard"],["secMap","v",{ en:"JOURNEY", t:"存股旅程地圖" }],["secTx"]] },
  health: { hero: "secHToday", tiles: [["secHBody"],["secHCal"],["secHMoves","g"]] },
  mj:     { hero: "secMJNext", tiles: [["secMJPen"],["secMJLog","p"],["secMJGuide"]] },
  home:   { hero: "secHsOver", tiles: [["secHsMap","v"],["secHsTrade"],["secHsList"],["secHsArea"],["secHsLog"]] },
  tcg:    { hero: "secCgOver", tiles: [["secCgShelf","v"],["secCgLog"],["secCgTodo","y"]] },
  travel: { hero: "secTNext",  tiles: [["secTPick","y"],["secTCal"],["secTLog","v"]] },
};

function heading(card, extra){
  if (extra) return extra;
  const h = card.querySelector("h3");
  if (!h) return { en: "", t: "" };
  const t = Array.prototype.filter.call(h.childNodes, n => n.nodeType === 3).map(n => n.nodeValue).join("").trim();
  return { en: h.dataset.en || "", t };
}
function genericSum(card, title){
  const h = card.querySelector("h3"), ht = h ? (h.innerText || "").replace(/\s+/g, "") : "";
  const lines = (card.innerText || "").split("\n").map(s => s.trim())
    .filter(s => s && s !== title && !s.startsWith(title) && s.replace(/\s+/g, "") !== ht && !/^[‹›ⓘ＋月年]$/.test(s));
  return cut(lines[0] || "", 28);
}

const tiles = [];   // { card, btn, sumEl, fn, title }
function makeGrid(cls, list, before){
  const grid = document.createElement("div");
  grid.className = "ly-grid " + cls;
  list.forEach(([id, tone, extra]) => {
    const card = $(id); if (!card) return;
    const hd = heading(card, extra);
    card.classList.add("ly-tiled");
    const b = document.createElement("button");
    b.type = "button"; b.className = "ly-tile" + (tone ? " t-" + tone : ""); b.dataset.card = id;
    b.innerHTML = `<span class="ly-en">${esc(hd.en)}</span><span class="ly-t">${esc(hd.t)}</span><span class="ly-s"></span>`;
    grid.appendChild(b);
    const tl = { card, btn: b, sumEl: b.querySelector(".ly-s"), fn: SUM[id], title: hd.t, title2: hd };
    tiles.push(tl);
    if ("MutationObserver" in window) new MutationObserver(() => queueSum()).observe(card, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["style"] });
  });
  before.parentNode.insertBefore(grid, before);
  return grid;
}
let sumT = null;
function queueSum(){ clearTimeout(sumT); sumT = setTimeout(refreshSums, 250); }
function refreshSums(){
  tiles.forEach(t => {
    let s = "";
    try { s = t.fn ? t.fn(t.card) : genericSum(t.card, t.title); } catch(e){ s = ""; }
    if (/載入中/.test(s)) s = "載入中…";
    t.sumEl.textContent = s || "點開看";
    // 原本就藏起來的卡片（例如年度回顧還沒有資料）磚塊也藏
    const hidden = t.card.style.display === "none" && !t.card.classList.contains("ly-in");
    t.btn.hidden = hidden;
  });
}

/* ── 財務的重點卡：里程碑進度環＋家庭合計 ── */
function finHero(){
  const sec = document.createElement("section");
  sec.className = "ly-hero fin"; sec.id = "lyFinHero";
  sec.innerHTML = `<button type="button" class="ly-hero-in" data-card="secMap" aria-label="打開存股旅程地圖">
    <svg class="ly-ring" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="40" class="bg"/><circle cx="48" cy="48" r="40" class="fg" id="lyRingFg"/><text x="48" y="54" text-anchor="middle" id="lyRingTx">–</text></svg>
    <span class="ly-hero-t"><span class="ly-en">FAMILY · ${new Date().getFullYear()}</span><span class="ly-k">家庭合計</span><b class="ly-big" id="lyFam">–</b><span class="ly-sub" id="lyMv">持股市值 –</span></span>
  </button>`;
  const scene = $("secMap"); scene.parentNode.insertBefore(sec, scene);
  const upd = () => {
    const f = $("mFill"), pct = f ? Math.max(0, Math.min(100, parseFloat(f.style.width) || 0)) : 0;
    $("lyRingFg").style.strokeDasharray = `${(251.3 * pct / 100).toFixed(1)} 251.3`;
    $("lyRingTx").textContent = Math.round(pct) + "%";
    $("lyFam").textContent = txt("famDiv") || "–";
    $("lyMv").textContent = "持股市值 " + (txt("trCount") || "–");
  };
  ["mFill", "famDiv", "trCount"].forEach(id => { const el = $(id); if (el && "MutationObserver" in window) new MutationObserver(upd).observe(el, { childList: true, subtree: true, characterData: true, attributes: true }); });
  upd();
  return sec;
}

/* ── 建磚塊 ── */
function build(){
  const fh = finHero();
  makeGrid("fin", CONF.fin.tiles, fh.nextSibling);
  [["health", "healthApp"], ["mj", "mjApp"], ["home", "homeApp"], ["tcg", "cardsApp"], ["travel", "travelApp"]].forEach(([k, sid]) => {
    const sec = $(sid), c = CONF[k], hero = $(c.hero); if (!sec || !hero) return;
    sec.insertBefore(hero, sec.firstChild);           // 重點卡放最上面
    hero.classList.add("ly-herocard");
    makeGrid("", c.tiles, hero.nextSibling);
  });
  refreshSums();
}

/* ── 底部滑出視窗 ── */
const sheet = document.createElement("div");
sheet.className = "ly-sheet"; sheet.id = "lySheet"; sheet.setAttribute("aria-hidden", "true");
sheet.innerHTML = `<div class="ly-scrim" data-close></div>
  <div class="ly-panel" role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="lySheetT">
    <div class="ly-grab" aria-hidden="true"></div>
    <header class="ly-sh-hd"><span class="ly-sh-tt"><span class="ly-en" id="lySheetEn"></span><b id="lySheetT"></b></span>
      <button type="button" class="ly-x" data-close aria-label="關閉"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></header>
    <div class="ly-sh-body" id="lySheetBody"></div>
  </div>`;
document.body.appendChild(sheet);
let open = null, lastFocus = null;   // { card, mark }
function openCard(id){
  const card = $(id); if (!card) return false;
  if (open) closeSheet(true);
  const t = tiles.find(x => x.card === card), hd = t ? t.title2 : heading(card);
  const mark = document.createComment("ly-" + id);
  card.parentNode.insertBefore(mark, card);
  card.classList.add("ly-in");
  if (card.style.display === "none") card.dataset.lyWasHidden = "1";
  $("lySheetBody").appendChild(card);
  $("lySheetEn").textContent = hd.en || ""; $("lySheetT").textContent = hd.t || "";
  open = { card, mark };
  lastFocus = document.activeElement;
  sheet.classList.add("on"); sheet.setAttribute("aria-hidden", "false");
  document.body.classList.add("ly-sheet-open");
  $("lySheetBody").scrollTop = 0;
  setTimeout(() => { const x = sheet.querySelector(".ly-panel"); if (x) x.focus({ preventScroll: true }); }, 30);
  // 地圖這類要量寬度的內容，搬進來後通知重排
  try { window.dispatchEvent(new Event("resize")); } catch(e){}
  try { Snd.fx("tap"); } catch(e){}
  return true;
}
function closeSheet(quick){
  if (!open) return;
  const { card, mark } = open; open = null;
  const back = () => { mark.parentNode.insertBefore(card, mark); mark.remove(); card.classList.remove("ly-in"); delete card.dataset.lyWasHidden; queueSum(); };
  sheet.classList.remove("on"); sheet.setAttribute("aria-hidden", "true");
  document.body.classList.remove("ly-sheet-open");
  if (quick) back(); else setTimeout(back, 260);
  if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch(e){}
}
sheet.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeSheet(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && open && !document.querySelector("dialog[open]")) closeSheet(); });
// 往下拖把手關閉
(function(){
  const panel = sheet.querySelector(".ly-panel"); let y0 = null;
  panel.addEventListener("touchstart", e => { const body = $("lySheetBody"); y0 = (e.target.closest(".ly-sh-hd,.ly-grab") || body.scrollTop <= 0) ? e.touches[0].clientY : null; }, { passive: true });
  panel.addEventListener("touchend", e => { if (y0 === null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null; if (dy > 90) closeSheet(); }, { passive: true });
})();

// 點磚塊／重點卡 → 打開；頁面裡指到被收起來的卡片的連結（#secXxx）→ 打開那張
document.addEventListener("click", e => {
  const tile = e.target.closest(".ly-tile,[data-card].ly-hero-in");
  if (tile){ e.preventDefault(); openCard(tile.dataset.card); return; }
  const a = e.target.closest('a[href^="#sec"],a[href="#yrCard"]');
  if (a && !a.closest(".ly-sh-body .glinks")){
    const id = a.getAttribute("href").slice(1), card = $(id);
    if (card && card.classList.contains("ly-tiled") && !card.classList.contains("ly-in")){ e.preventDefault(); openCard(id); }
  }
}, true);
// 切分頁時把滑出視窗收起來
if ("MutationObserver" in window){
  let lastMode = document.body.className.match(/mode-\w+/g)?.join() || "";
  new MutationObserver(() => {
    const m = document.body.className.match(/mode-\w+/g)?.join() || "";
    if (m !== lastMode){ lastMode = m; if (open) closeSheet(true); }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
}

/* ═══ 今天：時間線 ═══ */
const TAG = { fin: "財務", health: "健康", mj: "猛健樂", home: "家", travel: "旅遊", tcg: "收藏", ball: "球隊" };
const KC = { fin: "#d6336c", health: "#3f9a53", mj: "#5661c9", home: "#c27a0a", travel: "#1f86b5", tcg: "#7a55c7", ball: "#d9622b" };
function evHTML(e, i){
  const at = `data-go="${esc(e.go || "")}" data-open="${esc(e.open || "")}" data-href="${esc(e.href || "")}"`;
  return `<li class="td-ev${e.done ? " done" : ""}${e.first ? " first" : ""}" style="--k:${KC[e.k] || "#8a8990"}">
    <div class="td-card" ${at}><span class="td-dot" aria-hidden="true"></span><span class="td-tag">${esc(TAG[e.k] || "")}</span>
      <b class="td-t">${esc(e.t)}</b>${e.s ? `<span class="td-s">${esc(e.s)}</span>` : ""}<span class="td-when">${esc(e.when)}</span>${e.act ? `<button type="button" class="td-act" ${at}>${esc(e.act)}</button>` : ""}
    </div></li>`;
}
let tdAll = false;
function nextHousingUpdate(){   // 房市排程：每月 2、12、22 日
  const t = new Date(); t.setHours(0, 0, 0, 0);
  for (let i = 0; i < 40; i++){ const d = new Date(t); d.setDate(t.getDate() + i); if ([2, 12, 22].includes(d.getDate())) return ymd(d); }
  return null;
}
let tdBusy = false;
async function renderToday(){
  const box = $("tdBox"); if (!box || tdBusy) return;
  tdBusy = true;
  try {
    const d0 = today(), evs = [];
    const add = (date, e) => { if (date == null) return; e.date = date; e.days = diff(d0, date); e.when = e.when || (e.days <= 0 ? (e.now ? "現在" : "今天") : md(date)); evs.push(e); };
    // 健康：壺鈴
    try {
      const st = window.Health && window.Health.todayStat ? window.Health.todayStat() : null;
      if (st && !st.trip){
        if (st.all) add(d0, { k: "health", t: "壺鈴今天全部完成 ✓", s: `${st.reps} 下`, go: "health", done: true });
        else {
          const left = st.moves.filter(m => m.c < m.t);
          add(d0, { k: "health", now: true, t: st.any ? `壺鈴還差 ${left.length} 個動作` : `今天的壺鈴還沒開始`, s: cut(left.map(m => `${m.name} ${m.c}/${m.t}`).join("・"), 40), act: "去記錄", go: "health", open: "secHToday" });
        }
      }
    } catch(e){}
    // 財務：今日待辦（同一份清單）
    (window.__finTodo || []).forEach(i => {
      const id = (i.href || "").replace("#", "");
      const days = typeof i.days === "number" ? i.days : 0;
      const d = new Date(); d.setDate(d.getDate() + days);
      add(ymd(d), { k: "fin", t: i.t.replace(/^[^\p{L}\p{N}]+/u, ""), s: i.s, go: "fin", open: id, act: i.hot ? "去處理" : "" });
    });
    // 猛健樂：下一針、筆到期
    try {
      const mj = window.MJ && window.MJ.info ? window.MJ.info() : null;
      if (mj){
        add(mj.next < d0 ? d0 : mj.next, { k: "mj", t: mj.next <= d0 ? "今天要打針" : "下一針", s: `建議部位：${mj.site}`, go: "health", sub: "mj", open: "secMJNext", act: mj.next <= d0 ? "去記錄" : "" });
        if (mj.penExp && diff(d0, mj.penExp) <= 10 && diff(d0, mj.penExp) >= 0) add(mj.penExp, { k: "mj", t: "筆開封滿 30 天", s: mj.penLeft ? `還能打 ${mj.penLeft} 針，到期前用完或換新筆` : "到期前換新筆", go: "health", sub: "mj", open: "secMJPen" });
      }
    } catch(e){}
    // 家：實價登錄更新
    const hu = nextHousingUpdate();
    if (hu) add(hu, { k: "home", t: "實價登錄更新", s: "排程自動抓成交與在售物件", go: "home" });
    // 旅遊：進行中或下一趟
    try {
      const list = window.Travel && window.Travel.list ? await window.Travel.list() : [];
      const on = list.find(x => x.start <= d0 && x.end >= d0);
      if (on) add(d0, { k: "travel", t: `旅行中：${on.title}`, s: `${md(on.start)}–${md(on.end)}`, href: on.path ? on.path + "index.html" : "", act: "打開行程" });
      const nx = list.filter(x => x.start > d0).sort((a, b) => a.start < b.start ? -1 : 1)[0];
      if (nx) add(nx.start, { k: "travel", t: `${nx.title} 出發`, s: `倒數 ${diff(d0, nx.start)} 天 · ${md(nx.start)}–${md(nx.end)}`, href: nx.path ? nx.path + "index.html" : "", go: nx.path ? "" : "travel" });
    } catch(e){}

    // 期限（deadlines.json）
    try {
      if (window.Travel && window.Travel.first) await window.Travel.first();
      const dl = window.Travel && window.Travel.deadlines ? await window.Travel.deadlines() : [];
      dl.forEach(x => add(x.date, { k: "travel", t: x.title, s: (x.date < d0 ? `${md(x.date)} 已過期・` : "") + (x.s || ""), go: "travel", open: "secTNext" }));
    } catch(e){}

    // 球隊：Fantasy 助手建議的先發調整（Yahoo 用美國日期，台灣是隔天）
    try {
      if ((localStorage.getItem("person") || "chang") === "chang" && localStorage.getItem("gh_token")){
        if (!window.__ball) window.__ball = fetch("https://api.github.com/repos/kko3okk/family-dividend-data/contents/fantasy/today.json", { headers: { Accept: "application/vnd.github.raw+json", Authorization: "Bearer " + localStorage.getItem("gh_token") }, cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
        const f = await window.__ball;
        ((f && f.moves) || []).forEach(m => { const d = new Date(m.day + "T12:00:00"); d.setDate(d.getDate() + 1); const k = ymd(d);
          if (k >= d0) add(k, { k: "ball", t: `${m.start.join("、")} 換上先發`, s: m.sit.length ? `換下 ${m.sit.join("、")}` : "", href: "fantasy/", act: k === d0 ? "看建議" : "" }); });
      }
    } catch(e){}

    evs.sort((a, b) => a.days - b.days || (a.now ? -1 : 0) - (b.now ? -1 : 0));
    // 一張清單卡：第一件放大，其餘照日期；超過 5 件先收起來
    const dt = new Date(), n = evs.filter(e => e.days <= 0 && !e.done).length;
    let h = `<div class="td-c"><div class="td-top"><b>${dt.getMonth() + 1} 月 ${dt.getDate()} 日 星期${WD[dt.getDay()]}</b><span>${n ? `今天 ${n} 件` : "今天沒事"}</span></div>`;
    const list = evs.slice(); if (list[0]) list[0].first = true;
    const show = tdAll ? list : list.slice(0, 5);
    if (show.length) h += `<ol class="td-list">${show.map(evHTML).join("")}</ol>`;
    else h += `<div class="t-empty">接下來沒有排定的事，好好休息。</div>`;
    if (list.length > 5) h += `<button type="button" class="td-more">${tdAll ? "收起來" : `還有 ${list.length - 5} 件`}</button>`;
    h += "</div>";
    box.innerHTML = h;
  } finally { tdBusy = false; }
}
let tdT = null;
function queueToday(){ clearTimeout(tdT); tdT = setTimeout(() => { if (document.body.classList.contains("mode-today")) renderToday(); }, 300); }
$("todayApp").addEventListener("click", e => {
  if (e.target.closest(".td-more")){ tdAll = !tdAll; renderToday(); return; }
  const el = e.target.closest("[data-go],[data-href]"); if (!el) return;
  const href = el.dataset.href, go = el.dataset.go, openId = el.dataset.open;
  if (href){ location.href = href; return; }
  if (!go) return;
  if (window.Health) window.Health.setMode(go, true);
  if (go === "health"){
    const sub = el.closest(".td-ev") && /猛健樂/.test(el.closest(".td-ev").querySelector(".td-tag").textContent) ? "mj" : "kb";
    try { window.MJ && window.MJ.setSub(sub); } catch(err){}
  }
  if (openId){ const c = $(openId); if (c && c.classList.contains("ly-tiled")) setTimeout(() => openCard(openId), 60);
    else if (c) setTimeout(() => c.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }
});
// 資料更新時重排時間線
["todoBox", "hRows", "mjNextBox"].forEach(id => { const el = $(id); if (el && "MutationObserver" in window) new MutationObserver(queueToday).observe(el, { childList: true }); });
const tv = $("traveler"); if (tv) tv.addEventListener("click", () => setTimeout(() => { queueToday(); queueSum(); }, 80));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") queueToday(); });

window.Today = { render: renderToday };
const cards = [];
Object.keys(CONF).forEach(m => { const c = CONF[m]; if (c.hero && $(c.hero)) cards.push({ m, id: c.hero, hero: true, t: heading($(c.hero)).t }); c.tiles.forEach(([id, , ex]) => { if ($(id)) cards.push({ m, id, t: heading($(id), ex).t }); }); });
window.Layout = { isNew: true, cards: cards.filter(c => c.t), open: openCard, close: closeSheet, refresh: refreshSums };

// 手機版右上角的設定按鈕（底部分頁列已改成「今天」）
build();
if (document.body.classList.contains("mode-today")) renderToday();
})();
