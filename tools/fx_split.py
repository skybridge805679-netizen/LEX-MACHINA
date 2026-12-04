#!/usr/bin/env python3
"""조각 그림 → 낱개 투명 WebP (2026.12.04 연출-에셋-설계 §2 「조각 흩어 뽑고 잘라 쓰기」).

검은 바탕에 서로 떨어진 조각 여러 개(예: fx_armor_shards — 갑주 파편 15개쯤)를 한 장으로 뽑은 그림을
 1) 바탕을 투명하게 하고(object: 검은 바탕만 지우고 물체는 제 색 · light: 밝기를 투명도로, UIArt.burst와 같은 방식)
 2) 알파를 조금 번지게 한 판으로 연결 성분을 찾아(가까운 빛 부스러기는 한 조각으로 묶임)
 3) 너무 작은 성분은 버리고, 큰 것부터 하나씩 잘라 <출력 폴더>/<이름>_<번호>.webp 로 저장
 4) <출력 폴더>/<이름>.json 에 조각마다 원래 그림 안 자리(x·y·w·h, 원본 비율 0~1)를 적는다 — 코드가 이 자리에서 날려 보낸다

python3 tools/fx_split.py <그림> <출력 폴더> [--mode object|light] [--min 0.002] [--max 30] [--th 12]  # 기본값은 fx_armor_shards에 맞춤
  --mode : object(기본) = 어두운 물체도 제 색으로 불투명하게 오림(금속 파편) · light = 밝기를 투명도로(빛 조각, 물들여 씀)
  --min  : 조각으로 칠 최소 넓이(그림 넓이에 대한 비율)
  --max  : 남길 조각 수(큰 것부터)
  --th   : 이 밝기 아래는 바탕으로 본다(0~255)
  --solid: 조각 몸통으로 볼 알파(이보다 옅은 부스러기·빛 다리는 성분을 잇지 않는다)
  --erode: 몸통 판을 먼저 깎는 px(가는 다리로 붙은 조각 끊기)
  --grow : 깎은 뒤 다시 번지게 하는 px
  --reach: 몸통에서 이만큼(px) 떨어진 실루엣 칸까지 그 조각에 붙인다(더 먼 부스러기는 버림)
"""
import sys, json, argparse
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter


def solid_alpha(im, th):
    """어두운 물체(금속 파편 등)를 검은 바탕에서 오림 — 바탕(밝기 th 아래)만 투명, 물체는 제 색 그대로 불투명(가장자리만 부드럽게)."""
    rgb = im.convert("RGB"); r, g, b = rgb.split()
    lum = ImageChops.lighter(ImageChops.lighter(r, g), b)
    a = lum.point(lambda v: 0 if v < th else min(255, (v - th) * 10))
    out = rgb.convert("RGBA"); out.putalpha(a)
    return out


def lum_alpha(im, th):
    rgb = im.convert("RGB"); r, g, b = rgb.split()
    lum = ImageChops.lighter(ImageChops.lighter(r, g), b)
    a = lum.point(lambda v: 0 if v < th else min(255, int((v - th) * 255 / (255 - th) * 1.2)))
    # 색 되돌리기: 검정 위에 얹혔던 빛 → 원래 밝기(rgb / 알파)
    out = Image.new("RGBA", rgb.size); px, pa, po = rgb.load(), a.load(), out.load()
    W, H = rgb.size
    for y in range(H):
        for x in range(W):
            al = pa[x, y]
            if al:
                k = 255 / al; c = px[x, y]
                po[x, y] = (min(255, int(c[0] * k)), min(255, int(c[1] * k)), min(255, int(c[2] * k)), al)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--min", type=float, default=0.002); ap.add_argument("--max", type=int, default=30)
    ap.add_argument("--th", type=int, default=12); ap.add_argument("--grow", type=int, default=0)
    ap.add_argument("--solid", type=int, default=100); ap.add_argument("--erode", type=int, default=8)
    ap.add_argument("--mode", choices=["object", "light"], default="object")
    ap.add_argument("--reach", type=float, default=60)
    o = ap.parse_args()
    src = Path(o.src); out = Path(o.out); out.mkdir(parents=True, exist_ok=True)
    im = Image.open(src); W, H = im.size
    rgba = solid_alpha(im, o.th) if o.mode == "object" else lum_alpha(im, o.th)
    a = rgba.split()[3]
    # 조각 몸통만(밝은 판 · 부스러기·가는 빛 다리는 깎아 내 이웃 조각과 끊는다)
    bin_ = a.point(lambda v: 255 if v > o.solid else 0)
    if o.erode:
        bin_ = bin_.filter(ImageFilter.MinFilter(o.erode * 2 + 1))
    if o.grow:
        bin_ = bin_.filter(ImageFilter.MaxFilter(o.grow * 2 + 1))
    # 깎은 몸통으로 조각을 나눈 뒤, 전체 실루엣(알파 > 0)의 모든 칸을 가장 가까운 몸통에 붙인다 — 어두운 부분·가는 끝도 조각에 남는다
    import numpy as np
    from scipy import ndimage
    core = np.array(bin_) > 0
    lab, n = ndimage.label(core)
    full = np.array(a) > 8
    if n:
        _, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True)
        near = lab[iy, ix]
        dist = ndimage.distance_transform_edt(lab == 0)
        lab = np.where(full & (dist <= o.reach), near, 0)
    areas = ndimage.sum(np.ones_like(lab), lab, index=range(1, n + 1)) if n else []
    order = sorted([k + 1 for k in range(n) if areas[k] >= o.min * W * H], key=lambda k: -areas[k - 1])[:o.max]
    boxes = ndimage.find_objects(lab)
    name = src.stem; meta = []; arr = np.array(rgba)
    for i, idn in enumerate(order):
        sy, sx = boxes[idn - 1]; y1, y2, x1, x2 = sy.start, sy.stop, sx.start, sx.stop
        piece = arr[y1:y2, x1:x2].copy()
        piece[..., 3] = np.where(lab[y1:y2, x1:x2] == idn, piece[..., 3], 0)
        Image.fromarray(piece, "RGBA").save(out / f"{name}_{i}.webp", "WEBP", quality=90, method=5)
        meta.append({"i": i, "x": round(x1 / W, 4), "y": round(y1 / H, 4), "w": round((x2 - x1) / W, 4), "h": round((y2 - y1) / H, 4)})
    (out / f"{name}.json").write_text(json.dumps({"src": name, "w": W, "h": H, "pieces": meta}, ensure_ascii=False))
    print(f"{name}: 조각 {len(meta)}개 → {out}")


if __name__ == "__main__":
    main()
