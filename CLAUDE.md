# family-dividend-web

- 一律用繁體中文回覆。
- 這個 repo 是公開的：不要 commit 照片、個人資料、訂位編號、金鑰或 token。

## 旅途手帳

使用者傳照片並說「記帳」「日記」「整理今天的日記」、要加或勾購物清單，或要修改、刪除手帳紀錄時，找出進行中的那一趟（下一趟是札幌 2027/4/16–4/23，`sapporo2027-trip/`（原本的東京 3/27–4/3 已取消，`tokyo2027-trip/` 保留不列在首頁；台北皮克敏 2027/1/30–1/31 也在 12/14 取消，`taipei2027-trip/` 保留不列在首頁）；大阪 2026/10 那趟在 `osaka-trip/`），先讀那個資料夾的 `JOURNAL.md`，照規則更新同資料夾的 `journal-data.json`／`shopping.json` 並推上 GitHub。新的一趟從 `trip-template/` 複製，記得把這段改成新的資料夾。

**消費紀錄以 Google 試算表為主帳（12/14 Chang 定案，優先於下面所有提到 Notion 的規則）**：記帳只要記到 Google，網站跟著同步顯示。Notion 工作區已用完免費方案的區塊額度，依 Notion 說明，達上限後刪內容或清空垃圾桶都不會釋出額度，所以不再用 Notion 記帳。
- **主帳**：Chang 雲端硬碟裡的 Google 試算表《旅遊消費紀錄》（用 Drive 搜尋 `title = '旅遊消費紀錄'` 找，不要另建新檔）的「消費紀錄」分頁，一筆一列加在最下面。欄位：來源ID（網站 id 的格式：收據 `rYYYYMMDD-HHMM-短名`、預付 `pp-短名`）｜旅程（要跟「旅程」分頁 A 欄同名，例如「札幌 2027/4」）｜日期｜時間｜品項（中文品名，多項用「；」，數量 >1 寫 ×N）｜店家｜分類（餐飲／超商超市／購物／遊樂扭蛋／交通／住宿／景點門票／其他）｜幣別（JPY／TWD）｜金額｜NT$（**不要寫**，J2 的 ARRAYFORMULA 會依「旅程」分頁匯率自動算）｜誰付（Chang／老婆／共同）｜付款方式（uniopen、熊本熊卡、玉山 PayPay、玉山 Unicard、吉鶴 Apple Pay、老婆 JCB、CUBE、Suica、現金、ANA Pay、HSBC 旅人、永豐 SPORT、LINE Pay、其他）｜預付（TRUE/FALSE）｜免稅（TRUE/FALSE）｜西瓜卡｜備註。不寫訂位代號、票號、姓名、卡號。
- **網站同步顯示**：刷卡頁、手帳收據、消費總結讀那一趟的 `journal-data.json`，它是試算表的顯示用副本。
- **旅途中的收據一律用 `trip-kit/tools/ledger.py` 記（12/26；Chang 習慣每次消費完就傳一次）**：`add` → 照印出的內容 `update_values` 一次 → 確認 `updatedRange` 對就推，回覆一行；`sync_sheet.py --dry-run` 留到「今天對帳」跑。步驟、對帳、改帳見各趟 `JOURNAL.md`「記帳流程」。**誰付、哪張卡沒說就留空（待確認），不要猜成 uniopen**，回覆時問一句，沒回答就等「今天對帳」。**不要用 `append_values`**（NT$ 公式會讓它寫到第 1001 列）。預付照 prepaid 格式兩邊各寫一筆，一樣跑 `sync_sheet.py --dry-run`。
- **手帳頁沒有「拍收據」按鈕（12/26 拿掉）**：那個只存在手機，進不了主帳。記帳入口只有傳給 Claude。
- **使用者在試算表上改帳、刪帳，或說「同步消費」**：讀試算表後跑 `sync_sheet.py`（不加 `--dry-run`），把差異寫回網站再推；輸出的差異在回覆裡說一句。我們這邊要改帳、刪帳時也是先改試算表再同步。
- 「旅程」分頁一趟一列（旅程｜開始｜結束｜匯率（1 台幣換幾日圓）｜預算｜總花費（公式）｜預算剩餘（公式）｜網站資料夾｜狀態）。**新的一趟要先在這裡加一列**，匯率出發前更新；同時改那一趟的 `ledger.json`（旅程名稱、第一天、天數）。
- **Notion 不再新增任何頁面、資料列或內容區塊**；只可以改既有頁面的屬性或文字。Notion「消費紀錄」停在 12/14。規劃草稿、買房計畫只改既有頁面文字，放不下就回覆在對話裡。新的一趟不在 Notion「旅程」新增。

**消費紀錄 Notion、網站兩邊都寫（11/3–12/14，暫停）**：札幌，以及之後的每一趟，「記帳」時 Claude 同時寫網站的 `journal-data.json`（`receipts`／`prepaid`）和 Notion《資金與時程總覽》→《旅遊》底下的「消費紀錄」資料庫，兩邊用同一個 id（Notion 的「來源ID」）；改帳、刪帳也兩邊一起改。沒有自動同步、不用任何金鑰。使用者說「同步消費」時，從 Notion 讀這趟的消費紀錄，把有差異的寫回 `journal-data.json`。規則和欄位對照在各趟 `JOURNAL.md`。行程和購物清單只改網站檔案（Notion 的「行程」「購物清單」資料庫只是備份）。新的一趟：在 Notion「旅程」新增一筆並填「網站資料夾」。

