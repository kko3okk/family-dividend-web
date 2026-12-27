/* ═══ 旅遊：下一趟＋旅遊紀錄（資料：trips.json）═══
   每一趟的詳細行程仍是各自資料夾裡的頁面（osaka-trip/、taipei-trip/…），
   這裡只負責「總覽」：倒數、足跡、快速入口。新增旅程＝在 trips.json 加一筆。 */
(function(){
const $ = id => document.getElementById(id);
const SV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const IC = {
  list: SV + '<path d="M9 7h10M9 12h10M9 17h10"/><circle cx="5" cy="7" r=".6" fill="currentColor"/><circle cx="5" cy="12" r=".6" fill="currentColor"/><circle cx="5" cy="17" r=".6" fill="currentColor"/></svg>',
  map:  SV + '<path d="M9 5 4 7v12l5-2 6 2 5-2V5l-5 2-6-2Z"/><path d="M9 5v12M15 7v12"/></svg>',
  food: SV + '<path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M9 4c-.8 1.2.8 2.3 0 3.5M13 4c-.8 1.2.8 2.3 0 3.5"/></svg>',
  card: SV + '<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="M3.5 10h17M7 14.5h3"/></svg>',
  pin:  SV + '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  bed:  SV + '<path d="M3.5 18V7M3.5 14h17v4M20.5 14v-2.5a3 3 0 0 0-3-3H11V14"/><circle cx="7.5" cy="11" r="1.8"/></svg>',
  share:SV + '<path d="M12 4v11M7.5 8.5 12 4l4.5 4.5"/><path d="M5 12.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5"/></svg>',
  plane:SV + '<path d="M3 12h18M14.5 5.5 21 12l-6.5 6.5"/><path d="M3 8.5v7"/></svg>'
};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const WD = "日一二三四五六";

let TRIPS = null, loading = null;
const COLS = ["#DEAE0B", "#E07A9B", "#97CC27", "#C9844A", "#7FB8A4", "#B9A4D6"];
const colorOf = (t, i) => t.color || COLS[i % COLS.length];
let calMonth = null, calSel = null;   // calMonth: "YYYY-MM"
let calMode = "month";                 // "month" | "year"

// 以台北日期計算（避免時區把今天算成昨天）
function todayStr(){
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
}
const dnum = s => Date.UTC(+s.slice(0,4), +s.slice(5,7) - 1, +s.slice(8,10)) / 864e5;
const md = s => `${+s.slice(5,7)}/${+s.slice(8,10)}`;
const wd = s => WD[new Date(dnum(s) * 864e5).getUTCDay()];
function status(t, today){
  if (dnum(today) < dnum(t.start)) return "next";
  if (dnum(today) > dnum(t.end)) return "past";
  return "now";
}
const nights = t => dnum(t.end) - dnum(t.start);

/* 旅程頁網址帶上首頁版本（和清快取記號），首頁更新後點進去一定拿到新版旅程頁 */
function fresh(href){
  let b = ""; try { b = localStorage.getItem("tripBust") || ""; } catch(e){}
  const v = (typeof APP_VERSION !== "undefined" ? APP_VERSION : "") + (b ? "." + b : "");
  return v ? href + (href.indexOf("?") < 0 ? "?" : "&") + "r=" + encodeURIComponent(v) : href;
}
function links(t){
  return `<div class="t-links">${(t.pages || []).map(p =>
    `<a href="${esc(fresh(t.path + p.href))}">${IC[p.icon] || ""}<span>${esc(p.label)}</span></a>`).join("")}<button class="t-share" data-share="${esc(t.id)}" aria-label="分享這趟">${IC.share}<span>分享</span></button></div>`;
}
/* ── 分享：手機叫出系統分享選單；不支援就複製連結 ── */
function flash(msg){
  const el = $("toast"); if (!el){ alert(msg); return; }
  el.textContent = msg; el.classList.add("on"); clearTimeout(flash.t); flash.t = setTimeout(() => el.classList.remove("on"), 2200);
}
async function shareTrip(id){
  const t = (TRIPS || []).find(x => x.id === id); if (!t) return;
  const u = new URL(t.path + ((t.pages || [])[0]?.href || ""), location.href); u.searchParams.set("guest", "1");  // 訪客連結：不能回首頁
  const url = u.href;
  const n = nights(t);
  const text = `${t.title}｜${md(t.start)}–${md(t.end)}（${n + 1} 天 ${n} 夜）`;
  if (navigator.share){ try { await navigator.share({ title: t.title, text, url }); } catch (e) {} return; }
  try { await navigator.clipboard.writeText(text + "\n" + url); flash("已複製這趟的連結"); }
  catch (e) { prompt("複製這個連結", url); }
}

/* ── 期限（deadlines.json）：行程頁打勾過的不再列；過期 7 天內標紅，之後不顯示 ── */
let DL = null;
/* 不能公開的期限（例如登記、婚假）放私有庫 deadlines.json，格式一樣；頁面載完、閒下來才讀一次 */
let PRIV = [], privP = null;
function first(){
  let tk = ""; try { tk = localStorage.getItem("gh_token") || ""; } catch(e){}
  if (!tk) return Promise.resolve();
  if (!privP) privP = fetch("https://api.github.com/repos/kko3okk/family-dividend-data/contents/deadlines.json?t=" + Date.now(), { headers: { Accept: "application/vnd.github.raw+json", Authorization: "Bearer " + tk } })
    .then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { PRIV = (j.items || []).filter(x => x && x.date && x.title && !x.done); renderDL(); }).catch(() => { privP = null; });
  return privP;
}
async function deadlines(){
  if (!DL) DL = fetch("deadlines.json?t=" + Date.now(), { cache: "no-store" })
    .then(r => r.ok ? r.json() : { items: [] }).then(j => j.items || []).catch(() => { DL = null; return []; });
  const t0 = dnum(todayStr());
  return (await DL).concat(PRIV).filter(x => {
    let done = false; try { done = !!x.tick && localStorage.getItem(x.tick) === "1"; } catch(e){}
    return !done && dnum(x.date) - t0 >= -7;
  }).sort((a, b) => a.date.localeCompare(b.date));
}
async function renderDL(){
  const el = $("tDL"); if (!el) return;
  if (!privP) first();
  const list = (await deadlines()).slice(0, 4), t0 = dnum(todayStr());
  el.innerHTML = !list.length ? "" : `<div class="t-dlh">接下來的期限</div>` + list.map(x => {
    const d = dnum(x.date) - t0;
    return `<div class="t-dl${d <= 7 ? " hot" : ""}"><b>${md(x.date)}</b><span>${esc(x.title)}${x.s ? `<small>${esc(x.s)}</small>` : ""}</span><em>${d < 0 ? `過期 ${-d} 天` : d === 0 ? "今天" : `${d} 天`}</em></div>`;
  }).join("");
}

function renderNext(list, today){
  const box = $("tNextBox"); if (!box) return;
  const cur = list.find(t => status(t, today) === "now");
  const nxt = list.filter(t => status(t, today) === "next").sort((a, b) => a.start.localeCompare(b.start))[0];
  const t = cur || nxt;
  if (!t){
    box.innerHTML = `<div class="t-empty">還沒有排定的下一趟。<br>新的旅程規劃好後，加進 trips.json 就會出現在這裡。</div>`;
    return;
  }
  const n = nights(t);
  let cd;
  if (cur){
    const k = dnum(today) - dnum(t.start);
    cd = `<div class="t-cd now"><small>旅程中</small><b>D${k + 1}</b><small>/ ${n + 1} 天</small></div>`;
  } else {
    const d = dnum(t.start) - dnum(today);
    cd = `<div class="t-cd"><small>還有</small><b>${d}</b><small>天出發</small></div>`;
  }
  const todayPlan = cur && t.days ? t.days[dnum(today) - dnum(t.start)] : "";
  box.innerHTML = `
    <div class="t-hero">
      ${cd}
      <div class="t-ht">
        <div class="t-place">${IC.pin}${esc(t.place)}</div>
        <div class="t-title">${esc(t.title)}</div>
        <div class="t-meta">${md(t.start)}（${wd(t.start)}）– ${md(t.end)}（${wd(t.end)}）· ${n + 1} 天 ${n} 夜 · ${t.people || 2} 人</div>
      </div>
    </div>
    ${todayPlan ? `<div class="t-today"><span>今天</span>${esc(todayPlan)}</div>` : ""}
    ${links(t)}
    <div class="tp-now" id="tpNow"></div>
    <div id="tpDiff"></div>
    <div class="t-facts">
      ${(t.flights || []).map(f => `<div>${IC.plane}<span>${esc(f)}</span></div>`).join("")}
      ${(t.hotels || []).map(h => `<div>${IC.bed}<span>${esc(h)}</span></div>`).join("")}
    </div>
    <div id="tDL"></div>`;
  renderDL();
  if (window.TravelPlan) window.TravelPlan.next(t);   // 預算、準備進度、跟上次比（travel-plan.js）
}

function renderLog(list, today){
  const box = $("tLogBox"); if (!box) return;
  const sorted = [...list].sort((a, b) => b.start.localeCompare(a.start));
  const done = sorted.filter(t => status(t, today) === "past");
  const yr = today.slice(0, 4);
  const places = new Set(done.map(t => t.place));
  $("tStats").innerHTML = `
    <div><div class="k">去過</div><div class="v">${done.length}<small> 趟</small></div></div>
    <div><div class="k">今年</div><div class="v">${done.filter(t => t.start.startsWith(yr)).length}<small> 趟</small></div></div>
    <div><div class="k">在外</div><div class="v">${done.reduce((a, t) => a + nights(t), 0)}<small> 晚</small></div></div>
    <div><div class="k">地點</div><div class="v">${places.size}<small> 處</small></div></div>`;
  // 依年份分組：今年、未來、或有進行中／即將出發的年份展開，其他年份收成一行摘要
  const years = [];
  sorted.forEach(t => { const y = t.start.slice(0, 4); let g = years[years.length - 1]; if (!g || g.y !== y){ g = { y, trips: [] }; years.push(g); } g.trips.push(t); });
  let h = "";
  years.forEach(g => {
    const open = g.y >= yr || g.trips.some(t => status(t, today) !== "past");
    const nt = g.trips.reduce((a, t) => a + nights(t), 0);
    h += `<details class="t-yrbox"${open ? " open" : ""}><summary class="t-yr"><b>${g.y}</b><span>${g.trips.length} 趟 · ${nt} 晚</span></summary>`;
    g.trips.forEach(t => { h += tripCard(t, today); });
    h += `</details>`;
  });
  box.innerHTML = h || `<div class="t-empty">還沒有旅遊紀錄。</div>`;
}
function tripCard(t, today){
    const st = status(t, today), n = nights(t);
    let h = "";
    const tag = st === "next" ? `<span class="t-tag next">即將出發</span>` : st === "now" ? `<span class="t-tag now">旅程中</span>` : "";
    h += `<div class="t-trip ${st}">
      <div class="exdate"><div class="m">${+t.start.slice(5,7)} 月</div><div class="d">${+t.start.slice(8,10)}</div></div>
      <div class="t-tb">
        <div class="t-tt">${esc(t.title)}${tag}</div>
        <div class="t-tm">${esc(t.place)} · ${n + 1} 天 ${n} 夜 · ${t.people || 2} 人</div>
        ${(t.highlights || []).length ? `<div class="extags">${t.highlights.map(x => `<span class="extag">${esc(x)}</span>`).join("")}</div>` : ""}
        ${(t.days || []).length ? `<details class="t-days"><summary>每日行程</summary><ol>${t.days.map((d, i) => `<li><b>D${i + 1}</b>${esc(d)}</li>`).join("")}</ol></details>` : ""}
        ${links(t)}
      </div>
    </div>`;
    return h;
}


/* ── 旅遊日曆：每趟是一條色帶，點一天看當天去哪 ── */
function tripOn(list, ds){
  for (let i = 0; i < list.length; i++){
    const t = list[i];
    if (dnum(ds) >= dnum(t.start) && dnum(ds) <= dnum(t.end)) return { t, i, k: dnum(ds) - dnum(t.start) };
  }
  return null;
}
const pad = n => String(n).padStart(2, "0");
function renderCal(list, today){
  const box = $("tCal"); if (!box) return;
  if (!calMonth){
    const hit = tripOn(list, today);
    const nxt = [...list].filter(t => t.start > today).sort((a, b) => a.start.localeCompare(b.start))[0];
    calMonth = today.slice(0, 7);
    calSel = hit ? today : (nxt && nxt.start.slice(0, 7) === calMonth ? nxt.start : null);
  }
  document.querySelectorAll("#tCalMode button").forEach(b => b.classList.toggle("on", b.dataset.m === calMode));
  box.classList.toggle("year", calMode === "year");
  if (calMode === "year") return renderYear(list, today);
  const [Y, M] = calMonth.split("-").map(Number);
  $("tCalLab").textContent = `${Y} 年 ${M} 月`;
  const first = new Date(Date.UTC(Y, M - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(Y, M, 0)).getUTCDate();
  let h = [..."日一二三四五六"].map(w => `<div class="wd">${w}</div>`).join("");
  for (let i = 0; i < first; i++) h += `<div class="tv-day out"></div>`;
  const inMonth = new Map();
  for (let d = 1; d <= days; d++){
    const ds = `${Y}-${pad(M)}-${pad(d)}`, col = (first + d - 1) % 7, hit = tripOn(list, ds);
    let cls = "tv-day", sty = "";
    if (hit){
      const { t, i, k } = hit, n = nights(t);
      cls += " trip";
      if (k === 0 || col === 0) cls += " s";     // 色帶圓角（含跨週換行）
      if (k === n || col === 6) cls += " e";
      if (k === 0) cls += " first";               // 實心圓只標出發與回程日
      if (k === n) cls += " last";
      sty = ` style="--tc:${colorOf(t, i)}"`;
      inMonth.set(t.id, { t, i });
    }
    if (ds === today) cls += " today";
    if (ds === calSel) cls += " sel";
    h += `<button class="${cls}" data-ds="${ds}"${sty}><span>${d}</span></button>`;
  }
  box.innerHTML = h;
  $("tCalLegend").innerHTML = [...inMonth.values()].map(({ t, i }) =>
    `<span><b style="background:${colorOf(t, i)}"></b>${esc(t.title)}</span>`).join("") || `<span class="t-none">這個月沒有旅程</span>`;
  // 選取日的細節
  const det = $("tCalDay"), hit = calSel && tripOn(list, calSel);
  if (!calSel){ det.innerHTML = ""; return; }
  const head = `${md(calSel)}（${wd(calSel)}）`;
  if (!hit){ det.innerHTML = `<div class="tv-det none">${head}　在家</div>`; return; }
  const { t, i, k } = hit, plan = (t.days || [])[k] || "";
  det.innerHTML = `<div class="tv-det" style="--tc:${colorOf(t, i)}">
      <div class="tv-dh"><b>D${k + 1}</b><span>${head}</span><em>${esc(t.title)}</em></div>
      ${plan ? `<div class="tv-dp">${esc(plan)}</div>` : ""}
      ${(t.pages || [])[0] ? `<a class="tv-go" href="${esc(fresh(t.path + t.pages[0].href))}">看這天的行程 ›</a>` : ""}
    </div>`;
}
function renderYear(list, today){
  const box = $("tCal"), Y = +calMonth.slice(0, 4);
  $("tCalLab").textContent = `${Y} 年`;
  const inYear = new Map();
  let h = "";
  for (let M = 1; M <= 12; M++){
    const first = new Date(Date.UTC(Y, M - 1, 1)).getUTCDay(), days = new Date(Date.UTC(Y, M, 0)).getUTCDate();
    let cells = "", any = false;
    for (let i = 0; i < first; i++) cells += `<i class="o"></i>`;
    for (let d = 1; d <= days; d++){
      const ds = `${Y}-${pad(M)}-${pad(d)}`, hit = tripOn(list, ds);
      if (hit){ any = true; inYear.set(hit.t.id, hit); }
      cells += `<i class="${hit ? "t" : ""}${ds === today ? " now" : ""}"${hit ? ` style="--tc:${colorOf(hit.t, hit.i)}"` : ""}></i>`;
    }
    h += `<button class="tv-ym${any ? " has" : ""}" data-ym="${Y}-${pad(M)}"><span>${M} 月</span><div>${cells}</div></button>`;
  }
  box.innerHTML = h;
  $("tCalLegend").innerHTML = [...inYear.values()].map(({ t, i }) =>
    `<span><b style="background:${colorOf(t, i)}"></b>${md(t.start)} ${esc(t.title)}</span>`).join("") || `<span class="t-none">這一年沒有旅程</span>`;
  $("tCalDay").innerHTML = "";
}
function shiftMonth(n){
  if (calMode === "year"){ const Y = +calMonth.slice(0, 4) + n; calMonth = `${Y}-${calMonth.slice(5)}`; render(); return; }
  const [Y, M] = calMonth.split("-").map(Number), d = new Date(Date.UTC(Y, M - 1 + n, 1));
  calMonth = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; calSel = null; render();
}
document.addEventListener("click", e => {
  const sh = e.target.closest("[data-share]"); if (sh){ shareTrip(sh.dataset.share); return; }
  const md_ = e.target.closest("#tCalMode button"); if (md_){ calMode = md_.dataset.m; render(); return; }
  const ym = e.target.closest(".tv-ym"); if (ym){
    calMode = "month"; calMonth = ym.dataset.ym;
    const t = (TRIPS || []).filter(x => x.start.slice(0, 7) <= calMonth && x.end.slice(0, 7) >= calMonth).sort((a, b) => a.start.localeCompare(b.start))[0];
    calSel = t ? (t.start.slice(0, 7) === calMonth ? t.start : calMonth + "-01") : null; render(); return;
  }
  const b = e.target.closest(".tv-day.trip, .tv-day:not(.out)");
  if (b && b.closest("#tCal")){ calSel = b.dataset.ds; render(); return; }
  if (e.target.closest("#tCalPrev")) shiftMonth(-1);
  if (e.target.closest("#tCalNext")) shiftMonth(1);
});

async function load(){
  if (TRIPS) return TRIPS;
  if (!loading) loading = fetch("trips.json?t=" + Date.now(), { cache: "no-store" })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(j => (TRIPS = j.trips || []))
    .catch(e => { loading = null; throw e; });
  return loading;
}

async function render(){
  if (window.TravelPlan) window.TravelPlan.places();
  try {
    const list = await load(), today = todayStr();
    renderCal(list, today); renderNext(list, today); renderLog(list, today);
  } catch (e) {
    const b = $("tNextBox"); if (b) b.innerHTML = `<div class="t-empty">旅遊資料讀取失敗（${esc(e.message)}），稍後再試。</div>`;
  }
}

window.Travel = { render, list: load, deadlines, first, reload(){ TRIPS = null; DL = null; loading = null; return render(); } };
if (document.body.classList.contains("mode-travel")) render();
})();
