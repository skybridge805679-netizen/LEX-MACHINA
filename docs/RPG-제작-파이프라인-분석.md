# RPG 시나리오 · 씬 삽입 · 에셋 규격 마스터 분석서 (v1.0)

> 작성일: 2026-12-01  
> 목적: 기존 일자형 VN 방식으로 진행하던 작업 관성과 **실제 조작형 RPG 엔진(`engine/*.js`) 사이의 불일치 지점**을 전수 진단하고, 본편 제작 시 **시나리오·RPG 대사·학습 장치·전투/결전·H씬을 어디에 어떻게 삽입해야 하는지**, 그리고 **필요한 전체 에셋 목록과 기술 규격**을 하나로 확정한다.

---

## 1. 기존 작업 방식과 게임 엔진의 불일치 진단 (9대 문제점)

지금까지 작성된 `story/ch00~ch04.js` 및 초기 에셋 발주 방식을 실제 엔진 코드(`engine/*.js`, `vn.js`, `tools/*.py`)와 대조한 결과, 반드시 바로잡아야 할 **9가지 구조적 불일치**가 확인되었다.

| # | 불일치 항목 | 기존 작업 방식 (문제점) | 실제 엔진 구조 및 올바른 방식 |
|---|---|---|---|
| **①** | **진행 루프 형태** | 한국사 전작처럼 `story/ch00~ch04.js`(`VN.chapter`) 일자형 긴 대본으로만 작성하여, 플레이어가 타일 맵을 한 발짝도 걷지 않고 텍스트와 강제 전투만 넘기게 됨. | **타일 맵(`Field`) + 월드맵(`World`) + 갈림길 던전(`Dungeon`) 직접 조작이 본체**다. 대화는 필드 말풍선(`['msg']`, `Quest`)으로 치고, 핵심 연출만 `VN.defScene`으로 잠깐 띄운 뒤 `@return`으로 맵 조작에 복귀해야 한다. |
| **②** | **6단 학습 장치 우회** | 대본 안에서 `@board` → `@quiz`를 바로 호출해, 엔진에 이미 구현된 **현장 실험(`Lab` 25종/60목표)·현장 관찰(`Observe`)·룬 각인대(`Engrave`)**를 통째로 건너뜀. | 실제 필드 사냥터(`Encounter.js` L10)는 **각인대(`Engrave.done(concept)`)에서 공식을 직접 새기기 전에는 해당 종족 몬무스 심볼 자체가 출몰하지 않고 보스도 `🔒` 잠금**된다. 즉 `관찰/LAB → 판서 → 각인 → 사냥 → 보스`가 맵 동선으로 이어져야 한다. |
| **③** | **5단 보스 vs 6단 율령 결전(`Duel`) 혼동** | `ch04` 대본에서 5단 보스 문항(`2024-1-1`) 하나로 용인족 여왕 테사의 5부위 갑주 파괴까지 텍스트로 퉁침. | 엔진에서 `2024-1-1`은 5단 **술식 장벽 보스(`BOSSES`)**이고, 그 챕터의 5단 보스들을 모두 잡아야 비로소 6단 **율령 결전(`Duel.start('c04')`)** 결계가 열린다(`duel.js` L49). 테사의 5부위 갑주 파괴는 텍스트가 아니라 **실제 `Duel` 부위 선택 화면**으로 플레이해야 한다. |
| **④** | **율령 여왕 에셋 포맷 불일치** | `c04` 테사를 일반 스탠딩 3장(`st_tessa_armor/dmg/nude`)으로만 발주함. | 일반 전투·VN 대화에는 `st_*`를 쓰지만, **`Duel`(`engine/lawart.js`)은 `assets/named/<c04>/` 아래 동일 원점 적층 레이어(`body_t0~t3` + `armor_{slot}` + `core` + `face`)**를 겹쳐 그리며 부위별 파편 연출(`fxBreak`)을 띄운다(`tools/nai_layers.py` 인페인트 필수). |
| **⑤** | **갤러리·회상 누락 함정 (`vn.js`)** | 맵 이벤트용 `VN.defScene`에 CG·HCG를 넣으면 갤러리에 자동 등록될 것이라 가정하기 쉬움. | 현재 `vn.js` L683·L800(`galleryCgs`, `sceneList`)은 `chapters`와 `sides`만 순회하고 **`defScene`으로 등록한 맵 컷신은 스캔하지 않는다!** RPG 전환 시 `vn.js` 갤러리 스캐너가 `defScene` 목록도 함께 읽도록 반드시 패치해야 회상방이 작동한다. |
| **⑥** | **파티·커뮤(`Party`·`Life`) 데이터 미연결** | 대본에서는 `메이리`, `테사`, 왕도 히로인들과 친해지지만, 실제 `data/party.js`에는 `rul01` 이름조차 `'눈금의 율령'` 가칭 그대로이며 `c04~c20` 동료 정의가 없음. | 율령 결전 승리 시 `Party.join(G, 'steel04')` 등으로 실제 파티에 합류시켜야 하며, `Life.Bonds` 커뮤 랭크업마다 고유 `VN.defScene`(호감도·탈의·H씬)이 호출되도록 연결해야 한다. 인간계 히로인 18인도 커뮤/호감도 대상 테이블이 필요하다. |
| **⑦** | **세이브 이원화 문제** | `VN.start()`는 `orpheia-mech-vn-v1`(아무 데서나 자동저장), `RPG`는 `orpheia-mech-rpg-v2`(세이브 수정 `◆` 전용)로 따로 돎. | 본편을 RPG로 통합하면 「새 모험」 클릭 시 `RPG` 상태(`G = fresh()`)를 먼저 만들고 서장 오프닝 `defScene` 재생 직후 제1구역 하숙집 앞 세이브 수정 옆에 착지시켜 **`orpheia-mech-rpg-v2` 하나로 완전 일원화**해야 한다. |
| **⑧** | **세계관 용어·화폐 불일치** | 대본에서는 `은화`를 쓰는데 `engine/rpg.js`·`menu.js`·`life.js`·`quests.js`는 한국사 잔재인 **`냥`**(`120냥`, `돈 0 냥`)을 출력함. | 왕도 아르카디아 세계관에 맞춰 엔진 출력 화폐 단위를 **`G`(골드/크라운) 또는 `은화`**로 통일하고, 작업 계획 8단계 지침대로 기계적인 임시 안내 문구를 세계관 말투(오르페이아 내비게이션·길드 용어)로 교정해야 한다. |
| **⑨** | **전투 무대·메뉴 초상화 비율** | `.bx-mon`이 원래 정사각형(`1:1`) SVG 도형 기준이라 세로형(`2:3`) 몬무스 무리(2~3마리) 배치·약점 과녁(`bx-weak`) 좌표 조정이 더 필요하며, 메뉴(`pm-face`)에 캐릭터 얼굴 아이콘이 없음. | `.bx-mon` 및 `.bx-weak` 좌표를 세로형 몬무스 체형(가슴·허리·허벅지)에 맞추고, 파티원·오르페이아 상태창(`pm-face`)에 스탠딩 상반신 크롭 초상화가 뜨도록 연결해야 한다. |