**消費自動記帳（11/3 Chang 定的規則；12/14 起記到 Google 試算表＋網站同步，見上面）**：使用者傳來任何跟旅程有關的花費（機票、飯店、門票、交通、網卡、保險、收據或付款截圖），**不用問、直接記**進 Google 試算表，並同步到那一趟的 `journal-data.json`：出發前付的記 `prepaid`（id／name／cat／amount／cur／who／card／note），旅途中的收據照 `JOURNAL.md` 記 `receipts`，推上 GitHub 後在回覆說一句記了什麼。付款人、卡片有說就寫（例如 `"card": "玉山 Unicard"`）；沒說就留空，回覆時順便問。照樣只寫金額和品名，不寫訂位代號、票號、姓名、電話。（11/3–12/14 曾同步寫 Notion「消費紀錄」，已停用。）

**訂票／訂房定案時要改的地方（12/14，回程開票漏改卡片後補的規則）**：機票或飯店有變動時，不能只改「出發前」待辦；先在那一趟資料夾 `grep -n` 搜尋相關字（例如「回程」「待確認」「開票後」「飯店名」），再逐一改：行程頁最上面的航班卡片（`.fcard`）、航班說明列、住宿說明列（`.stay-bar`）、出發前待辦、當天行程（例如最後一天去機場的時間）、`TRIP` 的 `dep`／`ret`、`map.html` 的 `AIRPORT`／`HOTEL` 說明。推上去前再 grep 一次，確認沒有「待確認／還要買／開票後再填」這類舊字。

**規劃草稿放 Notion（11/2 起試行）**：還沒定案的行程（日期比較、候補方案、訂票待辦）改寫在 Notion 頁面《旅遊規劃草稿》（《資金與時程總覽》→《旅遊》底下），不要為此改 HTML；定案後才寫進旅程頁。現場要用的東西（行程、地圖、美食、購物清單、手帳、攜帶物品）維持在網站。

## 上傳前檢查、期限、旅程預算（12/23）

- **推送前先跑 `python3 scripts/check_site.py --base origin/main`**，有「錯誤」就修好再推；推上去後 GitHub Actions `check` 會再跑一次。它會抓：JSON／JS 語法、重複 `data-k`、`?v=` 忘了改、`APP_VERSION` 和 `version.json` 不一致、emoji 沒圖示、外部程式、疑似金鑰、下一趟吃的項目沒有 Tabelog 分數。
- **不從別的網站載入 JS**（同一頁讀得到 GitHub Token）：GSAP、Leaflet、Tesseract 都放在 `vendor/`，新的套件也一樣放進去。
- **餐廳一定要有 Tabelog 分數**（12/22 Chang 定案）：先找好吃的店（分數、百名店），再決定行程；分數寫在該項目的說明裡，沒有分數的店不排。
- **期限**：根目錄 `deadlines.json`（公開，不寫代號、姓名）。旅遊分頁「下一趟旅程」列最近 4 件，「今天」時間線全列；`tick` 填行程頁打勾的鍵（`<TRIP.id>_k_<data-k>`），打勾後就不再提醒。**私事的期限（登記、婚假、婚紗等）放私有庫 `family-dividend-data/deadlines.json`**，格式一樣，做完加 `"done": true`，不要寫進公開檔。訂票、訂房、改行程時，期限要一起改。
- **旅程預算**：行程頁「出發前」最上面（`trip-kit/budget.js`，訪客看不到）。預算在 Google 試算表「旅程」分頁的「預算（NT$）」填，跑 `sync_sheet.py` 會帶進 `journal-data.json` 的 `budget`／`fx`／`budget_ref`。
- 用完的選股實驗程式和工作流程在 `research/archive/`（說明見裡面的 README）。

## 旅遊網站的固定規則（Chang 10/12 定案，之後調整都照這個）

