#!/usr/bin/env python3
"""把 Google 試算表《旅遊消費紀錄》的帳同步到某一趟的 journal-data.json（網站只是顯示用）。

主帳在 Google 試算表；網站的刷卡頁、手帳收據、消費總結讀 journal-data.json，
所以每次記帳、改帳或使用者說「同步消費」時，Claude：
  1. 用 Sheets get_values 讀「消費紀錄!A:P」和「旅程!A:I」，各存成 JSON 檔（工具回傳的原樣即可）
  2. python3 trip-kit/tools/sync_sheet.py <趟資料夾> --log log.json --trips trips.json [--dry-run]
  3. 看輸出的差異，沒問題就 commit、push

規則：
  - 以「來源ID」對應；試算表有、網站沒有 → 新增（預付進 prepaid，其他進 receipts）
  - 試算表沒有、網站有 → 從網站刪掉（輸出會列出來）
  - 金額、分類、誰付、付款方式、免稅、西瓜卡、備註、店家以試算表為準
  - 品項：預付直接用試算表；收據只有一個品項時改中文品名，多個品項時保留網站原本的明細（日文、單價）
  - NT$ 欄是試算表公式，不寫回網站
"""
import argparse, json, re, sys
from datetime import date

CAT = {'餐飲': 'food', '超商超市': 'conv', '購物': 'shop', '遊樂扭蛋': 'play', '交通': 'trans',
       '住宿': 'stay', '景點門票': 'sight', '其他': 'other'}
CARD = {'uniopen': 'U', '熊本熊卡': 'K', '玉山 PayPay': 'KP', '吉鶴 Apple Pay': 'J', '老婆 JCB': 'W',
        'CUBE': 'CUBE', 'Suica': 'S', '現金': 'C', 'ANA Pay': 'ANA'}
WHO = {'Chang': 'me', '老婆': 'wife', '共同': 'both'}
SUICA = {'A 我的消費用': 'A', 'B 我的搭車用': 'B', '老婆的': 'W', '我的第三張': 'S3',
         '老婆的第二張': 'W2', '老婆的第三張': 'W3'}
COLS = ['id', 'trip', 'date', 'time', 'name', 'store', 'cat', 'cur', 'amount', 'twd', 'who', 'card',
        'prepaid', 'tax_free', 'suica', 'note']


def values(path):
    d = json.load(open(path, encoding='utf-8'))
    if isinstance(d, dict):
        d = d.get('values', d.get('content', {}).get('values', []))
    return d


def num(s):
    s = str(s or '').replace(',', '').replace('¥', '').replace('$', '').strip()
    try:
        f = float(s)
        return int(f) if f == int(f) else f
    except ValueError:
        return None


def truthy(s):
    return str(s).strip().upper() == 'TRUE'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('folder')
    ap.add_argument('--log', required=True, help='消費紀錄!A:P 的 get_values 結果')
    ap.add_argument('--trips', required=True, help='旅程!A:I 的 get_values 結果')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    folder = a.folder.rstrip('/')

    trips = values(a.trips)
    trip = next((r for r in trips[1:] if len(r) > 7 and r[7].strip().rstrip('/') == folder), None)
    if not trip:
        sys.exit(f'「旅程」分頁找不到網站資料夾 {folder}')
    tname, start = trip[0], trip[1]
    d0 = date.fromisoformat(start)

    rows = []
    for r in values(a.log)[1:]:
        r = (r + [''] * 16)[:16]
        if r[0].strip() and r[1].strip() == tname:
            rows.append(dict(zip(COLS, [c.strip() if isinstance(c, str) else c for c in r])))

    p = f'{folder}/journal-data.json'
    data = json.load(open(p, encoding='utf-8'))
    rec = {x['id']: x for x in data.get('receipts', [])}
    pre = {x['id']: x for x in data.get('prepaid', [])}
    seen, log = set(), []

    for s in rows:
        i = s['id']; seen.add(i)
        amt = num(s['amount'])
        if truthy(s['prepaid']):
            x = pre.get(i)
            if x is None:
                x = {'id': i}; data.setdefault('prepaid', []).append(x); pre[i] = x; log.append(f'+ 預付 {i} {s["name"]} {amt}')
                rec.pop(i, None)
            new = {'name': s['name'], 'cat': CAT.get(s['cat'], 'other'), 'amount': amt, 'cur': s['cur'] or 'TWD',
                   'who': WHO.get(s['who'], s['who']) or None, 'card': s['card'] or None, 'note': s['note'] or None}
        else:
            x = rec.get(i)
            if x is None:
                dd = date.fromisoformat(s['date']) if s['date'] else d0
                x = {'id': i, 'day': f'D{(dd - d0).days + 1}', 'items': [{'zh': s['name'], 'qty': 1, 'price': amt}]}
                data.setdefault('receipts', []).append(x); rec[i] = x; log.append(f'+ 收據 {i} {s["name"]} ¥{amt}')
            items = x.get('items') or []
            if len(items) <= 1:
                it = items[0] if items else {'qty': 1}
                it['zh'] = re.sub(r' ×\d+$', '', s['name'])
                if it.get('qty', 1) == 1:
                    it['price'] = amt
                x['items'] = [it]
            new = {'time': s['time'] or None, 'store_zh': s['store'] or None, 'cat': CAT.get(s['cat'], 'other'),
                   'total': amt, 'who': WHO.get(s['who'], s['who']) or None, 'card': CARD.get(s['card'], s['card']) or None,
                   'tax_free': truthy(s['tax_free']), 'suica': SUICA.get(s['suica'], s['suica']) or None,
                   'notes': s['note'] or None}
        for k, v in new.items():
            if v is None:
                if k in x and x[k] not in (None, ''):
                    log.append(f'~ {i} {k}: {x[k]!r} → （清空）'); x.pop(k)
                continue
            if x.get(k) != v:
                if k in x:
                    log.append(f'~ {i} {k}: {x.get(k)!r} → {v!r}')
                x[k] = v

    for lst in ('receipts', 'prepaid'):
        keep = []
        for x in data.get(lst, []):
            if x['id'] in seen:
                keep.append(x)
            else:
                log.append(f'- {lst} {x["id"]}（試算表已刪）')
        data[lst] = keep

    # 旅程預算（行程頁 budget.js 用）：匯率、預算、最近一趟已結束的總花費
    def money(r, i):
        return num(r[i].replace(',', '')) if len(r) > i and isinstance(r[i], str) and r[i].strip() else None
    ended = sorted((r for r in trips[1:] if len(r) > 8 and r[8].strip() == '已結束' and r[1] < start and money(r, 5)), key=lambda r: r[1])
    meta = {'fx': money(trip, 3), 'budget': money(trip, 4),
            'budget_ref': {'name': ended[-1][0], 'total': money(ended[-1], 5)} if ended else None}
    for k, v in meta.items():
        if data.get(k) != v:
            log.append(f'~ 旅程 {k}: {data.get(k)!r} → {v!r}')
            if v is None:
                data.pop(k, None)
            else:
                data[k] = v

    print('\n'.join(log) or '沒有差異')
    if log and not a.dry_run:
        data['updated'] = date.today().isoformat()
        json.dump(data, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(f'已寫入 {p}')


if __name__ == '__main__':
    main()
