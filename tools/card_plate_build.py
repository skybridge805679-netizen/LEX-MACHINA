"""카드 이름 띠·문구판 그림 → 늘려 써도 안 일그러지는 조각 그림(9-slice)
   python3 tools/card_plate_build.py <후보 폴더>
NAI로 뽑은 판 그림(흰 바탕은 이미 투명, 2026.12.03 후보는 저장소 밖)에서
 · 이름 띠 pn_<등급>: 왼쪽·오른쪽 끝 장식은 그대로, 가운데는 장식 없는 한 줄을 뽑아 늘림(가로 3조각)
 · 문구판 pb_<등급>: 네 모서리 장식은 그대로, 네 변·가운데는 장식 없는 한 줄·한 칸을 뽑아 늘림(9조각)
결과 assets/ui-card/pn_*.webp·pb_*.webp — CSS border-image로 쓴다(engine/tcg.css, 조각 크기 SL_PN·SL_PB).
"""
import os, sys
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui-card')
SL_PN = 96   # 이름 띠 끝 장식 폭(px, 결과 그림 기준), 높이는 120
SL_PB = 72   # 문구판 모서리(px)
M = 8        # 늘릴 가운데 조각 크기
# 등급: (이름 띠 후보, 문구판 후보, 이름 띠에서 쓸 가로 범위 %)
PICK = {
    'r':   ('pn_r__0', 'pb_r__0', None),
    'sr':  ('pn_sr__0', 'pb_sr__0', None),
    'ssr': ('pn_ssr__1', 'pb_ssr__0', None),
    'ur':  ('pn_ur__1', 'pb_ur__1', None),
    't1':  ('pn_t1__0', 'pb_t1__1', None),
    't2':  ('pn_t2__1', 'pb_t2__1', None),
    't3':  ('pn_t3__1', 'pb_t3__0', (19.5, 80.5)),   # 양 끝 큰 메달은 빼고 가운데 판만
}


def trim(im):
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    return im.crop(a.getbbox())


def name_plate(src, crop):
    im = Image.open(src).convert('RGBA')
    if crop:
        W, H = im.size
        im = im.crop((int(W * crop[0] / 100), 0, int(W * crop[1] / 100), H))
    im = trim(im)
    W, H = im.size
    im = im.resize((round(W * 120 / H), 120), Image.LANCZOS)
    W, H = im.size
    cap = SL_PN
    out = Image.new('RGBA', (cap * 2 + M, H))
    out.paste(im.crop((0, 0, cap, H)), (0, 0))
    out.paste(im.crop((W - cap, 0, W, H)), (cap + M, 0))
    mid = im.crop((W // 2 - 1, 0, W // 2 + 1, H)).resize((M, H))
    out.paste(mid, (cap, 0))
    return out


def text_panel(src):
    im = trim(Image.open(src).convert('RGBA'))
    W, H = im.size
    k = 360 / min(W, H)
    im = im.resize((round(W * k), round(H * k)), Image.LANCZOS)
    W, H = im.size
    c = SL_PB
    out = Image.new('RGBA', (c * 2 + M, c * 2 + M))
    for (x0, y0, ox, oy) in ((0, 0, 0, 0), (W - c, 0, c + M, 0), (0, H - c, 0, c + M), (W - c, H - c, c + M, c + M)):
        out.paste(im.crop((x0, y0, x0 + c, y0 + c)), (ox, oy))
    # 변: 모서리와 가운데 보석 사이의 장식 없는 자리(30%)에서 한 줄
    sx, sy = max(c + 2, int(W * 0.3)), max(c + 2, int(H * 0.3))
    out.paste(im.crop((sx, 0, sx + 2, c)).resize((M, c)), (c, 0))
    out.paste(im.crop((sx, H - c, sx + 2, H)).resize((M, c)), (c, c + M))
    out.paste(im.crop((0, sy, c, sy + 2)).resize((c, M)), (0, c))
    out.paste(im.crop((W - c, sy, W, sy + 2)).resize((c, M)), (c + M, c))
    out.paste(im.crop((W // 2 - 4, H // 2 - 4, W // 2 + 4, H // 2 + 4)).resize((M, M)), (c, c))
    return out


if __name__ == '__main__':
    src = sys.argv[1]
    for k, (pn, pb, crop) in PICK.items():
        name_plate(os.path.join(src, pn + '.png'), crop).save(os.path.join(D, f'pn_{k}.webp'), quality=92, method=6)
        text_panel(os.path.join(src, pb + '.png')).save(os.path.join(D, f'pb_{k}.webp'), quality=92, method=6)
        print(k, 'ok')
