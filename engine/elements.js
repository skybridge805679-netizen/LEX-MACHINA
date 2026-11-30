'use strict';
// 공격 속성 도우미 — data/elements.js를 읽어 개념·카드·문항의 속성, 칭호를 돌려준다(docs/배틀-설계.md §2-5).
const Elements=(()=>{
const E=()=>window.ELEMENTS||{};
const partOf=c=>(window.CONCEPTS||[]).find(x=>x.id===c)?.part;
function of(concept){const pe=(window.PART_ELEMENT||{})[partOf(concept)];return pe?pe[0]:'rul';}
function arte(concept){const pe=(window.PART_ELEMENT||{})[partOf(concept)];return pe?pe[1]:'술식';}
function get(id){return E()[id]||E().rul;}
function ofCard(card){if(!card)return 'rul';if(card.compound&&card.recipe){const last=card.recipe.steps[card.recipe.steps.length-1];return of((window.CARDS||[]).find(c=>c.id===last.card)?.concept||card.concept);}return of(card.concept);}
// 속성 숙련: 그 속성 개념들의 숙련도로 칭호(견습 = 하나라도 숙련, 술사 = 30% 이상 숙련, 대술사 = 60% 이상 달인)
function mastery(id){const cs=(window.CONCEPTS||[]).filter(c=>of(c.id)===id),n=cs.length||1;
 const st=cs.map(c=>Mastery.stage(c.id)),s1=st.filter(x=>x>=1).length,s2=st.filter(x=>x>=2).length;
 const lv=s2/n>=.6?3:s1/n>=.3?2:s1>0?1:0;return {total:cs.length,s1,s2,lv,title:lv?get(id).titles[lv-1]:'—'};}
function badge(id){const e=get(id);return `<span class="el-badge" style="--el:${e.color};--elg:${e.glow}" title="${esc(e.domain)}"><i>${e.hanja}</i>${esc(e.fantasy)}</span>`;}
function vars(id){const e=get(id);return `--el:${e.color};--elg:${e.glow}`;}
return {of,arte,get,ofCard,mastery,badge,vars,ids:()=>Object.keys(E())};
})();
