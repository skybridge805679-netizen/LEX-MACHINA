#!/usr/bin/env python3
"""인물 필드 도트를 규격에 맞추기 — 원본(assets/gen/px_<id>.png, 8배)을 프로필 신장의 몸 높이·캔버스로(2026.12.02).

python3 tools/px_fit.py leona lina …        # 고른 인물
python3 tools/px_fit.py --all                # 원본이 있는 왕도 인물 전부
python3 tools/px_fit.py meiri --small         # 작은 모습(px_<id>_small)도

규격(신장 → 몸 높이 · 캔버스)은 tools/px_spec.py, 문서는 docs/엔진-설계.md §11-2.
몸 높이는 머리카락 끝~발바닥(알파 bbox). 날개·꼬리·거미 다리처럼 옆으로 퍼진 인물은 캔버스를 넓힌다(잘리지 않게).
"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from px_spec import body_px, canvas, forms, HERO_CM

ROOT = Path(__file__).resolve().parents[1]
EXTRA = {"merchant": "168cm"}      # 프로필에 없는 사람(만물상 아저씨 등)


def heights():
    js = "global.window={};require('./data/profiles.js');const P=Object.values(window).find(Array.isArray);console.log(JSON.stringify(Object.fromEntries(P.map(p=>[p.id,p.height||'']))))"
    H = json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True).stdout)
    H.update(EXTRA); H["sangcheol"] = f"{HERO_CM}cm"; return H


def fit(src, body, cv):
    a = src.getchannel("A").point(lambda v: 255 if v > 110 else 0); bb = a.getbbox()
    k = body / (bb[3] - bb[1])                                   # 원본 몸 → 목표 몸(게임 px)
    w = round((bb[2] - bb[0]) * k)
    W = max(cv[0], -(-(w + 2) // 8) * 8)                         # 옆으로 퍼진 인물은 캔버스를 넓힌다
    H = cv[1]
    crop = src.crop(bb)
    big = crop.resize((max(1, round(crop.width * k * 8)), max(1, round(crop.height * k * 8))), Image.LANCZOS)   # 8배 크기에서 맞추고
    can = Image.new("RGBA", (W * 8, H * 8), (0, 0, 0, 0)); can.alpha_composite(big, ((W * 8 - big.width) // 2, H * 8 - big.height))
    al = can.getchannel("A").point(lambda v: 255 if v > 110 else 0); can.putalpha(al)
    return can.resize((W, H), Image.NEAREST)                    # 최근접으로 줄인다


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    H = heights()
    if "--all" in sys.argv: args = [p.stem[3:] for p in sorted((ROOT / "assets/gen").glob("px_*.png")) if p.stem[3:] in H and not p.stem.startswith("px_sangcheol")]
    for id_ in args:
        src = ROOT / f"assets/gen/px_{id_}.png"
        if not src.exists(): print("원본 없음", id_); continue
        im = Image.open(src).convert("RGBA"); fs = forms(H.get(id_, ""))
        if not fs: print("신장 없음", id_); continue
        for cm, form in fs:
            if form != "기본" and "--small" not in sys.argv: continue
            px = body_px(cm); out = fit(im, px, canvas(px))
            name = f"px_{id_}" + ("" if form == "기본" else "_small")
            out.save(ROOT / f"assets/{name}.webp", "WEBP", lossless=True); print(f"{name}: {cm}cm → 몸 {px}px · 캔버스 {out.width}×{out.height}")


if __name__ == "__main__":
    main()
