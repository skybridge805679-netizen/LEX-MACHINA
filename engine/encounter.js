'use strict';
// 인카운터 — 필드의 잡몹 심볼은 「문항 하나」가 아니라 「종족 풀」이다(2026.11.30 주인님: 잡몹도 함수화 — 노가다하면서 계속 다른 문제를 랜덤하게).
//  맵 몬스터 {id, pool:{concepts:[개념 id…] | parts:[마디…], lv:[최소,최대]?, n:[최소,최대]?}, x, y, move}
//  닿을 때마다: 풀 안의 문제 틀(연습 문제 step 4, 숫자를 바꿀 수 있으면 vary)에서 1~3마리를 무작위로 뽑고, 숫자도 새로 정한다(Judge.build vary).
//  학습 기록(첫 시도)·랭크는 틀(문항 키)마다 처음 한 번만 센다.
const Encounter=(()=>{
const lvOf=k=>(window.LEVELS?.q||{})[k]||1;
//  각인하기 전엔 그 종족이 나오지 않는다(학습-장치-설계 ③): 후보는 각인한 개념(Engrave.done)의 틀만. 하나도 없으면 「봉인된 둥지」(sealed).
const ok=c=>typeof Engrave==='undefined'||!!RPG.state()?.training||Engrave.done(c);   // 훈련장은 봉인 없음
function candidates(pool,all){const P=pool||{},cs=new Set(P.concepts||[]),ps=new Set(P.parts||[]),[a,b]=P.lv||[1,99];
 return (window.QS||[]).filter(q=>q.r==='연습'&&q.step===4&&q.calc&&!q.x&&(cs.has(q.unit)||ps.has(q.part))&&(all||ok(q.unit))).map(q=>`연습-${q.n}`).filter(k=>{const l=lvOf(k);return l>=a&&l<=b;});}
// 봉인된 둥지: 틀은 있는데 각인한 개념이 없을 때 → 풀려면 각인할 개념 목록
function sealed(pool){if(candidates(pool).length)return null;const c=candidates(pool,true);if(!c.length)return null;
 return [...new Set(c.map(k=>QBY[k]?.unit).filter(Boolean))];}
function pick(pool){const c=candidates(pool);if(!c.length)return [];const [lo,hi]=pool.n||[1,3],n=Math.min(c.length*2,lo+Math.floor(Math.random()*(hi-lo+1)));
 const out=[];for(let i=0;i<n;i++)out.push(c[Math.floor(Math.random()*c.length)]);return out;}
// 필드 심볼 그림·이름표용 대표 틀(풀의 첫 후보)
function face(pool){return candidates(pool)[0]||candidates(pool,true)[0]||null;}
return {candidates,pick,face,sealed};
})();
