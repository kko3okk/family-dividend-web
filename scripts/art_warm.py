#!/usr/bin/env python3
"""「手繪暖色」的分頁插畫：重畫 art/warm/*.svg。貓的花色、車色改 CAT／CAR 再跑一次。全部原創手繪。"""
import os
CAR, CAT, PATCH, SCARF = "#d9493c", "#fffaf2", "#f0a04b", "#2c62a8"   # 花色、車色目前是假設
INK = "#2b2a33"

# 每個元件＝(色塊, 線稿)；色塊故意往右下偏一點，像印刷沒對準
def car():
    f = f'''<path d="M39 250C35 236 37 226 49 223L77 217C89 202 99 194 113 193L163 194C175 196 181 210 185 222C189 234 188 246 186 250Z" fill="{CAR}"/><path d="M86 217L102 201L120 199V216ZM126 199L160 200L171 216H126Z" fill="#cfe3f2"/><circle cx="69" cy="251" r="15" fill="#4a4753"/><circle cx="153" cy="251" r="15" fill="#4a4753"/>'''
    s = '''<path d="M52 247L34 246C30 232 32 222 44 219L72 213C84 198 94 190 108 189L158 190C170 192 176 206 180 218C184 230 183 242 181 246L166 247M81 248H135M82 213L98 197L116 195V212ZM122 195L156 196L167 212H122ZM119 216V242M126 222h8M36 228L46 226M174 222h7"/><circle cx="66" cy="248" r="14"/><circle cx="66" cy="248" r="5"/><circle cx="150" cy="248" r="14"/><circle cx="150" cy="248" r="5"/>'''
    return f, s
def cat():
    f = f'''<path d="M114 191C110 172 116 160 126 158C138 158 144 172 142 191ZM115 146V132L122 139C125 138 128 138 131 139L138 132V147C139 158 132 163 126 163C119 163 114 157 115 146Z" fill="{CAT}"/><path d="M126 139L138 131V147C133 148 128 145 126 139ZM130 166C139 168 143 180 142 191H132Z" fill="{PATCH}"/><path d="M113 160C120 165 131 165 138 160L139 167C131 171 120 171 113 167Z" fill="{SCARF}"/>'''
    s = '''<path d="M112 188C108 170 112 162 116 158M137 158C142 164 142 176 140 188M113 144V130L120 137C123 136 126 136 129 137L136 130V145C137 156 130 161 124 161C117 161 112 155 113 144ZM140 186C156 188 160 172 151 164M124 178v10M119 147v1.5M130 147v1.5M123 152h3M108 150L102 149M108 154L103 156M140 150L146 148M140 154L146 156"/>'''
    return f, s
def house():
    f = '''<path d="M211 260V172L268 120L331 170L332 260Z" fill="#fff6e2"/><path d="M196 178L269 108L348 176L330 178L268 126L212 178Z" fill="#5c86c4"/><path d="M307 140V116H321V154Z" fill="#d98a68"/><path d="M255 262V216C255 204 279 204 279 216V262Z" fill="#5c86c4"/><path d="M221 188h23v23h-23ZM296 188h23v23h-23Z" fill="#ffc85a"/>'''
    s = '''<path d="M206 256V168M326 166L327 256M190 174L264 104L343 171M302 136V112H316V147M250 256V212C250 200 274 200 274 212V256M268 234v2M216 184h23v23h-23ZM227 184v23M216 195h23M291 184h23v23h-23ZM302 184v23M291 195h23"/>'''
    return f, s
# 以下元件的地面在 y=256
def blossom():
    return ('<path d="M352 200C338 194 340 172 354 172C358 158 382 160 382 176C396 180 392 202 378 202Z" fill="#f7a8b4"/>',
            '<path d="M366 256V196M366 220L356 206M366 212L376 200M350 196C336 190 338 168 352 168C356 154 380 156 380 172C394 178 392 198 378 199"/>')
def pine():
    return '<path d="M4 262L20 206L38 262Z" fill="#7da77f"/>', '<path d="M0 258L16 202L34 258ZM16 222v40"/>'
def sleep():
    f = f'''<path d="M18 106C20 92 172 90 178 106C182 124 22 128 18 106Z" fill="#5c86c4"/><path d="M42 102C34 70 68 48 108 48C150 48 172 74 164 102C130 110 74 110 42 102Z" fill="{CAT}"/><path d="M104 48C146 46 172 70 165 98C146 96 122 78 104 48Z" fill="{PATCH}"/><path d="M40 82L38 62L51 69C56 67 64 67 69 69L82 62V84C82 98 72 104 61 104C48 104 40 96 40 82Z" fill="{CAT}"/><path d="M62 68L82 62V82C74 82 65 76 62 68Z" fill="{PATCH}"/>'''
    s = '''<path d="M14 102C16 94 26 92 38 90M162 90C170 92 176 96 175 104C172 120 20 122 14 102M74 58C84 48 94 45 106 45C148 45 168 72 161 96C156 104 100 106 84 100C94 92 120 98 128 90M37 80L35 59L48 66C53 64 61 64 66 66L79 59V81C79 95 69 101 58 101C45 101 37 93 37 80ZM45 82C48 86 51 86 53 82M62 82C65 86 68 86 70 82M56 89h4M33 86L25 84M33 91L26 93M83 86L90 84M83 91L90 93M98 30h9l-9 10h9M116 12h12l-12 14h12"/>'''
    return f, s
