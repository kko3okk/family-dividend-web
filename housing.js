/* ═══ 家：購屋追蹤（資料：私有庫 family-dividend-data/housing.json）═══
   候選社區的實價登錄 3 房成交、在售物件數量、周邊行情。金額只放私有庫，這支只負責畫面。
   更新內容＝改 housing.json（Claude 排程任務每月 2、12、22 日從內政部原始檔與 591 更新）。 */
(function(){
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const num = v => { const n = +v; return Number.isFinite(n) ? n : 0; };
const wan = n => Math.round(num(n)).toLocaleString("zh-Hant");
const OWNER = "kko3okk", REPO = "family-dividend-data", FILE = "housing.json";
const tk = () => { try { return localStorage.getItem("gh_token") || ""; } catch(e){ return ""; } };
const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, "")), c => c.charCodeAt(0)));
const COL = ["#C4573A", "#2F74C9", "#3F8F55", "#B8780A", "#7A55C7"];

let D = null, loading = null, hide = new Set(), pick = null;

async function load(){
  if (D) return D;
  if (!tk()) throw new Error("NOTOKEN");
  if (!loading) loading = fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE}?t=` + Date.now(),
      { headers: { "Accept": "application/vnd.github+json", "Authorization": "Bearer " + tk() } })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(j => (D = JSON.parse(dec(j.content))))
    .catch(e => { loading = null; throw e; });
  return loading;
}

const ym = s => { const [y, m] = String(s).split("-").map(Number); return y * 12 + (m - 1); };
const median = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); const h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
const lastN = (c, months) => { const now = ym(D.updated.slice(0, 7)); return c.trades.filter(t => now - ym(t.d) < months); };
const color = i => COL[i % COL.length];

/* 排程每月 2、12、22 日 18:51 更新；隔天還沒有新資料就提醒 */
function staleNote(){
  const p = n => String(n).padStart(2, "0"), d = new Date();
  for (let i = 0; i < 40; i++){
    d.setDate(d.getDate() - 1);
    if (![2, 12, 22].includes(d.getDate())) continue;
    const due = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    if (String(D.updated) >= due) return "";
    return `<div class="hs-stale" role="status"><b>${d.getMonth() + 1}/${d.getDate()} 沒有更新</b>，下面是 ${esc(D.updated.slice(5).replace("-", "/"))} 的資料。</div>`;
  }
  return "";
}

/* ── 候選社區總覽 ── */
function renderOverview(){
  const b = D.budget, cs = [...D.communities].sort((a, b) => a.rank - b.rank);
  const hits = cs.filter(c => c.trades.some(t => t.total <= c.target && ym(D.updated.slice(0, 7)) - ym(t.d) < 12));
  $("hsOverBox").innerHTML = staleNote() + `
    <div class="hs-top">
      <div><small>預算</small><b>${wan(b.ideal)}</b><span>理想，上限 ${wan(b.max)} 萬</span></div>
      <div><small>最近檢查</small><b>${esc(D.updated.slice(5).replace("-", "/"))}</b><span>${hits.length ? `${hits.length} 個社區近一年有成交到目標價` : "還沒有社區成交到目標價"}</span></div>
    </div>
    <div class="hs-list">${cs.map((c, i) => {
      const y1 = lastN(c, 12), m = median(y1.map(t => t.total)), lo = y1.length ? Math.min(...y1.map(t => t.total)) : null;
      const last = c.trades[c.trades.length - 1], L = c.listings[c.listings.length - 1] || {}, P = c.listings[c.listings.length - 2];
      const gap = lo != null ? lo - c.target : null;
      const st = gap == null ? ["wait", "近一年無 3 房成交"] : gap <= 0 ? ["hit", "已有成交到目標"] : gap <= 80 ? ["near", `最低差 ${wan(gap)} 萬`] : ["far", `最低差 ${wan(gap)} 萬`];
      const dl = P && P.n591 != null && L.n591 != null ? L.n591 - P.n591 : null;
      return `<div class="hs-c" style="--hc:${color(D.communities.indexOf(c))}">
        <div class="hs-ch"><i>${c.rank}</i><div><b>${esc(c.name)}</b><span>${esc(c.area)}｜${num(c.households)} 戶｜${esc(c.builder)}｜${esc(c.built)}</span></div><em class="hs-st ${st[0]}">${esc(st[1])}</em></div>
        <div class="hs-kv">
          <div><small>目標 3 房</small><b>≤ ${wan(c.target)}</b></div>
          <div><small>近一年中位</small><b>${m != null ? wan(m) : "–"}</b></div>
          <div><small>近一年最低</small><b>${lo != null ? wan(lo) : "–"}</b></div>
          <div><small>591 在售</small><b>${L.n591 ?? "–"}${dl ? `<sup class="${dl > 0 ? "up" : "dn"}">${dl > 0 ? "+" : ""}${dl}</sup>` : ""}</b></div>
        </div>
        <div class="hs-meta">最新成交 ${last ? `${esc(last.d)}｜${esc(last.fl)}F｜${last.ping} 坪｜${wan(last.total)} 萬` : "–"}</div>
        <div class="hs-meta">離中科約 ${c.zk_km} km｜${esc(c.commute)}｜${esc(c.noise)}</div>
        <div class="hs-note">${esc(c.note)}</div>
        <a class="hs-a" href="${esc(c.url591)}" target="_blank" rel="noopener">591 社區頁 ›</a>
      </div>`; }).join("")}</div>`;
}

/* ── 3 房成交走勢（散點）── */
function renderTrades(){
  const cs = D.communities, W = 640, H = 300, L = 46, R = 12, T = 12, B = 30;
  const all = cs.flatMap(c => c.trades);
  const x0 = Math.min(ym("2024-01"), ...all.map(t => ym(t.d))), x1 = ym(D.updated.slice(0, 7)) + 1;
  const y0 = 900, y1 = Math.max(2200, ...all.map(t => t.total)) + 50;
  const X = v => L + (v - x0) / (x1 - x0) * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const yt = []; for (let v = 1000; v <= y1; v += 200) yt.push(v);
  const xt = []; for (let y = Math.ceil(x0 / 12); y * 12 <= x1 - 4; y++) xt.push(y);
  const pts = cs.flatMap((c, i) => hide.has(c.id) ? [] : c.trades.map((t, j) =>
    `<circle cx="${X(ym(t.d) + .5).toFixed(1)}" cy="${Y(t.total).toFixed(1)}" r="${pick === c.id + j ? 7 : 5}" fill="${color(i)}" class="hs-pt" data-p="${c.id}|${j}"/>`)).join("");
  const sel = pick ? (() => { const [id, j] = pick.split("|"); const c = cs.find(x => x.id === id), t = c && c.trades[+j];
    return t ? `<b style="color:${color(cs.indexOf(c))}">${esc(c.name)}</b>　${esc(t.d)}｜${esc(t.fl)} 樓｜${t.ping} 坪｜<b>${wan(t.total)} 萬</b>${t.park ? `（車位 ${wan(t.park)}）` : ""}` : ""; })() : "點一下圓點看那筆成交";
  $("hsTradeBox").innerHTML = `
    <div class="hs-chips">${cs.map((c, i) => `<button class="hs-chip ${hide.has(c.id) ? "off" : ""}" data-c="${c.id}" style="--hc:${color(i)}"><i></i>${esc(c.name)}</button>`).join("")}</div>
    <svg class="hs-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="候選社區 3 房含車位成交總價走勢">
      ${yt.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="g"/><text x="${L - 6}" y="${Y(v) + 4}" class="ya">${wan(v)}</text>`).join("")}
      ${xt.map(y => `<line x1="${X(y * 12)}" x2="${X(y * 12)}" y1="${T}" y2="${H - B}" class="g"/><text x="${X(y * 12) + 4}" y="${H - 10}" class="xa">${y}</text>`).join("")}
      <rect x="${L}" y="${Y(D.budget.max)}" width="${W - L - R}" height="${Y(y0) - Y(D.budget.max)}" class="ok"/>
      <line x1="${L}" x2="${W - R}" y1="${Y(D.budget.ideal)}" y2="${Y(D.budget.ideal)}" class="ideal"/>
      <text x="${W - R - 4}" y="${Y(D.budget.ideal) - 5}" class="bl">理想 ${wan(D.budget.ideal)}</text>
      <line x1="${L}" x2="${W - R}" y1="${Y(D.budget.max)}" y2="${Y(D.budget.max)}" class="max"/>
      <text x="${W - R - 4}" y="${Y(D.budget.max) - 5}" class="bl">上限 ${wan(D.budget.max)}</text>
      ${pts}
    </svg>
    <div class="hs-sel">${sel}</div>
    <div class="note">內政部實價登錄，3 房含車位總價（萬），已排除一樓與親友等特殊交易。綠底＝預算內。${esc(D.source)}。</div>`;
}