- **AI 只走訂閱制**：不要用 Claude API、不要放 API 金鑰或架需要金鑰的後端。照片翻譯、收據、日記、購物清單，一律由使用者在 Claude App 傳給 Claude Code 處理，結果寫回 repo 的 JSON 檔再推上 GitHub。
- **頁籤固定六個、這個順序**：📋 行程｜🗺️ 地圖｜🍜 美食｜🛒 清單（`shopping.html`）｜💳 刷卡｜📸 手帳（`journal.html`）。購物清單是獨立頁籤，不放進手帳。
- **購物清單**：Claude 維護 `shopping.json`，使用者在網站上打勾。依「東西本身是什麼」分類（不是依店家），類別需要時新開，名稱保持一致；規則細節在各趟的 `JOURNAL.md`。
- **圖示**：全站不直接顯示 emoji，由 `trip-kit/icons.js` 自動換成 Tabler 線條圖示（MIT），風格對齊家的旅程首頁。資料和 HTML 裡照常寫 emoji 即可；→ ↗ ✓ ★ ① 這類一般符號保留。新的 emoji 要配圖示：改 `trip-kit/tools/build-icons.py` 的對照表再重新產生 `icons.js`（不要手改 icons.js）。**11/3 起 `icons.js` 放每頁 `<head>`（gate.js 的下一行）同步載入**，邊解析邊換、繪製前就換好，不會先看到 emoji 再跳成圖示；`trip.js` 裡的載入只是漏放時的備援。
- **範本同步**：旅程頁的結構或功能有改，`trip-template/` 也要一起改；新的一趟一律從範本複製。**新增旅程的預設步驟（11/3 Chang 定案）**：複製範本 → 改 CLAUDE.md 上面那段的資料夾 → 在 Google 試算表《旅遊消費紀錄》的「旅程」分頁加一列（含匯率、網站資料夾） → **在 `heroes.py` 加目的地場景並跑一次（手帖首圖，見下）**，不用使用者另外要求。
- **出發前分頁**：行程頁「出發前」的待辦自動分成「還要做／已完成」（`trip-kit/predep.js`，用 CSS order，不搬 DOM）；行程頁（出發前＋每天）每個打勾項目都有 `data-k`，驗證過的手機自動同步到私有庫 `trips/<趟>/plan-ticks.json`（**新增項目要給不重複的 `data-k`**，例如 `d3-12`；舊的「跨裝置同步」代碼已移除；同步狀態和「立即同步」**只放左下浮動列分享旁邊的雲朵按鈕**（`shopsync.js` 自動加，綠＝同步、黃＝上傳中、紅＝失敗，點了會說原因），頁面裡不要再放同步按鈕或狀態文字）；下面是**攜帶物品清單**，資料在各趟的 `packing.json`（id／name／cat／note／qty），打勾用 ShopSync 同步到私有庫 `trips/<趟>/pack-ticks.json`，訪客看不到。要加帶的東西只改 `packing.json`；**行程頁的打勾（本機）從 10/19 起用 `data-k` 記（`keyOf()`），項目可以自由搬移、增減，不用再寫搬移；只要每個 `.cb` 項目都有不重複的 `data-k`**。
- **圖文教學視窗（10/17 定案的範本，以大阪 D1「拉比特購票教學」為準）**：交通、購票、操作機器這類「現場一步一步照做」的事，做成按鈕＋底部滑出視窗，不要塞在說明文字裡。
  - 按鈕放在該項目的 label：`<span class="gdbtn" data-guide="ID">📖 ○○教學</span>`；內容寫在頁面底部 `<template id="guide-ID" data-title="🚄 起點 → 終點｜○○教學">`（`trip-kit/trip.js` 會自動處理開關）。範本在 `trip-template/index.html` 的 `guide-sample`。
  - 每一步一張卡：`<div class="gs"><h4><i>N</i>一句話動作</h4><svg>示意圖</svg><p>說明</p></div>`。示意圖用**自己畫的 SVG**（招牌、機器螢幕、票面、列車外觀、路線），顏色照現場實物；**不放網路照片**（版權）。
  - 大阪這趟的教學由 `trip-kit/tools/guides_osaka.py` 產生（SVG 小工具函式在裡面），改內容改這支再重跑，會整段替換 `<!--GUIDES:BEGIN/END-->`；新的一趟可以複製這支改。
  - 寫法：步驟 6–8 步；標題是動作；容易選錯的畫「綠框＝選這個／灰框 ✕＝不要選」；時間、班次標「示意」；最後一張固定是「卡關怎麼辦」，附一句可以直接給店員看的日文（`<span class="say">`）和備案。
