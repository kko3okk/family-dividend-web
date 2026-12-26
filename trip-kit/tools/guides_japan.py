#!/usr/bin/env python3
"""日本旅程共用的兩個視窗：退稅教學（2026/11/1 新制）、急用聯絡。
用法：python3 trip-kit/tools/guides_japan.py <趟資料夾>   重跑會整段替換 <!--JPGUIDES:BEGIN/END-->
新的一趟：在 TRIPS 加機場、飯店日文地址、駐外館處（都要查官方網站）。退稅規則來源：日本觀光廳免稅店網站，2026/12 查。"""
import html, sys
F = "font-family=\"system-ui,'PingFang TC',sans-serif\""
TRIPS = {
    "sapporo2027-trip": dict(
        airport="新千歲機場國際線 3 樓出發大廳", pick="先領 Airporter 寄來的行李箱", close="15:15",
        hotel="東急ステイ札幌大通", addr="札幌市中央区南2条西5丁目26-2",
        office="台北駐日經濟文化代表處 札幌分處", office_tel="011-222-2930", office_sos="080-1460-2568", nurse="011-272-7119"),
}
def svg(h, b): return f'<svg viewBox="0 0 320 {h}" {F}><rect width="320" height="{h}" fill="#F7F1E3"/>{b}</svg>'
def t(x, y, s, size=13, fill="#5D3713", w=700): return f'<text x="{x}" y="{y}" text-anchor="middle" fill="{fill}" font-size="{size}" font-weight="{w}">{html.escape(s)}</text>'
def box(x, y, w, h, s, ok=None, sub=""):
    bg, st, fg = {True: ("#DCFCE7", "#16A34A", "#14532D"), False: ("#fff", "#D1D5DB", "#6B7280"), None: ("#fff", "#8A6A45", "#5D3713")}[ok]
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{bg}" stroke="{st}" stroke-width="2.5"/>' + t(x + w/2, y + h/2 + (-2 if sub else 5), s, 13, fg) + (t(x + w/2, y + h/2 + 16, sub, 11, fg, 500) if sub else "")
def right(x, y): return f'<path d="M{x} {y} l22 0 M{x+14} {y-7} l8 7 l-8 7" stroke="#E11D48" stroke-width="4" fill="none" stroke-linecap="round"/>'
def step(n, title, pic, txt): return f'<div class="gs"><h4><i>{n}</i>{title}</h4>{pic}<p>{txt}</p></div>'
def tel(n, show=None): return f'<a href="tel:{n.replace("-", "")}"><b>{show or n}</b></a>'

