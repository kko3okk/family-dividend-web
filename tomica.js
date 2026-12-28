/* ═══ 收藏：Tomica 查價（12/28）═══
   打字：直接開各賣場的搜尋結果（價格、庫存以賣場為準，本站不存價格）。
   拍照、整理比價：開 Claude 的「Tomica 查價」頁，用自己的 Claude 帳號，本站不接 AI、不放金鑰。
   日本賣場用日文搜尋：車名裡常見的中文詞照 JA 換掉，其餘原樣帶過去。 */
(function(){
const box = document.getElementById("cgTomBox"); if (!box) return;
const PAGE = "https://claude.ai/artifact/8zLeiC6RW2ynUJHkkwRTWn";
const JA = { "東京迪士尼":"東京ディズニーリゾート", "迪士尼":"ディズニー", "長髮公主":"ラプンツェル", "樂佩":"ラプンツェル", "冰雪奇緣":"アナと雪の女王", "米奇":"ミッキー", "米妮":"ミニー", "寶可夢":"ポケモン", "皮卡丘":"ピカチュウ", "吉卜力":"ジブリ", "龍貓":"トトロ", "三麗鷗":"サンリオ",
  "法拉利":"フェラーリ", "藍寶堅尼":"ランボルギーニ", "保時捷":"ポルシェ", "豐田":"トヨタ", "本田":"ホンダ", "日產":"日産", "馬自達":"マツダ", "速霸陸":"スバル", "三菱":"三菱", "鈴木":"スズキ", "賓士":"メルセデス・ベンツ",
  "巴士":"バス", "消防車":"消防車", "警車":"パトカー", "救護車":"救急車", "計程車":"タクシー", "聖誕節":"クリスマス", "萬聖節":"ハロウィン", "復活節":"イースター", "無極限":"トミカプレミアム", "初回":"初回特別仕様", "限定":"限定" };
const KEYS = Object.keys(JA).sort((a, b) => b.length - a.length);
const SHOP = [
  ["蝦皮", 0, "https://shopee.tw/search?keyword="], ["露天", 0, "https://www.ruten.com.tw/find/?q="], ["Yahoo 拍賣", 0, "https://tw.bid.yahoo.com/search/auction/product?p="],
  ["Mercari", 1, "https://jp.mercari.com/search?status=on_sale&sort=price&order=asc&keyword="], ["日本 Yahoo", 1, "https://auctions.yahoo.co.jp/search/search?p="], ["Rakuma", 1, "https://fril.jp/s?query="]];
box.innerHTML = `<form class="tm-f" id="tmF"><input id="tmQ" aria-label="小車的車名或編號" placeholder="車名、編號或系列" autocomplete="off" enterkeyhint="done"></form>
  <h4 class="tm-h">台灣賣場</h4><div class="tm-s" data-r="0"></div><h4 class="tm-h">日本賣場</h4><div class="tm-s" data-r="1"></div>
  <a class="tm-go" href="${PAGE}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.8"/></svg>拍照查價</a>
  <p class="tm-n">拍照查價會開 Claude，認出小車後列出在賣的價格，查過的也存在那邊。</p>`;
const q = document.getElementById("tmQ");
const key = "tmQ1"; try { q.value = localStorage.getItem(key) || ""; } catch(e){}
function draw(){
  const v = q.value.trim().replace(/\s+/g, " "), bare = v.replace(/tomica|多美小汽車|多美|トミカ/gi, " ").replace(/\s+/g, " ").trim();
  let ja = bare; KEYS.forEach(k => { ja = ja.split(k).join(" " + JA[k] + " "); }); ja = [...new Set(ja.split(/\s+/).filter(Boolean))].join(" ");
  const word = ["tomica " + bare, "トミカ " + ja];
  box.querySelectorAll(".tm-s").forEach(d => { d.textContent = ""; SHOP.filter(s => s[1] === +d.dataset.r).forEach(s => {
    const a = document.createElement("a"); a.textContent = s[0]; a.href = s[2] + encodeURIComponent(word[s[1]].trim()); a.target = "_blank"; a.rel = "noopener noreferrer"; d.appendChild(a); }); });
}
q.addEventListener("input", () => { try { localStorage.setItem(key, q.value); } catch(e){} draw(); });
document.getElementById("tmF").addEventListener("submit", e => { e.preventDefault(); q.blur(); });
draw();
})();
