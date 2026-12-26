#!/usr/bin/env python3
"""旅途記帳：買完傳一張就記一筆，一次多張也同樣處理，省掉逐筆寫 JSON、算列號、對格式。

流程（先用 Sheets get_values 讀「消費紀錄!A:P」存檔，當 --log）：
  1. add  <趟> --log log.json --in new.json      檢查、去重、補欄位；印出要寫進試算表的 range 和 values
  2. 照印出的內容呼叫一次 Sheets update_values（J 欄是 null＝跳過，不會蓋掉 NT$ 公式）
     不要用 append_values：NT$ 公式讓 1000 列都算有資料，會寫到第 1001 列。
  3. updatedRange 對就推，回覆貼「回覆」那行；sync_sheet.py --dry-run 留到「今天對帳」

其他：
  set   <趟> --log log.json --id ID 欄位=值 …    改一筆（total=+300 是累加；扭蛋、夾娃娃用這個）
  check <趟>                                     晚上對帳：待確認、西瓜卡應剩、每天合計
  use   <趟> [who=wife card=K suica=W|clear]     「接下來都用老婆的熊本熊」：之後沒寫的就套這個

new.json：[{date,time,store,store_zh,items:[{ja,zh,qty,price}],tax,total,who,card,suica,bal,cat,tax_free,notes,slug}]
  日期、金額、店名必填；who／card 沒寫也沒有 use 預設時留空，列為「待確認」，不猜。
  bal＝收據上印的西瓜卡餘額，會加進餘額稽核並馬上比對。
"""
import argparse, json, re, sys
from datetime import date
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from sync_sheet import CAT, CARD, WHO, SUICA, values, num

R = lambda m: {v: k for k, v in m.items()}
CAT_N, CARD_N, WHO_N, SUICA_N = R(CAT), R(CARD), R(WHO), R(SUICA)


def load(p, d=None):
    p = Path(p)
    return json.loads(p.read_text('utf-8')) if p.exists() else d


def save(p, d):
    Path(p).write_text(json.dumps(d, ensure_ascii=False, indent=1), 'utf-8')


def trip_info(folder):
    """旅程名稱與第一天，存在 ledger.json（跟試算表「旅程」分頁同名）"""
    c = load(f'{folder}/ledger.json')
    if not c:
        sys.exit(f'{folder}/ledger.json 不存在：先建 {{"trip":"札幌 2027/4","start":"2027-04-16","days":8,"use":{{}}}}')
    return c


def name_of(r):
    out = []
    for x in r.get('items') or []:
        n = x.get('zh') or x.get('ja') or ''
        out.append(n + (f" ×{x['qty']}" if (x.get('qty') or 1) > 1 else ''))
    return '；'.join(out) or r.get('store_zh') or r.get('store') or ''


def sheet_row(r, c, d):
    return [r['id'], c['trip'], d, r.get('time') or '', name_of(r), r.get('store_zh') or r.get('store') or '',
            CAT_N[r['cat']], 'JPY', r['total'], None, WHO_N.get(r.get('who'), ''), CARD_N.get(r.get('card'), r.get('card') or ''),
            False, bool(r.get('tax_free')), SUICA_N.get(r.get('suica'), ''), r.get('notes') or '']


def key(o):
    return (int(o['day'][1:]), o.get('time') or '12:00')


def expected(data, card, before=None):
    """這張西瓜卡帳上應剩多少（before 之前）；沒有確認過餘額回傳 None"""
    an = [a for a in (data.get('suica') or {}).get('anchors', []) if a['c'] == card and (before is None or key(a) < before)]
    if not an:
        return None
    last = max(an, key=key)
    return last['bal'] - sum(r['total'] for r in data['receipts'] if r.get('card') == 'S' and r.get('suica') == card
                             and key(r) > key(last) and (before is None or key(r) <= before))


def pending(r):
    p = [n for n, k in (('誰付', 'who'), ('付款方式', 'card')) if not r.get(k)]
    if r.get('card') == 'S' and not r.get('suica'):
        p.append('哪張西瓜卡')
    return p


def reply(r, fx):
    w = {'me': '我', 'wife': '老婆', 'both': '共同'}.get(r.get('who'))
    p = pending(r)
    return (f"✓ {r.get('store_zh') or r.get('store')} ¥{r['total']:,}（約 NT${round(r['total'] / fx):,}）" +
            ''.join('｜' + x for x in (w, CARD_N.get(r.get('card'), r.get('card'))) if x) + (f"　❓{'、'.join(p)}？" if p else ''))


def out_rows(rows, first):
    print(f'\n試算表：update_values 一次寫入\nrange: 消費紀錄!A{first}:P{first + len(rows) - 1}\nvalues:')
    print(json.dumps(rows, ensure_ascii=False))


