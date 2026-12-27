/* ═══ 旅遊：剩餘預算／準備進度／跟上次比（下一趟卡片裡）＋「下一個去哪」（12/27）═══
   資料：trips.json 的 ready、各趟 journal-data.json／bookings.json、next-trips.json；匯率 open.er-api.com（免金鑰，快取 12 小時）。
   「跟上次比」存在這支手機（localStorage tpSnap）：跟前一個有打開的日子比，讀不到的項目不比、也不覆蓋。
   這支要放在 travel.js 前面。樣式在 travel-plan.css。 */
(function(){
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ls = { get(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} } };
const ticked = k => { try { return !!k && localStorage.getItem(k) === "1"; } catch(e){ return false; } };
const nt = n => "NT$" + Math.round(n).toLocaleString("en-US");
const md = s => `${+s.slice(5,7)}/${+s.slice(8,10)}`;
const day = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
const get = u => fetch(u + "?t=" + Date.now(), { cache: "no-store" }).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => null);

/* ── 下一趟：預算、準備、變動 ── */
async function rate(){
  const c = ls.get("tpFx"); if (c && c.r > 1 && Date.now() - c.at < 12 * 3600e3) return c.r;
  try {
    const r = +(await fetch("https://open.er-api.com/v6/latest/TWD").then(x => x.json())).rates.JPY;
    if (r > 1 && r < 20){ ls.set("tpFx", { r, at: Date.now() }); return r; }
  } catch(e){}
  return null;
}
function money(j){                       // 算法跟 trip-kit/budget.js 一樣
  if (!j || !(+j.budget > 0)) return null;
  const fx = +j.fx || 4.65; let used = 0;
  (j.prepaid || []).forEach(p => { used += p.cur === "JPY" ? p.amount / fx : +p.amount; });
  (j.receipts || []).forEach(r => { used += (+r.total || 0) / fx; });
  return { budget: +j.budget, used: Math.round(used) };
}
function snap(id, v){                    // 回傳上一個有打開的日子的紀錄
  const d = day(), all = ls.get("tpSnap") || {}, s = all[id] || {};
  if (s.cur && s.cur.d !== d) s.prev = s.cur;
  const base = s.cur && s.cur.d === d ? s.cur.v : (s.prev ? s.prev.v : {}), nv = Object.assign({}, base);
  Object.keys(v).forEach(k => { if (v[k] != null) nv[k] = v[k]; });
  s.cur = { d, v: nv };
  ls.set("tpSnap", { [id]: s });
  return s.prev || null;
}
let seq = 0;
async function next(t){
  if (!$("tpNow")) return;
  const my = ++seq;
  const [j, b, r] = await Promise.all([get(t.path + "journal-data.json"), t.ready ? get(t.path + "bookings.json") : null, rate()]);
  const box = $("tpNow"); if (!box || my !== seq) return;
  const m = money(j), items = b && b.items || [], bk = items.filter(x => x.status === "booked").length;
  const ready = (t.ready || []).map(x => ({ t: x.t, ok: !!x.done || ticked(x.tick) || (!!x.bookings && items.length > 0 && bk === items.length) }));
  const ok = ready.filter(x => x.ok).length, left = ready.filter(x => !x.ok);
  let h = "";
  if (m){
    const rest = m.budget - m.used;
    h += `<div class="tp-tile"><span>${rest < 0 ? "超出預算" : "還能花"}</span><b>${nt(Math.abs(rest))}</b><i class="tp-bar"><i style="transform:scaleX(${Math.min(1, m.used / m.budget)})"></i></i><small>已付 ${nt(m.used)}，預算 ${nt(m.budget)}</small></div>`;
  }
  if (ready.length) h += `<div class="tp-tile"><span>準備好了</span><b>${ok}<em> / ${ready.length}</em></b><i class="tp-dots">${ready.map(x => `<i class="${x.ok ? "on" : ""}"></i>`).join("")}</i><small>${left.length ? "還缺 " + esc(left.slice(0, 3).map(x => x.t).join("、")) + (left.length > 3 ? ` 等 ${left.length} 項` : "") : "都好了，等出發"}</small></div>`;
  box.innerHTML = h;

  const p = snap(t.id, { fx: r, used: m && m.used, bk: b ? bk : null, ok: ready.length ? ok : null }), o = p ? p.v : {}, L = [];
  const diff = (k, now) => p && o[k] != null && now != null ? now - o[k] : 0;
  const row = (a, s, c, cls) => L.push(`<div class="tp-row"><div><b>${a}</b>${s ? `<small>${s}</small>` : ""}</div>${c ? `<em class="${cls || ""}">${c}</em>` : ""}</div>`);
  if (r){
    const dr = Math.round(diff("fx", r) * 1000) / 1000, sgn = Math.abs(dr) >= .005;
    row(`1 台幣換 ${r.toFixed(2)} 日圓`, m && m.budget > m.used ? `剩下的預算約 ¥${(Math.round((m.budget - m.used) * r / 1000) * 1000).toLocaleString("en-US")}` : "",
      sgn ? (dr > 0 ? "多換 " : "少換 ") + Math.abs(dr).toFixed(2) : "", dr > 0 ? "good" : "bad");
  }
  const du = diff("used", m && m.used), db = diff("bk", b ? bk : null), dk = diff("ok", ok);
  if (Math.abs(du) >= 1) row("旅程花費", `現在 ${nt(m.used)}`, (du > 0 ? "+" : "−") + nt(Math.abs(du)), du > 0 ? "" : "good");
  if (db) row("餐廳訂位", `現在 ${bk} / ${items.length} 間`, (db > 0 ? "多訂 " : "少 ") + Math.abs(db) + " 間", db > 0 ? "good" : "bad");
  if (dk) row("準備項目", `現在 ${ok} / ${ready.length}`, (dk > 0 ? "完成 " : "少 ") + Math.abs(dk) + " 項", dk > 0 ? "good" : "bad");
  $("tpDiff").innerHTML = L.length ? `<div class="tp-h">${p ? `跟 ${md(p.d)} 比` : "今天的狀況"}</div>${L.join("")}${p ? "" : `<p class="tp-n">從今天開始記，下次打開就會列出有變動的項目。</p>`}` : "";
}