---

## 2. 게임 코어 플레이 루프 & 엔진 아키텍처 해부

### 2-1. 플레이어가 실제로 손으로 조작하는 1챕터 표준 사이클

```mermaid
flowchart TD
    A["1. 거점 탐색 (Field · 낮)<br>왕도 구역 산책 · 주민/히로인 RPG 대화<br>길드 의뢰 게시판(Quest) 수주"] --> B["2. 직관 체득 & 식 새기기 (Field)<br>현장 관찰(Observe) · 실험 장치(Lab)<br>칠판 판서(Board) → 각인대(Engrave)"]
    B --> C["3. 필드 & 갈림길 던전 토벌 (Field / Dungeon)<br>각인 완료 종족 몬무스 심볼 출몰(Encounter)<br>수식 공격으로 과충전 의상 반파 → 전라 조율"]
    C --> D["4. 5단 술식 장벽 보스 격파 (Battle Boss)<br>다중 페이즈 마법진 조립 · 함정 술식 파훼<br>전리품 카드 획득 & 결전 결계 해제"]
    D --> E["5. 6단 율령 여왕 결전 (Duel + LawArt)<br>갑주 3~6부위 정밀 타격 파열(t0→t3 전라)<br>가슴의 법칙 핵(Core) 돌파 → 계약 & 설계도 해금"]
    E --> F["6. 하이라이트 VN 컷신 (VN.defScene)<br>율령 여왕 사육동 입주 · 오르페이아 부품 등록<br>왕도 히로인 메인 스토리 이벤트 (@return 복귀)"]
    F --> G["7. 저녁 페르소나 자유시간 (Field · 저녁 / Life)<br>히로인 데이트·커뮤(Bonds) · 공방 정밀가공(Craft)<br>사육동 달인 착정 H씬 · 재발정 복습판(Review) → 취침(Sleep)"]
    G --> A
```

### 2-2. 엔진 모듈별 역할과 데이터 파일 매핑