def cmd_add(a, c, data):
    new, use, warn, rows = load(getattr(a, 'in')), c.get('use') or {}, [], []
    new = new if isinstance(new, list) else [new]
    log = values(a.log)
    ids = {r[0] for r in log if r and r[0]} | {r['id'] for r in data['receipts']}
    # 去重：店家、時間、品項、金額全同才跳過；只是 10 分鐘內同金額（連玩兩台夾娃娃很常見）照記但提醒
    mins = lambda t: int(t[:2]) * 60 + int(t[3:5]) if re.match(r'^\d\d:\d\d', t or '') else None
    have = [(r['day'], r['total'], mins(r.get('time')), r['id'], r.get('store_zh') or r.get('store'), name_of(r)) for r in data['receipts']]
    d0, fresh = date.fromisoformat(c['start']), []
    for n in new:
        nm = n.get('store_zh') or n.get('store')
        if not (n.get('date') and nm and isinstance(n.get('total'), (int, float))):
            sys.exit(f'缺日期、店名或金額，整批沒有寫入：{json.dumps(n, ensure_ascii=False)[:200]}')
        day = (date.fromisoformat(n['date']) - d0).days + 1
        if not 1 <= day <= c['days']:
            sys.exit(f"{nm} 的日期 {n['date']} 不在這趟裡，整批沒有寫入（出發前的花費記 prepaid）")
        r = {k: v for k, v in n.items() if k not in ('date', 'bal', 'slug', 'force') and v not in (None, '')}
        r['day'] = f'D{day}'
        # use 的預設只補「整組都沒寫」的：有寫卡別就不拿別張卡的西瓜卡代號來補
        if not r.get('card'):
            for k in ('who', 'card', 'suica'):
                if use.get(k) and not r.get(k):
                    r[k] = use[k]
        if r.get('card') and r['card'] not in CARD_N and r['card'] not in CARD:
            warn.append(f"⚠ {nm}：付款方式代號 {r['card']} 不在對照表，會照字面寫")
        r['card'] = CARD.get(r.get('card'), r.get('card'))
        r['who'] = WHO.get(r.get('who'), r.get('who'))
        if r['who'] is None and r.get('suica'):
            r['who'] = next((x['who'] for x in (data.get('suica') or {}).get('cards', []) if x['k'] == r['suica']), None)
        for k in ('card', 'who'):
            if not r[k]:
                r.pop(k)
        r['cat'] = CAT.get(n.get('cat'), n.get('cat'))
        if r['cat'] not in CAT_N:
            r['cat'] = 'other'; warn.append(f'⚠ {nm}：沒寫分類，先放「其他」')
        t = mins(r.get('time'))
        near = [h for h in have if h[0] == r['day'] and h[1] == r['total'] and (h[2] is None or t is None or abs(h[2] - t) <= 10)]
        same = next((h for h in near if h[2] == t and h[4] == nm and h[5] == name_of(r)), None)
        if same and not n.get('force'):
            warn.append(f"⏭ {nm} ¥{r['total']:,}：跟 {same[3]} 店家、時間、品項都一樣，跳過（真的是兩筆就加 \"force\": true）"); continue
        if near and not n.get('force'):
            warn.append(f"⚠ {nm} ¥{r['total']:,}：{near[0][4]} 十分鐘內有一筆同金額（{near[0][3]}），已照記，確認不是同一張")
        slug = re.sub(r'[^a-z0-9]+', '-', (n.get('slug') or n.get('store') or 'x').lower()).strip('-') or 'x'
        base = i = f"r{n['date'].replace('-', '')}-{(r.get('time') or '0000').replace(':', '')}-{slug[:24]}"
        k = 2
        while i in ids:
            i = f'{base}-{k}'; k += 1
        ids.add(i); r = {'id': i, **r}
        it = [x for x in r.get('items') or []]          # price 是單價
        s = sum((x.get('price') or 0) * (x.get('qty') or 1) for x in it)
        if it and all(x.get('price') is not None for x in it) and min(abs(r['total'] - s), abs(r['total'] - s - (r.get('tax') or 0))) > 2:
            warn.append(f"⚠ {nm}：品項加起來 ¥{s:,}（稅 {r.get('tax') or 0}），跟合計 ¥{r['total']:,} 對不上，回去看收據")
        have.append((r['day'], r['total'], t, i, nm, name_of(r))); data['receipts'].append(r); fresh.append((r, n))
    # 整批都放進去再比對西瓜卡，補記舊收據時順序不影響
    for r, n in fresh:
        if isinstance(n.get('bal'), (int, float)) and r.get('card') == 'S' and r.get('suica'):
            exp = expected(data, r['suica'], key(r))
            if exp is not None and exp != n['bal']:
                d = exp - n['bal']
                warn.append(f"⚠ 西瓜卡 {r['suica']}：{r['store_zh'] if r.get('store_zh') else r['store']} 收據餘額 ¥{n['bal']:,}，帳上應剩 ¥{exp:,}，" +
                            (f'少記 ¥{d:,}' if d > 0 else f'多記或有加值 ¥{-d:,}'))
            data.setdefault('suica', {}).setdefault('anchors', []).append(
                {'c': r['suica'], 'day': r['day'], 'time': r.get('time') or '12:00', 'bal': n['bal'], 'src': (r.get('store_zh') or r['store']) + ' 收據'})
    for r, n in fresh:
        rows.append(sheet_row(r, c, n['date']))
        p = pending(r)
        print(f"+ {r['day']} {r.get('time', '--:--')} {r.get('store_zh') or r['store']} ¥{r['total']:,}" + (f"  ❓待確認：{'、'.join(p)}" if p else ''))
    print('\n'.join(warn))
    if rows:
        save(f'{a.folder}/journal-data.json', data)
        out_rows(rows, max(i for i, r in enumerate(log) if r and r[0]) + 2)
        fx = data.get('fx') or 4.65
        print('\n回覆：')
        for r, _ in fresh:
            print(reply(r, fx))
        for d in dict.fromkeys(r['day'] for r, _ in fresh):
            t = sum(r['total'] for r in data['receipts'] if r['day'] == d)
            print(f'{d} 累計 ¥{t:,}（約 NT${round(t / fx):,}）')


