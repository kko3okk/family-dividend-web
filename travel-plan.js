/* ═══ 旅遊儀表板（12/27，Chang：照 Threads 上那個旅遊 dashboard 的 UI、儀表板和內容呈現）═══
   一頁由上到下：招呼＋一句話輸入 → 大分數＋適合度尺 → 圖片卡（適合你的／去過的）→ 下一趟大卡（逐日、按鈕）→ 兩個數字 → 最近要注意 → 哪個月去。
   資料：trips.json（ready、art）、各趟 journal-data.json／bookings.json、deadlines.json、next-trips.json；匯率 open.er-api.com（免金鑰，快取 12 小時）。
   一句話輸入用關鍵字規則解析，不接 AI。「跟上次比」存在這支手機（tpSnap）：跟前一個有打開的日子比，讀不到的項目不比、也不覆蓋。
   風景圖 art/places/*.svg 由 scripts/art_places.py 產生。這支要放在 travel.js 前面。樣式在 travel-plan.css。 */
(function(){
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ls = { get(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} } };
const ticked = k => { try { return !!k && localStorage.getItem(k) === "1"; } catch(e){ return false; } };
const nt = n => "NT$" + Math.round(n).toLocaleString("en-US");
const dn = s => Date.UTC(+s.slice(0,4), +s.slice(5,7) - 1, +s.slice(8,10)) / 864e5;
const ds = n => new Date(n * 864e5).toISOString().slice(0, 10);
const md = s => `${+s.slice(5,7)}/${+s.slice(8,10)}`;
const wd = s => "日一二三四五六"[new Date(dn(s) * 864e5).getUTCDay()];
const day = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
const get = u => fetch(u + "?t=" + Date.now(), { cache: "no-store" }).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => null);
const SV = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const UP = SV('<path d="M12 19V5M6 11l6-6 6 6"/>'), GO = SV('<path d="M7 17 17 7M9 7h8v8"/>'), RT = SV('<path d="M5 12h14M13 6l6 6-6 6"/>'), OK = SV('<path d="m6 12.500 4 4 8-9"/>'), WAL = SV('<rect x="4" y="6" width="16" height="13" rx="3"/><path d="M4 10h16M15 14.500h2"/>');
const pic = a => /^[a-z]+$/.test(a || "") ? `url(art/places/${a}.svg)` : "none";
const short = t => t.title.split("・")[0];

let X = null, N = null, D = null, DL = [], sel = null, mon = null, showMon = null, tab = "fit", dsel = null, said = "", seq = 0;
let off = new Set(ls.get("tpOff") || []);

/* ── 適合度 ── */
const cost = (p, i) => p.rain[i] / 10 + 3 * Math.max(0, 12 - p.temp[i], p.temp[i] - 22);   // 12–22°C 最舒服，超出每度扣 3；雨量每 10 mm 扣 1
const best = p => p.rain.map((_, i) => i).sort((a, b) => cost(p, a) - cost(p, b));
const sky = (p, i) => Math.max(1, Math.min(5, 5 - (cost(p, i) - 6) / 5));                  // 指定月份時，天氣也算一項（1–5）
function score(p){ let a = 0, b = 0; N.criteria.forEach(c => { if (!off.has(c.k)){ a += c.w * p.s[c.k]; b += c.w * 5; } }); if (mon != null){ a += 3 * sky(p, mon); b += 15; } return Math.round(a / b * 100); }
const ranked = () => N.places.map(p => ({ p, s: score(p) })).sort((a, b) => b.s - a.s);
const pos = s => Math.max(5, Math.min(95, (s - 45) / 50 * 100));                          // 尺從 45 分到 95 分
const KW = { shop: ["逛", "買東西", "購物", "百貨", "採買"], anime: ["動漫", "扭蛋", "娃娃", "寶可夢", "卡牌", "公仔"], food: ["吃", "美食", "餐廳", "拉麵", "壽司"], easy: ["不累", "輕鬆", "放鬆", "休息", "慢慢", "好走"], new: ["沒去過", "第一次", "新地方", "沒玩過"], fly: ["近", "直飛", "台中出發", "方便", "好到"] };
function listen(q){
  const neg = i => /(不想|不要|不用|不愛|不太)[^，,、。]{0,2}$/.test(q.slice(0, i));
  const want = new Set(), no = new Set();
  Object.keys(KW).forEach(k => KW[k].forEach(w => { const i = q.indexOf(w); if (i >= 0) (neg(i) ? no : want).add(k); }));
  const m = q.match(/(1[0-2]|[1-9])\s*月/), pl = N.places.find(p => (p.alias || [p.t]).some(a => q.includes(a)));
  if (!want.size && !no.size && !m && !pl) return false;
  if (want.size) off = new Set(N.criteria.map(c => c.k).filter(k => !want.has(k)));
  else if (no.size){ off = new Set(no); if (off.size >= N.criteria.length) off.clear(); }
  mon = m ? +m[1] - 1 : null; showMon = null; ls.set("tpOff", [...off]);
  sel = pl ? pl.id : null;
  said = (/預算|以內|以下|萬|元|\$/.test(q) ? "還沒有機票和住宿價格，預算先不算。" : "");
  return true;
}

