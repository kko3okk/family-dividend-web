/* ═══ 財務 → 每月花費（12/26）═══
   資料：私有庫 spending.json（Claude 排程每月從 Mac 上的 MOZE 備份彙整，只有每月各類別合計，沒有明細）。
   金額只放私有庫，這支只負責畫面；檔案還沒有時整張卡片不出現。
   格式：{updated_at, backup, months:[{m:"2026-12", total, partial, cats:[{n, amt}]}]}，金額台幣。 */
(function(){
"use strict";
const card = document.getElementById("secSpend"), box = document.getElementById("spBox"); if (!card || !box) return;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const n0 = v => { const n = +v; return Number.isFinite(n) ? n : 0; }, nt = v => Math.round(n0(v)).toLocaleString("zh-Hant");
const css = document.createElement("style");
css.textContent = `.sp-bars{display:flex;align-items:flex-end;gap:5px;height:120px;margin:12px 0 4px}
.sp-bars button{all:unset;cursor:pointer;flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;text-align:center;font-size:11.5px;color:var(--mut)}
.sp-bars i{display:block;border-radius:6px 6px 0 0;background:var(--line);min-height:2px}.sp-bars .on{color:var(--ink);font-weight:700}.sp-bars .on i{background:var(--pcol,var(--chang))}
.sp-big{font-size:26px;font-weight:800}.sp-say{font-size:14px;line-height:1.6;margin:2px 0 8px}
.sp-r{display:flex;gap:8px;align-items:baseline;padding:8px 0;border-top:1px solid var(--line);font-size:14px}.sp-r span{flex:1}.sp-r small{min-width:86px;text-align:right;color:var(--mut)}`;
document.head.appendChild(css);
let D = null, sel = 0;
function draw(){
  const M = D.months, cur = M[sel], prev = M.slice(Math.max(0, sel - 3), sel).filter(x => !x.partial);
  const avg = prev.length ? prev.reduce((a, x) => a + n0(x.total), 0) / prev.length : 0;
  const cavg = n => prev.reduce((a, x) => a + n0((x.cats.find(c => c.n === n) || {}).amt), 0) / (prev.length || 1);
  const C = [...cur.cats].sort((a, b) => n0(b.amt) - n0(a.amt)), max = Math.max(1, ...M.map(x => n0(x.total)));
  const up = prev.length && !cur.partial ? C.map(c => ({ n: c.n, d: n0(c.amt) - cavg(c.n) })).sort((a, b) => b.d - a.d)[0] : null, d = n0(cur.total) - avg;
  box.innerHTML = `<div>${+cur.m.slice(5)} 月${cur.partial ? "（還沒結束）" : ""}</div><div class="sp-big">NT$${nt(cur.total)}</div>
    <div class="sp-say">${!prev.length ? "還沒有前幾個月可以比" : cur.partial ? `前 ${prev.length} 個月平均 NT$${nt(avg)}` : `比前 ${prev.length} 個月平均${d >= 0 ? "多" : "少"} NT$${nt(Math.abs(d))}${up && up.d > 0 ? `，增加最多的是<b>${esc(up.n)}</b>（＋${nt(up.d)}）` : ""}`}</div>
    <div class="sp-bars">${M.map((x, i) => `<button type="button" data-i="${i}" class="${i === sel ? "on" : ""}" aria-label="${esc(x.m)} NT$${nt(x.total)}"><i style="height:${n0(x.total) / max * 85}%"></i>${+x.m.slice(5)}月</button>`).join("")}</div>
    ${C.slice(0, 8).map(c => { const v = prev.length ? n0(c.amt) - cavg(c.n) : null; return `<div class="sp-r"><span>${esc(c.n)}</span><b>${nt(c.amt)}</b><small>${v == null || cur.partial ? "" : (v >= 0 ? "＋" : "−") + nt(Math.abs(v))}</small></div>`; }).join("")}
    <div class="note">右邊是跟前 ${prev.length || 3} 個月平均的差。資料來自 MOZE 備份（${esc(String(D.backup || "").slice(0, 16))}）。</div>`;
}
box.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) { sel = +b.dataset.i; draw(); } });
async function load(){
  let tk = ""; try { tk = localStorage.getItem("gh_token") || ""; } catch(e){} if (!tk) return;
  try {
    const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/spending.json?t=${Date.now()}`, { headers: { Accept: "application/vnd.github.raw+json", Authorization: "Bearer " + tk } });
    if (!r.ok) return;
    const j = await r.json(); j.months = (j.months || []).filter(x => x && x.m && Array.isArray(x.cats)).sort((a, b) => a.m.localeCompare(b.m)).slice(-6);
    if (!j.months.length) return;
    D = j; sel = D.months.length - 1; if (D.months[sel].partial && sel > 0) sel--;
    card.style.display = ""; draw();
  } catch(e){}
}
window.addEventListener("load", () => (window.requestIdleCallback || (f => setTimeout(f, 500)))(load), { once: true });
})();
