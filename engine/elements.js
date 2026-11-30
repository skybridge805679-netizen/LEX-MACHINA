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
// 상철의 직업(docs/스토리-설계.md §2-1): 팔원의 수정이 「만술사 · 등급 無」라 새겼고, 길드엔 「무술사」로 등록됐다. 속성 칭호가 쌓이면 직업명이 바뀐다
const JOBS=[{name:'무술사',hanja:'無術士',grade:'無',note:'모든 속성을 배울 수 있지만 마력 0 — 길드의 웃음거리'},
 {name:'견습 만술사',hanja:'見習 萬術士',grade:'無',note:'수정의 윤곽선이 희미하게 빛나기 시작했다'},
 {name:'만술사',hanja:'萬術士',grade:'無',note:'수정이 처음 새긴 진짜 이름이 읽힌다'},
 {name:'대만술사',hanja:'大萬術士',grade:'無',note:'마법사들이 술식을 물어 온다'},
 {name:'무극공학사',hanja:'無極工學士',grade:'無極',note:'마력 없이 모든 속성을 다루는 자'}];
function job(){const ms=Object.keys(E()).map(mastery),c1=ms.filter(m=>m.lv>=1).length,c2=ms.filter(m=>m.lv>=2).length,c3=ms.filter(m=>m.lv>=3).length,n=ms.length;
 const tier=n&&c3===n?4:(c2>=6&&c3>=2)?3:c2>=3?2:c1>=1?1:0;
 const nextNote=['속성 칭호(견습 이상) 1개','「술사」 칭호 3개','「술사」 6개 + 「대술사」 2개','8속성 모두 「대술사」',''][tier];
 return {...JOBS[tier],tier,c1,c2,c3,next:nextNote,lit:ms.map(m=>m.lv)};}
return {of,arte,get,ofCard,mastery,badge,vars,job,JOBS,ids:()=>Object.keys(E())};
})();
