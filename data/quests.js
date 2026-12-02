'use strict';
// 의뢰(퀘스트) 데이터 — 엔진은 engine/quest.js. 이야기 의뢰(의뢰인·사정·연작)는 스토리 확정 뒤에 쓴다. 지금은 엔진 시험용 연작 하나뿐.
// 형식:
//  QUESTS[id] = {
//   name, giver?(의뢰인 이름 — 표시용), text(받을 때 보여 주는 사정), cond?(받을 수 있는 조건 글 — RPG.test),
//   board?(이 의뢰가 붙는 게시판 id — 맵 명령 ['qboard', 게시판]), next?(끝내면 이어지는 의뢰 id — 같은 의뢰인에게 ['offer', 첫 의뢰]면 연작을 따라간다),
//   goals:[목표…], rewards?:[맵 명령…](보고할 때 실행 — money·item·tactic·relic·card·stat·set …), reward?(보상 미리보기 글 — 없으면 rewards에서 만든다),
//   accept?:[명령…](받을 때) · done?:[명령…](보고 대사 — 보상 앞) · remind?(아직일 때 의뢰인의 말) }
// 목표(t = 종류) — 상황에 맞는 것을 골라 쓸 수 있다. label을 주면 그 글로 보인다.
//  {t:'hunt', c:개념, n}      받은 뒤로 그 종족 잡몹을 n마리(G.hunt 증가분)
//  {t:'lab'|'observe'|'engraved', c:개념}  LAB 목표 달성 · 현장 관찰 · 각인(학습 기록 — 받기 전에 해 두었으면 이미 된 것)
//  {t:'beat', k:문항 키}      그 몬스터(보스)를 쓰러뜨림
//  {t:'item', id, n?, take?}  장비·물건을 n개 가지고 있기(take면 보고할 때 건넨다)
//  {t:'money', n, take?}      돈 n냥(take면 건넨다)
//  {t:'dungeon', id}          그 던전의 끝 칸까지
//  {t:'flag', f, n?, label}   플래그가 n 이상(대화·조사 같은 이야기 쪽 목표 — 맵 이벤트가 ['set', f]로 세운다)
//  {t:'cond', cond, label}    아무 조건 글(위로 안 되는 것)
window.QUESTS = {
  'q-test-1': { name: '저울 눈금 맞추기', giver: '저울 가게 주인', board: 'test', next: 'q-test-2',
    text: '접두어를 헷갈리는 손님이 많아서 저울 눈금이 엉망이에요. 밖의 접두어 무리를 좀 정리하고, 저울도 1 kN에 맞춰 봐 주세요.',
    remind: '아직이에요? 들판의 접두어 무리, 그리고 저울이요.',
    goals: [{ t: 'hunt', c: 'unit-prefix', n: 2 }, { t: 'lab', c: 'mass-weight' }],
    done: [['msg', '저울 가게 주인', '눈금이 딱 맞네요! 이거 받아 주세요.']],
    rewards: [['money', 120], ['tactic', 't_scan']] },
  'q-test-2': { name: '갱도 끝의 저울추', giver: '저울 가게 주인', cond: 'quest:q-test-1',
    text: '시험 갱도 끝에 옛 저울추가 굴러떨어졌대요. 끝까지 가 보고, 오는 길에 마이크로미터도 하나 구해다 주실래요?',
    goals: [{ t: 'dungeon', id: 'test-dg' }, { t: 'item', id: 'w_micro', n: 1, take: 1 }],
    done: [['msg', '저울 가게 주인', '이걸로 가게가 다시 살았어요. 고마워요, 모험가님.']],
    rewards: [['money', 200], ['stat', 'craft', 2]] },
  // ── 본편 왕도 아르카디아 제1·2구역 의뢰 연작 — 같은 사건을 다룬 장(chDone_)을 끝낸 뒤에 열린다(2026.12.02)
  'q-arc-01': { name: '배수로 과충전 요정 진정', giver: '리나', board: 'arcadia', cond: 'chDone_ch01', next: 'q-arc-02',
    text: '왕도 외곽 수문 배수로에 마력 체증으로 폭주한 넘버 픽시들이 몰려 있어요! 길드 각인대에서 「단위 접두어」를 새기고, 온실 저울을 맞춘 뒤 두 마리만 진정시켜 주세요!',
    remind: '각인대에서 단위 접두어 카드를 먼저 새기시고, 별채 온실 저울 실험이랑 수문 배수로 사냥까지 부탁드려요!',
    goals: [{ t: 'engraved', c: 'unit-prefix' }, { t: 'lab', c: 'mass-weight' }, { t: 'hunt', c: 'unit-prefix', n: 2 }],
    done: [],   // sc_arc_lina_ladder는 1장(지하 서고 사다리)과 같은 사건 — 장 진행에 맞춰 열면서 뺐다(장면은 arcadia-scenes.js에 남김)
    rewards: [['money', 160], ['tactic', 't_scan'], ['stat', 'calc', 2]] },
  'q-arc-02': { name: '공작가 증기 마차 제동 점검', giver: '샤를로트', board: 'arcadia', cond: 'quest:q-arc-01 chDone_ch03', next: 'q-arc-03',
    text: '흥, 평민 조율사 주제에 눈썰미는 제법이군요! 제 마차 차축이 왜 과열됐는지 시장 상자의 마찰과 지렛대 토크를 검증해서 직접 보고하도록 하세요!',
    remind: '시장 화물 상자의 마찰 관찰이랑 별채 지렛대 실험, 그리고 저한테 차축 점검 보고예요! 늦으면 벌점이에요!',
    goals: [{ t: 'observe', c: 'friction' }, { t: 'lab', c: 'moment' }, { t: 'flag', f: 'arcCharlotteSaved', label: '시장 광장의 샤를로트에게 차축 점검하기' }],
    done: [['msg', '샤를로트|shy', '흐, 흥…! 정확히 제동 핀 편마모까지 짚어내다니… 특채 추천서에 서명해 줄 테니 감사히 여겨요!']],
    rewards: [['money', 240], ['item', 'w_vernier'], ['stat', 'prec', 2]] },
  'q-arc-03': { name: '강철 성벽의 응력 시험', giver: '레오나', board: 'arcadia', cond: 'quest:q-arc-02 chDone_ch04', next: 'q-arc-04',
    text: '제2구역 강철 광산 성채는 내압과 하중으로 기둥이 우는 위험 지대다. 마력 0의 손으로 버틸 수 있는지, 「응력」을 각인하고 인장 시험기와 실전 사냥으로 증명해 보여라.',
    remind: '응력 각인, 온실 혹은 성채의 인장 시험기(LAB), 그리고 강철 슬라임걸 두 마리 제압이다. 방심하지 마라.',
    goals: [{ t: 'engraved', c: 'stress' }, { t: 'lab', c: 'stress' }, { t: 'hunt', c: 'stress', n: 2 }],
    done: [['vn', 'sc_arc_leona_gate']],
    rewards: [['money', 320], ['item', 'a_leather'], ['set', 'arcD2Pass', 1], ['stat', 'nerve', 2]] },
  'q-arc-04': { name: '강철 광산 갱도와 용린의 그림자', giver: '레오나', board: 'arcadia', cond: 'quest:q-arc-03 chDone_ch04',
    text: '갱도 심층의 압력용기 보스를 진정시키고, 성채 안쪽의 폭주하는 응력 대장 개체까지 제압해 다오. 그 너머에 제4율령 「응력의 테사」가 기다리고 있다.',
    remind: '강철 광산 갱도 끝까지 돌파하고, 성채 마당의 응력 보스(2025-3-18)를 꺾어야 결계의 문에 도전할 자격이 생긴다.',
    goals: [{ t: 'dungeon', id: 'arcadia-mine-dg' }, { t: 'beat', k: '2025-3-18' }],
    done: [['msg', '레오나|shy', '…네 계산과 손끝에는 한 치의 흔들림도 없군. 근위기사단장으로서 제2구역 결계의 문 출입을 정식 허가한다.']],
    rewards: [['money', 480], ['item', 'w_ingot'], ['stat', 'nerve', 3]] },
};
