#!/usr/bin/env python3
"""旅遊儀表板的地點風景：重畫 art/places/*.svg（平塗色塊、沒有外框線，全部自己畫，不放網路照片）。
新地點：在 S 加一個場景，再把 trips.json／next-trips.json 的 art 填成那個名字。畫布 400×300，主角放中間 x 110–290（卡片會裁左右）。"""
import os, math, random
def P(d, f, o=1): return f'<path d="{d}" fill="{f}"' + (f' opacity="{o}"' if o != 1 else '') + '/>'
def R(x, y, w, h, f, r=0, o=1): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" opacity="{o}"/>'
def C(x, y, r, f, o=1): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" opacity="{o}"/>'
def L(d, c, w=2): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def ridge(seed, y, amp, f, step=40):
    r = random.Random(seed); pts = [(x, y - r.random() * amp) for x in range(-40, 481, step)]
    d = f'M-40 300L{pts[0][0]} {pts[0][1]:.0f}'
    for (a, b), (c, e) in zip(pts, pts[1:]): d += f'C{(a+c)/2:.0f} {b:.0f} {(a+c)/2:.0f} {e:.0f} {c} {e:.0f}'
    return P(d + 'L480 300Z', f)
def city(seed, y, lo, hi, f, win=None):
    r = random.Random(seed); s = ''; x = -5
    while x < 400:
        w = r.randint(16, 32); h = r.randint(lo, hi); s += R(x, y - h, w, h + 90, f)
        if win: s += ''.join(R(x + 4 + i * 7, y - h + 7 + j * 11, 3, 5, win, 0, .75) for i in range((w - 6) // 7) for j in range(h // 11) if r.random() < .42)
        x += w + r.randint(0, 3)
    return s
def tree(x, y, k, a, b): return R(x - 2 * k, y - 20 * k, 4 * k, 24 * k, '#5b3a3a') + C(x, y - 34 * k, 18 * k, a) + C(x - 13 * k, y - 25 * k, 13 * k, a) + C(x + 14 * k, y - 26 * k, 13 * k, b) + C(x + 4 * k, y - 42 * k, 11 * k, b)
def water(y, a, b): return R(0, y, 400, 300 - y, a) + ''.join(R((i * 73) % 380, y + 9 + i * 7, 26 + i * 5 % 40, 2, b, 1, .55) for i in range(11))
def roof(x, y, w, h, f): return P(f'M{x-w/2-9} {y+h}C{x-w/2+4} {y+h-3} {x-w/2+8} {y+4} {x-w/2+14} {y}H{x+w/2-14}C{x+w/2-8} {y+4} {x+w/2-4} {y+h-3} {x+w/2+9} {y+h}Z', f)
S = {
 'sapporo': ('#7fa9dc', '#fbd3cd', lambda: C(292, 78, 24, '#fff3d6') + P('M-20 220L70 96L112 142L168 74L262 180L320 126L430 220Z', '#8fa6cf') + P('M70 96L48 127L62 122L73 132L84 120L97 126ZM168 74L142 106L156 101L168 114L181 100L200 111ZM320 126L302 143L315 141L324 149L342 145Z', '#fff') + ridge(3, 210, 26, '#6e84ad')
    + city(8, 236, 18, 48, '#58658f', '#ffe1a3') + P('M196 238L206 92H210L220 238H211L208 180L205 238Z', '#d9593f') + R(197, 150, 22, 13, '#ffd98a', 2) + R(207, 72, 2, 22, '#d9593f') + R(192, 196, 32, 5, '#b8432e')
    + R(-5, 240, 410, 60, '#5d7f63') + tree(96, 262, 1.35, '#f6b3c3', '#fbd0d9') + tree(306, 268, 1.6, '#f3a2b7', '#fac6d2') + tree(32, 280, 1.5, '#f3a2b7', '#fbd0d9') + tree(376, 270, 1.1, '#f6b3c3', '#fbd0d9')),
 'tokyo': ('#3b3f7d', '#f59a7c', lambda: C(120, 118, 26, '#ffd9a0') + city(4, 214, 30, 92, '#7c5b86') + city(21, 246, 24, 70, '#4b3d6b', '#ffd98a')
    + P('M200 40L206 98L224 170L250 264H232L214 200H186L168 264H150L176 170L194 98Z', '#f0593e') + P('M200 40L206 98L224 170L250 264H232L214 200H200Z', '#d1432d') + R(178, 160, 44, 11, '#fff2e0', 2) + R(190, 104, 20, 7, '#fff2e0', 2) + R(199, 18, 2, 26, '#fff2e0') + L('M181 188L219 171M219 188L181 171', '#fff2e0', 1.5) + city(33, 282, 12, 34, '#2c2549', '#ffe6ab')),
 'kobe': ('#2f5c97', '#ffc9a3', lambda: C(104, 124, 22, '#fff0cc') + ridge(7, 196, 74, '#5d83a8') + ridge(12, 208, 34, '#3f6788') + city(15, 224, 14, 50, '#2f4d72', '#ffe1a3') + water(226, '#28557f', '#ffd3ae')
    + ''.join(L(f'M{186+i*7} 78L{214-i*7} 232', '#e5523d', 2.6) for i in range(5)) + ''.join(L(f'M{200-w} {y}H{200+w}', '#e5523d', 2.6) for y, w in ((78, 15), (110, 8), (155, 1), (200, 8), (232, 15))) + R(180, 68, 40, 12, '#fff', 3) + R(196, 50, 3, 18, '#fff')
    + P('M262 230C268 206 288 196 312 196C300 210 306 222 322 230Z', '#f4f7fa') + P('M286 230C294 210 316 200 340 204C330 214 334 224 344 230Z', '#d8e3ec')),
 'sendai': ('#8cc3dd', '#fdf0d8', lambda: C(292, 86, 26, '#fff') + ridge(9, 172, 22, '#a9c8d2') + water(176, '#5ba0b8', '#eaf7f8')
    + ''.join(P(f'M{x-w} {y}C{x-w+4} {y-h} {x-w*.4} {y-h-7} {x} {y-h-4}C{x+w*.5} {y-h-8} {x+w-4} {y-h+4} {x+w} {y}Z', '#efe0c2') + ''.join(C(x - w * .7 + i * w * .35, y - h - 8 - (i % 2) * 7, w * .27, ('#3f7d5a', '#2f6a4c')[i % 2]) for i in range(5)) for x, y, w, h in ((84, 200, 30, 15), (318, 196, 26, 12), (212, 234, 60, 30), (48, 278, 46, 20), (356, 280, 42, 24)))
    + R(224, 172, 3, 22, '#c74e35') + roof(225, 164, 30, 9, '#c74e35')),
 'kyoto': ('#f3a26c', '#fbe5c8', lambda: C(278, 92, 28, '#fff4db') + ridge(5, 206, 64, '#c98a6c') + ridge(18, 226, 40, '#9a5f58')
    + ''.join(roof(200, y, w, 15, '#54333c') + R(200 - w / 2 + 14, y + 15, w - 28, 19, '#b5452f') + R(200 - w / 2 + 6, y + 31, w - 12, 4, '#7c2f27') for y, w in ((76, 76), (111, 90), (146, 104), (181, 118), (216, 134))) + R(198, 42, 4, 34, '#54333c')
    + tree(82, 282, 1.9, '#d6492f', '#ec7a3c') + tree(322, 286, 2, '#e2672f', '#f3a13f') + tree(20, 290, 1.4, '#ec7a3c', '#f3a13f') + tree(386, 288, 1.5, '#d6492f', '#ec7a3c')),
 'osaka': ('#f7b48a', '#fdebcf', lambda: C(110, 90, 26, '#fff4db') + city(2, 214, 20, 60, '#d99c86')
    + P('M112 276L132 214H268L288 276Z', '#8d8a92') + L('M124 238H276M120 256H280M160 214V238M210 214V238M186 238V256M240 238V256', '#74717b', 1.6)
    + ''.join(R(200 - w / 2 + 12, y + 16, w - 24, 22, '#fdf8ee') + roof(200, y, w, 17, '#3f7d74') + R(200 - w / 2 + 18, y + 23, w - 36, 5, '#c9a24a') for y, w in ((180, 128), (142, 100), (104, 72))) + P('M170 104L166 92L176 98ZM230 104L234 92L224 98Z', '#e0b04a')
    + water(276, '#6fa3a5', '#d9efe9') + tree(62, 278, 1.3, '#6b9a5e', '#8ab573') + tree(340, 278, 1.4, '#6b9a5e', '#8ab573')),
 'fukuoka': ('#27346b', '#e98a86', lambda: C(96, 80, 18, '#fff0cc') + city(6, 220, 24, 72, '#4a4377', '#ffd98a') + water(222, '#2b2f60', '#ffb46b')
    + R(110, 196, 180, 40, '#7a3f33') + ''.join(R(118 + i * 34, 186, 28, 34, ('#e0563e', '#fff2dc')[i % 2], 2) for i in range(5)) + roof(200, 160, 196, 24, '#342a4d') + ''.join(C(116 + i * 28, 176, 7, '#ffcf73') + C(116 + i * 28, 176, 12, '#ffcf73', .25) for i in range(7))),
 'taipei': ('#6fa8b8', '#fde2bd', lambda: C(110, 96, 26, '#fff4db') + ridge(14, 208, 60, '#7fa08c') + city(19, 236, 18, 54, '#557a78', '#ffe6ab')
    + ''.join(P(f'M{200-15} {y}L{200-21} {y-20}H{200+21}L{200+15} {y}Z', ('#3f8f86', '#4ba197')[i % 2]) for i, y in enumerate(range(236, 96, -20))) + R(190, 82, 20, 16, '#3f8f86') + R(198.500, 48, 3, 36, '#3f8f86') + ridge(22, 268, 16, '#47705a')),
 'fuji': ('#7aa6d8', '#fbd9d0', lambda: C(96, 88, 22, '#fff4db') + P('M20 214C110 176 146 92 176 74H224C254 92 290 176 380 214Z', '#5f7fb2') + P('M176 74H224C236 82 246 98 256 116L242 110L232 126L218 108L204 128L190 110L176 126L166 110L146 114C156 96 166 82 176 74Z', '#fff')
    + water(212, '#7ba7cd', '#fff') + ridge(8, 224, 12, '#4d6d72') + tree(74, 282, 2, '#f3a2b7', '#fbd0d9') + tree(336, 288, 2.1, '#f6b3c3', '#fbd0d9')),
}
if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'art', 'places'); os.makedirs(out, exist_ok=True)
    for k, (a, b, f) in S.items():
        open(os.path.join(out, k + '.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="{a}"/><stop offset=".8" stop-color="{b}"/></linearGradient></defs><path fill="url(#s)" d="M0 0h400v300H0z"/>{f()}</svg>')
