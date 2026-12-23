#!/usr/bin/env python3
"""收藏市價：每天從 TCGCSV（TCGplayer 市價的每日整理）抓一次，寫進 data/card-prices.json。
用法：python3 scripts/card_prices.py [--backfill 2026-10-02]
TCGCSV 的規則：要有自己的 User-Agent、一天同步一次、請求之間要停一下。
只加新的一天，不改舊紀錄；網站有問題或缺商品時保留原本的資料。"""
import argparse, datetime, json, os, subprocess, sys, tempfile, time, urllib.request
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
BASE, OUT = 'https://tcgcsv.com', 'data/card-prices.json'

def get(path):
    time.sleep(0.3)
    r = urllib.request.Request(BASE + path, headers={'User-Agent': 'FamilyCardLedger/1.0.0'})
    with urllib.request.urlopen(r, timeout=90) as f: return f.read()

def pick(raw, want):
    """一個系列的價格檔 → {商品編號: 市價}，只留要的；未拆封商品只有 Normal 一種"""
    return {str(p['productId']): p['marketPrice'] for p in json.loads(raw)['results']
            if p['productId'] in want and p.get('subTypeName') == 'Normal' and p.get('marketPrice')}

def put(hist, day, prices):
    for pid, v in prices.items():
        h = hist.setdefault(pid, [])
        if all(d != day for d, _ in h): h.append([day, v]); h.sort()

def main():
    a = argparse.ArgumentParser(); a.add_argument('--backfill'); a = a.parse_args()
    groups = {}
    for it in json.load(open('data/card-price-map.json', encoding='utf-8'))['items'].values():
        for c, g, p in it['ids']: groups.setdefault((c, g), set()).add(p)
    old = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}
    hist = old.get('history', {})
    if a.backfill:
        day, end = datetime.date.fromisoformat(a.backfill), datetime.datetime.now(datetime.timezone.utc).date()
        while day < end:
            d = day.isoformat(); day += datetime.timedelta(days=3)
            with tempfile.TemporaryDirectory() as t:
                try:
                    open(f'{t}/a.7z', 'wb').write(get(f'/archive/tcgplayer/prices-{d}.ppmd.7z'))
                    files = [f'{d}/{c}/{g}/prices' for c, g in groups]
                    subprocess.run(['7z', 'x', '-y', f'-o{t}', f'{t}/a.7z', *files], check=True, capture_output=True)
                except Exception as e: print('補歷史', d, '跳過', e); continue
                for (c, g), want in groups.items():
                    p = f'{t}/{d}/{c}/{g}/prices'
                    if os.path.exists(p): put(hist, d, pick(open(p, 'rb').read(), want))
            print('補歷史', d, sum(any(x[0] == d for x in h) for h in hist.values()))
    stamp = get('/last-updated.txt').decode().strip()
    n = 0
    for (c, g), want in groups.items():
        got = pick(get(f'/tcgplayer/{c}/{g}/prices'), want); n += len(got)
        put(hist, stamp[:10], got)
        for m in sorted(want - {int(k) for k in got}): print('今天沒有市價：', c, g, m)
    if not n: sys.exit('一個市價都沒抓到')
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
    json.dump({'updated_at': now.isoformat(timespec='seconds'), 'source_day': stamp[:10], 'source': 'TCGplayer 市價（TCGCSV 每日整理）',
               'history': dict(sorted(hist.items()))}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('完成', stamp, n, '項')

if __name__ == '__main__': main()
