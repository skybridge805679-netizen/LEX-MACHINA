#!/usr/bin/env python3
"""인물 필드 도트 규격표 — 프로필 신장(data/profiles.js height) → 목표 몸 높이·캔버스, 지금 도트의 실제 몸 높이와 비교.

python3 tools/px_spec.py            # 왕도(기계공학판) 인물 전부
python3 tools/px_spec.py 174 25     # 신장만 넣어 계산

규격은 docs/엔진-설계.md §11-2. 공식이 바뀌면 여기와 문서를 함께 고친다.
"""
import json, re, subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
HERO_CM = 175          # 상철(프로필이 정해지면 바꾼다)
K = 0.34               # 표준 구간: 몸 높이(px) = 신장(cm) × K  → 175cm ≈ 60px


def body_px(cm):
    """신장(cm) → 필드 도트 몸 높이(px, 머리카락 끝~발바닥). 구간마다 다른 곡선을 이어 붙였다(끊김 없음)."""
    if cm < 60:   return max(18, round(18 + cm * 0.13))            # 소형(주머니·요정): 18~26px, 머리를 크게 그려 표정이 읽히게
    if cm < 140:  return round(26 + (cm - 60) * 0.272)             # 작은 체구: 26~48px
    if cm <= 200: return round(cm * K)                             # 표준: 48~68px
    if cm <= 400: return round(68 + (cm - 200) * 0.16)             # 큰 체구: 68~100px(완만하게)
    return 128                                                     # 거대: 필드 상한(전투·VN 그림에서 크게)


def canvas(px, wide=False):
    """캔버스: 높이 = 몸 + 머리 위 여유 4px를 8의 배수로 올림(표준은 48×64), 너비 = 48(날개·꼬리·긴 무기면 64 이상)."""
    h = max(32, -(-(px + 4) // 8) * 8)
    if px <= 26: return (32, 32)
    w = 64 if wide or px > 68 else 48
    if px > 68: w = max(64, -(-(px * 3 // 4) // 8) * 8)
    return (w, max(h, 64) if 48 <= px <= 68 else h)


def measured(id_):
    f = ROOT / f"assets/px_{id_}.webp"
    if not f.exists(): return None
    a = Image.open(f).convert("RGBA").getchannel("A").point(lambda v: 255 if v > 60 else 0)
    bb = a.getbbox(); return (bb[3] - bb[1]) if bb else None


def forms(h):
    """'148cm(등신대 변신 시 · 평소 주머니 크기 15cm)' → [(148,'등신대'),(15,'평소')]"""
    nums = [int(x) for x in re.findall(r"(\d+)\s*cm", h or "")]
    if not nums: return []
    out = [(nums[0], "기본")]
    if len(nums) > 1: out.append((nums[1], "작은 모습"))
    return out


def main():
    if len(sys.argv) > 1:
        for a in sys.argv[1:]:
            cm = float(a); px = body_px(cm); print(f"{cm:g}cm → 몸 {px}px · 캔버스 {canvas(px)[0]}×{canvas(px)[1]}")
        return
    js = "global.window={};require('./data/profiles.js');const P=Object.values(window).find(Array.isArray);console.log(JSON.stringify(P.filter(p=>/왕도|아르카디아/.test(p.era||'')||p.id==='orpheia').map(p=>[p.id,p.name,p.height])))"
    P = json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True).stdout)
    rows = [("sangcheol", "상철", f"{HERO_CM}cm")] + P
    print(f"{'id':12} {'이름':10} {'신장':>8} {'모습':6} {'목표':>5} {'캔버스':>7} {'지금':>5}  판정")
    for id_, name, h in rows:
        for cm, form in forms(h):
            px = body_px(cm); cv = canvas(px); now = measured((id_ + "_side" if id_ == "sangcheol" else id_) if form == "기본" else f"{id_}_small")
            judge = "—" if now is None else ("맞음" if abs(now - px) <= 2 else ("작다" if now < px else "크다") + f" {now - px:+d}")
            print(f"{id_:12} {name:10} {cm:>6}cm {form:6} {px:>4}px {cv[0]:>3}×{cv[1]:<3} {('' if now is None else str(now) + 'px'):>5}  {judge}")


if __name__ == "__main__":
    main()