- **手帖首圖（11/3）**：行程頁最上面的 `.hero` 插圖**每一趟預設**照目的地畫（例：大阪＝大阪城＋摩天輪、札幌＝時計台＋電視塔＋雪山櫻花、台北＝北門＋101＋花徑），場景寫在 `trip-kit/tools/heroes.py` 的 `SCENES`，跑 `python3 trip-kit/tools/heroes.py <趟資料夾>` 會整段換掉那頁的 hero SVG。畫法：挑 2–3 個當地地標＋一個會動的小東西，自己畫 SVG（不放網路照片、不畫有版權的角色），顏色限 heroes.py 的 PALETTE、動畫沿用 trip.css 的 sv-* class。大阪 2026/10 的是手寫在頁面裡，不歸這支管。
- **每日天氣**：存在各趟的 `weather.json`（每天的天氣、高低溫、降雨機率、一句穿衣／備案提醒），行程頁自動顯示在每天標題下方；更新天氣只改這個檔。
- **門禁（10/13）**：全站要先用 GitHub Token 驗證（能讀私有庫 `family-dividend-data`）才能看，由根目錄 `gate.js` 處理；分享連結（旅程頁 `?guest=1`）免驗證，只能看 行程／地圖／美食／清單（10/14 起清單也開放）。**新增任何 HTML 頁都要在 `<meta charset>` 後面同步載入 `gate.js`，下一行接著載 `trip-kit/icons.js`**（旅程頁是 `../gate.js?v=N`、`../trip-kit/icons.js?v=N`），改了 gate.js 或 icons.js 要更新各頁的 `?v=`。
- **桌面版（11/3）**：手帖六頁同一份 HTML 自動適應：`trip-kit/trip.css` 最後的 `@media (min-width:1024px)` 區塊＋`trip.js` 的 `dayCols()`（把 day-block 包進 `.day-cols`）。寬螢幕時：行程頁內容拉寬到 1150px、首圖左圖右字、出發前「待辦｜攜帶清單」並排、每天的行程排兩欄（前半趟在左）；其他手帖頁拉寬到 920px；≤1023px 完全是原本的手機版。新頁照範本複製就自動適用；改桌面版只改這兩個檔，不要在各頁寫死桌面樣式。
- **開頁不卡（11/3）**：開頁當下用不到的網路工作——GitHub API 讀寫（清單、行程、行李的打勾 pull）、行程頁抓 `journal-data.json`、`shopping.json` 對應——一律排在 `load` 之後、閒下來才做：共用程式用 `trip.js` 的 `tripIdle(fn)`，行內程式用 `window.addEventListener('load', …)` 包 `requestIdleCallback`。頁面第一眼要看的內容（行程本身、天氣、清單頁的清單）照常馬上載。gate.js 清舊 Service Worker 也改成每支裝置只做一次。
- **離線版已移除（10/24）**：讓網站變重、操作卡，所以拿掉了。根目錄 `sw.js` 現在只會清掉手機上舊的 Service Worker 和快取，`gate.js` 也會主動解除註冊；私有圖片改成要看時才讀，手帳照片捲到附近才載入。**不要再加回預存整站或預抓圖片的功能。**
- **旅途模式（12/26）**：`trip-kit/now.js`。旅行期間行程頁最上面顯示「現在／下一站」（導航、怎麼去、備案、完成），平常不顯示；預覽用 `?now=2027-04-19T12:30`。每個項目要給 `data-nav="地圖搜尋字"`（標題旁也會出現導航）；標題沒寫時間的給 `data-t="13:00"`（顯示「約」）。換餐廳、改時間時這兩個屬性、`map.html`、`food.html` 要一起改。
- **附近找（12/28，起因是 Threads 上的 Google Maps MCP）**：`trip-kit/near.js`，入口是行程頁每天標題下、旅途模式卡片、旅遊儀表板下一趟大卡（`index.html#near`）。選地點和種類 → 開 Google 地圖，或把地點、時間、當天行程帶去 Claude App 問（吃的一律要 Tabelog 分數）。站點讀各項目的 `data-nav`，所以那個屬性要寫對。**不接 Maps API／MCP、不放金鑰**（Demo Key 只能測試用，這裡又是公開庫），也不把 Google 的評分、營業時間存進 repo，不把手機定位寫進網址。種類在 `KIND`；非日本的旅程自動改用中文搜尋字。
- **日本旅程必備（12/26）**：`trip-kit/tools/guides_japan.py <趟資料夾>` 產生「退稅教學」「急用聯絡」兩個視窗（先在 `TRIPS` 填機場、飯店日文地址、駐外館處，查官方網站）。最後一天要排「退稅＋報到」，**在托運行李之前**，至少留 1 小時；使用者若用行李宅配，要排先領行李再退稅。
- **餐廳訂位（12/26）**：各趟的 `bookings.json`＋`trip-kit/booking.js`，顯示在「出發前」最上面（訪客看不到）。使用者傳訂位截圖時：`status` 改 `booked`，時間不同就連行程頁、`map.html`、`food.html` 一起改；全部訂好再把 `booking` 待辦加 `data-done`。不寫訂位代號、姓名。換餐廳時這份也要改。
- **行程頁不放手動記帳表單（12/26 拿掉）**：記帳一律走 Google 試算表。
- **已完成的待辦**：訂好、開好票的項目加 `data-done`，會直接歸到「已完成」。
- **刷卡建議**：新的一趟預設 `TRIP.cardPlan:false`（不顯示刷卡按鈕、額度，刷卡頁顯示「還沒整理」）；查好這趟的回饋、改完 `CARDS`／`CAP_NT`／`data-rules` 和 `card.html` 後才改成 `true`。不要沿用上一趟的額度。
- 共用樣式在 `trip-kit/`（`trip.css`、`trip.js`、`icons.js`），改了要更新各頁引用的 `?v=` 版本號；首頁有改就同步更新 `APP_VERSION` 和 `version.json`。

## 旅遊分頁：儀表板（12/27，Chang 要求照他在 Threads 看到的旅遊 dashboard 的 UI、儀表板和內容呈現）

