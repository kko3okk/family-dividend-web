/* ═══ 買房：預售解約（資料：私有庫 family-dividend-data/presale.json）═══
   沙鹿、龍井、西屯的預售屋解約，來源是內政部查詢網的「預售屋解約註記」和建案備查戶數。
   比例＝解約件數 ÷ 備查戶數。更新方式見私有庫 housemap/README.md。 */
(function(){
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const wan = n => Math.round(+n || 0).toLocaleString("zh-Hant");
const tk = () => { try { return localStorage.getItem("gh_token") || ""; } catch(e){ return ""; } };
const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, "")), c => c.charCodeAt(0)));
const AREAS = ["沙鹿區", "龍井區", "西屯區"], COL = { "沙鹿區":"#C4573A", "龍井區":"#2F74C9", "西屯區":"#7A55C7" };
const DEF = { d:"", big:true, r3:false, y1:false, by:"p" };
let D = null, loading = null, S = { ...DEF, q:"", all:false, open:"" };
try { Object.assign(S, JSON.parse(localStorage.getItem("psF") || "{}")); } catch(e){}
const save = () => { try { const { d, big, r3, y1, by } = S; localStorage.setItem("psF", JSON.stringify({ d, big, r3, y1, by })); } catch(e){} };

async function load(){
  if (D) return D;
  if (!tk()) throw new Error("NOTOKEN");
  if (!loading) loading = fetch("https://api.github.com/repos/kko3okk/family-dividend-data/contents/presale.json?t=" + Date.now(),
      { headers: { "Accept": "application/vnd.github+json", "Authorization": "Bearer " + tk() } })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(j => (D = JSON.parse(dec(j.content)))).catch(e => { loading = null; throw e; });
  return loading;
}

const roc = n => { n = String(n).padStart(7, "0"); return `${+n.slice(0, 3) + 1911}/${n.slice(3, 5)}/${n.slice(5)}`; };
const qOf = n => Math.floor(n / 10000) * 4 + Math.floor((Math.floor(n / 100) % 100 - 1) / 3);
const yearAgo = () => D.last - 10000;                         // 以最新解約日往回一年
const is3 = c => String(c[6]).startsWith("3");
const rooms = r => /^\d{3}$/.test(r) ? `${r[0]} 房 ${r[1]} 廳 ${r[2]} 衛` : "";
const pick = p => p.c.filter(c => (!S.y1 || c[0] > yearAgo()) && (!S.r3 || is3(c)));

/* 每季件數，三區疊在一起；最後一季還在補登，用斜線淡色 */
function trend(){
  const end = qOf(D.last), n = 10, W = 360, H = 170, B = 22, T = 18, bw = W / n;
  const v = Array.from({ length: n }, (_, i) => AREAS.map(a => S.d && S.d !== a ? 0 :
    D.projects.reduce((s, p) => s + (p.d === a ? p.c.filter(c => qOf(c[0]) === end - n + 1 + i && (!S.r3 || is3(c))).length : 0), 0)));
  const sum = v.map(x => x.reduce((a, b) => a + b, 0)), mx = Math.max(1, ...sum);
  return `<svg class="hs-svg ps-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="近 10 季預售解約件數：${sum.join("、")}">${v.map((x, i) => {
    let y = H - B; const q = end - n + 1 + i, h0 = H - B - T, last = i === n - 1;
    return x.map((k, j) => { const h = k / mx * h0; y -= h; return k ? `<rect x="${(i * bw + 4).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 8).toFixed(1)}" height="${h.toFixed(1)}" fill="${COL[AREAS[j]]}" opacity="${last ? .45 : 1}"/>` : ""; }).join("")
      + (sum[i] ? `<text x="${i * bw + bw / 2}" y="${(y - 5).toFixed(1)}" class="xa mid">${sum[i]}</text>` : "")
      + `<text x="${i * bw + bw / 2}" y="${H - 7}" class="xa mid">${q % 4 === 0 ? Math.floor(q / 4) + 1911 : (i ? "" : (Math.floor(q / 4) + 1911) % 100) + "Q" + (q % 4 + 1)}</text>`; }).join("")}</svg>
    <div class="ps-lg">${AREAS.filter(a => !S.d || S.d === a).map(a => `<span><i style="background:${COL[a]}"></i>${a.replace("區", "")}</span>`).join("")}<span>淡色＝這季還在補登</span></div>`;
}

function detail(p, cs){
  return `<div class="ps-d">${p.b ? `<p>${esc(p.b)}</p>` : ""}<p>${esc(p.d)}${esc(p.a)}</p>
    ${cs.length ? `<ul>${cs.slice(0, 40).map(c => `<li><b>${roc(c[0])} 解約${c[1] === "B" ? "（部分）" : ""}${c[9] && c[9] === D.last_new ? `<em>新</em>` : ""}</b>
      <span>${esc(c[7])} 樓${rooms(c[6]) ? "｜" + rooms(c[6]) : ""}｜${esc(c[5])} 坪<br>原價 ${wan(c[4])} 萬｜${roc(c[3]).slice(0, 7)} 買</span></li>`).join("")}</ul>` : ""}
    ${cs.length > 40 ? `<p>只列最近 40 件，共 ${cs.length} 件。</p>` : ""}</div>`;
}

