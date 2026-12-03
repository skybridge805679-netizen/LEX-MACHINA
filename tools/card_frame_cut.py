"""카드 틀의 가운데 창을 투명하게 오려 낸다 → assets/ui-card/<이름>_o.webp
   python3 tools/card_frame_cut.py
일러스트를 틀 **아래**에 깔고 틀을 위에 얹어, 틀의 안쪽 테두리·장식이 그림 가장자리를 덮게 하려는 것(2026.12.03).
가운데 점에서 비슷한 색(어두운 남색 판)을 따라 퍼져 나가 창 영역을 찾고, 가장자리는 살짝 흐리게(feather) 한다.
틀 그림을 새로 바꾸면 다시 돌린다. 창이 테두리 밖으로 새면 TOL을 줄인다.
"""
from PIL import Image, ImageFilter
from collections import deque
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui-card')
# 창 판에 질감이 있어 색 따라가기가 들쭉날쭉한 틀은 안쪽 선을 잰 직사각형(%: 왼 위 오른 아래 경계)으로
RECT = {'gr_r': (16.3, 18.9, 79.7, 83.9), 'cf_tac3': (13.6, 16.4, 86.2, 86.4)}
GLOW = {'gt_r', 'gt_sr', 'gt_ssr', 'gt_ur', 'tt_1', 'tt_2', 'tt_3'}   # 창 안에 빛·반짝이가 번진 틀
# 얇은 틀의 창(맨 바깥 금속 선의 안쪽 끝, %: 왼 오른 위 아래) — 2026.12.03 주인님: 틀이 그림을 감싸야 한다.
#  창 밖(금속 선)은 원래 그림 그대로 불투명, 창 안만 밝기만큼 투명(장식·빛이 그림 위에 얹힘).
#  engine/tcg.css의 --wl/--wr/--wt/--wb가 같은 값 — 그림은 그 창 안에만 깐다.
#  좌우는 안쪽 어두운 판이 시작하는 자리(행마다 잰 값의 하위 20%), 위아래는 금속 선 끝(빛·반짝이가 선 밑에 번진 ssr·ur·tt_3은 눈으로 맞춤).
WIN = {'gt_r': (2.7, 2.5, 3.1, 3.4), 'gt_sr': (9.0, 7.9, 6.3, 6.6), 'gt_ssr': (4.6, 4.6, 5.6, 7.3), 'gt_ur': (6.0, 6.0, 3.1, 5.0), 'tt_1': (4.9, 4.6, 5.1, 5.4), 'tt_2': (5.5, 5.7, 4.3, 3.4), 'tt_3': (5.5, 5.5, 7.4, 8.8)}
FRAMES = {'gt_r': 30, 'gt_sr': 30, 'gt_ssr': 30, 'gt_ur': 30, 'tt_1': 30, 'tt_2': 30, 'tt_3': 30,
          'gr_r': 34, 'gr_sr': 34, 'gr_ssr': 34, 'gr_ur': 34, 'cf_tac1': 34, 'cf_tac2': 34, 'cf_tac3': 30}


def cut(name, tol):
    im = Image.open(os.path.join(D, name + '.webp')).convert('RGBA')
    W, H = im.size
    px = im.load()
    sx, sy = W // 2, int(H * 0.5)
    c = px[sx, sy]
    mask = Image.new('L', (W, H), 0)
    mp = mask.load()
    q = deque([(sx, sy)])
    mp[sx, sy] = 255
    if name in RECT:
        from PIL import ImageDraw
        l, t, r, b = RECT[name]
        ImageDraw.Draw(mask).rectangle([W * l / 100, H * t / 100, W * r / 100, H * b / 100], fill=255)
        q.clear()
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < W and 0 <= ny < H and not mp[nx, ny]:
                p = px[nx, ny]
                if sum(abs(p[i] - c[i]) for i in range(3)) < tol:
                    mp[nx, ny] = 255
                    q.append((nx, ny))
    # 구멍 메우기(창 안의 작은 얼룩) + 가장자리 1px 안으로 → 살짝 흐리게
    mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    a = im.getchannel('A')
    inv = Image.eval(mask, lambda v: 255 - v)
    from PIL import ImageChops
    bb = mask.getbbox()
    if name in GLOW:
        # 틀 전체에서 어두운 곳을 밝기만큼 투명하게: 빛·반짝이는 그림 위에 얹히고 검은 얼룩은 사라진다
        lum = im.convert('L').point(lambda v: max(0, min(255, (v - 28) * 255 // 80)))
        box = Image.new('L', (W, H), 0)
        from PIL import ImageDraw
        l, r, t, b = WIN[name]
        ImageDraw.Draw(box).rectangle((W * l / 100, H * t / 100, W * (1 - r / 100), H * (1 - b / 100)), fill=255)   # 창 안만
        box = box.filter(ImageFilter.GaussianBlur(1))
        keep = ImageChops.composite(lum, Image.new('L', (W, H), 255), box)
        im.putalpha(ImageChops.multiply(a, keep))   # 창 안의 검은 판은 밝기 투명으로 이미 빠짐
        im.save(os.path.join(D, name + '_o.webp'), quality=90, method=6)
        return WIN[name]
    im.putalpha(ImageChops.multiply(a, inv))
    im.save(os.path.join(D, name + '_o.webp'), quality=90, method=6)
    return [round(v, 1) for v in (bb[0] / W * 100, bb[1] / H * 100, 100 - bb[2] / W * 100, 100 - bb[3] / H * 100)]


if __name__ == '__main__':
    for n, t in FRAMES.items():
        print(n, '창 l t r b %', cut(n, t))