- 畫面在 `travel-plan.js`（放在 `travel.js` 前面）、樣式在 `travel-plan.css`，容器是 `#secTNext`。手機由上到下：招呼＋一句話輸入 → 大分數＋適合度尺 → 圖片卡（適合你的｜去過的）→ 下一趟大卡（逐日格＋打開行程）→ 準備好了／還能花 → 最近要注意 → 哪個月去；電腦排三欄，右邊整條是下一趟。日曆和旅遊紀錄是下面的磚塊。
- **只學排版和呈現方式**：不放對方的名稱、標誌、照片。風景圖 `art/places/*.svg` 由 `scripts/art_places.py` 產生（自己畫的平塗），新地點在那裡加場景。亮綠 `--lime` 只在這一頁用，標「重點和主要按鈕」。
- **還能花／已付**讀那一趟的 `journal-data.json`（算法跟 `trip-kit/budget.js` 一樣，改一邊要改兩邊）。**準備好了**讀 `trips.json` 該趟的 `ready`：`done`＝已完成、`tick`＝行程頁打勾的鍵、`bookings`＝`bookings.json` 全部 `booked`。**逐日格**：那天有還沒訂的餐廳顯示「訂」，其他打勾。新的一趟要填 `ready`、`art`；結束後補 `tone`（卡片底色，要夠深，字是白的）。
- **最近要注意**：先列跟這支手機前一個有打開的日子比有變的（localStorage `tpSnap`），再補 `deadlines.json` 最近的期限；匯率讀 open.er-api.com。
- **適合度**：候選在 `next-trips.json`，每項 1–5 分是 Claude 推估，去過或想法改變時改分數和 `why`；雨量、氣溫是氣象廳平年值，不要用猜的。已訂的那趟不放進候選。一句話輸入是關鍵字規則（`KW`、`alias`），不接 AI；有寫月份時天氣也算一項。

## 外觀和排版（12/27 Chang 定案，全站唯一）

- Chang 指定照他喜歡的一個家庭管理 app（Threads 上的 We Both）的**排版和字型**做：桃色＋淡紫的柔和底、半透明白卡、小而清楚的字、彩色實心圖示、細線稿插圖。**之後新畫面都以這套設計。** 試過又放棄的：雪鎮極光、滿版手繪橫幅、手寫字和粗墨線框（他覺得突兀），不要再加回來；舊主題要找回看 git 歷史。
- **字型**：Inter＋蘋方／Noto Sans TC（每頁 `<head>` 載），字重只用 400／500／600，字距 0，大數字用 400，字最小 13px（圖示上的小標籤 11px 除外）。
- **外殼**（`shell.js`、`shell.css`）：上方只有「今天｜家」兩格（12/27 Chang 覺得中間多一格「財務」看不懂，拿掉自選分頁，不要再加回來）＋右邊設定和換人。財務、健康、買房、收藏、旅遊都算在「家」底下，標題前有返回箭頭回到「家」。原本的 `#gnav`、`#tabbar` 藏起來但保留，因為 `#traveler`、`#domain`、`#mFill` 其他程式還在用。
- **「家」＝入口頁**（`mode-hub`，`shell.js` 的 `hub`）：彩色圖示進各頁，圖示上可放一小段數字。原本的「家」分頁（購屋追蹤）改叫**買房**，程式裡仍是 `mode-home`。新增一頁時在這裡加圖示。
- **「今天」**（`#todayApp`，`layout.js` 的 `renderToday()`）：一張清單卡（第一件放大，超過 5 件收起來）＋兩欄小卡（`shell.js` 的 `widgets()`）。多一種事件就在 `renderToday()` 加一段。
- **其他頁**：重點卡＋兩欄磚塊，點磚塊從底部滑出完整卡片。**新增卡片要加進 `layout.js` 的 `CONF`**，一句摘要寫在 `SUM`。沒有「原本排版」可切換了。
- **底部輸入框**：只做本機搜尋（頁面、卡片、旅程），其他內容用 `claude.ai/new?q=` 帶去 Claude App。網站不接 AI、不放金鑰。
- **獨立頁面**：`sim.html`（模擬帳戶）、`collection/`、`fantasy/`、`housemap/` 不在首頁裡，改外觀時要一頁一頁確認（12/27 漏改過 `sim.html`）。`sim.html` 共用 `themes.css`，自己只放排版；帳戶名稱重複時在 `NOTE` 補一句區別。
- **使用者體驗的底線（12/27 測試後定的）**：主要按鈕至少 42px 高；手機「返回」先關滑出視窗／設定，再回上一頁（`shell.js` 的 `track()`，用 `history.state` 的 `m`／`o`），新增會蓋住畫面的視窗要一起接進去；表單的送出鈕不能被擠出畫面；從旅程頁回來要停在原本那一頁。改版面後用假資料在 390×844 走一次：今天 → 家 → 持股 → 返回、搜尋、換人、記一筆。
- `gate.js` 固定套 `<html data-theme="f">`；首頁樣式在 `themes.css`（分享頁 `collection/` 也載這支），旅程手帖在 `trip-kit/trip.css` 最後的「外觀」區塊。新增畫面用 CSS 變數（`--glass`、`--card2`、`--ink`、`--mut`、`--chang`…），不要寫死顏色。
- 插畫 `art/warm/*.svg` 由 `scripts/art_warm.py` 產生（透明底細線稿），只放在入口頁卡片和頁尾。貓的花色、車色目前是假設，改 `CAT`／`CAR` 再重跑。不畫電影、遊戲角色或標誌，也不照抄別的 app 的插圖。

