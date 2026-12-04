#!/usr/bin/env bash
set -euo pipefail

# LEX MACHINA — 투트랙 오디오 정리 & 160kbps 경량화 스크립트
# 1) 옛 한국사 게임 잔여 BGM 11곡 제거 (이미 assets/bgm_backup 에 백업됨)
# 2) 현재 320kbps 마스터 원본을 assets/bgm_master_320, assets/se_master_320 에 보존 (.gitignore 제외)
# 3) 게임/GitHub 배포용 assets/bgm, assets/se 를 160kbps MP3로 일괄 변환

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BGM_DIR="$ROOT/assets/bgm"
SE_DIR="$ROOT/assets/se"
BGM_MASTER="$ROOT/assets/bgm_master_320"
SE_MASTER="$ROOT/assets/se_master_320"

LEGACY=(
  bgm_babies bgm_challenge bgm_clinic bgm_exorcist bgm_family
  bgm_horror bgm_jealous bgm_muk bgm_night_shift bgm_outing bgm_tragic
)

echo "=== [1/3] 옛 한국사 게임 잔여 BGM 정리 ==="
for name in "${LEGACY[@]}"; do
  if [ -f "$BGM_DIR/${name}.mp3" ]; then
    rm -f "$BGM_DIR/${name}.mp3"
    echo "  삭제: ${name}.mp3 (백업은 assets/bgm_backup 에 보관됨)"
  fi
done

echo "=== [2/3] 320kbps 마스터 원본 보존 ==="
mkdir -p "$BGM_MASTER" "$SE_MASTER"
for f in "$BGM_DIR"/*.mp3; do
  [ -f "$f" ] || continue
  base="$(basename "$f")"
  if [ ! -f "$BGM_MASTER/$base" ]; then
    cp "$f" "$BGM_MASTER/$base"
  fi
done
for f in "$SE_DIR"/*.mp3; do
  [ -f "$f" ] || continue
  base="$(basename "$f")"
  if [ ! -f "$SE_MASTER/$base" ]; then
    cp "$f" "$SE_MASTER/$base"
  fi
done
echo "  마스터 원본 저장 완료: assets/bgm_master_320, assets/se_master_320"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo ""
  echo "ffmpeg가 설치되어 있지 않아 160kbps 변환을 건너뛰었습니다."
  echo "설치 후 다시 실행해 주세요: brew install ffmpeg"
  exit 0
fi

echo "=== [3/3] 게임·GitHub용 160kbps 일괄 경량화 ==="
for f in "$BGM_MASTER"/*.mp3; do
  [ -f "$f" ] || continue
  base="$(basename "$f")"
  ffmpeg -y -loglevel error -i "$f" -codec:a libmp3lame -b:a 160k "$BGM_DIR/$base"
  printf "  변환 완료: bgm/%s\n" "$base"
done
for f in "$SE_MASTER"/*.mp3; do
  [ -f "$f" ] || continue
  base="$(basename "$f")"
  ffmpeg -y -loglevel error -i "$f" -codec:a libmp3lame -b:a 160k "$SE_DIR/$base"
  printf "  변환 완료: se/%s\n" "$base"
done

echo ""
echo "=== 완료! 용량 비교 ==="
du -sh "$BGM_MASTER" "$BGM_DIR" "$SE_MASTER" "$SE_DIR"