/* ── 下一個去哪 ── */
// 手繪小圖：[色塊, 線稿]，色塊故意往右下偏一點
const ART = {
  tokyo: ['<path d="M25 7L38 43H31L25 32L19 43H12Z" fill="#d9493c"/>', '<path d="M23 4V9M23 9L35 41H29L23 29L17 41H11L23 9ZM18 24H28M15 32H31"/>'],
  kobe:  ['<path d="M14 9H36L29 24L36 43H14L21 24Z" fill="#d9493c"/>', '<path d="M12 7H34L27 22L34 41H12L19 22ZM12 7L27 22M34 7L19 22M19 22L34 41M27 22L12 41M6 41H41"/>'],
  sendai:['<path d="M25 6C38 17 39 32 25 44C11 32 12 17 25 6Z" fill="#ffc85a"/>', '<path d="M23 4C36 15 37 30 23 42C9 30 10 15 23 4ZM23 10V37M23 19L30 15M23 27L31 23M23 23L16 19M23 31L15 27"/>'],
  kyoto: ['<path d="M7 10H43V16H7ZM13 16H18V43H13ZM32 16H37V43H32ZM11 22H39V26H11Z" fill="#d9493c"/>', '<path d="M4 8C15 11 31 11 42 8L41 14H5ZM12 14V41M17 14V41M30 14V41M35 14V41M8 20H38V24H8Z"/>'],
  osaka: ['<circle cx="15" cy="27" r="9" fill="#f0a04b"/><circle cx="33" cy="27" r="9" fill="#f0a04b"/><path d="M6 34H43L38 43H11Z" fill="#5c86c4"/>', '<circle cx="13" cy="25" r="9"/><circle cx="31" cy="25" r="9"/><path d="M4 32H41L36 41H9ZM10 21l4 2M28 21l4 2M22 16L32 5"/>']
};
const art = id => ART[id] ? `<svg viewBox="0 0 48 48" aria-hidden="true">${ART[id][0]}<g fill="none" stroke="#2b2a33" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ART[id][1]}</g></svg>` : "";
const CARSVG = '<svg viewBox="26 184 166 86" aria-hidden="true"><path d="M39 250C35 236 37 226 49 223L77 217C89 202 99 194 113 193L163 194C175 196 181 210 185 222C189 234 188 246 186 250Z" fill="#d9493c"/><path d="M86 217L102 201L120 199V216ZM126 199L160 200L171 216H126Z" fill="#cfe3f2"/><circle cx="69" cy="251" r="15" fill="#4a4753"/><circle cx="153" cy="251" r="15" fill="#4a4753"/><g fill="none" stroke="#2b2a33" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M52 247L34 246C30 232 32 222 44 219L72 213C84 198 94 190 108 189L158 190C170 192 176 206 180 218C184 230 183 242 181 246L166 247M81 248H135M82 213L98 197L116 195V212ZM122 195L156 196L167 212H122Z"/><circle cx="66" cy="248" r="14"/><circle cx="150" cy="248" r="14"/></g></svg>';
let N = null, sel = null, off = new Set(ls.get("tpOff") || []);
const score = p => { let a = 0, b = 0; N.criteria.forEach(c => { if (!off.has(c.k)){ a += c.w * p.s[c.k]; b += c.w * 5; } }); return Math.round(a / b * 100); };
const pos = s => Math.max(9, Math.min(91, (s - 50) / 45 * 100));       // 尺從 50 分到 95 分，超出的停在兩端
const word = s => s >= 75 ? "很適合" : s >= 60 ? "可以考慮" : "不太適合";
// 哪個月去：平均氣溫 12–22°C 最舒服，超出每度扣 3；雨量每 10 mm 扣 1
const cost = (p, i) => p.rain[i] / 10 + 3 * Math.max(0, 12 - p.temp[i], p.temp[i] - 22);
const best = p => p.rain.map((_, i) => i).sort((a, b) => cost(p, a) - cost(p, b));
function pick(){
  const box = $("tPickBox"); if (!box || !N) return;
  off = new Set([...off].filter(k => N.criteria.some(c => c.k === k)));
  if (off.size >= N.criteria.length) off.clear();
  const list = N.places.map(p => ({ p, s: score(p) })).sort((a, b) => b.s - a.s);
  const cur = list.find(x => x.p.id === sel) || list[0], p = cur.p, bs = best(p), mx = Math.max(...p.rain);
  // 分數接近的往上疊，不互相蓋住
  const lv = [];
  [...list].sort((a, b) => a.s - b.s).forEach(x => { const q = pos(x.s); let l = 0; while (lv.some(o => o.l === l && Math.abs(o.q - q) < 23)) l++; x.l = l; lv.push({ q, l }); });
  const rows = Math.max(...lv.map(o => o.l)) + 1;
  if (!$("tpAxis")) box.innerHTML = `<div class="tp-top" id="tpTop" aria-live="polite"></div><div class="tp-axis" id="tpAxis"></div><div class="tp-h">這次看重什麼</div><div class="tp-chips" id="tpChips"></div><div id="tpMon"></div><p class="tp-n">分數是依你們以前的旅程心得推估的，點掉不在意的項目會重算。月份依氣象廳 1991–2020 平年值，沒算人潮和機票價格。</p>`;
  $("tpTop").innerHTML = `<b class="tp-score">${cur.s}</b><div><strong>${esc(p.t)}</strong><span>${word(cur.s)}</span></div>`;
  const ax = $("tpAxis"); ax.style.height = rows * 78 + 66 + "px";
  if (!ax.firstChild) ax.innerHTML = `<div class="tp-road"><i></i><i></i><i></i></div><div class="tp-car">${CARSVG}</div>` + N.places.map(x => `<button type="button" data-p="${esc(x.id)}"><i></i>${art(x.id)}<span>${esc(x.t)}</span></button>`).join("") + `<div class="tp-ends"><span>不太適合</span><span>可以考慮</span><span>很適合</span></div>`;
  list.forEach(x => { const b = ax.querySelector(`button[data-p="${x.p.id}"]`); b.style.left = pos(x.s) + "%"; b.style.bottom = 58 + x.l * 78 + "px"; b.style.setProperty("--stem", x.l * 78 + 8 + "px"); b.classList.toggle("on", x === cur); b.setAttribute("aria-pressed", x === cur); b.setAttribute("aria-label", `${x.p.t} ${x.s} 分`); });
  ax.querySelector(".tp-car").style.left = pos(cur.s) + "%";
  $("tpChips").innerHTML = N.criteria.map(c => `<button type="button" data-c="${esc(c.k)}" aria-pressed="${!off.has(c.k)}">${esc(c.t)}<small>${p.s[c.k]}</small></button>`).join("");
  $("tpMon").innerHTML = `<p class="tp-why">${esc(p.why)}</p><div class="tp-h">${esc(p.city)} ${bs[0] + 1} 月天氣最舒服，再來是 ${bs[1] + 1} 月</div>
    <div class="tp-mon" role="img" aria-label="${esc(p.city)}每月雨量與平均氣溫，${bs[0] + 1} 月最適合">${p.rain.map((v, i) => `<div class="${i === bs[0] ? "a" : i === bs[1] ? "b" : ""}" title="${i + 1} 月：雨量 ${v} mm，平均 ${p.temp[i]}°C"><i style="height:${Math.round(v / mx * 64) + 4}px"></i><b>${i + 1}</b><small>${Math.round(p.temp[i])}°</small></div>`).join("")}</div>
    <div class="tp-key"><span>長條＝雨量（最高 ${Math.round(mx)} mm）</span><span>下面＝月份、平均氣溫</span></div>`;
}
async function places(){
  if (!$("tPickBox")) return;
  if (!N) N = await get("next-trips.json");
  if (N) pick(); else $("tPickBox").innerHTML = `<div class="t-empty">候選地點讀取失敗，稍後再試。</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("#tPickBox button"); if (!b || !N) return;
  if (b.dataset.p) sel = b.dataset.p;
  else if (b.dataset.c){
    const k = b.dataset.c; if (!sel) sel = N.places.map(p => ({ p, s: score(p) })).sort((x, y) => y.s - x.s)[0].p.id;
    if (off.has(k)) off.delete(k); else if (off.size < N.criteria.length - 1) off.add(k);
    ls.set("tpOff", [...off]);
  }
  pick();
  if (b.dataset.c){ const n = document.querySelector(`#tpChips [data-c="${b.dataset.c}"]`); if (n) n.focus({ preventScroll: true }); }
});
window.TravelPlan = { next, places };
})();