# 小物：原點在底部中央
def bell():
    return ('<path d="M-25 -22C-25 -56 31 -56 31 -22C31 -8 25 3 21 5H-15C-20 1 -25 -10 -25 -22Z" fill="#8fbf97"/>',
            '<path d="M-19 -46C-27 -76 25 -76 17 -46M-29 -26C-29 -58 27 -58 27 -26C27 -12 21 -2 17 0H-19C-25 -4 -29 -14 -29 -26ZM-8 -24H6"/>')
def pig():
    return ('<path d="M-40 -38C-40 -74 46 -74 48 -34C46 6 -40 8 -40 -34Z" fill="#ffc85a"/><circle cx="4" cy="-88" r="12" fill="#f0a04b"/>',
            '<path d="M-46 -42C-44 -78 40 -78 42 -40C42 -22 32 -14 26 -8L25 4H11L8 -7H-12L-15 4H-29L-30 -12C-40 -20 -46 -30 -46 -42ZM42 -50C58 -50 58 -32 48 -30M-14 -62H12M-27 -42v3M-46 -34C-54 -36 -54 -24 -44 -24"/><circle cx="0" cy="-92" r="12"/>')
def cards():
    return ('<path d="M-18 -68L28 -62L20 4L-26 -2Z" fill="#c3a9ea"/><path d="M-56 -52L-26 -60L-22 0L-40 4Z" fill="#ffc85a"/>',
            '<path d="M-24 -74L22 -68L14 -2L-32 -8ZM-32 -60L-60 -54L-46 4L-14 -4M0 -54L5 -42L17 -40L8 -31L10 -19L-1 -25L-12 -21L-9 -33L-17 -41L-5 -43Z"/>')
def coins(n):
    f = s = ""
    for i in range(n):
        y = -10 * i
        f += f'<ellipse cx="4" cy="{y-2}" rx="22" ry="7" fill="#ffc85a"/>'
        s += f'<path d="M-22 {y-6}C-22 {y-15} 22 {y-15} 22 {y-6}C22 {y+3} -22 {y+3} -22 {y-6}Z"/>'
    return f, s

def put(o, x=0, y=0, k=1.5):
    t = f'transform="translate({x} {y}) scale({k})"'
    return f'<g {t}>{o[0]}</g>', f'<g {t} stroke-width="{2.4 if k > 1.2 else 3}">{o[1]}</g>'
def cloud(x, y, k=1.5):
    return put(("", '<path d="M0 0C-10 0 -12 -14 0 -14C2 -26 20 -26 22 -16C34 -20 40 -2 28 0C20 2 8 2 0 0"/>'), x, y, k)

G = 372                        # 地面
def at(o, x, k=1.5): return put(o, x, round(G - 256 * k, 1), k)      # 地面在 256 的元件
def sit(x, k=2.0): return put(cat(), x - 124 * k, round(G + 4 - 189 * k, 1), k)   # 坐在地上的貓
def on(o, x, k=1.3): return put(o, x, G + 6, k)                      # 原點在底部的小物
SCENES = {
 # 手機只看得到中間約 x 313–887，主角放這裡；兩邊給電腦看
 "home":   [at(car(), 318), at(cat(), 318), at(house(), 330), at(blossom(), 330), at(pine(), 60), at(pine(), 130, 1.2), at(blossom(), 420), at(pine(), 1090), cloud(180, 170), cloud(1010, 140)],
 "fin":    [cloud(420, 170), sit(500), on(pig(), 670, 1.5), on(coins(3), 770), on(coins(5), 835), at(blossom(), -330), at(house(), 640, 1.3), at(pine(), 120), cloud(900, 150)],
 "health": [cloud(700, 170), put(sleep(), 350, 196, 1.55), on(bell(), 740, 1.45), on(bell(), 830, 1), at(pine(), 110), at(blossom(), -340), at(blossom(), 460), at(pine(), 930), cloud(190, 150)],
 "travel": [cloud(400, 165), cloud(660, 150), at(car(), 400, 1.6), at(cat(), 400, 1.6), at(blossom(), 220), at(blossom(), -190), at(pine(), 930), at(pine(), 1010, 1.2), at(blossom(), -400), at(pine(), 60)],
 "tcg":    [cloud(680, 165), sit(500), on(cards(), 660, 1.5), on(cards(), 800, 1.1), at(blossom(), -330), at(house(), 640, 1.3), at(pine(), 110), cloud(200, 150)],
}
def svg(items, sun=838):
    fills = "".join(i[0] for i in items); lines = "".join(i[1] for i in items)
    grass = "".join(f"M{x} {386 + (x * 7) % 9}l7 -8" for x in range(30, 1200, 73))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#ffd2b8"/><stop offset="1" stop-color="#ffeadf"/></linearGradient><filter id="w" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter></defs><path d="M0 0H1200V400H0Z" fill="url(#s)"/><g filter="url(#w)"><circle cx="{sun}" cy="150" r="30" fill="#ff9e6e"/><path d="M-20 {G+6}C240 {G-8} 640 {G+14} 1220 {G}V420H-20Z" fill="#b9cfa6"/>{fills}<g fill="none" stroke="{INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="{sun - 5}" cy="146" r="30"/><path d="M-20 {G}C240 {G-12} 640 {G+8} 1220 {G-6}"/><path d="{grass}"/>{lines}</g></g></svg>'''
if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "art", "warm")
    os.makedirs(out, exist_ok=True)
    for k, v in SCENES.items():
        open(os.path.join(out, k + ".svg"), "w").write(svg(v, 590 if k == "home" else 838))
