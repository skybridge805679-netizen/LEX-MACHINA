#!/usr/bin/env python3
"""눈매 컷인(cut_ally_*) 띠 틀 — 2026.12.04 주인님: 「투명 배경 + 연출 이펙트까지 더한 멋있는 컷인, 게임 화면에 딱 넣고 싶다」.

NAI가 띠까지 직접 그리면 기울기·두께가 그림마다 달라진다(규격이 제각각이던 까닭). 그래서
 1) 이 도구가 속성 색 틀(검은 바탕 + 비스듬한 띠 + 띠 가장자리 빛줄기)을 만들고
 2) 주문은 그 틀을 init으로 i2i(`init`·`strength`) — NAI는 띠 안에 눈매를, 가장자리에 이펙트를 그린다
 3) 생성 뒤 `cutin: true` 주문은 apply()로 투명하게 만든다: 띠 안쪽은 불투명, 가장자리·바깥은 밝기만큼만 남긴다
    (빛줄기·불티·번개처럼 검은 바탕 위 빛은 남고 검은 바탕은 사라진다 — 밝기를 투명도로, 색은 검정에서 되돌림)
모든 컷인이 같은 띠(BAND)라 게임에서는 그림 한 장을 그대로 얹으면 된다(1024×512, 띠 위 끝 왼쪽 165 → 오른쪽 75,
아래 끝 왼쪽 435 → 오른쪽 345 px).

적 쪽 컷인(`cut_foe_*`, 2026.12.04 율령 결전 — 연출-에셋-설계 C)은 띠를 좌우로 뒤집는다(띠 위 끝 왼쪽 75 → 오른쪽 165).
틀 `tpl_foe_<율령>.png`·`mask_foe.png`, 주문 `cutin: "foe"`이면 apply(foe=True). 오른쪽에서 들어오는 적, 왼쪽에서 들어오는 동료가 서로 마주 본다.

python3 tools/cutin_band.py        # tools/cutin/tpl_<인물>.png·tpl_foe_<율령>.png 와 mask.png·mask_foe.png 를 다시 만든다
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tools/cutin"
W, H = 1024, 512
BAND = [(0, 165), (W, 75), (W, 345), (0, 435)]
# 띠 가장자리 빛 — 율령마다 속성·스킬에 맞춘 색(2026.12.04 주인님: 모두 같은 불 같은 이펙트는 지양). 두 색이면 위·아래 가장자리
GLOW = {"sangcheol": "#4fd8ff", "orpheia": "#9ff4ff", "meiri": "#5fe8ff", "tessa": "#d8e4f4", "torca": "#b46aff",
        "philia": "#a8eaff", "calorie": "#ff7a3a", "entro": "#ffb38a", "vespa": ("#bfefff", "#ff4a4a"), "mer": "#6a7aff",
        "berna": "#3ae0d0", "cavita": "#ff6ad5", "marten": "#b07aff", "pasca": "#7aff9a", "melty": "#ffcc33",
        "micra": "#7affd8", "zaira": "#ffd36a", "rezona": "#ff7ad1", "shafty": "#ffe94f", "geary": "#fff0a0",
        "astraea": ("#ffd36a", "#ff3a5e")}
# 결전이 있는 율령(메이리는 처음부터 동료, 상철·오르페이아는 적이 아님)
FOES = [k for k in GLOW if k not in ("sangcheol", "orpheia", "meiri")]


def hexrgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mask(feather=1.5, foe=False):
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon(BAND, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(feather)) if feather else m
    return ImageOps.mirror(m) if foe else m


def _edge(y0, y1, t):   # 띠 가장자리 선 위의 점(x = t·W)
    return (t * W, y0 + (y1 - y0) * t)


def template(glow, foe=False):
    """적 쪽(foe)은 같은 틀을 좌우로 뒤집는다. 검은 바탕 · 띠 안은 중간 밝기 얼룩(NAI가 얼굴을 그릴 자리) · 띠 위아래 가장자리에 속성 빛줄기(glow가 두 색이면 위·아래)."""
    top, bot = (glow, glow) if isinstance(glow, str) else glow
    im = Image.new("RGB", (W, H), (0, 0, 0))
    inner = Image.new("RGB", (W, H), (0, 0, 0)); d = ImageDraw.Draw(inner)
    for y in range(H):   # 위는 밝고 아래로 어두워지는 살빛·회색 사이
        k = y / H; d.line([(0, y), (W, y)], fill=(int(170 - 60 * k), int(150 - 60 * k), int(150 - 50 * k)))
    im.paste(inner, (0, 0), mask(0))
    glowl = Image.new("RGB", (W, H), (0, 0, 0)); g = ImageDraw.Draw(glowl)
    for (a, b), c in (((BAND[0][1], BAND[1][1]), hexrgb(top)), ((BAND[3][1], BAND[2][1]), hexrgb(bot))):
        g.line([_edge(a, b, 0), _edge(a, b, 1)], fill=c, width=7)
        for k in range(14):   # 가장자리를 따라 흐르는 짧은 빛줄기
            t0 = (k * 0.071 + 0.013 * (k % 3)) % 1; t1 = min(1, t0 + 0.05 + 0.02 * (k % 4))
            off = (-1) ** k * (8 + 6 * (k % 3))
            p0, p1 = _edge(a + off, b + off, t0), _edge(a + off, b + off, t1)
            g.line([p0, p1], fill=c, width=3)
    halo = glowl.filter(ImageFilter.GaussianBlur(14))
    im = ImageChops.add(im, halo); im = ImageChops.add(im, halo); im = ImageChops.lighter(im, glowl)
    return ImageOps.mirror(im) if foe else im


def apply(im, m=None, foe=False):
    """생성된 그림 → 투명 컷인(RGBA). 띠 안쪽은 불투명, 그 밖(띠 가장자리·바깥)은 밝기(가장 밝은 채널)만큼 — 색은 검은 바탕에서 되돌린다."""
    rgb = im.convert("RGB").resize((W, H))
    # 불투명은 띠 안쪽(가장자리에서 22px 들어간 곳)만 — NAI가 그린 띠 가장자리는 틀과 몇 px씩 어긋나므로, 가장자리 근처는 밝기로 정해 곧은 잘림선이 안 보이게
    m = m or mask(0, foe).filter(ImageFilter.MinFilter(45)).filter(ImageFilter.GaussianBlur(6))
    r, g, b = rgb.split()
    lum = ImageChops.lighter(ImageChops.lighter(r, g), b)
    # 띠 밖: 어두운 바탕은 0, 빛은 그대로(약간 올려 가장자리 빛이 묽어지지 않게)
    outa = lum.point(lambda v: 0 if v < 26 else min(255, int((v - 26) * 1.45)))
    a = ImageChops.lighter(outa, m)
    # 색 되돌리기: 띠 밖은 rgb/알파(검정 위에 얹혔던 빛을 원래 밝기로), 띠 안은 그대로
    px, pa, pm = rgb.load(), a.load(), m.load()
    out = Image.new("RGBA", (W, H))
    po = out.load()
    for y in range(H):
        for x in range(W):
            al = pa[x, y]; cr, cg, cb = px[x, y]
            if pm[x, y] < 250 and al > 0:
                k = 255 / al; w = pm[x, y] / 255
                cr = int(cr * w + min(255, cr * k) * (1 - w)); cg = int(cg * w + min(255, cg * k) * (1 - w)); cb = int(cb * w + min(255, cb * k) * (1 - w))
            po[x, y] = (cr, cg, cb, al)
    return out


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    mask(0).save(OUT / "mask.png")
    mask(0, True).save(OUT / "mask_foe.png")
    for k, v in GLOW.items():
        template(v).save(OUT / f"tpl_{k}.png")
    for k in FOES:
        template(GLOW[k], True).save(OUT / f"tpl_foe_{k}.png")
    print("틀", len(GLOW), "+ 적", len(FOES), "장 + mask.png·mask_foe.png →", OUT.relative_to(ROOT))