## 家（買房計畫）

- 買房計畫以 Notion 頁面《買房計畫（新業微丘森鄰）》（在《資金與時程總覽》底下）和它的「看屋物件」資料庫為主；使用者說「更新買房計畫」或監控有新物件時改 Notion 既有頁面文字。
- 網站的舊買房計畫卡片（`home.js`）**12/23 拆掉**，「家」分頁只留購屋追蹤。私有庫 `home.json` 保留不動，要找回卡片看 git 歷史。

## 家 → 購屋追蹤（12/16）

- 「家」分頁的卡片（候選社區、3 房成交走勢、在售物件、周邊行情、檢查紀錄；另有找房地圖、預售解約），畫面在 `housing.js`，資料在**私有庫** `family-dividend-data/housing.json`（成交價、目標價只放私有庫，這裡不要寫數字）。`window.Home` 就是 `housing.js`。
- 資料由 Claude 排程任務「房市實價登錄追蹤（內政部原始檔）」每月 2、12、22 日 18:51 更新：用 Mac mini 的 Chrome 在內政部網站同源讀實價登錄原始檔，加上 591／樂居在售物件，改 `housing.json`（每次要更新 `updated_at`，排程紅綠燈靠它）並同步寫 Google 試算表「台中中科周邊購屋時機研究」的「實價追蹤紀錄」分頁。
- **找房地圖（12/27）**：頁面 `housemap/index.html`（入口是家分頁「找房地圖」卡片），成交讀**私有庫** `housemap.json`，預算和候選社區讀 `housing.json`，這裡不寫任何價格；底圖 `housemap/base.json` 是 OpenStreetMap 路網（ODbL，要保留出處）。同一個排程任務更新，程式和步驟在私有庫 `housemap/README.md`。搜尋一句話用規則解析，不接 AI。**地圖與清單連動（12/27 Chang 要求）**：手機地圖固定在上方、清單在下面捲（電腦左右並排），清單編號＝地圖編號，捲到／滑到哪個社區，地圖就亮它和它所在的路；清單預設只列地圖範圍內的（只有自己移動地圖才重算，飛到某社區不算）。路名在 `housemap/roads.json`（OSM，每筆 [路名, 等級 0–4, 折線]，放得越大標越小的路），社區和路用門牌開頭的路名對應。**蛋黃／蛋白／蛋殼（12/27 Chang 要求）**：沒有官方劃分，網頁開啟時用成交單價即時推算（`zones()`：附近約 500 公尺加權中位、屋齡換算成 5 年），不存檔、不寫價格；`zm` a＝三區一起比（最貴地段的 85%／60%）、d＝各區自己比（三分位），成交太少不上色。門檻要改就改 `zones()` 和畫面上的說明文字。手機上：篩選是地圖上方一排按鈕＋底部抽屜、社區資料是底部小卡（往上拉看全部）、地圖固定後或全螢幕時單指移地圖，還沒固定時單指捲頁面；篩選條件存各手機 `hmF`（只存跟預設不同的）。**我的最愛（12/27 Chang 要求）**：清單上方分頁「找到的社區｜★ 我的最愛」，最愛＝兩人標 ★ 的＋`housing.json` 的候選社區（預設亮星，自己按掉或標「不考慮」就拿掉），不受篩選和地圖範圍影響，每個建案一張資料卡。**最愛（原「想看」）／不考慮**兩人分開記（`localStorage.person`），由網頁直接寫私有庫 `housemap-marks.json`，最後改的為準；自己標不考慮的只在自己手機隱藏，對方看得到標記。「新」標記看成交第 9 欄是否等於 `last_new`。改 `base.json` 時兩個庫都要換，並更新頁面裡的 `?v=`。**12/28 加的（Chang 要求參考 Threads 上的 Kallitopos 優化，只學功能，不用對方的資料、名稱、版面圖）**：成交期間 `F.mo`（從 `through` 往回算，0＝全部）、每坪上限 `F.um`、總價快選、最低–最高區間、路段單價排行 `roadList()`（至少 3 筆）、最愛並排比較 `compare()`、單一社區走勢 `trend()`、房貸成數／年數／利率可改（各手機 `hmLoan`）、開車到中科連結、分享條件（`#c=`，由 `fromHash()` 檢查後才套用，不蓋掉對方存的設定，對方一樣要過門禁）。單價都含車位，資料沒有車位價，所以不能「扣車位」。
- **預售解約（12/28 Chang 要求，起因是 Threads 上的 House Trend）**：買房分頁的「預售解約」磚塊，畫面在 `presale.js`，資料在**私有庫** `presale.json`（沙鹿、龍井、西屯）。直接讀內政部查詢網 lvr.land.moi.gov.tw 的「預售屋解約註記」，**不要改用原始檔下載**：季檔發布後不補解約註記，全台中只有約七分之一。比例＝解約件數 ÷ 建案備查戶數；不要寫成「有問題的建案」，官方沒公布原因。更新步驟在私有庫 `housemap/README.md`。
- 候選社區有增減時改 `housing.json` 的 `communities`（id／name／target／rank…）和排程任務的追蹤清單。結構有改才改 `housing.js`，並更新 `index.html` 的 `?v=`、`APP_VERSION` 和 `version.json`。

