/* ═══ 家的旅程 · 首頁「今天」小卡（12/26）═══
   原本的排版（uiLayout 不是 new）才顯示，放在各分頁最上面，最多 3 行；沒有要做的事就整張不出現。
   只讀 Health／MJ／Travel 已有的資料；雲端資料等頁面載完、閒下來才讀一次。新排版有自己的「今天」分頁（layout.js）。 */
(function(){
"use strict";
if (document.documentElement.classList.contains("ly-new")) return;
const box = document.getElementById("tdCard"); if (!box) return;
const css = document.createElement("style");
css.textContent = `#tdCard{margin:10px auto 12px;padding:4px 14px;background:var(--card);border-radius:16px;color:var(--ink);max-width:720px;width:calc(100% - 28px);box-sizing:border-box}
#tdCard:empty{display:none}
#tdCard button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:6px 0;cursor:pointer;font-size:14.5px}
#tdCard button+button{border-top:1px solid var(--line)}
#tdCard b{flex:0 0 auto;min-width:46px;font-size:13px;color:var(--brown,var(--ink))}
#tdCard span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tdCard button::after{content:"›";color:var(--mut)}
#tdCard button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
body.set-open #tdCard{display:none}`;
document.head.appendChild(css);
const pad = n => String(n).padStart(2, "0"), ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const num = s => { const [y, m, d] = s.split("-").map(Number); return Math.round(Date.UTC(y, m-1, d) / 864e5); };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const md = s => { const p = s.split("-"); return `${+p[1]}/${+p[2]}`; };
let acts = [], busy = false, again = false;
function go(mode, sub, id){
  window.Health.setMode(mode, true);
  if (sub) try { window.MJ.setSub(sub); } catch(e){}
  if (id) setTimeout(() => { const c = document.getElementById(id); if (c) c.scrollIntoView({ behavior:"smooth", block:"start" }); }, 60);
}
async function draw(){
  if (busy) { again = true; return; } busy = true;
  const t0 = ymd(new Date()), L = [];
  try { const on = (await window.Travel.list()).find(x => x.start <= t0 && x.end >= t0);
    if (on && on.path) L.push(["旅行中", `${on.title}：看現在和下一站`, () => { location.href = on.path + "index.html"; }]); } catch(e){}
  try { const m = window.MJ.info();
    if (m) { const d = num(m.next) - num(t0);
      if (d <= 7) L.push([d <= 0 ? "今天" : d === 1 ? "明天" : `${d} 天後`, d < 0 ? `猛健樂晚了 ${-d} 天` : `猛健樂下一針・${m.site}`, () => go("health", "mj", "secMJNext")]); } } catch(e){}
  try { const s = window.Health.ready() ? window.Health.todayStat() : null;
    if (s && !s.trip && !s.all && window.Health.active()) { const n = s.moves.filter(m => m.c < m.t).length;
      L.push(["今天", s.any ? `壺鈴還差 ${n} 個動作` : "壺鈴還沒開始", () => go("health", "kb", "secHToday")]); } } catch(e){}
  try { (await window.Travel.deadlines()).forEach(x => { const d = num(x.date) - num(t0);
    if (d <= 7) L.push([d < 0 ? "過期" : d === 0 ? "今天" : md(x.date), x.title, () => go("travel", null, "secTNext")]); }); } catch(e){}
  acts = L.slice(0, 3);
  box.innerHTML = acts.map((x, i) => `<button type="button" data-i="${i}"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></button>`).join("");
  busy = false; if (again) { again = false; draw(); }
}
box.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) acts[+b.dataset.i][2](); });
let t = null; const later = () => { clearTimeout(t); t = setTimeout(draw, 250); };
["hRows", "mjNextBox", "tDL"].forEach(id => { const el = document.getElementById(id); if (el) new MutationObserver(later).observe(el, { childList:true }); });
document.getElementById("traveler")?.addEventListener("click", later);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") later(); });
draw();
window.addEventListener("load", () => (window.requestIdleCallback || (f => setTimeout(f, 400)))(async () => {
  let tk = ""; try { tk = localStorage.getItem("gh_token") || ""; } catch(e){}
  if (tk) await Promise.allSettled([window.Health.first(), window.MJ.first(), window.Travel.first()]);
  draw();
}), { once:true });
})();
