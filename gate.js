/* 全站門禁：要先用 GitHub Token 驗證過才能看（分享出去的旅程連結除外）。
   - 驗證方式：用這支手機存的 Token 讀私有庫 family-dividend-data，讀得到就算家人。
     驗證過會記在這支手機（只記 Token 的雜湊），之後離線也能開；Token 換了會重新驗證。
   - 分享連結：旅程頁加 ?guest=1 打開的人是訪客，只能看那一趟的 行程／地圖／美食／清單。
     收藏帳本 collection/?guest=1 也免驗證（只有那一頁；12/17 加回）。
   - 這是「前門的鎖」：網站檔案本身仍在公開的 GitHub 上，真正敏感的資料只放私有庫。
   每頁 <head> 一開始同步載入：<script src="../gate.js?v=1"></script> */
(function () {
  var OWNER = "kko3okk", REPO = "family-dividend-data";
  var API = "https://api.github.com/repos/" + OWNER + "/" + REPO;
  var GUEST_PAGES = ["index.html", "map.html", "food.html", "shopping.html"];
  var RECHECK_MS = 12 * 3600e3;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ":" + s.length; }

  // 外觀（12/27）：全站統一「手繪暖色」，樣式選擇器用 <html data-theme="f">；舊主題的設定順手清掉
  (function theme() {
    document.documentElement.setAttribute("data-theme", "f");
    del("uiTheme"); del("themeE");
    document.addEventListener("DOMContentLoaded", function () { var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = "#F3DED6"; });
  })();

  var tok = get("gh_token") || "";
  var rec = null; try { rec = JSON.parse(get("authOK") || "null"); } catch (e) {}
  var verified = !!(tok && rec && rec.h === hash(tok));

  var path = location.pathname;
  var page = path.split("/").pop() || "index.html";
  var inTrip = /(-trip|trip-template)\//.test(path);

  function check(t) {
    return fetch(API, { headers: { "Authorization": "Bearer " + t, "Accept": "application/vnd.github+json" }, cache: "no-store" })
      .then(function (r) { return r.status; });
  }
  function markOK(t) { set("gh_token", t); set("authOK", JSON.stringify({ h: hash(t), t: Date.now() })); set("familyDevice", "1"); }
  function markBad() { del("authOK"); del("familyDevice"); try { if (window.caches) caches.delete("trip-private"); } catch (e) {} }

  // 離線版已移除（2026-10-24）：把舊的 Service Worker 和快取清掉。
  // 11/3 起每支裝置只做一次、而且等開頁安頓後才做，不佔用開頁時間。
  (function noOffline() {
    if (get("swGone") === "1") return;
    setTimeout(function () {
      try {
        var jobs = [];
        if ("serviceWorker" in navigator && navigator.serviceWorker.getRegistrations)
          jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
        if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
        Promise.all(jobs).then(function () { set("swGone", "1"); }).catch(function () {});
      } catch (e) {}
    }, 2000);
  })();

  window.__tripAuthOK = verified;
  window.tripGate = { markOK: markOK };

  if (verified) {
    set("familyDevice", "1");
    try { sessionStorage.removeItem("tripGuest"); } catch (e) {}
    // 有網路時偶爾重新確認一次：Token 被撤銷就鎖起來
    if (!rec.t || Date.now() - rec.t > RECHECK_MS) {
      check(tok).then(function (s) {
        if (s === 200) markOK(tok);
        else if (s === 401 || s === 403 || s === 404) { markBad(); location.reload(); }
      }).catch(function () {});
    }
    return;
  }

  // 分享出去的旅程連結：訪客只能看 行程／地圖／美食
  if (inTrip && (/[?&]guest=1/.test(location.search) || sget("tripGuest") === "1")) {
    sset("tripGuest", "1");
    if (GUEST_PAGES.indexOf(page) === -1) { document.documentElement.style.display = "none"; location.replace("index.html"); }
    return;
  }

  // 收藏帳本分享頁（12/17 加回）：collection/?guest=1 免驗證，只能看這一頁
  if (/\/collection\//.test(path) && (/[?&]guest=1/.test(location.search) || sget("colGuest") === "1")) {
    sset("colGuest", "1");
    return;
  }

  // 其他情況：上鎖
  markBad();
  var css = document.createElement("style");
  css.textContent =
    "html.auth-locked body>*:not(#authLock){display:none!important}" +
    "html.auth-locked,html.auth-locked body{background:#F4F3F2!important;overflow:hidden!important}" +
    "#authLock{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px 16px;background:radial-gradient(90vw 420px at 100% 0,#F9CDB6 0,rgba(249,205,182,0) 72%),radial-gradient(80vw 380px at 0 0,#DFE2F4 0,rgba(223,226,244,0) 70%),#F4F3F2;" +
    "font:15px/1.6 'Inter','PingFang TC','Noto Sans TC',system-ui,sans-serif;color:#1C1C1F}" +
    "#authLock .box{width:100%;max-width:360px;background:#fff;border-radius:22px;padding:28px 22px 22px;box-shadow:0 4px 30px rgba(80,50,40,.1);text-align:center}" +
    "#authLock .ic{width:54px;height:54px;margin:0 auto 10px;border-radius:50%;background:#E2EDFB;display:grid;place-items:center;color:#2F74C9}" +
    "#authLock h1{font-size:20px;font-weight:500;margin:0 0 4px}" +
    "#authLock p{margin:0 0 16px;font-size:14px;color:#66656B}" +
    "#authLock input{width:100%;box-sizing:border-box;padding:12px 14px;border:1.5px solid transparent;border-radius:14px;font:16px ui-monospace,Menlo,monospace;background:#F3F1F0;color:#1C1C1F;outline:none}" +
    "#authLock input:focus{border-color:#2F74C9}" +
    "#authLock button{margin-top:12px;width:100%;min-height:48px;border:none;border-radius:999px;background:#2F74C9;color:#fff;font-family:inherit;font-size:16px;font-weight:500;cursor:pointer}" +
    "#authLock button:disabled{opacity:.6}" +
    "#authLock .msg{min-height:20px;margin-top:10px;font-size:13px}" +
    "#authLock .msg.err{color:#BE123C}#authLock .msg.ok{color:#0E9F6E}" +
    "#authLock small{display:block;margin-top:14px;font-size:13px;color:#66656B;line-height:1.55;text-align:left}";
  (document.head || document.documentElement).appendChild(css);
  document.documentElement.classList.add("auth-locked");

  function mount() {
    if (document.getElementById("authLock")) return;
    var d = document.createElement("div");
    d.id = "authLock";
    d.innerHTML =
      '<div class="box">' +
      '<div class="ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1"/></svg></div>' +
      '<h1>家的小站・需要驗證</h1>' +
      '<p>貼上 GitHub Token 驗證一次，這支手機之後就能直接看。</p>' +
      '<input id="authTok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…">' +
      '<button id="authGo" type="button">驗證</button>' +
      '<div id="authMsg" class="msg"></div>' +
      '<small>・跟「設定 → GitHub Token」是同一組，要能讀 family-dividend-data。<br>・Token 只存在這支手機，不會上傳。換手機或清除 Safari 資料要重貼。<br>・別人分享給你的旅程連結不用驗證。</small>' +
      '</div>';
    document.body.appendChild(d);
    var inp = d.querySelector("#authTok"), btn = d.querySelector("#authGo"), msg = d.querySelector("#authMsg");
    function say(t, c) { msg.textContent = t; msg.className = "msg" + (c ? " " + c : ""); }
    function go(t) {
      t = (t || "").trim();
      if (!t) { say("請貼上 Token", "err"); return; }
      btn.disabled = true; say("驗證中…");
      check(t).then(function (s) {
        if (s === 200) { markOK(t); say("驗證成功 ✓", "ok"); setTimeout(function () { location.reload(); }, 300); return; }
        btn.disabled = false;
        if (s === 401) say("Token 無效或已過期，請重新產生一組", "err");
        else if (s === 403 || s === 404) say("這組 Token 看不到 family-dividend-data", "err");
        else say("GitHub 回應 HTTP " + s + "，稍後再試", "err");
      }).catch(function () { btn.disabled = false; say("連不上 GitHub，請確認網路後再試", "err"); });
    }
    btn.addEventListener("click", function () { go(inp.value); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(inp.value); });
    if (tok) { inp.value = tok; go(tok); } else inp.focus();
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