| 화면 / 시스템 | 엔진 코드 | 데이터 파일 | 핵심 역할 및 특징 |
|---|---|---|---|
| **진행 총괄 & 이벤트** | [rpg.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/rpg.js) | `data/maps/*.js` | 전역 진행 상태 `G` 관리, 세이브 수정(`◆`) 저장, 필드 말풍선(`msg`, `choice`), 조건 판정(`RPG.test`), 모든 하위 화면 호출기(`RPG.run`) |
| **타일 탑뷰 조작** | [field.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/field.js) | `data/maps/*.js` | `T=48` px 타일 이동, 도트 캐릭터·NPC·설비·심볼 몬무스 렌더링(`px_*.webp`), 충돌·트리거 실행 |
| **왕도·외곽 이동** | [world.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/world.js) | `window.WORLD` | 왕도 8대 구역 및 외곽 7대 던전 거점 간 노드 이동, 조건부 해금(`cond`, `lockNote`) |
| **학습 장치 4종** | [board.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/board.js), [engrave.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/engrave.js), [lab.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/lab.js), [observe.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/observe.js) | `data/core-notes/*.js`, [cards.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/cards.js), [labs.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/labs.js), [observe.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/observe.js) | VN 대사 없이도 **플레이어가 손으로 만지며 개념을 깨닫고 마도서에 카드를 새기는 RPG 전용 학습 기구** |
| **의뢰(퀘스트)** | [quest.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/quest.js) | [quests.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/quests.js) | 의뢰 수주 → 필드 우측 상단 목표 추적(`hunt`, `lab`, `observe`, `engraved`, `beat`, `dungeon`, `item`, `flag`) → 완료 보고 및 연작(`next`) 해금 |
| **갈림길 던전** | [dungeon.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/dungeon.js) | [dungeons.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/dungeons.js) | 로그라이트식 노드 맵(`전투·엘리트·쉼터·사건·공방·보물·끝`), 끝 칸에서 5단 보스 또는 6단 `Duel` 직결 |
| **파티 턴제 전투** | [battle.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/battle.js), [monster-art.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/monster-art.js) | [drills-t.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/drills-t.js), [bosses.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/bosses.js), [tactics.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/tactics.js) | 4인 파티 타임라인·전술 카드 손패·공학 속성 반응·몬무스 3단계 탈의(`tear 0→1→2`)·재영창 변주(`vary`) |
| **율령 여왕 결전** | [duel.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/duel.js), [lawart.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/lawart.js) | [chapters.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/chapters.js), [named-art.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/named-art.js) | 챕터 졸업 시험(`c04~c20`). 갑주 부위별 실전 기출 격파 → 적층 차분 탈의(`t0~t3`) → 가슴 핵 돌파 |
| **일상·커뮤·복습** | [life.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/engine/life.js) | [life.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/data/life.js) | `낮/저녁` 시간대, 동료/히로인 커뮤(`Bonds`), 시설 증축(`Town`), 가공 제작(`Craft`), 녹슨 종족 복습판(`Review`) |
| **VN 컷신·회상** | [vn.js](file:///home/antigravity/skybridge805679-netizen/orpheia-Mechanical-Engineering/vn.js) | `data/maps/*-scenes.js` | 맵 도중 호출되는 풀보이스급 스탠딩/CG/HCG 연출기(`VN.defScene`), 종료 시 `@return`으로 맵 복귀 |

---

## 3. 시나리오 · RPG 대사 · 씬 삽입 표준 규격 (4계층 작성법)

이 게임의 텍스트와 연출은 한 파일에 몰아 쓰지 않고, **플레이어의 조작 맥락에 따라 아래 4개 계층으로 분리 작성**해야 RPG의 손맛과 에로·스토리 몰입감이 동시에 살아난다.

### 3-1. 4계층 대사·연출 분담 원칙

| 계층 | 파일 위치 | 사용 시점 | 분량 기준 | 핵심 금지 사항 |
|---|---|---|---|---|
| **계층 1: 필드 말풍선** | `data/maps/arcadia-*.js` (`events[].run`) | 마을 산책, 주민/상인 대화, 길 안내, 문 잠금 안내, 짧은 티키타카 | 1~4줄 (`['msg', 이름, 대사]`) | 10줄 넘는 장문 대화 금지 (긴 대화는 계층 4로 넘김) |
| **계층 2: 의뢰(퀘스트) 서사** | `data/quests.js` (`QUESTS[id]`) | 메인 시나리오 임무 부여, 히로인 개인 부탁, 공방 수리·토벌 의뢰 | 수주 사연 2~3줄 + 목표 체크리스트 + 보고 연출 | 단순 심부름 금지 — 반드시 **`관찰/LAB → 각인 → 사냥/보스` 학습 계단**이 목표(`goals`)에 맞물려야 함 |
| **계층 3: 탐색·생활 미니 이벤트** | `data/observe.js`, `data/dungeons.js`(`DG_EVENTS`), `data/life.js`(`dayEvents`) | 폰 카메라 현장 스캔, 던전 갈림길 돌발 해프닝(몬무스 함정·옷 찢김), 아침 방문 이벤트 | 3~6줄 + 2~3지선다 선택지(`stat`·보상 변동) | 흐름을 끊는 긴 설명 금지 |
| **계층 4: 하이라이트 VN 컷신 & H씬** | `data/maps/arcadia-scenes.js`, `data/maps/h-scenes.js` (`VN.defScene`) | 구역 첫 진입, 히로인 메인 사건, 율령 여왕 조우/계약, 커뮤 랭크업, **모든 탈의 CG·H씬** | 25~80줄 (스탠딩 표정 변화·배경·CG·선택지 포함, 끝에 `@return`) | **`defScene` 안에서 `@quiz` 연타 금지!** 전투와 계산은 맵(`Field`/`Dungeon`/`Battle`/`Duel`)에서 직접 하게 두고, `defScene`은 드라마와 H 연출에 집중 |

---

### 3-2. 씬 종류별 정확한 엔진 삽입 패턴 (코드 규격)

#### ① 게임 시작 (서장 도입부 → 왕도 제1구역 타일 맵 착지)
- 「새 모험」 선택 시 `G = fresh()`로 RPG 상태를 생성한 뒤, 서장 오프닝 `['vn', 'sc_ch00_opening']`을 실행하고 곧바로 **제1구역 하숙집 앞(`arcadia-d1-inn`, 세이브 수정 옆)** 타일 위에 상철 도트를 세운다.
- 플레이어는 첫 순간부터 직접 걸어서 **밀리**(하숙집), **별채 유리 온실**(사육동·LAB), **하층 시장**(밧줄 상인·상점), **길드 지부**(리나·의뢰 게시판·각인대)를 돌아다니게 된다.

#### ② 메인 시나리오 퀘스트 + 학습 계단 연동 (`data/quests.js` + `data/maps/`)
예시: 제1장 「가짜 눈금과 수문 폭주」를 일자형 VN이 아닌 **실제 조작 퀘스트**로 넣는 법:
```js
// data/quests.js
'q-main-01': {
  name: '제1구역 수문 배관 긴급 점검',
  giver: '리나', board: 'guild-d1', next: 'q-main-02',
  text: '하층 수문 배관이 과충전 요정들 때문에 막혔대요! 먼저 시장과 공방에서 표준 단위와 원 단면적을 익혀 각인한 뒤, 외곽 배수로의 요정 무리를 진정시켜 주세요.',
  goals: [
    { t: 'observe', c: 'circle', label: '수문 원형 밸브 치수 카메라 스캔' },
    { t: 'engraved', c: 'unit-prefix', label: '각인대에서 접두어 술식 새기기' },
    { t: 'engraved', c: 'circle', label: '각인대에서 원 넓이 술식 새기기' },
    { t: 'hunt', c: 'unit-prefix', n: 2, label: '배수로 과충전 넘버 픽시 2마리 조율' },
    { t: 'beat', k: '연습-492', label: '수문 배관실 대장 요정 진정시키기' }
  ],
  accept: [['vn', 'sc_ch01_accept']],          // 수주 직후 짧은 리나 응원 컷신
  done:   [['vn', 'sc_ch01_lina_ladder']],     // 완료 보고 시 별채 사육동 개장 + 리나 서고 사다리 밀착 이벤트!
  rewards: [['money', 150], ['stat', 'calc', 2]]
}
```

#### ③ 5단 장벽 보스 → 6단 율령 여왕 부위파괴 결전 (`Dungeon` / `Field` → `Duel`)
`c04`(강철 광산 성채 · 용인족 여왕 **응력의 테사**)부터 `c20`까지 모든 율령 여왕은 아래 3단 구성으로 삽입한다:
1. **던전/필드 심층부에서 5단 보스 격파**: 예) 광산 성채 보일러실의 `2024-1-1`(원통형 압력용기 보스) 등을 물리쳐 `Duel.locked('c04')` 결계를 해제한다.
2. **결전 문 앞에서 조우 컷신(`defScene`) → `Duel` 돌입 → 계약·전라 해방 컷신(`defScene`)**:
```js
// data/maps/arcadia-d2.js (광산 성채 최심부 결계의 문 이벤트)
{ id: 'queen-c04', kind: 'npc', x: 14, y: 4, name: '응력의 테사', sprite: 'tessa', cond: '!duel_c04',
  run: [
    ['vn', 'sc_c04_tessa_meet'],               // 과충전 중갑주 고통 조우 컷신
    ['duel', 'c04',                            // 5부위(투구·양팔·허리·다리) + 가슴 핵 실제 결전!
      [['vn', 'sc_c04_tessa_tamed'],           // 완전 파열·전라 배설 쾌감 CG + 제2설계도 「골격」 획득!
       ['set', 'tessaJoined', 1]],             // 사육동 & 파티 합류 플래그
      [['msg', '테사', '하아, 하아…… 아직 갑주 안쪽 압력이 남아 있어…… 식을 더 다듬어 와 줘……']]
    ]
  ] }
```

