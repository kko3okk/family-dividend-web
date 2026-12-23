#!/usr/bin/env python3
"""網站上傳前檢查。用法：python3 scripts/check_site.py [--base <git 版本>]
每次推送由 .github/workflows/check.yml 自動跑；有「錯誤」就失敗（GitHub 會寄信），「提醒」只列出來。"""
import argparse, glob, json, os, re, subprocess, sys, tempfile
from datetime import date

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ERR, WARN = [], []
err, warn = ERR.append, WARN.append
rd = lambda p: open(p, encoding='utf-8').read()

ap = argparse.ArgumentParser(); ap.add_argument('--base', default=''); a = ap.parse_args()
files = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True).stdout.split('\n')
files = [f for f in files if f and os.path.exists(f)]
html = [f for f in files if f.endswith('.html')]

# 1. JSON 讀得開（data/ 大檔由排程產生，不在這裡驗）
for f in files:
    if f.endswith('.json') and (not f.startswith(('data/', 'research/', 'paper/', 'sim/')) or f in ('data/cards.json', 'data/card-prices.json', 'data/card-price-map.json', 'data/ai_tag.json')):
        try: json.loads(rd(f))
        except Exception as e: err(f'{f}：JSON 壞掉（{e}）')

# 2. JS 語法（獨立檔＋頁面內的 script）
def js_ok(code, name):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t: t.write(code)
    r = subprocess.run(['node', '--check', t.name], capture_output=True, text=True); os.unlink(t.name)
    if r.returncode: err(f'{name}：JS 語法錯誤 {r.stderr.strip().splitlines()[-3:]}')
for f in files:
    if f.endswith('.js') and not f.startswith('vendor/') and not f.endswith('icons.template.js'):
        src = rd(f)
        if not re.search(r'^\s*(import|export)\s', src, re.M): js_ok(src, f)

icons = rd('trip-kit/icons.js')
trips = json.loads(rd('trips.json'))['trips']
active = {t['path'] for t in trips if t['end'] >= date.today().isoformat()}
ver = {}
for f in html:
    s = rd(f)
    for i, m in enumerate(re.finditer(r'<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>', s, re.S)):
        if 'json' not in m[1] and 'module' not in m[1]: js_ok(m[2], f'{f} 第 {i+1} 段 script')
    body = re.sub(r'<(script|style)\b.*?</\1>', '', s, flags=re.S)
    # 3. 重複編號
    for attr in ('data-k', 'id'):
        ks = re.findall(rf'<[a-zA-Z][^>]*\s{attr}="([^"]+)"', body)
        d = sorted({k for k in ks if ks.count(k) > 1})
        if d: (err if attr == 'data-k' else warn)(f'{f}：{attr} 重複 {d[:6]}')
    # 4. 外部程式：不能直接載入別的網站的 JS（同一頁讀得到 GitHub Token）
    for u in re.findall(r'<script[^>]*src="(https?:)?//[^"]+"[^>]*>|\.src\s*=\s*[\'"](https?:)//', s):
        err(f'{f}：載入外部程式，請把檔案放進 vendor/')
    # 5. 門禁、圖示要在 head
    if f != 'dividend-journey-map/index.html' and not re.search(r'<script src="(\.\./)*gate\.js\?v=', s): err(f'{f}：沒有載入 gate.js')
    # 6. 本機檔案存在、版本號一致
    for u in re.findall(r'<(?:script|link|img)[^>]*(?:src|href)="([^"#]+)"', body + ''.join(re.findall(r'<script[^>]*src="[^"]+"[^>]*>', s))):
        if re.match(r'(https?:|//|data:|blob:)', u) or '${' in u or "'" in u: continue
        path, _, q = u.partition('?')
        p = os.path.normpath(os.path.join(os.path.dirname(f), path))
        if not os.path.exists(p): err(f'{f}：找不到檔案 {path}')
        elif q.startswith('v='): ver.setdefault(p, {}).setdefault(q[2:], []).append(f)
    # 7. 進行中／下一趟
    if any(f.startswith(p) for p in active):
        miss = sorted({e for e in re.findall('[\U0001F300-\U0001FAFF]', body) if e not in icons})
        if miss: err(f'{f}：這些 emoji 還沒有圖示 {" ".join(miss)}')
        if body.count('<div') != body.count('</div>'): err(f'{f}：<div> 開關數量不一樣')
        for l in s.split('\n'):
            m = re.search(r'data-k="(d\d+-\d+)"', l); l = re.sub(r'<div class="altbox">.*?</div>', '', l)   # 備案的分數不算
            if m and 't-food' in l and not re.search(r'Tabelog[^\d]{0,6}\d\.\d\d', l): err(f'{f}：{m[1]} 是吃的，但沒有 Tabelog 分數')
for p, vs in ver.items():
    if len(vs) > 1: err(f'{p}：各頁版本號不一致 { {v: len(x) for v, x in vs.items()} }')

# 8. 首頁版本號
v1 = re.search(r'APP_VERSION="([^"]+)"', rd('index.html'))[1]; v2 = json.loads(rd('version.json'))['version']
if v1 != v2: err(f'APP_VERSION（{v1}）和 version.json（{v2}）不一樣')

# 9. 改了程式卻沒改 ?v=
if a.base and not subprocess.run(['git', 'cat-file', '-e', a.base + '^{commit}'], capture_output=True).returncode:
    ch = subprocess.run(['git', 'diff', '--name-only', a.base, '--', '*.js', '*.css'], capture_output=True, text=True).stdout.split()
    for p in ch:
        for v, pages in ver.get(p, {}).items():
            old = subprocess.run(['git', 'show', f'{a.base}:{pages[0]}'], capture_output=True, text=True).stdout
            if re.search(re.escape(os.path.basename(p) + '?v=' + v) + r'"', old): err(f'{p} 有改，但版本號還是 ?v={v}')

# 10. 不小心放進金鑰
for f in files:
    if f.endswith(('.html', '.js', '.json', '.md', '.py', '.yml', '.css')) and os.path.getsize(f) < 1_500_000:
        if re.search(r'gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk-ant-[A-Za-z0-9-]{20,}|AIza[0-9A-Za-z_-]{35}', rd(f)): err(f'{f}：看起來有金鑰或 Token')

# 11. 期限清單
ids = {t['id'] for t in trips}
for x in json.loads(rd('deadlines.json'))['items']:
    try: date.fromisoformat(x['date'])
    except Exception: err(f'deadlines.json：{x.get("id")} 日期格式不對')
    if x.get('trip') and x['trip'] not in ids: err(f'deadlines.json：{x["id"]} 的 trip 不在 trips.json')

for w in WARN: print('提醒', w)
for e in ERR: print('錯誤', e)
print(f'檢查 {len(html)} 個頁面：{len(ERR)} 個錯誤、{len(WARN)} 個提醒')
sys.exit(1 if ERR else 0)