function list(){
  const q = S.q.trim().toLowerCase();
  let r = D.projects.filter(p => q ? (p.n + p.b + p.a).toLowerCase().includes(q) : (!S.d || p.d === S.d) && (!S.big || p.u >= 100))
    .map(p => { const cs = pick(p); return { p, cs, n: cs.length, r: p.u ? cs.length / p.u : null }; }).filter(x => q || x.n);
  r.sort((a, b) => S.by === "p" ? (b.r ?? -1) - (a.r ?? -1) || b.n - a.n : b.n - a.n || (b.r ?? -1) - (a.r ?? -1));
  const max = Math.max(.01, ...r.map(x => S.by === "p" ? x.r || 0 : x.n)), show = S.all ? r : r.slice(0, 10);
  if (!r.length) return `<div class="t-empty">${q ? "找不到這個建案。只收 2021 年 7 月以後備查的預售案，成屋社區不會出現。" : "這個條件下沒有解約紀錄。"}</div>`;
  return `<div class="ps-l">${show.map(({ p, cs, n, r }) => { const k = p.d + p.n, on = S.open === k;
    return `<div class="ps-i${on ? " on" : ""}"><button type="button" class="ps-b" data-ps-open="${esc(k)}" aria-expanded="${on}">
      <span class="ps-n"><b>${esc(p.n)}</b><small>${esc(p.d.replace("區", ""))}｜${p.u ? `${wan(p.u)} 戶` : "查不到戶數"}</small></span>
      <span class="ps-v"><b>${S.by === "p" ? (r == null ? "–" : (r * 100).toFixed(1) + "%") : n + " 件"}</b><small>${S.by === "p" ? n + " 件" : r == null ? "" : (r * 100).toFixed(1) + "%"}</small></span>
      <i class="ps-bar"><i style="width:${((S.by === "p" ? r || 0 : n) / max * 100).toFixed(1)}%;background:${COL[p.d]}"></i></i></button>${on ? detail(p, cs) : ""}</div>`; }).join("")}</div>
    ${r.length > 10 && !S.all ? `<button type="button" class="ps-more" data-ps="all">看全部 ${r.length} 個建案</button>` : ""}`;
}

function draw(){
  const box = $("psBox"); if (!box) return;
  const ps = D.projects.filter(p => !S.d || p.d === S.d), all = ps.flatMap(p => p.c), y = yearAgo();
  const a = all.filter(c => c[0] > y).length, b = all.filter(c => c[0] <= y && c[0] > y - 10000).length;
  const chip = (k, v, t, on) => `<button type="button" class="hs-chip ps-c${on ? " on" : ""}" data-ps="${k}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
  box.innerHTML = `
    <div class="hs-chips">${chip("d", "", "三區", !S.d)}${AREAS.map(x => chip("d", x, x.replace("區", ""), S.d === x)).join("")}</div>
    <div class="hs-top"><div><small>近一年解約</small><b>${wan(a)}</b><span>前一年 ${wan(b)} 件</span></div>
      <div><small>最新解約日</small><b>${roc(D.last).slice(5)}</b><span>${roc(D.updated_at.slice(0, 10).replace(/-/g, "") - 19110000).slice(5)} 檢查</span></div></div>
    ${trend()}
    <input class="ps-q" id="psQ" type="search" placeholder="查建案、建商或路名" aria-label="查建案、建商或路名" value="${esc(S.q)}">
    <div class="hs-chips ps-f">${chip("big", "", "100 戶以上", S.big)}${chip("r3", "", "只看 3 房", S.r3)}${chip("y1", "", "近一年", S.y1)}
      <button type="button" class="hs-chip ps-c" data-ps="by">${S.by === "p" ? "照比例排" : "照件數排"}</button></div>
    <div id="psList">${list()}</div>
    <div class="note">比例＝解約件數 ÷ 建案備查戶數。同一戶解約後再賣、又解約會算兩件，也含店面、辦公。解約不等於建案有問題，官方沒有公布原因；近兩三個月的案件還會陸續補上。${esc(D.source)}。<a href="https://lvr.land.moi.gov.tw/" target="_blank" rel="noopener">到官方網站查 ›</a></div>`;
}

async function render(){
  const box = $("psBox"); if (!box) return;
  try { await load(); draw(); }
  catch(e){ box.innerHTML = `<div class="t-empty">${e.message === "NOTOKEN" ? "預售解約只給家人看。到「設定 → 雲端同步」貼上 Token 就會出現。" : `預售解約讀取失敗（${esc(e.message)}），稍後再試。`}</div>`; }
}
document.addEventListener("click", e => {
  if (!D || !e.target.closest) return;
  const o = e.target.closest("[data-ps-open]");
  if (o){ S.open = S.open === o.dataset.psOpen ? "" : o.dataset.psOpen; $("psList").innerHTML = list(); return; }
  const b = e.target.closest("[data-ps]"); if (!b) return; const k = b.dataset.ps;
  if (k === "all"){ S.all = true; $("psList").innerHTML = list(); return; }
  if (k === "d") S.d = b.dataset.v; else if (k === "by") S.by = S.by === "p" ? "n" : "p"; else S[k] = !S[k];
  S.all = false; save(); draw();
});
document.addEventListener("input", e => { if (e.target.id === "psQ" && D){ S.q = e.target.value; $("psList").innerHTML = list(); } });

window.Presale = { render, sum: () => D ? `近一年 ${wan(D.projects.flatMap(p => p.c).filter(c => c[0] > yearAgo()).length)} 件` : "" };
})();