/* ── 周邊行情：各區新 3 房成交中位數（季）── */
function renderArea(){
  const A = D.area || {}, zs = Object.keys(A); if (!zs.length) { $("hsAreaBox").innerHTML = ""; return; }
  const W = 640, H = 220, L = 46, R = 60, T = 12, B = 28;
  const qi = q => { const [y, n] = q.split("Q"); return +y * 4 + (+n - 1); };
  const qs = [...new Set(zs.flatMap(z => A[z].map(r => r.q)))].sort((a, b) => qi(a) - qi(b));
  const x0 = qi(qs[0]), x1 = qi(qs[qs.length - 1]);
  const vals = zs.flatMap(z => A[z].map(r => r.med)), y0 = Math.floor(Math.min(...vals) / 200) * 200, y1 = Math.ceil(Math.max(...vals) / 200) * 200;
  const X = v => L + (v - x0) / Math.max(1, x1 - x0) * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const yt = []; for (let v = y0; v <= y1; v += 400) yt.push(v);
  const ZC = { "沙鹿區": "#C4573A", "龍井區": "#2F74C9", "西屯區": "#7A55C7" };
  $("hsAreaBox").innerHTML = `
    <svg class="hs-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="沙鹿、龍井、西屯新三房含車位成交總價中位數，每季">
      ${yt.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="g"/><text x="${L - 6}" y="${Y(v) + 4}" class="ya">${wan(v)}</text>`).join("")}
      ${qs.filter(q => q.endsWith("Q1")).map(q => `<text x="${X(qi(q))}" y="${H - 8}" class="xa mid">${q.slice(0, 4)}</text>`).join("")}
      ${zs.map(z => { const r = A[z].sort((a, b) => qi(a.q) - qi(b.q)), c = ZC[z] || "#655D82", e = r[r.length - 1];
        return `<polyline points="${r.map(p => `${X(qi(p.q)).toFixed(1)},${Y(p.med).toFixed(1)}`).join(" ")}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>
          ${r.map(p => `<circle cx="${X(qi(p.q)).toFixed(1)}" cy="${Y(p.med).toFixed(1)}" r="${p.n < 10 ? 2.5 : 3.5}" fill="${p.n < 10 ? "var(--card)" : c}" stroke="${c}" stroke-width="1.5"/>`).join("")}
          <text x="${X(qi(e.q)) + 6}" y="${Y(e.med) + 4}" class="zl" fill="${c}">${esc(z.replace("區", ""))}</text>`; }).join("")}
    </svg>
    <div class="k-scroll"><table class="k-tbl hs-at"><thead><tr><th>最近四季</th>${qs.slice(-4).map(q => `<th class="num">${q.slice(2)}</th>`).join("")}</tr></thead>
      <tbody>${zs.map(z => `<tr><td>${esc(z)}</td>${qs.slice(-4).map(q => { const r = A[z].find(x => x.q === q);
        return `<td class="num">${r ? `${wan(r.med)}<small> /${r.n}筆</small>` : "–"}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="note">屋齡 8 年內或預售、3 房含車位的成交總價中位數（萬），依交易日期分季；空心點＝當季不到 10 筆，參考就好。最新一季還在陸續登錄。</div>`;
}

/* ── 在售物件 ── */
function renderListings(){
  const cs = [...D.communities].sort((a, b) => a.rank - b.rank);
  $("hsListBox").innerHTML = cs.map(c => {
    const ls = c.listings || [], L = ls[ls.length - 1] || {}, i = D.communities.indexOf(c);
    const mx = Math.max(1, ...ls.map(x => num(x.n591)));
    return `<div class="hs-lc" style="--hc:${color(i)}">
      <div class="hs-lh"><b>${esc(c.name)}</b><span>591 ${L.n591 ?? "–"} 筆${L.nleju != null ? `｜樂居 ${L.nleju} 筆` : ""}</span></div>
      <div class="hs-spark">${ls.slice(-12).map(x => `<i style="height:${Math.max(8, num(x.n591) / mx * 100)}%" title="${esc(x.date)}：${num(x.n591)} 筆"></i>`).join("")}</div>
      ${L.range ? `<div class="hs-meta">${esc(L.range)}</div>` : ""}
      ${(L.new || []).length ? `<ul class="hs-new">${L.new.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : `<div class="hs-meta">這次沒有新上架</div>`}
      <div class="hs-meta">資料日期 ${esc(L.date || "–")}</div>
    </div>`; }).join("") + `<div class="note">591 的「在售」常有同一戶被多家仲介重複刊登，實際戶數會比較少。開價不等於成交價，議價看上面的實價登錄。</div>`;
}