## 主動池出場判定

第 7 條（2026-10-13 G 規則）三條出場線由私有庫 `holdings_check.py` 的 `exit_eval()` 每日計算，寫進 `holdings/status.json` 每檔的 `exit`（lines／hits／nearest／h55）；網站 `posCard()` 再用即時價重算並顯示「觸發出場：原因」。規則文字以 `RULES.md` 第 7 條為準；兩邊的算法要跟 `research/bt/trim.py` 一致（前 55 日不含當日、持有高點含當日）。改規則時三處一起改。

加碼（H2，2026-10-13 Chang 定案）同樣由 `holdings_check.py` 的 `add_eval()` 判定（再創前 20 日高／比上次買價 ≥5%／距上次買進 ≥3 個交易日／≤2 次／≤3 格），寫進每檔的 `add`，網站 `posCard()` 用即時價重算顯示「觸發加碼：明日收盤加一格 N 張」。使用者說「○○加碼 N 張 @價」時，把那筆寫進 `active.json` 該檔的 `adds`（date／shares／price）、更新 shares／avg_cost／cash／cash_log；`abtest.py` 帳戶 H2 的 `addc` 參數要跟 RULES.md 一致。

## 推薦清單的 AI 關聯標籤

`data/ai_tag.json` 給每檔推薦標的一個 AI 關聯標籤（ai 直接鏈／aix 擴產間接／mix 部分 AI／non 非 AI），先查 `by_code` 再查 `by_sub` 子產業預設；`abtest.py` 寫進 `paper/picks.json`（`ai`、`ai_why`）與 `picks.md`，網站推薦清單顯示標籤並可篩選。這只是分類資訊，不影響第 6 條排序與進出場。新標的或看法改變時只改 `ai_tag.json`（`why` 一句話，屬推估）。

## Mac mini 上的東西（12/26 Chang 的通用規則）

- 任何跑在 Mac mini 上的東西，要遠端操作或看狀態，預設做成「只有 Tailscale 連得到的網頁按鈕＋ntfy 推播」，不用 iPhone 捷徑、不用 GitHub 中轉。集中在私有庫 `mac-mini-monitor`（規則見它的 `CLAUDE.md`），不要在這個網站做 Mac 的控制按鈕。
- 這個網站只顯示結果資料。這裡是公開庫：Tailscale 網址、ntfy 主題名稱都不要寫進來。

## 自動排程說明頁

網站「設定 → 自動排程」列出所有定期執行的工作（GitHub Actions 兩個庫＋Claude 排程任務）。新增、刪除或改時間時，同步更新 `index.html` 的 `data-v="sched"` 區塊（每列的 `data-k`）與入口上的項目數，以及私有庫 `scripts/sched_status.py` 的 `ITEMS`（紅綠燈依此判定，每小時由 sched-status 工作流程更新 `holdings/sched_status.json`）。

## 財務 → 每月花費（12/26）

- 畫面 `spending.js`（`#secSpend`，沒有資料時整張不出現），資料在**私有庫** `spending.json`（只有每月各主類別合計，不放明細、商家；金額不寫進這個公開庫）。
- 每月 3 日 07:09 由 Claude 排程任務「每月花費彙整（MOZE）」讀 Mac mini 的 MOZE 備份更新。記帳還是在 MOZE，這裡只看結果。

## 健康 → 猛健樂分頁

- 健康頁上方分成「壺鈴運動｜猛健樂」兩個子頁；猛健樂畫面在 `mj.js`，資料在**私有庫** `family-dividend-data/mounjaro.json`（劑量、體重、筆的規格只放私有庫，這裡不要寫）。
- 內容：下一針倒數與建議部位、筆的 4 劑／開封 30 天追蹤、施打紀錄與體重線、新版 KwikPen 開封施打教學（自己畫的 SVG，不放網路照片）。
- 劑量比筆的規格小時（11/1 Chang 要求），依診所劑量對照表顯示要轉幾格：一整劑＝60 格按比例換算，只算 5／10／15 mg 筆（`mj.js` 的 `clicks()`），並附「非原廠用法，請以醫師指示為準」和開封 30 天能打幾針。對照表沒有的組合只顯示提醒。
- 筆能打幾針依剩餘總量算（規格×4 − 已打的 mg，÷ 下一針劑量），不再固定 4 劑；超過開封 30 天的針數只提醒、不擋。劑量可排程：`plan.next = {dose, from}`，到日期自動換（`doseOn()`／`curDose()`）。

## 收藏（卡牌收藏帳本）分頁（11/11）