#### ④ 몬무스 사육동 & 마왕성 H씬 삽입 규격 (`별채 유리 온실` → `기계마왕성 침소`)
모든 몬무스(잡몹 16종 · 보스 8종 · 율령 여왕 18인)의 길들이기 및 H씬은 **별채 사육동 맵(`arcadia-greenhouse`)** NPC 이벤트로 배치한다:
- **입주 조건 (`cond`)**: 해당 종족을 1마리 이상 조율 완료(`hunt:<concept>>=1` 또는 `duel_<cXX>`). 맵 위에 해당 몬무스 도트(`px_npixie`, `px_islime`, `px_tessa` 등)가 실제로 돌아다닌다!
- **대화 3단계 분기**:
  1. **평상 대화 (`Mastery < 1`)**: 반파/길들임 스탠딩(`tamed`/`dmg`)으로 상철의 무마력 손을 그리워하는 대사 + 함께 특훈(`Battle` 연습) 선택지.
  2. **과밀착 스킨십 (`Mastery == 1 · 숙련`)**: 전라 스탠딩(`st_<id>_nude`) 해금 이벤트!
  3. **달인 무영창 착정 H씬 (`Mastery >= 2 · 달인`)**: `['vn', 'h_mon_<종족>']` 풀 HCG 장면 개방 (언제든 사육동에서 재감상 가능 + 갤러리 자동 등록!).
  4. **녹슬음(`rust`) 발생 시**: 사육동의 해당 몬무스 머리 위에 발정 표시가 뜨고, 복습 의뢰판(`Review`) 또는 직접 대화로 재조율 전투 후 농밀한 재발정 대사 출력!

