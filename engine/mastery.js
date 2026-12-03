'use strict';
// 숙련도 — 플레이어의 「진짜」 기계공학 실력이 자라는 기록(docs/학습-설계.md §5-4, docs/배틀-설계.md §4-5).
//  종족(개념)마다 견습 → 숙련 → 달인. 전투를 이길 때마다 쌓이고, 학습 기록이라 게임 오버에도 남는다(records.skill).
//   견습(0): 기본 경로 — 카드 한 장씩 차근차근
//   숙련(1): 그 종족을 2번 이김. 이 단계부터 오르페이아가 「접는 법(합성 술식)」을 가르친다(유도 각인 — 다음 단계에서 만든다)
//   달인(2): 첫 시도 승리 3번(숙련 뒤에도 앞에도 센다) — 또는 무영창 도전 성공. 무영창(답을 바로 계산해 일격)이 열린다
//   녹슬음: 달인인데 그 종족에게 함정 기술을 2번 이상 맞거나 지면 숙련으로 내려간다(복습으로 다시 증명)
//  전역 기술
//   암산: 0부 단위 종족(접두어·단위 환산·10의 거듭제곱) 하나라도 숙련 → 보스전에서 중간값(장벽 하나의 값)을 카드 없이 머릿속으로 적어 깰 수 있다
const Mastery=(()=>{
const NAMES=['견습','숙련','달인'];
const UNIT=['unit-prefix','unit-convert','pow10'];
const R=()=>records.skill||(records.skill={});
const get=c=>R()[c]||{w:0,f:0,st:0};
function stage(c){return get(c).st||0;}
function mental(){return UNIT.some(c=>stage(c)>=1);}
// 이긴 뒤: {first, mistakes, noch(무영창으로 끝냄), challenge(달인 전 도전)} → 일어난 일 목록
function win(c,{first,mistakes,noch,challenge}){
 if(!c)return [];const r={...get(c)},ev=[],had=mental();
 r.w++;if(first)r.f++;r.at=Date.now();r.day=RPG.state()?.day?.n??r.day;   // 복습 의뢰판(engine/life.js)이 쓴다
 if(r.st===2&&mistakes>=2){r.st=1;r.rust=1;ev.push({t:'rust',msg:`「${name(c)}」 숙련도가 녹슬었어요 — 달인 → 숙련. 첫 시도로 다시 증명해요.`});}
 else if(r.st<2&&noch&&challenge&&first){r.st=2;r.rust=0;ev.push({t:'up',msg:`무술 증명! 「${name(c)}」 단번에 달인이에요.`});}
 else{if(r.st===0&&r.w>=2){r.st=1;ev.push({t:'up',msg:`「${name(c)}」 숙련 — 이 종족은 이제 손에 익었어요.`});}
  if(r.st===1&&r.f>=3){r.st=2;r.rust=0;ev.push({t:'up',msg:`「${name(c)}」 달인 — 무술(無術)이 열렸어요. 술식 없이 답을 바로 계산해 일격할 수 있어요.`});}}
 R()[c]=r;save();
 if(!had&&mental())ev.push({t:'skill',msg:'새 기술 「암산」 — 보스의 중간값을 카드 없이 머릿속으로 구해 적어 장벽을 깰 수 있어요.'});
 return ev;
}
function lose(c){if(!c)return [];const r={...get(c)};r.at=Date.now();if(r.st===2){r.st=1;r.rust=1;R()[c]=r;save();return [{t:'rust',msg:`「${name(c)}」 숙련도가 녹슬었어요 — 달인 → 숙련.`}];}return [];}
const name=c=>(window.CONCEPTS||[]).find(x=>x.id===c)?.name||c;
function summary(){const all=R(),n=[0,0,0];for(const v of Object.values(all))n[v.st||0]++;return {seen:Object.keys(all).length,stages:n};}
return {stage,mental,win,lose,NAMES,summary,get};
})();