/* ── 下一趟的資料 ── */
async function rate(){
  const c = ls.get("tpFx"); if (c && c.r > 1 && Date.now() - c.at < 12 * 3600e3) return c.r;
  try {
    const r = +(await fetch("https://open.er-api.com/v6/latest/TWD").then(x => x.json())).rates.JPY;
    if (r > 1 && r < 20){ ls.set("tpFx", { r, at: Date.now() }); return r; }
  } catch(e){}
  return null;
}
function money(j){                       // 算法跟 trip-kit/budget.js 一樣
  if (!j) return null;
  const fx = +j.fx || 4.65; let used = 0;
  (j.prepaid || []).forEach(p => { used += p.cur === "JPY" ? p.amount / fx : +p.amount; });
  (j.receipts || []).forEach(r => { used += (+r.total || 0) / fx; });
  return { budget: +j.budget || 0, used: Math.round(used) };
}
function snap(id, v){                    // 回傳上一個有打開的日子的紀錄
  const d = day(), all = ls.get("tpSnap") || {}, s = all[id] || {};
  if (s.cur && s.cur.d !== d) s.prev = s.cur;
  const base = s.cur && s.cur.d === d ? s.cur.v : (s.prev ? s.prev.v : {}), nv = Object.assign({}, base);
  Object.keys(v).forEach(k => { if (v[k] != null) nv[k] = v[k]; });
  s.cur = { d, v: nv }; ls.set("tpSnap", { [id]: s });
  return s.prev || null;
}
async function trip(t){
  const my = ++seq;
  const [j, b, r] = await Promise.all([get(t.path + "journal-data.json"), t.ready ? get(t.path + "bookings.json") : null, rate()]);
  if (my !== seq) return;
  const m = money(j), bk = b && b.items || [], done = bk.filter(x => x.status === "booked").length;
  const ready = (t.ready || []).map(x => ({ t: x.t, ok: !!x.done || ticked(x.tick) || (!!x.bookings && bk.length > 0 && done === bk.length) }));
  const ok = ready.filter(x => x.ok).length;
  D = { id: t.id, m, bk, hasB: !!b, done, r, ready, ok, prev: snap(t.id, { fx: r, used: m && m.used, bk: b ? done : null, ok: ready.length ? ok : null }) };
  stats(); look(); panel();
}

