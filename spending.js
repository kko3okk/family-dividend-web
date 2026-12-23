/* ═══ 財務：消費分析（資料：私有庫 family-dividend-data/spending.json）═══
   這支只負責畫面。金額、店名、訂閱、說明文字全部在 spending.json，這裡（公開庫）一律不寫。
   同一支給兩個地方用：首頁財務的摘要卡（#spHomeBox）、獨立頁 spending/index.html（#spApp）。 */
(function(){
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const num = v => { const n = +v; return Number.isFinite(n) ? n : 0; };
const nt = n => (num(n) < 0 ? "−" : "") + "$" + Math.abs(Math.round(num(n))).toLocaleString("en-US");
const wan = n => { n = num(n); return Math.abs(n) >= 1e4 ? (n / 1e4).toFixed(1).replace(/\.0$/, "") + " 萬" : Math.round(n).toLocaleString("en-US"); };
const pct = (a, b) => num(b) ? Math.round((num(a) - num(b)) / num(b) * 100) : null;
const md = s => { const p = String(s).split("-"); return `${+p[1]}/${+p[2]}`; };
const sum = a => a.reduce((x, y) => x + num(y), 0);
const KIND = [["daily", "日常"], ["travel", "旅遊"], ["big", "一次性"]];
const tot = m => num(m.daily) + num(m.travel) + num(m.big);
const URL_ = "https://api.github.com/repos/kko3okk/family-dividend-data/contents/spending.json";
let D = null, pick = -1;

async function load(){
  let t = ""; try { t = localStorage.getItem("gh_token") || ""; } catch(e){}
  if (!t) throw new Error("NOTOKEN");
  const r = await fetch(URL_ + "?t=" + Date.now(), { headers: { "Accept": "application/vnd.github.raw+json", "Authorization": "Bearer " + t } });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return JSON.parse(await r.text());
}
/* 今年 vs 去年同期：D.ytd = { range, cur:{year,daily,travel,big}, prev:{…} } */
function verdict(){
  const c = D.ytd.cur, p = D.ytd.prev, a = tot(c), b = tot(p), d = a - b, r = pct(a, b);
  const flat = r != null && Math.abs(r) < 3;
  return { a, b, d, r, cls: flat ? "eq" : d > 0 ? "up" : "dn",
    t: flat ? "今年跟去年差不多" : d > 0 ? "今年花得比去年多" : "今年花得比去年少" };
}
const delta = (cur, prev) => { const d = num(cur) - num(prev), r = pct(cur, prev);
  if (!d) return `<em class="sp2-d eq">持平</em>`;
  return `<em class="sp2-d ${d > 0 ? "up" : "dn"}">${d > 0 ? "▲ 多" : "▼ 少"} ${wan(Math.abs(d))}${r == null ? "" : `（${Math.abs(r)}%）`}</em>`; };

/* ── 首頁摘要卡：讀不到資料就整張不顯示 ── */
function home(){
  const v = verdict(), full = D.months.filter(m => !m.partial), last = full[full.length - 1], sv = sum((D.save || []).map(s => s.year));
  $("spHomeBox").innerHTML = `<a class="sp2-home" href="spending/index.html">
    <b class="sp2-ht">${v.t}</b>
    <span class="sp2-hs">${esc(D.ytd.cur.year)} 年 ${esc(D.ytd.range)} <strong>${wan(v.a)}</strong>，去年同期 ${wan(v.b)}</span>
    <span class="sp2-hs">${last ? `${+last.m.slice(5)} 月花了 ${wan(tot(last))}` : ""}${sv ? `・一年大約可省 ${wan(sv)}` : ""}</span>
    <span class="sp2-go">看消費分析 ›</span></a>`;
  $("secSpend").style.display = "";
}

/* ── 每月趨勢 ── */
function chart(){
  const box = $("spChart"), W = Math.max(300, box.clientWidth), H = 260, L = 38, B = 40, T = 22, ms = D.months;
  const mx = Math.max(...ms.map(tot), 1);
  const step = [1e3,2e3,5e3,1e4,2e4,5e4,1e5,2e5,5e5,1e6,2e6].find(s => mx / s <= 5) || 5e6, top = Math.ceil(mx / step) * step;
  const y = v => T + (H - T - B) * (1 - v / top), slot = (W - L) / ms.length, bw = Math.min(24, slot * .66);
  let s = "";
  for (let v = 0; v <= top; v += step) s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="g"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v ? (v / 1e4) + "萬" : "0"}</text>`;
  ms.forEach((m, i) => {
    const x = L + slot * i + (slot - bw) / 2, mo = +m.m.slice(5); let acc = 0, seg = "";
    const ks = KIND.filter(([k]) => num(m[k]) > 0);
    ks.forEach(([k], j) => { const y1 = y(acc), y0 = y(acc += num(m[k])), end = j === ks.length - 1, gap = end ? 0 : Math.min(2, (y1 - y0) / 2), h = Math.max(0, y1 - y0 - gap), r = end ? Math.min(4, h, bw / 2) : 0, yy = y0 + gap;
      seg += `<path class="k-${k}" d="M${x} ${yy + h}V${yy + r}Q${x} ${yy} ${x + r} ${yy}H${x + bw - r}Q${x + bw} ${yy} ${x + bw} ${yy + r}V${yy + h}Z"/>`; });
    s += `<g class="m${i === pick ? " on" : ""}${m.partial ? " part" : ""}" data-i="${i}" tabindex="0" role="button" aria-label="${m.m} ${m.partial ? "本月未過完 " : ""}合計 ${nt(tot(m))}">
      <rect class="hit" x="${L + slot * i}" y="0" width="${slot}" height="${H}" rx="8"/>${seg}
      ${i === pick ? `<text class="tv" x="${Math.max(L + 18, Math.min(W - 22, x + bw / 2))}" y="${y(acc) - 6}" text-anchor="middle">${(acc / 1e4).toFixed(1)}</text>` : ""}
      <text class="xm" x="${x + bw / 2}" y="${H - B + 18}" text-anchor="middle">${mo}</text>
      ${i === 0 || mo === 1 ? `<text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle">'${m.m.slice(2, 4)}</text>` : m.partial ? `<text x="${W}" y="${H - 5}" text-anchor="end">未過完</text>` : ""}</g>`;
  });
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="每月花費堆疊長條圖">${s}</svg>`;
}
const row = (a, b, sub, k) => `<li>${k ? `<i class="dot k-${k}"></i>` : ""}<span class="n">${esc(a)}${sub ? `<small>${esc(sub)}</small>` : ""}</span><b>${b}</b></li>`;
function detail(){
  const m = D.months[pick], mx = Math.max(...m.cats.map(c => num(c.amt)), 1), kn = Object.fromEntries(KIND);
  $("spDetail").innerHTML = `<div class="sp2-mh"><b>${+m.m.slice(0, 4)} 年 ${+m.m.slice(5)} 月</b><strong>${nt(tot(m))}</strong></div>
    ${m.partial ? `<div class="sp2-warn">本月還沒過完，只算到 ${md(D.asof)}，不能直接跟其他月比。</div>` : ""}
    <div class="sp2-kv">${KIND.map(([k, n]) => `<div><small><i class="dot k-${k}"></i>${n}</small><b>${nt(m[k])}</b></div>`).join("")}</div>
    <h4>花在哪些分類</h4><ul class="sp2-bars">${m.cats.map(c => `<li><span>${esc(c.name)}</span><b>${nt(c.amt)}</b><i style="width:${Math.max(1, num(c.amt) / mx * 100)}%"></i></li>`).join("")}</ul>
    <h4>最大的幾筆</h4><ul class="sp2-list">${m.top.map(t => row(t.name, nt(t.amt), `${md(t.d)}・${t.cat}・${kn[t.kind] || ""}`, t.kind)).join("")}</ul>`;
}
function choose(i){ pick = i; chart(); detail(); }

const card = (id, en, t, body) => `<section class="card" id="${id}"><h3 data-en="${en}">${t}</h3>${body}</section>`;
function page(){
  const v = verdict(), c = D.ytd.cur, p = D.ytd.prev, sv = D.save || [], subs = D.subs || [], big = D.big || [], u = D.unnamed;
  const cm = Math.max(...D.cats.flatMap(x => [num(x.cur), num(x.prev)]), 1), perY = s => num(s.amt) * (s.cycle === "month" ? 12 : 1);
  const subL = (cy, t) => { const l = subs.filter(s => s.cycle === cy); return l.length ? `<h4>${t}</h4><ul class="sp2-list">${l.map(s => row(s.name, nt(s.amt), [s.next ? `下次 ${md(s.next)}` : "", s.note].filter(Boolean).join("・"))).join("")}</ul>` : ""; };
  const lim = new Date(D.asof + "T00:00:00"); lim.setDate(lim.getDate() + 45);
  const ls = `${lim.getFullYear()}-${String(lim.getMonth() + 1).padStart(2, "0")}-${String(lim.getDate()).padStart(2, "0")}`;
  const soon = subs.filter(s => s.cycle === "year" && s.next && s.next >= D.asof && s.next <= ls).sort((a, b) => a.next < b.next ? -1 : 1);
  $("spApp").innerHTML =
  card("s1", "SUMMARY", "結論", `<p class="sp2-big">${v.t}</p>
    <div class="sp2-cmp"><div><small>${esc(c.year)} 年 ${esc(D.ytd.range)}</small><b>${nt(v.a)}</b></div><div><small>${esc(p.year)} 年同期</small><b>${nt(v.b)}</b></div></div>
    <p class="sp2-p">${delta(v.a, v.b)}</p>
    <ul class="sp2-list">${KIND.map(([k, n]) => `<li><i class="dot k-${k}"></i><span class="n">${n}<small>去年 ${nt(p[k])}</small></span><b>${nt(c[k])}<br>${delta(c[k], p[k])}</b></li>`).join("")}</ul>
    ${(D.points || []).map(x => `<p class="sp2-p">${esc(x)}</p>`).join("")}`) +
  card("s2", "MONTHLY", "每月趨勢", `<div class="sp2-lg">${KIND.map(([k, n]) => `<span><i class="dot k-${k}"></i>${n}</span>`).join("")}<span class="r">點月份看明細</span></div><div id="spChart"></div><div id="spDetail" aria-live="polite"></div>`) +
  card("s3", "SAVE", "可以省的地方", sv.length ? `<p class="sp2-p">全部做到，一年大約省 <strong>${nt(sum(sv.map(s => s.year)))}</strong></p><ul class="sp2-save">${sv.map(s => `<li><div><b>${esc(s.name)}</b><strong>約 ${nt(s.year)}／年</strong></div><p>${esc(s.how)}</p></li>`).join("")}</ul>` : `<p class="sp2-p">目前沒有明顯可以省的。</p>`) +
  card("s4", "CATEGORIES", "各分類跟去年同期比", `<div class="sp2-lg"><span><i class="dot now"></i>今年</span><span><i class="dot old"></i>去年同期</span></div><ul class="sp2-yoy">${D.cats.map(x => `<li><div><span>${esc(x.name)}</span>${delta(x.cur, x.prev)}</div><p><i class="now" style="width:${num(x.cur) / cm * 72}%"></i><b>${wan(x.cur)}</b></p><p><i class="old" style="width:${num(x.prev) / cm * 72}%"></i><b>${wan(x.prev)}</b></p></li>`).join("")}</ul>`) +
  card("s5", "SUBSCRIPTIONS", "訂閱清單", `<p class="sp2-p">${subs.length} 項，一年約 <strong>${nt(sum(subs.map(perY)))}</strong></p>${soon.length ? `<div class="sp2-warn"><b>45 天內續約</b>${soon.map(s => `<br>${md(s.next)} ${esc(s.name)} ${nt(s.amt)}`).join("")}</div>` : ""}${subL("month", "月繳")}${subL("year", "年繳")}`) +
  card("s6", "ONE-OFF", "一次性大額", big.length ? `<ul class="sp2-list">${big.map(b => row(b.name, nt(b.amt), `${b.d.replace(/-/g, "/")}・${b.cat}`)).join("")}</ul>` : `<p class="sp2-p">這段期間沒有。</p>`) +
  card("s7", "UNNAMED", "看不出買什麼的", `<div class="sp2-kv"><div><small>筆數</small><b>${num(u.n)}</b></div><div><small>金額</small><b>${nt(u.amt)}</b></div><div><small>占比</small><b>${num(u.pct)}%</b></div></div><p class="sp2-p">${esc(u.range)}沒有填名稱的紀錄。</p>${(u.cats || []).length ? `<ul class="sp2-list">${u.cats.map(x => row(x.name, nt(x.amt), `${x.n} 筆`)).join("")}</ul>` : ""}`) +
  card("s8", "METHOD", "怎麼算的", `<ul class="sp2-m">${(D.method || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul><p class="sp2-p">資料日期 ${esc(D.backup)}，只算到 ${esc(D.asof)}。</p>`);
  const f = D.months.map(m => !m.partial).lastIndexOf(true); choose(f < 0 ? D.months.length - 1 : f);
  const ch = $("spChart"), hit = e => { const g = e.target.closest("g[data-i]"); return g ? +g.dataset.i : -1; };
  ch.addEventListener("click", e => { const i = hit(e); if (i >= 0) choose(i); });
  ch.addEventListener("keydown", e => { const i = hit(e); if (i >= 0 && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); choose(i); const g = ch.querySelector(`g[data-i="${i}"]`); if (g) g.focus(); } });
  let w = innerWidth; addEventListener("resize", () => { if (innerWidth !== w){ w = innerWidth; chart(); } });
}

async function start(){
  const app = $("spApp");
  try { D = await load(); app ? page() : home(); }
  catch(e){ if (app) app.innerHTML = `<section class="card"><p class="sp2-p">${e.message === "NOTOKEN" ? "這支手機還沒有 Token，請先到首頁驗證。" : e.message === "HTTP 404" ? "還沒有消費資料。" : "讀不到消費資料（" + esc(e.message) + "），請稍後再試。"}</p></section>`; }
}
if ($("spApp")) start();
else if ($("spHomeBox")){   // 首頁：等開頁安頓後才讀
  const idle = () => (window.requestIdleCallback || (f => setTimeout(f, 600)))(start);
  document.readyState === "complete" ? idle() : addEventListener("load", idle);
}
})();