#### ⑤ 왕도 인간계 히로인 18인 낮/저녁 일과 & 정복 H씬 삽입 규격
페르소나식 `낮 / 저녁` 시간대(`slot:낮`, `slot:저녁`)와 상철의 5대 능력치(`calc`, `prec`, `nerve`, `craft`, `talk`)를 활용해 왕도 8구역 곳곳에 히로인 NPC를 배치한다:
- **낮(`slot:낮`)**: 각자의 직무 장소에 위치 (길드 접수대 **리나**, 대성문/연병장 **레오나**, 공작저 **샤를로트**, 대성당 **세레스티아**, 마법학원 **엘레나**, 운하청 **실피아**, 상회 **빅토리아**, 감사원 **비비안** 등) → 공학 의뢰(`Quest`) 및 메인 사건 진행.
- **저녁(`slot:저녁`)**: 사적인 공간으로 이동 (하숙집 부엌 **밀리**, 지하 서고 야근 **리나**, 밤 수련장 **레오나**, 고해성사실 **세레스티아**, 몰래 하숙방 찾아오는 **엘레나** 등) → 대화 시 호감도 상승 및 단계별 이벤트(`Rank 1~4` 썸·수치심·반파/전라 스탠딩 → `Rank 5` 개인 정복 HCG `['vn', 'h_heroine_<id>']` + 코옵 패시브 해금!).
- **최종장 (`기계마왕성`)**: 대마력로 역전 후 왕성 맵이 `demon-castle`로 변환되며, 알현실과 마왕 침소에서 모든 히로인과 몬무스를 원하는 조합으로 호출(`st_<id>_nude` 시중 & 하렘 H씬)할 수 있다.

---

## 4. 전체 필요 에셋 마스터 리스트 & 기술 규격표

엔진의 모든 화면이 깨짐·비율 왜곡 없이 돌아가기 위해 필요한 **8대 에셋 카테고리별 파일명·해상도·배경·생성 도구 규격**은 아래와 같다.

### 4-1. 화면·용도별 에셋 기술 규격 총괄표