def tax(c):
    S = [
        step(1, "結帳時拿護照，說要辦免稅", svg(100, box(15, 22, 135, 56, "護照＋商品", None, "同店同日未稅滿 ¥5,000") + right(155, 50) + box(182, 22, 123, 56, "先付含稅價", True, "離境才退")),
             '現在<b>不會當場扣稅</b>，收據上是含稅價，這是正常的。<br><span class="say">免税の手続きをお願いします</span>'),
        step(2, "問清楚錢怎麼退", svg(100, box(15, 22, 90, 56, "退信用卡") + box(115, 22, 90, 56, "機場領現金") + box(215, 22, 90, 56, "先登記")),
             '每家店不一樣，有的要現場掃 QR 登記，有的會收手續費。<br><span class="say">返金はいつ、どうやって受け取れますか？</span>'),
        step(3, "路上要吃、要用的，另外結帳", svg(100, box(15, 20, 140, 60, "帶回家的", True, "同一張免稅收據") + box(165, 20, 140, 60, "路上吃用的", False, "分開付，不辦免稅")),
             '海關是<b>一張收據一起看</b>。零食、藥、保養品只要在日本用掉一項，<b>那整張收據都不能退</b>。'),
        step(4, "前一晚把免稅品裝在同一箱", svg(100, box(15, 20, 140, 60, "免稅品＋收據", True, "放最上面") + box(165, 20, 140, 60, "衣服", False, "另一箱")),
             '被抽查時要當場拿出來，放一起最快。'),
        step(5, f"到{c['airport']}，先不要托運", svg(110, box(10, 26, 86, 56, "① 退稅", True, "掃護照") + right(101, 54) + box(130, 26, 86, 56, "② 托運") + right(221, 54) + box(250, 26, 62, 56, "③ 安檢")),
             f'{c["pick"]}，帶著<b>全部免稅品</b>去找「免稅手續」機台。<b>先托運就不能退了。</b>'),
        step(6, "機台掃護照，看要不要檢查", svg(100, box(15, 20, 140, 60, "不用檢查", True, "直接去托運") + box(165, 20, 140, 60, "要檢查", None, "帶商品給海關看")),
             '兩個人<b>各掃各的護照</b>，誰買的誰辦。也可以連機場專用 Wi-Fi，用 Visit Japan Web 辦。'),
        step(7, "照每家店的方式領錢", svg(90, box(60, 18, 200, 54, "信用卡退款／3 樓櫃檯", True)),
             '收據和退款畫面先拍照；回家後傳給 Claude，會補記一筆退稅。'),
        f'<div class="gs"><h4><i>!</i>卡關怎麼辦</h4><p>・找不到機台，給櫃台看：<br><span class="say">免税手続きの端末はどこですか？まだ荷物を預けていません。</span><br>・時間不夠：<b>{c["close"]} 前一定要到長榮報到櫃台</b>，趕不上就放棄退稅，先上飛機。<br>・買了之後弄丟或吃掉：直接跟海關說，不要硬掃。</p></div>']
    return '<template id="guide-taxfree" data-title="🧾 日本退稅｜2026/11 新制教學">\n' + "\n".join(S) + "\n</template>"

def sos(c):
    return f'''<template id="guide-sos" data-title="📞 急用聯絡｜給司機看的地址">
<div class="gs"><h4><i>1</i>回飯店：這頁給司機看</h4><p><span class="say">{c["hotel"]}<br>{c["addr"]}<br>までお願いします。</span></p></div>
<div class="gs"><h4><i>2</i>有生命危險</h4><p>救護車、火災 {tel("119")}｜警察 {tel("110")}<br><span class="say">救急車をお願いします。日本語が話せません。</span></p></div>
<div class="gs"><h4><i>3</i>不舒服，不確定要不要去醫院</h4><p>札幌醫療諮詢 {tel(c["nurse"], "#7119 或 " + c["nurse"])}（有中文，24 小時）<br>旅客熱線 {tel("050-3816-2787")}（有中文，24 小時）</p></div>
<div class="gs"><h4><i>4</i>護照不見、被捕、重大事故</h4><p>{c["office"]}<br>上班時間 {tel(c["office_tel"])}｜緊急 {tel(c["office_sos"])}（只接緊急事故）<br>護照不見先去警察局報案，再聯絡這裡。</p></div>
<div class="gs"><h4><i>5</i>保險</h4><p>國泰產險海外急難救助 <a href="tel:+886227551258"><b>+886-2-2755-1258</b></a><br>看病要留<b>診斷書和收據</b>；班機延誤要拿<b>延誤證明</b>。</p></div>
<div class="gs"><h4><i>!</i>打不出去怎麼辦</h4><p>只有上網功能的 eSIM <b>不能打一般電話</b>。請飯店櫃台或旁邊的人幫忙打，或開台灣門號漫遊撥號。</p></div>
</template>'''

d = sys.argv[1].rstrip("/"); c = TRIPS[d]; p = d + "/index.html"; s = open(p, encoding="utf-8").read()
B, E = "<!--JPGUIDES:BEGIN-->", "<!--JPGUIDES:END-->"
out = f"{B}\n{tax(c)}\n{sos(c)}\n{E}"
if B in s: s = s[:s.index(B)] + out + s[s.index(E) + len(E):]
else: s = s.replace('<script src="../trip-kit/shopsync.js', out + '\n<script src="../trip-kit/shopsync.js', 1); assert B in s
open(p, "w", encoding="utf-8").write(s); print("已更新", p)