def cmd_set(a, c, data):
    r = next((x for x in data['receipts'] if x['id'] == a.id), None)
    log = values(a.log)
    at = next((i for i, x in enumerate(log) if x and x[0] == a.id), None)
    if not r or at is None:
        sys.exit(f'找不到 {a.id}（網站 {bool(r)}／試算表 {at is not None}）')
    for kv in a.kv:
        k, v = kv.split('=', 1)
        if k == 'total':
            old = r['total']; r['total'] = old + int(v) if v[0] in '+-' else int(v)
            if len(r.get('items') or []) == 1:
                it = r['items'][0]
                if it.get('price') and it['price'] * (it.get('qty') or 1) == old and r['total'] % it['price'] == 0:
                    it['qty'] = r['total'] // it['price']      # 同單價：次數跟著加
                else:
                    it.update(qty=1, price=r['total'])
        elif k in ('who', 'card', 'suica', 'cat', 'time', 'store_zh', 'notes'):
            v = {'card': CARD, 'who': WHO, 'cat': CAT, 'suica': SUICA}.get(k, {}).get(v, v)
            if k == 'cat' and v not in CAT_N:
                sys.exit(f'沒有這個分類：{v}')
            r[k] = v
            if k == 'card' and v != 'S':
                r.pop('suica', None)
        else:
            sys.exit(f'不能改這個欄位：{k}')
    save(f'{a.folder}/journal-data.json', data)
    print(f"~ {r['id']} ¥{r['total']:,} {name_of(r)}", '❓待確認：' + '、'.join(pending(r)) if pending(r) else '')
    row = sheet_row(r, c, log[at][2])
    if len(r.get('items') or []) != 1:
        row[4] = log[at][4]      # 多品項：品名以試算表為準，不重寫
    out_rows([row], at + 1)


def cmd_check(a, c, data):
    rs = sorted(data['receipts'], key=key)
    p = [(r, pending(r)) for r in rs if pending(r)]
    print(f'待確認 {len(p)} 筆')
    for r, w in p:
        print(f"  {r['day']} {r.get('time', '')} {r.get('store_zh') or r.get('store')} ¥{r['total']:,}：{'、'.join(w)}  [{r['id']}]")
    for x in (data.get('suica') or {}).get('cards', []):
        e = expected(data, x['k'])
        print(f"西瓜卡 {x['n']}：" + ('還沒有餘額' if e is None else f'帳上應剩 ¥{e:,}'))
    days = {}
    for r in rs:
        days[r['day']] = days.get(r['day'], 0) + r['total']
    print('  '.join(f'{k} ¥{v:,}' for k, v in days.items()), f'| 共 {len(rs)} 筆 ¥{sum(days.values()):,}')
    print('預設：', c.get('use') or '沒有（沒說就列待確認）')


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest='cmd', required=True)
    for n in ('add', 'set', 'check', 'use'):
        q = sp.add_parser(n); q.add_argument('folder')
        if n in ('add', 'set'):
            q.add_argument('--log', required=True)
        if n == 'add':
            q.add_argument('--in', required=True)
        if n == 'set':
            q.add_argument('--id', required=True)
        if n in ('set', 'use'):
            q.add_argument('kv', nargs='*')
    a = ap.parse_args(); a.folder = a.folder.rstrip('/')
    c = trip_info(a.folder)
    if a.cmd == 'use':
        if a.kv:
            c['use'] = {} if a.kv == ['clear'] else dict(x.split('=', 1) for x in a.kv)
            save(f'{a.folder}/ledger.json', c)
        return print('預設：', c.get('use') or '沒有')
    data = load(f'{a.folder}/journal-data.json'); data.setdefault('receipts', [])
    {'add': cmd_add, 'set': cmd_set, 'check': cmd_check}[a.cmd](a, c, data)


if __name__ == '__main__':
    main()