/* ── 骨架 ── */
function frame(){
  if ($("tvAx")) return;
  $("tNextBox").innerHTML = `<div class="tvd-g">
  <div class="tvd-a">
    <div class="tvd-hi" id="tvHi"></div>
    <form class="tvd-ask" id="tvAsk" autocomplete="off"><input id="tvQ" aria-label="想去哪、什麼時候、想怎麼玩" placeholder="例如：11 月，不累、好逛" enterkeyhint="go"><button aria-label="重新打分數">${UP}</button></form>
    <div class="tvd-chips" id="tvChips"></div><p class="tvd-say" id="tvSay" role="status"></p>
    <div class="tvd-sc" id="tvSc" aria-live="polite"></div>
    <div class="tvd-ax" id="tvAx"></div>
    <div class="tvd-tabs" role="tablist"><button type="button" role="tab" data-tab="fit">適合你的</button><button type="button" role="tab" data-tab="past">去過的</button><button type="button" data-tvlog>全部紀錄</button></div>
    <div class="tvd-cards" id="tvCards"></div>
  </div>
  <div class="tvd-p" id="tvPanel"></div>
  <div class="tvd-b">
    <div class="tvd-2" id="tvStats"></div>
    <div class="tvd-c" id="tvLook"></div>
    <div class="tvd-c" id="tvMon"></div>
  </div></div>`;
}
function hello(){
  const w = (typeof person !== "undefined" && person) === "wife" ? "老婆" : "Chang", t = X.trip, k = t ? dn(t.start) - dn(X.today) : 0;
  $("tvHi").innerHTML = `<b>嗨，${w}！</b><span>${!t ? "下一趟想去哪？" : k > 0 ? `${+t.start.slice(5,7)} 月去${esc(short(t))}，還有 ${k} 天` : `在${esc(short(t))}的第 ${1 - k} 天`}</span>`;
}

