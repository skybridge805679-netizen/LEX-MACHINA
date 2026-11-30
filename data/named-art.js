// 율령 그림 목록(차분) — engine/lawart.js가 읽는다. 그림이 들어온 율령만 적는다(적지 않은 율령은 청사진 실루엣으로 그린다).
//  파일은 모두 assets/named/<챕터 id>/ 안, 한 율령의 모든 차분은 **같은 캔버스 크기·같은 원점**(겹쳐 쌓는다)이어야 한다. 배경은 투명.
//
//  NAMED_ART['c04'] = {
//    name: '…',                     // 율령 이름(스토리 확정 뒤). 없으면 「〇〇의 율령」
//    size: [1200, 2000],            // 캔버스 픽셀(가로, 세로) — 화면 비율 계산용
//    body: 'body_t{t}.webp',        // 몸·옷 차분 — 찢어짐 단계 t = 0~3 (필수). 한 장뿐이면 'body.webp'
//    face: 'face_{f}_t{t}.webp',    // 표정 차분(선택). {f} = 아래 faces 중 하나, {t}가 없으면 단계와 상관없이 같은 얼굴
//    faces: ['normal', 'smug', 'angry', 'hurt', 'shy', 'calm'],   // 가진 표정. 없는 표정을 부르면 가장 가까운 것으로(FALLBACK)
//    armor: 'armor_{s}.webp',       // 갑주 부위 차분(선택) — {s} = head·shoulder·armL·armR·waist·legs. 살아 있는 동안만 얹는다
//    armorBroken: 'armor_{s}_x.webp',  // 깨진 뒤 남는 잔해(선택)
//    core: 'core_{c}.webp',         // 가슴 핵(선택) — {c} = locked·open·done
//    hot: { head: [50, 11], armL: [30, 42], armR: [70, 42], waist: [50, 50], legs: [50, 82], shoulder: [50, 26], core: [50, 36] },
//                                   // 부위·핵의 화면 위치(캔버스 가로·세로 %) — 표식·파편이 이 자리에 붙는다
//    cg: { tear: 'cg_t{t}.webp', calm: 'cg_calm.webp' },  // 찢어짐 단계가 오를 때·계약 때 잠깐 띄우는 컷(선택, 16:9)
//    faceOf: { t0: 'smug', t1: 'angry', t2: 'shy', t3: 'shy', calm: 'calm' },  // 평소 표정(선택, 없으면 이 값)
//  };
//
//  ── 통짜 차분(표정이 몸에 그려진 세트 — 표정 × 단계마다 한 장)이면 body·face 대신 frames:
//    frames: { 0: { normal: 'x_neutral.webp', smug: 'x_smirk.webp', angry: … }, 1: { angry: 'x_angry_d1.webp', … }, 2: {…}, 3: {…} },
//    그 단계에 없는 표정은 가까운 표정, 그 단계 자체가 없으면 아래 단계 그림을 쓴다. 갑주·핵 층은 그대로 위에 얹을 수 있다.
//    dir: 'assets/'  ← 파일이 assets/named/<챕터>/가 아닌 곳에 있으면(끝에 / 붙임)
//
//  층 순서(아래 → 위): body → armorBroken → armor → core → face. 표정은 전투 반응으로 잠깐 바뀐다(맞으면 hurt, 주인님이 틀리면 smug).
window.NAMED_ART = window.NAMED_ART || {};
// 시험(2026.11.30): 율령 캐릭터가 정해지기 전, 층 차분이 NAI로 되는지 오르페이아로 확인한 세트(tools/nai_layers.py + tools/nai-layers/test-orpheia.json). 진짜 율령 그림이 오면 갈아 끼운다.
window.NAMED_ART.c04 = {"name": "(시험) 오르페이아 율령", "size": [832, 1216], "body": "body_t{t}.webp", "face": "face_{f}.webp", "faces": ["normal", "smug", "angry", "hurt", "shy", "calm"], "armor": "armor_{s}.webp", "hot": {"head": [50, 4], "armL": [32, 38], "armR": [68, 38], "waist": [50, 31], "legs": [49, 72], "core": [50, 24]}};
