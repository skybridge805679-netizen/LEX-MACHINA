'use strict';
// 의뢰(퀘스트) 데이터 — 엔진은 engine/quest.js(시나리오-대기-작업 B-5 반영).
//  · 시험용 q-test-1→2 유지
//  · 본편 메인 연작 q-arc-01 ~ q-arc-09 (제1~3구역 재료역학·열역학 전 구간 연결)
//  · 왕도 히로인·장인 개인 의뢰(게시판 'arcadia' 수록: 세라피나·브룬·빅토리아·벨벳 기어 쌍둥이)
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

  // ── 본편 메인 의뢰 연작 (제1구역 ~ 제3구역)
  'q-arc-01': { name: '배수로 과충전 요정 진정', giver: '리나', board: 'arcadia', cond: 'chDone_ch01', next: 'q-arc-02',
    text: '왕도 외곽 수문 배수로에 마력 체증으로 폭주한 넘버 픽시들이 몰려 있어요! 길드 각인대에서 「단위 접두어」를 새기고, 온실 저울을 맞춘 뒤 두 마리만 진정시켜 주세요!',
    remind: '각인대에서 단위 접두어 카드를 먼저 새기시고, 별채 온실 저울 실험이랑 수문 배수로 사냥까지 부탁드려요!',
    goals: [{ t: 'engraved', c: 'unit-prefix' }, { t: 'lab', c: 'mass-weight' }, { t: 'hunt', c: 'unit-prefix', n: 2 }],
    done: [['msg', '리나|smile', '수문 배수로의 역류 수치가 말끔히 내려갔어요! 역시 상철 님이세요!']],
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

  'q-arc-04': { name: '강철 광산 갱도와 용린의 그림자', giver: '레오나', board: 'arcadia', cond: 'quest:q-arc-03 chDone_ch04', next: 'q-arc-05',
    text: '갱도 심층의 압력용기 보스를 진정시키고, 성채 마당의 폭주하는 응력 대장 개체까지 제압해 다오. 그 너머 용광로에 「응력의 테사」가 기다리고 있다.',
    remind: '강철 광산 갱도 끝까지 돌파하고, 성채 마당의 응력 보스(2025-3-18)를 꺾어야 결계의 문에 도전할 자격이 생긴다.',
    goals: [{ t: 'dungeon', id: 'arcadia-mine-dg' }, { t: 'beat', k: '2025-3-18' }],
    done: [['msg', '레오나|shy', '…네 계산과 손끝에는 한 치의 흔들림도 없군. 근위기사단장으로서 제2구역 전 구역 출입을 정식 허가한다.']],
    rewards: [['money', 480], ['item', 'w_ingot'], ['stat', 'nerve', 3]] },

  'q-arc-05': { name: '심층 권양기 주축의 비틀림', giver: '레오나', board: 'arcadia', cond: 'quest:q-arc-04 chDone_ch05', next: 'q-arc-06',
    text: '병영 지하 권양기 수직갱에서 강한 비틀림 마력파가 올라오고 있다. 권양기 쇠사슬 안전율을 관찰하고 「비틀림」 술식을 새긴 뒤 수직갱 끝까지 정화해 다오.',
    remind: '병영 지하 연병장의 쇠사슬 안전율 관찰, 비틀림 각인, 그리고 심층 권양기 수직갱 돌파다.',
    goals: [{ t: 'observe', c: 'safety-factor' }, { t: 'engraved', c: 'torsion' }, { t: 'dungeon', id: 'arcadia-shaft-dg' }],
    done: [['msg', '레오나|shy', '권양기 주축의 떨림이 완전히 멎었군… 네가 곁에 있으니 기사단 전체가 살았다.']],
    rewards: [['money', 520], ['item', 'w_torque'], ['stat', 'calc', 2]] },

  'q-arc-06': { name: '북측 망루의 처짐과 오일러 기둥', giver: '브룬', board: 'arcadia', cond: 'quest:q-arc-05 chDone_ch06', next: 'q-arc-07',
    text: '북측 망루 철골 기둥들이 바람 하중에 휘청거리고 있네! 망루 시험대에서 「굽힘응력」과 「좌굴」을 검증하고, 과충전 마물 둘을 정리해 주게!',
    remind: '성벽 북측 망루의 굽힘응력·좌굴 실험(LAB)과 망루 마물 퇴치라네!',
    goals: [{ t: 'lab', c: 'bending-stress' }, { t: 'lab', c: 'buckling' }, { t: 'hunt', c: 'bending-stress', n: 2 }],
    done: [['msg', '브룬|smile', '크하하! 약축 방향 버팀대까지 완벽하게 들어갔네! 이제 어떤 폭풍이 불어도 망루는 끄떡없다네!']],
    rewards: [['money', 580], ['tactic', 't_euler'], ['stat', 'craft', 2]] },

  'q-arc-07': { name: '상회가 보일러실의 이상기체 소동', giver: '빅토리아', board: 'arcadia', cond: 'chDone_ch07', next: 'q-arc-08',
    text: '호호, 조율사 도련님. 저희 상회가 살롱 지하 화로 압력이 자꾸 요동치네요. 「이상기체」 술식을 각인하고 살롱의 기체 실험기를 손봐 주실래요?',
    remind: '제3구역 상회가 살롱 안의 이상기체 실험기(LAB)와 각인, 그리고 중앙 증기역 과열 마물 정리예요♪',
    goals: [{ t: 'engraved', c: 'ideal-gas' }, { t: 'lab', c: 'ideal-gas' }, { t: 'hunt', c: 'ideal-gas', n: 2 }],
    done: [['msg', '빅토리아|smile', '어머, 바늘이 거짓말처럼 얌전해졌네요! 약속한 후원금에 제 특별 보너스까지 얹어 드릴게요♥']],
    rewards: [['money', 640], ['item', 'w_ember'], ['stat', 'talk', 2]] },

  'q-arc-08': { name: '공작저 지하실과 영구기관의 잔해', giver: '샤를로트', board: 'arcadia', cond: 'quest:q-arc-07 chDone_ch08', next: 'q-arc-09',
    text: '그 사기꾼 마도사가 남긴 보일러 배관이랑 중앙 지하 증기회랑에서 아직도 더운 김이 새어 나와요! 「열역학 제2법칙」 실험과 지하 증기회랑 점검을 맡기겠어요!',
    remind: '공작저 보일러실의 제2법칙 실험기(LAB)와 중앙 증기역 쪽 지하 증기회랑 돌파예요!',
    goals: [{ t: 'lab', c: 'second-law' }, { t: 'dungeon', id: 'arcadia-steam-dg' }],
    done: [['msg', '샤를로트|shy', '흐, 흥…! 당주로서 공로를 치하하는 것뿐이니까 그렇게 빤히 보지 마세요!']],
    rewards: [['money', 720], ['tactic', 't_carnot'], ['stat', 'prec', 2]] },

  'q-arc-09': { name: '벨벳 기어 회전무대 냉각 조율', giver: '루나', board: 'arcadia', cond: 'quest:q-arc-08 chDone_ch09',
    text: '오페라 극장 무대 조명이 켜질 때마다 바닥 냉동기랑 증기탕 배관이 버거워해요. 증기탕 혼합 수조를 관찰하고 극장 냉동 사이클 장치를 조율해 주실 수 있을까요?',
    remind: '증기탕의 혼합 온도 관찰(열량)과 오페라 극장 냉동 장치(LAB), 그리고 열전달 마물 두 마리 진정이에요.',
    goals: [{ t: 'observe', c: 'calorimetry' }, { t: 'lab', c: 'refrigeration' }, { t: 'hunt', c: 'heat-transfer', n: 2 }],
    done: [['msg', '루나|smile', '무대 공기가 맑은 밤바람처럼 시원해졌어요… 다음 막이 오를 땐 가장 좋은 귀빈석을 비워 둘게요, 상철 님♪']],
    rewards: [['money', 800], ['relic', 'r_heatsink'], ['stat', 'talk', 3]] },

  // ── 히로인 · 구역 게시판 개인 의뢰 4종
  'q-sub-seraphina': { name: '대성문 석판 균열과 권양 동력 조사', giver: '세라피나', board: 'arcadia', cond: 'chDone_ch02',
    text: '대성문 광장 돌바닥이 특정 마차 바퀴 자국을 따라 자꾸 깨지고 있습니다! 광장의 바퀴 자국 압력을 관찰하고 성벽 현장의 도르래 권양 동력까지 확인해 주시겠습니까?',
    remind: '대성문 광장의 바퀴 자국 관찰(압력)과 성벽 보수 현장의 도르래 관찰(동력)입니다!',
    goals: [{ t: 'observe', c: 'pressure' }, { t: 'observe', c: 'power' }],
    done: [['msg', '세라피나|smile', '아하, 쇠바퀴 폭 규격을 넓히면 바닥 압력이 줄어드는 거군요! 당장 성문 통행 규정에 반영하겠습니다!']],
    rewards: [['money', 220], ['tactic', 't_guard'], ['stat', 'prec', 1]] },

  'q-sub-brun': { name: '드워프 장인의 단면 계수 시험', giver: '브룬', board: 'arcadia', cond: 'chDone_ch05',
    text: '성채 병영 들보를 H형강으로 바꿨더니 쇠는 덜 드는데 훨씬 튼튼하더군! 병영의 단면 실험대와 전단력·굽힘모멘트 선도 장치를 직접 돌려 보고 수치를 뽑아 주게!',
    remind: '병영 지하 연병장의 단면(section)·선도(sfd-bmd) 실험 장치 두 대라네!',
    goals: [{ t: 'lab', c: 'section' }, { t: 'lab', c: 'sfd-bmd' }],
    done: [['msg', '브룬|smile', '역시 자네야! 도면 한 장으로 대장간 철괴를 절반이나 아꼈으니 한턱 단단히 쏘겠네!']],
    rewards: [['money', 420], ['tactic', 't_s_harden'], ['stat', 'craft', 2]] },

  'q-sub-victoria': { name: '귀족가 와인 저장고 항온 점검', giver: '빅토리아', board: 'arcadia', cond: 'chDone_ch07',
    text: '살롱 아래 백 년 묵은 빈티지 와인 저장고 온도가 들썩여서 큰일이에요. 경계일 실험기와 상태 변화 공식을 점검해 제 보물들을 지켜 주세요♪',
    remind: '상회가 살롱의 일과 열(work-heat) 실험기와 상태 변화(gas-process) 각인이에요!',
    goals: [{ t: 'lab', c: 'work-heat' }, { t: 'engraved', c: 'gas-process' }],
    done: [['msg', '빅토리아|shy', '후훗, 덕분에 가장 귀한 와인이 무사하네요. 이 병은 나중에 도련님과 단둘이 마실 때 따야겠어요♥']],
    rewards: [['money', 500], ['item', 'c_gasket'], ['stat', 'talk', 2]] },

  'q-sub-twins': { name: '파이프 오르간 증기압 조율', giver: '솔라', board: 'arcadia', cond: 'chDone_ch09',
    text: '조율사 오빠! 극장 파이프 오르간이 고음에서 자꾸 삑사리가 나요! 오페라 극장의 증기 건도 장치랑 증기탕 열전달 장치를 맞춰서 오르간 숨통 좀 틔워 주세요!',
    remind: '오페라 극장의 증기(steam) 실험기랑 증기탕의 열전달(heat-transfer) 실험기예요!',
    goals: [{ t: 'lab', c: 'steam' }, { t: 'lab', c: 'heat-transfer' }],
    done: [['msg', '솔라|smile', '와아, 파이프 오르간 소리가 천상계로 바뀌었어요! 언니랑 제가 뽀뽀 세례라도 해 줘야겠는데♥']],
    rewards: [['money', 620], ['tactic', 't_sync'], ['stat', 'nerve', 2]] },
};