| 분류 | 파일 경로 · 명명 규칙 | 생성 해상도 → 최종 저장 규격 | 알파(투명) | 생성 도구 · 후처리 | 소비 엔진 | 현재 발주 현황 |
|---|---|---|---|---|---|---|
| **① 조작화면 캐릭터/몬무스 도트** | `assets/px_<id>.webp` | `384×512`(`pixel_char`) → **`48×64` px** (보스급 **`60×80` px**) | **필수 (`RGBA`)** | `nai_batch.py` (`style` 도트 덮어쓰기 + `Image.NEAREST` 무손실 WebP, **waifu2x 제외**) | `field.js` (`imageSmoothingEnabled = false`) | 16종 발주 완료 (`sangcheol`, `meiri`, `lina`, `milly`, `leona`, `charlotte` + 몬무스 10종) / 잔여 히로인 14인·서브 몬무스 추가 예정 |
| **② 조작화면 설비·거점 도트** | `assets/px_<obj>.webp` | `512×512`(`pixel_obj`) → **`48×48` ~ `96×96` px** | **필수 (`RGBA`)** | `nai_batch.py` (`style` 탑뷰 오브젝트 도트 + `Image.NEAREST` 무손실 WebP, **waifu2x 제외**) | `field.js`, `world.js`, `dungeon.js` | 3종 완료 (`save_crystal`, `rune_desk`, `lab_lever`) / LAB 19종·상자·문·월드맵 거점 핀 ~25종 추가 필요 |
| **③ 인간계 히로인 & 동료 스탠딩** | `assets/st_<id>_<표정\|dmg\|nude>.webp` | `832×1216`(`stand`) → waifu2x 2배 **`1664×2432` px** (`2:3`) | **필수 (`RGBA`)** | `nai_batch.py` (`nai-style.json` 기본 지정 화풍 + `stand_index.py` 자동 색인) | `vn.js`, `menu.js`(초상 크롭), 프로필 뷰어 | 오르페이아·메이리·초반/상류층 히로인 10인(**전원 `_nude` 포함**) 발주 완료 / 잔여 히로인 8인(표정 5종 + `dmg` + **`nude` 필수**) 발주 필요 |
| **④ 일반/보스 몬무스 3단 전투 스탠딩** | `assets/st_<종족>_overcharge.webp`<br>`assets/st_<종족>_tamed.webp`<br>**`assets/st_<종족>_nude.webp`** | `832×1216`(`stand`) → waifu2x 2배 **`1664×2432` px** (`2:3`) | **필수 (`RGBA`)** | `nai_batch.py` (`nai-style.json` 기본 지정 화풍, **전 종족 3단계 세트 필수**) | `battle.js` (`tear 0→1→2`), `monster-art.js`, `title.js`(도감), `vn.js`(사육동) | 8대 속성 대표 10종 × 3단계(30장, **전원 `_nude` 포함**) 발주 완료 / 세부 변종 잡몹·중간보스 14종 × 3단계(42장) 단계별 확충 |
| **⑤ 율령 여왕 결전(`Duel`) 적층 차분** | `assets/named/<c04~c20>/`<br>• `body_t0~t3.webp` (`t3` = **완전 전라**)<br>• `armor_<slot>.webp` (`3~6`부위)<br>• `core_{locked,open,done}.webp`<br>• `face_{normal,smug,angry,hurt,shy,calm}.webp` | **`832×1216` px** (**동일 캔버스·동일 원점 고정**, `size:[832,1216]`) | **필수 (`RGBA`)** | **`tools/nai_layers.py`** (`nai-diffusion-5-full-medium-inpainting`, 8px 격자 마스크 합성 → `data/named-art.js` 등록) | `duel.js`, `lawart.js`, `battle.js`(`opts.duel`) | 현재 `c04`에 시험용 오르페이아 더미만 있음 → **`c04` 테사부터 17인 전원 `nai_layers.py` 제작 필수!** |
| **⑥ 배경 일러스트 (왕도 8구역·던전·마왕성)** | `assets/bg_<장소>.webp` | `1216×832`(`bg`) → waifu2x 2배 **`2432×1664` px** (`16:9` 계열) | 불투명 (`RGB`) | `nai_batch.py` (`no humans`, 지정 화풍 배경) | `vn.js`, 던전/거점 연출 | 왕도 8종 + 마왕성 옥좌(`bg_demon_castle_throne`) 발주 완료 / 잔여 구역(대성당·공작저·마법학원·운하·하늘항구·폐시계탑·마왕 침소 등 ~18종) 필요 |
| **⑦ 스토리 이벤트 CG & 결전 파괴 컷인** | `assets/cg_<장>_<사건>.webp`<br>`assets/named/<cXX>/cg_t1~t3.webp` | `1216×832`(`bg`) → waifu2x 2배 **`2432×1664` px** | 불투명 (`RGB`) | `nai_batch.py` (`nai-style.json` 기본 지정 화풍) | `vn.js`(`@bg cg_...`), `duel.js`(`cut()`) | 타이틀·픽시 조율·샤를로트 구출·테사 갑주 파열 4종 발주 완료 / 주요 히로인 럭키스케베·마왕 등극 이벤트 CG ~16종 필요 |
| **⑧ 본편 HCG (몬무스 달인 · 율령 · 히로인 · 마왕성)** | `assets/cg_h_<대상>_<번호>.webp` | `1216×832`(`bg`) → waifu2x 2배 **`2432×1664` px** | 불투명 (`RGB`) | `nai_batch.py` (`chars` 멀티 캐릭터 좌표 분리 + `source#`/`target#` 태그) | `vn.js` (`VN.defScene` H씬 + 갤러리 회상) | 사육동·커뮤·마왕성 씬 조립 순서에 맞춰 대상별 1~2장씩(총 ~75장) 순차 발주 |