- 弟弟在美國代買的寶可夢／NBA／Lorcana 卡盒紀錄。頂部分頁「收藏」（`mode-tcg`，區塊 class `cg`），畫面在 `cards.js`、樣式在 `cards.css`。首頁要 Token；**分享功能 12/17 依 Chang 要求加回**（11/12 曾移除）：「收藏總覽」標題旁的分享按鈕給 `collection/?guest=1`，訪客免 Token、只能看這一頁（gate.js 放行），讀本 repo 的公開副本 `data/cards.json` 和 `data/photos/`。Chang 說給弟弟看的都可以公開（含金額、預算、收據、實物照片）。
- **帳本本體是弟弟的 repo `hic003cih/card-ledger`**（11/12 轉過去；自己的 GitHub Pages 網站＋`cards.json`）。記帳、補原價行情、預算（`funds`）、改帳本版面都在那個 repo 做，規則在它的 `CLAUDE.md`。
- **安全規則**：家的旅程**只讀 card-ledger 的 `cards.json`，絕不載入那邊的 js/css**（外部程式在這個網域會讀得到 localStorage 的 GitHub Token）。`cards.js` 輸出外部資料一律經 `esc()`／`num()`。
- 資料來源寫在 `index.html` 的 `window.CARDS_SRC`，依序嘗試：① `{gh:"hic003cih/card-ledger/cards.json"}` 用這支手機的 gh_token 走 GitHub API（弟弟把 repo 設成私人、Chang 是協作者；Token 要能讀協作者的 repo 才會成功）→ ② 私有庫 `family-dividend-data/cards.json` 副本（11/25 加的；Chang 的 Token 讀不到弟弟的私人 repo，實際上是讀這份）→ ③ 弟弟 repo 的 raw（公開時才有效）→ ④ 本 repo 的公開副本 `data/cards.json`（分享頁只讀這份）。**每次在 card-ledger 記帳或改帳後，要把同一份 `cards.json` 複製到 `family-dividend-data/cards.json` 和本 repo 的 `data/cards.json` 一起推（三處更新）**，不然收藏分頁或分享頁看不到。購買紀錄下方會顯示這次讀的是哪一份。
- **實物照片（12/5）**：品項可有 `photo`（例 `photos/bn-1204-hh.jpg`，弟弟自己拍的，不放網路照片）。照片跟 `cards.json` 放在同一個來源的 `photos/`：私人 repo 用 Token 走 API 讀成 blob，捲到附近才讀、不存快取，讀不到留示意圖。記帳加照片時，`photos/` 也要複製到 `family-dividend-data/photos/` 和本 repo 的 `data/photos/`（分享頁用，12/17 Chang 同意公開；推之前確認照片沒有 EXIF／定位、沒拍到人臉或地址）一起推。
- 金額預設換成台幣顯示（可切 NT$／US$），匯率讀 open.er-api.com、讀不到用備用值；「原價／貴／超過上限」一律用美元依 `rule` 算。預算進度條讀 `funds`。
- **自動市價（12/24）**：`card_prices.yml` 每天 05:25 跑 `scripts/card_prices.py`，從 TCGCSV（TCGplayer 市價的每日整理）把市價加進 `data/card-prices.json`（一天一筆的歷史）。品名對應的商品編號在 `data/card-price-map.json`，**key 要跟 `cards.json` 的 `name` 完全一樣**；記帳新增或改品名時，順便在這裡補對應（新商品的編號從 TCGCSV 的 `/tcgplayer/<分類>/<系列>/products` 找，寶可夢＝3、Lorcana＝71），推上去會立刻抓一次。不確定是哪個商品就不要對，會繼續用帳本手動填的 `market`。目前沒有自動市價的：Topps NBA Blaster（來源沒有運動卡）、First Partner Illustration Collection（不知道第幾系列）、30th Anniversary Display Box（品名截斷）、Mewtwo 贈品卡。帳本 `cards.json` 不會被改。
- **Tomica 查價（12/28 Chang 要求）**：卡片「Tomica 查價」（`#secCgTom`，`tomica.js`，樣式在 `cards.css` 最後）。打字直接開蝦皮、露天、Mercari 等賣場的搜尋結果；拍照和比價開 Claude 的「Tomica 查價」頁（artifact，用自己的 Claude 帳號，查過的車存在那邊）。本站不接 AI、不存價格。日本賣場的中文詞對照在 `JA`，搜不到時補詞。分享頁 `collection/` 不放這張卡。

## Fantasy 陣容助手（12/24）

- 頁面 `fantasy/index.html`（要 Token；入口是分頁列的「球隊」`data-ball`，12/24 Chang 說放設定裡太奇怪；「今天」時間線也會列要換的先發），只顯示私有庫 `family-dividend-data/fantasy/today.json`。
- 程式和偏好都在私有庫 `fantasy/`：`assistant.js`（在已登入 Yahoo 的 Chrome 裡執行，**只用 GET 讀，不送出陣容或交易**）、`strategy.json`（不能放掉的人、要穩拿的項目、撿人門檻）、`README.md`。球員名單、對手名稱只放私有庫。
- 每天 07:16 由 Claude 排程任務「Fantasy 陣容助手」更新。Yahoo 的 Fantasy API 要另外申請核准，所以走 Chrome。換聯盟或新賽季時改 `strategy.json` 的 `league`／`team`，以及頁面最下面的 Yahoo 連結。