/* ── 檢查紀錄 ── */
function renderLog(){
  const ch = [...(D.checks || [])].reverse().slice(0, 12);
  $("hsLogBox").innerHTML = `<ol class="k-tl">${ch.map(x => `<li class="done"><i></i><div><small>${esc(x.date)}</small><span>${esc(x.text)}</span></div></li>`).join("")}</ol>
    <div class="note">每月 2、12、22 日晚上自動更新（內政部每月 1、11、21 日發布新一批成交）。成屋通常簽約後 1–2 個月才會出現在實價登錄。</div>`;
}

function empty(msg){
  ["hsOverBox","hsTradeBox","hsAreaBox","hsListBox","hsLogBox"].forEach((id, i) => { const b = $(id); if (b) b.innerHTML = i ? "" : `<div class="t-empty">${msg}</div>`; });
}
async function render(){
  if (!$("hsOverBox")) return;
  if (window.Presale) window.Presale.render();   // 預售解約自己讀、自己顯示錯誤
  try {
    await load();
    renderOverview(); renderTrades(); renderArea(); renderListings(); renderLog();
  } catch (e) {
    empty(e.message === "NOTOKEN" ? "購屋追蹤只給家人看。到「設定 → 雲端同步」貼上 Token 就會出現。"
      : `購屋追蹤資料讀取失敗（${esc(e.message)}），稍後再試。`);
  }
}
document.addEventListener("click", e => {
  const ch = e.target.closest(".hs-chip"); if (ch && D) { const id = ch.dataset.c; hide.has(id) ? hide.delete(id) : hide.add(id); renderTrades(); return; }
  const pt = e.target.closest(".hs-pt"); if (pt && D) { pick = pick === pt.dataset.p ? null : pt.dataset.p; renderTrades(); }
});

window.Housing = { render, reload(){ D = null; loading = null; return render(); } };
window.Home = window.Housing;   // 家分頁＝購屋追蹤（舊買房計畫 home.js 12/23 拆掉）
if (document.body.classList.contains("mode-home")) render();
})();