---

### 4-2. 전 캐릭터 필수 스탠딩 세트 규칙 (누락 방지 기준)

주인님 지침에 따라 **예외 없이 모든 여성 등장인물과 모든 몬무스는 반드시 `전라 스탠딩(st_<id>_nude.webp)`을 보유**해야 한다.

1. **왕도 인간계·아인종 히로인 18인 + 오르페이아(안드로이드) + 메이리(`rul01`)**:
   - 기본 표정 5종: `smile`(평소/미소), `serious`(진지), `angry`/`pout`(화남/뾰로통), `surprised`(놀람), `shy`(홍조/수치)
   - 탈의 차분 2종: `dmg`(전투·사고 의상 반파), **`nude`(완전 전라 — 마왕성 시중·H씬 도입부 필수)**
   - 조작화면 도트 1종: `px_<id>.webp` (`48×64` 투명 배경)
2. **일반/중간보스 몬무스 24종**:
   - 전투·사육동 3단계 세트: `overcharge`(과충전 코르셋/무장) → `tamed`(의상 반파·하트눈 해방) → **`nude`(완전 전라·탈진)**
   - 조작화면 도트 1종: `px_<종족>.webp` (`48×64`, 보스급 `60×80` 투명 배경)
3. **율령 여왕 17인 (`c04` ~ `c20`)**:
   - VN·사육동 스탠딩: `armor`(완전 무장), `dmg`(반파), `smile`/`shy`(길들인 후 평상복), **`nude`(완전 전라)**
   - `Duel` 결전 레이어 세트: 아래 **§5 규격**에 따른 동일 원점 적층 파일 일체
   - 조작화면 도트 1종: `px_<id>.webp` (`60×80` 투명 배경)

---

## 5. 17대 율령 여왕 (`c04`~`c20`) `Duel` 부위파괴 레이어 명세

`engine/duel.js`의 `Duel.plan(id)`가 각 챕터의 개념 수에 맞춰 자동으로 배정하는 **실제 갑주 부위 슬롯 수와 부위 목록**은 다음과 같으며, `tools/nai_layers.py` 작업 시 이 슬롯 이름(`head`, `shoulder`, `armL`, `armR`, `waist`, `legs`)과 정확히 일치하는 `armor_<slot>.webp` 층을 생성해야 `lint.js`(L355) 검사를 통과한다.

| 챕터 ID | 속성 · 지역 | 율령 여왕 (종족) | 부위 수 | `armor_<slot>.webp` 필수 슬롯 목록 | `body_t0~t3` 구성 | 오르페이아 설계도 |
|---|---|---|---:|---|---|---|
| **`c04`** | 강 · 광산 성채 | **테사** (드래곤뉴트) | **5부위** | `head`, `armL`, `armR`, `waist`, `legs` | `t0` 이너 슈트 → `t1~t2` 찢김 → **`t3` 완전 전라** | 골격 |
| **`c05`** | 강 · 광산 성채 | **토르카** (미노타우로스) | **4부위** | `head`, `armL`, `armR`, `legs` | 동일 (`t3` 완전 전라) | — |
| **`c06`** | 강 · 광산 성채 | **필리아** (가고일 나이트) | **6부위** | `head`, `shoulder`, `armL`, `armR`, `waist`, `legs` | 동일 (`t3` 완전 전라) | — |
| **`c07`** | 화 · 증기기관 도시 | **칼로리** (샐러맨더 여왕) | **4부위** | `head`, `armL`, `armR`, `legs` | 동일 (`t3` 완전 전라) | 심장(동력로·냉각) |
| **`c08`** | 화 · 증기기관 도시 | **엔트로** (불사조 하피) | **4부위** | `head`, `armL`, `armR`, `legs` | 동일 (`t3` 완전 전라) | — |
| **`c09`** | 화 · 증기기관 도시 | **베스파** (화빙 구미호) | **3부위** | `head`, `waist`, `legs` | 동일 (`t3` 완전 전라) | — |
| **`c10`** | 수 · 대운하 외교구 | **메르** (퀸 슬라임) | **4부위** | `head`, `armL`, `armR`, `legs` | 동일 (`t3` 완전 전라) | 혈관(순환) |
| **`c11`** | 수 · 대운하 외교구 | **베르나** (리바이어던) | **5부위** | `head`, `armL`, `armR`, `waist`, `legs` | 동일 (`t3` 완전 전라) | — |
| **`c12`** | 수 · 대운하 외교구 | **카비타** (크라켄 공주) | **6부위** | `head`, `shoulder`, `armL`, `armR`, `waist`, `legs` | 동일 (`t3` 완전 전라) | — |
| **`c13`** | 정 · 결정 숲 대장간 | **마르텐** (보석 여제) | **5부위** | `head`, `armL`, `armR`, `waist`, `legs` | 동일 (`t3` 완전 전라) | 피부(소재) |
| **`c14`** | 수 · 유압 공방 | **파스카** (촉수 알라우네) | **4부위** | `head`, `armL`, `armR`, `legs` | 동일 (`t3` 완전 전라) | 근육(액추에이터) |
| **`c15`** | 단 · 정밀 공방구 | **멜티** (마그마 라미아) | **4부위** | `head`, `armL`, `armR`, `legs` | 동일 (`t3` 완전 전라) | 손끝(정밀 가공) |
| **`c16`** | 단 · 정밀 공방구 | **미크라** (사마귀 자동인형) | **5부위** | `head`, `armL`, `armR`, `waist`, `legs` | 동일 (`t3` 완전 전라) | — |
| **`c17`** | 풍 · 하늘항구 고원 | **자이라** (그리폰 여왕) | **6부위** | `head`, `shoulder`, `armL`, `armR`, `waist`, `legs` | 동일 (`t3` 완전 전라) | 걸음(균형) |
| **`c18`** | 풍 · 아카데미 시계탑 | **레조나** (음파 퀸서큐버스) | **3부위** | `head`, `waist`, `legs` | 동일 (`t3` 완전 전라) | — |
| **`c19`** | 뇌 · 지하 폐시계탑 | **샤프티** (기갑 키메라) | **4부위** | `head`, `armL`, `armR`, `legs` | 동일 (`t3` 완전 전라) | 구동계(관절 동력) |
| **`c20`** | 뇌 · 왕도 대마력로 | **기어리** (기계 아라크네) | **6부위** | `head`, `shoulder`, `armL`, `armR`, `waist`, `legs` | 동일 (`t3` 완전 전라) | — |