/* ── 分數、尺、圖片卡 ── */
function fit(){
  if (!N || !$("tvAx")) return;
  off = new Set([...off].filter(k => N.criteria.some(c => c.k === k))); if (off.size >= N.criteria.length) off.clear();
  const list = ranked(), cur = list.find(x => x.p.id === sel) || list[0], p = cur.p;
  $("tvChips").innerHTML = N.criteria.map(c => `<button type="button" data-c="${esc(c.k)}" aria-pressed="${!off.has(c.k)}">${esc(c.t)}</button>`).join("") + (mon != null ? `<button type="button" data-nomon aria-pressed="true" aria-label="取消指定 ${mon + 1} 月">${mon + 1} 月 ×</button>` : "");
  $("tvSay").textContent = said;
  $("tvSc").innerHTML = `<b>${cur.s}</b><div><strong>${esc(p.t)}</strong><span>${esc(p.why)}</span></div>`;
  const ax = $("tvAx"), asc = [...list].reverse(), G = 18.500, x = asc.map(o => Math.max(9, Math.min(91, pos(o.s))));
  for (let i = 1; i < x.length; i++) x[i] = Math.max(x[i], x[i-1] + G);
  for (let i = x.length - 1, hi = 91; i >= 0; i--, hi = x[i+1] - G) x[i] = Math.min(x[i], hi);
  if (!ax.firstChild) ax.innerHTML = `<div class="pins">${N.places.map(q => `<button type="button" data-p="${esc(q.id)}"><i style="background-image:${pic(q.art)}"></i><span>${esc(q.t)}</span></button>`).join("")}</div><svg class="stems" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"></svg><div class="band"><i></i><i></i><i></i>${N.places.map(q => `<u data-u="${esc(q.id)}"></u>`).join("")}</div><div class="ends"><span>不太適合</span><span>可以考慮</span><span>很適合</span></div>`;
  asc.forEach((o, i) => { const b = ax.querySelector(`[data-p="${o.p.id}"]`), on = o === cur; b.style.left = x[i] + "%"; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", `${o.p.t} ${o.s} 分`); ax.querySelector(`[data-u="${o.p.id}"]`).style.left = pos(o.s) + "%"; });
  ax.querySelector(".stems").innerHTML = asc.map((o, i) => `<path d="M${x[i]} 0L${pos(o.s)} 30" vector-effect="non-scaling-stroke"/>`).join("");
  cards(list, cur); month(p);
}
function cards(list, cur){
  document.querySelectorAll("#tNextBox [data-tab]").forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
  const dash = (n, k) => `<i class="dash">${Array.from({ length: n }, (_, i) => `<i class="${i < k ? "on" : ""}"></i>`).join("")}</i>`;
  const box = $("tvCards"), key = tab + (tab === "fit" ? list.map(o => o.p.id + o.s).join() : ""), keep = box.dataset.k === key ? box.scrollLeft : 0; box.dataset.k = key;
  if (tab === "fit") box.innerHTML = list.map(o => { const p = o.p, g = N.criteria.filter(c => p.s[c.k] >= 4).length;
    return `<button type="button" class="tvd-k${o === cur ? " on" : ""}" data-p="${esc(p.id)}" aria-pressed="${o === cur}" style="--im:${pic(p.art)};--k:${esc(p.tone)}"><em>${o === cur ? OK : GO}</em><span>${esc(p.t)}</span><b>${o.s}<small> 分</small></b>${dash(N.criteria.length, g)}<span class="ft"><span>${g} 項強</span><span>${best(p)[0] + 1} 月最好</span></span></button>`; }).join("");
  else { const past = X.list.filter(t => t.end < X.today).sort((a, b) => b.start.localeCompare(a.start));
    box.innerHTML = past.map(t => { const n = dn(t.end) - dn(t.start) + 1, pg = (t.pages || [])[0];
      return `<a class="tvd-k" href="${esc(X.fresh(t.path + (pg ? pg.href : "")))}" style="--im:${pic(t.art)};--k:${esc(t.tone || "#4b4f63")}"><em>${GO}</em><span>${esc(t.title)}</span><b>${n}<small> 天</small></b>${dash(n, n)}<span class="ft"><span>${n - 1} 晚</span><span>${t.start.slice(0, 7).replace("-", "/")}</span></span></a>`; }).join("") || `<p class="tvd-say">還沒有去過的紀錄。</p>`; }
  box.scrollLeft = keep;
}

/* ── 哪個月去：兩條線各自看高低，點月份看數字 ── */
function month(p){
  const b0 = best(p)[0], i = showMon ?? mon ?? b0, W = 300, H = 118, px = k => W / 24 + k * W / 12;
  const line = a => { const lo = Math.min(...a), hi = Math.max(...a), y = a.map(v => H - 12 - (v - lo) / (hi - lo) * (H - 48));
    let d = `M${px(0)} ${y[0].toFixed(1)}`; for (let k = 1; k < 12; k++){ const m = (px(k-1) + px(k)) / 2; d += `C${m} ${y[k-1].toFixed(1)} ${m} ${y[k].toFixed(1)} ${px(k)} ${y[k].toFixed(1)}`; } return { d, y }; };
  const r = line(p.rain), t = line(p.temp);
  $("tvMon").innerHTML = `<h4>${esc(p.city)} ${b0 + 1} 月最剛好</h4><div class="key"><span><i></i>雨量</span><span><i class="t"></i>平均氣溫</span></div>
  <div class="plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M${px(i)} 24V${H}"/><path d="${r.d}"/><path class="t" d="${t.d}"/></svg>
  <u style="left:${(i + .5) / .12}%;top:${(r.y[i] / H * 132).toFixed(1)}px"></u><u class="t" style="left:${(i + .5) / .12}%;top:${(t.y[i] / H * 132).toFixed(1)}px"></u><em style="left:${Math.max(9, Math.min(91, (i + .5) / .12))}%">${i + 1} 月</em>
  <div class="ms">${p.rain.map((v, k) => `<button type="button" data-mo="${k}" class="${k === i ? "on" : ""}" aria-pressed="${k === i}" aria-label="${k + 1} 月，雨量 ${v} mm，平均 ${p.temp[k]}°C"><span>${k + 1}</span></button>`).join("")}</div></div>
  <p><b>${i + 1} 月</b>雨量 ${Math.round(p.rain[i])} mm，平均 ${Math.round(p.temp[i])}°C</p><small>氣象廳 1991–2020 平年值，沒算人潮。</small>`;
}

/* ── 兩個數字、最近要注意 ── */
function stats(){
  const box = $("tvStats"); if (!box) return;
  if (!D){ box.innerHTML = ""; return; }
  const left = D.ready.filter(x => !x.ok), rest = D.m && D.m.budget ? D.m.budget - D.m.used : null; let h = "";
  if (D.ready.length) h += `<div class="tvd-c"><i>${OK}</i><span>準備好了</span><b>${D.ok}<small> / ${D.ready.length}</small></b><p>${left.length ? `還缺${esc(left[0].t)}${left.length > 1 ? `等 ${left.length} 項` : ""}` : "都好了"}</p></div>`;
  if (rest != null) h += `<div class="tvd-c"><i>${WAL}</i><span>${rest < 0 ? "超出預算" : "還能花"}</span><b><small>NT$</small>${Math.abs(rest).toLocaleString("en-US")}</b><p>預算 ${D.m.budget.toLocaleString("en-US")}</p></div>`;
  box.innerHTML = h;
}
async function look(){
  const box = $("tvLook"); if (!box || !X) return;
  DL = await X.deadlines(); const L = [], t0 = dn(X.today);
  const row = (a, s, c, cls) => L.push(`<div class="row"><div><b>${a}</b>${s ? `<small>${s}</small>` : ""}</div><em class="${cls || ""}">${c}</em></div>`);
  let p = null;
  if (D){
    p = D.prev; const o = p ? p.v : {}, df = (k, now) => p && o[k] != null && now != null ? now - o[k] : 0;
    if (D.r){ const d = Math.round(df("fx", D.r) * 1000) / 1000, big = Math.abs(d) >= .005, rest = D.m && D.m.budget - D.m.used;
      row("日圓匯率", rest > 0 ? `剩下的預算約 ¥${(Math.round(rest * D.r / 1000) * 1000).toLocaleString("en-US")}` : "1 台幣換到的日圓", big ? `${D.r.toFixed(2)}（${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(2)}）` : D.r.toFixed(2), big ? (d > 0 ? "good" : "hot") : ""); }
    const u = df("used", D.m && D.m.used), k = df("bk", D.hasB ? D.done : null), r = df("ok", D.ready.length ? D.ok : null);
    if (Math.abs(u) >= 1) row("旅程花費", `現在 ${nt(D.m.used)}`, (u > 0 ? "+" : "−") + nt(Math.abs(u)));
    if (k) row("餐廳訂位", `現在 ${D.done} / ${D.bk.length} 間`, (k > 0 ? "+" : "−") + Math.abs(k) + " 間", k > 0 ? "good" : "hot");
    if (r) row("準備項目", `現在 ${D.ok} / ${D.ready.length}`, (r > 0 ? "+" : "−") + Math.abs(r) + " 項", r > 0 ? "good" : "hot");
  }
  const ch = L.length > 1 || (D && p && /（/.test(L[0] || ""));
  DL.slice(0, Math.max(2, 5 - L.length)).forEach(x => { const d = dn(x.date) - t0; row(esc(x.title), `${md(x.date)} 前${x.s ? "，" + esc(x.s) : ""}`, d < 0 ? `過期 ${-d} 天` : d === 0 ? "今天" : `${d} 天`, d <= 14 ? "hot" : ""); });
  box.hidden = !L.length;
  box.innerHTML = `<h4>${ch ? `${md(p.d)} 之後的變動和期限` : "最近要注意"}</h4>${L.join("")}`;
}

/* ── 下一趟大卡 ── */
function panel(){
  const box = $("tvPanel"), t = X.trip; if (!box) return;
  if (!t){ box.hidden = true; return; } box.hidden = false;
  const n = dn(t.end) - dn(t.start) + 1, k = dn(X.today) - dn(t.start), d0 = D && D.id === t.id ? D : null;
  const on = i => d0 ? d0.bk.filter(b => b.date === ds(dn(t.start) + i)) : [], todo = i => on(i).filter(b => b.status !== "booked");
  const need = d0 ? d0.bk.length - d0.done : 0, i = dsel ?? (k >= 0 && k < n ? k : 0), pg = t.pages || [];
  const cells = Array.from({ length: n }, (_, j) => { const s = ds(dn(t.start) + j), w = todo(j).length;
    return `<button type="button" data-d="${j}" class="${j === i ? "on" : ""}${j === k ? " now" : ""}" aria-pressed="${j === i}" aria-label="${md(s)} 第 ${j + 1} 天${w ? "，有餐廳要訂位" : ""}"><small>${wd(s)}</small><b>${+s.slice(8,10)}</b><i class="${w ? "w" : ""}">${w ? "訂" : OK}</i></button>`; }).join("");
  box.style.setProperty("--im", pic(t.art));
  box.innerHTML = `<div class="im"></div><div class="bd"><h4>${esc(t.title)}</h4><p>${esc(t.place)}，Chang 和老婆</p>
    <div class="nums"><div><small>${d0 && d0.m ? "已付" : "出發"}</small><b>${d0 && d0.m ? nt(d0.m.used) : md(t.start)}</b></div><div><small>${k >= 0 ? "旅程中" : "出發"}</small><b>${k >= 0 ? `第 ${k + 1} 天` : `${-k} 天後`}</b></div></div>
    <div class="cal"><div class="ch"><span>${t.start.slice(0, 4)} 年 ${+t.start.slice(5,7)} 月</span><span>${need ? `${need} 間餐廳要訂` : `${n} 天都排好`}</span></div><div class="dd">${cells}</div>
    <p><b>第 ${i + 1} 天</b>${esc((t.days || [])[i] || "還沒排")}</p>${on(i).map(b => `<p class="bk">${esc(b.time)} ${esc(b.name)}，${b.status === "booked" ? "已訂" : "還沒訂"}</p>`).join("")}</div>
    ${pg[0] ? `<a class="cta" href="${esc(X.fresh(t.path + pg[0].href))}"><span>打開行程</span>${RT}</a>` : ""}
    <div class="sub">${pg.slice(1).map(q => `<a href="${esc(X.fresh(t.path + q.href))}">${esc(q.label)}</a>`).join("")}${pg[0] ? `<a href="${esc(X.fresh(t.path + pg[0].href))}#near">附近找</a>` : ""}<button type="button" data-share="${esc(t.id)}">分享</button></div></div>`;
}

async function render(x){                 // travel.js 每次重畫都會呼叫
  const id = X && X.trip && X.trip.id; X = x; frame(); hello(); panel(); look();
  if (id !== (x.trip && x.trip.id)){ D = null; dsel = null; }
  stats(); if (x.trip) trip(x.trip);
  if (!N) N = await get("next-trips.json");
  if (N) fit(); else $("tvSay").textContent = "候選地點讀取失敗，稍後再試。";
}
document.addEventListener("submit", e => {
  if (e.target.id !== "tvAsk") return; e.preventDefault();
  const q = $("tvQ"), v = q.value.trim(); if (!v || !N){ q.focus(); return; }
  if (listen(v)){ q.blur(); tab = "fit"; fit(); } else $("tvSay").textContent = "看不懂這句。可以寫月份、地點，或好逛、動漫、好吃、不累、沒去過、近。";
});
document.addEventListener("click", e => {
  if (e.target.closest("#traveler")){ setTimeout(() => { if (X && $("tvHi")) hello(); }, 60); return; }
  const b = e.target.closest("#tNextBox button"); if (!b) return; const a = b.dataset;
  if (a.d != null){ dsel = +a.d; panel(); const f = document.querySelector(`#tvPanel [data-d="${a.d}"]`); if (f) f.focus({ preventScroll: true }); return; }
  if (a.tvlog != null){ window.Layout.open("secTLog"); return; }
  if (!N) return;
  if (a.p){ sel = a.p; showMon = null; fit(); }
  else if (a.tab){ tab = a.tab; $("tvCards").scrollLeft = 0; fit(); }
  else if (a.mo){ showMon = +a.mo; fit(); const f = document.querySelector(`#tvMon [data-mo="${a.mo}"]`); if (f) f.focus({ preventScroll: true }); }
  else if (a.nomon != null){ mon = null; showMon = null; said = ""; fit(); }
  else if (a.c){ if (off.has(a.c)) off.delete(a.c); else if (off.size < N.criteria.length - 1) off.add(a.c); ls.set("tpOff", [...off]); sel = null; said = ""; fit(); const f = document.querySelector(`#tvChips [data-c="${a.c}"]`); if (f) f.focus({ preventScroll: true }); }
});
window.TravelPlan = { render, look };
})();