---

## 6. 향후 본편 제작 표준 작업 순서 (체크리스트)

앞으로 모든 챕터·구역 작업은 일자형 VN 대본 집필이 아니라 **아래 6단계 RPG 수직 슬라이스(Vertical Slice) 공정**을 엄수한다.

1. **엔진 기반 정리 (선행 1회)**
   - [ ] `vn.js`의 `galleryCgs()` / `sceneList()`가 맵 이벤트용 `VN.defScene` 안의 CG·HCG도 자동 수집해 갤러리/회상에 띄우도록 패치.
   - [ ] `data/party.js`에 `rul01` 정식 이름(`메이리`) 반영 및 `c04~c20` 율령 여왕 동료 스탯·역할 등록.
   - [ ] 화폐 표기(`냥` → `은화` 또는 `G`) 통일 및 「새 모험」 시 서장 오프닝 후 **왕도 제1구역 타일 맵**으로 직행 연결.
2. **구역 타일 맵 & 월드맵 거점 제작 (`data/maps/arcadia-dX.js`)**
   - [ ] 거점 마을 맵(여관·길드·상점·사육동·각인대·LAB·관찰 지점) + 야외 사냥터 필드(배회 몬무스 풀 `pool`) + 갈림길 던전(`data/dungeons.js`) 배치.
   - [ ] 일반 주민·상인·배치된 히로인의 `낮 / 저녁` 시간대별 필드 말풍선(`['msg']`, `['choice']`) 작성.
3. **메인/서브 의뢰(`data/quests.js`)로 학습 6계단 연결**
   - [ ] `관찰/LAB → 판서 → 각인 → 필드/던전 몬무스 조율 → 5단 장벽 보스 → 6단 Duel`이 자연스러운 의뢰 목표(`goals`)로 이어지게 설계.
4. **하이라이트 VN 컷신 & H씬 분리 삽입 (`data/maps/arcadia-scenes.js`, `h-scenes.js`)**
   - [ ] 이미 작성해 둔 `ch00~ch04`의 알짜 서사·코미디·탈의 연출을 맵 트리거용 `VN.defScene`으로 모듈화하여 이식하고, 사육동 달인 착정 H씬 및 히로인 저녁 커뮤 씬 추가.
5. **구역별 에셋 & `LawArt` 적층 레이어 발주 (`nai-assets.json` + `nai_layers.py`)**
   - [ ] 신규 등장 캐릭터·몬무스는 반드시 **도트(`px_`) + 스탠딩(`표정/반파/전라 _nude`) + HCG** 세트로 발주하고, 율령 여왕은 `nai_layers.py`로 부위파괴 레이어 생성.
6. **통합 검증 (`lint.js` + 플레이 동선 점검)**
   - [ ] `node tools/lint.js -w` 오류·경고 0건 확인 후 커밋·푸시.
