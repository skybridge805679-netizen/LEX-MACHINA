'use strict';
// 지식 — 메뉴 「지식」 탭(작업 계획 4-7, 재미-설계 ④): 지식 별자리 · 실수 도감 · 숫자 감각.
//  · 별자리: 개념 138개를 과목별 성단으로, 선수 관계를 선으로. 아는 개념은 켜지고(각인·LAB·관찰·승리), 숙련은 더 밝게, 달인은 금빛.
//    과목 경계를 넘는 선은 따로 표시한다(응력 = 압력 = 유체압 같은 연결).
//  · 실수 도감: 전투에서 맞은 함정 기술을 모은다(records.mistakes). 같은 종족을 나중에 첫 시도로 이기면 「극복」 도장.
//  · 숫자 감각: data/numsense.js — 그 개념을 익히면 「실제 세계의 크기」 카드가 열린다.
const Codex=(()=>{
let sub='star',pick=null;
const CS=()=>window.CONCEPTS||[];
const SUBJ=['기초','재료역학','기계열역학','기계유체역학','기계재료 및 유압기기','기계제작법 및 기계동력학','기계설계'];
const SHORT={'기초':'기초 · 공구 다루기','재료역학':'재료역학','기계열역학':'열역학','기계유체역학':'유체역학','기계재료 및 유압기기':'재료·유압','기계제작법 및 기계동력학':'제작·동력학','기계설계':'기계설계'};
// 이 개념을 「안다」: 각인했거나, 현장 장치·관찰을 했거나, 그 종족을 이긴 적이 있거나
function known(c){return (typeof Engrave!=='undefined'&&RPG.state()&&Engrave.done(c))||!!records.lab?.[c]?.done||!!records.observe?.[c]||(records.skill?.[c]?.w||0)>0;}
function level(c){if(!known(c))return 0;const st=(typeof Mastery!=='undefined')?Mastery.stage(c):0;return 1+st;}   // 0 모름 · 1 앎 · 2 숙련 · 3 달인
// ── 실수 기록(전투가 부른다)
function hit(name,concept,note){if(!name)return;const M=records.mistakes||(records.mistakes={});const r=M[name]||(M[name]={hit:0,over:0,cs:{},note:''});
 r.hit++;if(concept)r.cs[concept]=(r.cs[concept]||0)+1;if(note)r.note=String(note).slice(0,160);r.at=Date.now();save();}
function overcome(concept){if(!concept)return [];const M=records.mistakes||{},out=[];
 for(const [n,r] of Object.entries(M))if(r.cs?.[concept]&&(r.overAt||0)<(r.at||0)){r.over++;r.overAt=Date.now();out.push(n);}
 if(out.length)save();return out;}
// ── 별자리 배치: 과목 성단 중심 + 성단 안은 황금각 나선(결정적)
function layout(){const W=1000,H=560,cen={'기초':[500,285]};const ring=SUBJ.slice(1);
 ring.forEach((s,i)=>{const a=(-90+i*60)*Math.PI/180;cen[s]=[500+Math.cos(a)*360,285+Math.sin(a)*205];});
 const pos={};for(const s of SUBJ){const list=CS().filter(c=>c.subj===s);const n=list.length,[cx,cy]=cen[s],R=s==='기초'?95:72;
  list.forEach((c,i)=>{const r=R*Math.sqrt((i+.6)/n),a=i*2.39996;pos[c.id]=[cx+Math.cos(a)*r*1.35,cy+Math.sin(a)*r];});}
 return {W,H,cen,pos};}
function star(){const {W,H,cen,pos}=layout(),bySubj=Object.fromEntries(CS().map(c=>[c.id,c.subj]));
 let lines='';for(const c of CS())for(const p of c.pre||[]){if(!pos[p])continue;const [x1,y1]=pos[p],[x2,y2]=pos[c.id],cross=bySubj[p]!==c.subj,lit=level(p)&&level(c.id);
  lines+=`<line class="${cross?'x':''}${lit?' lit':''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;}
 const stars=CS().map(c=>{const [x,y]=pos[c.id],lv=level(c.id),r=[2.2,3.6,4.8,6][lv];return `<g class="st l${lv}${pick===c.id?' sel':''}" data-st="${c.id}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>${lv>=2?`<circle class="halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r*2.4}"/>`:''}<title>${esc(c.name)}</title></g>`;}).join('');
 const labels=SUBJ.map(s=>{const list=CS().filter(c=>c.subj===s),on=list.filter(c=>level(c.id)).length,[x,y]=cen[s];return `<text class="sl" x="${x}" y="${y+(s==='기초'?128:100)}">${esc(SHORT[s])} <tspan>${on}/${list.length}</tspan></text>`;}).join('');
 const total=CS().filter(c=>level(c.id)).length,m2=CS().filter(c=>level(c.id)>=3).length;
 const C=pick&&CS().find(c=>c.id===pick),S=C&&(window.STAIRS||{})[C.id],lv=C?level(C.id):0;
 return `<div class="cx-star"><svg viewBox="0 0 ${W} ${H}" class="cx-sky"><g class="ln">${lines}</g>${stars}${labels}</svg>
  <div class="cx-side"><div class="cx-sum"><b>${total}</b><span>/ ${CS().length} 개념이 켜졌다</span><small>달인 ${m2} · 과목을 잇는 선은 점선</small></div>
   ${C?`<div class="cx-pick"><small>${esc(C.subj)} · ${esc(C.part)} ${esc((window.PARTS||{})[C.part]||'')}</small><h4>${esc(C.name)}</h4><em class="l${lv}">${['아직 모름','앎','숙련','달인'][lv]}</em><p>${esc(S?.can||'')}</p>
    ${(C.pre||[]).length?`<p class="cx-pre">바탕: ${C.pre.map(p=>esc(CS().find(x=>x.id===p)?.name||p)).join(' · ')}</p>`:''}</div>`:`<p class="cx-hint">별을 누르면 그 개념이 보여요.</p>`}
   <ul class="cx-leg"><li><i class="l0"></i>아직 모름</li><li><i class="l1"></i>앎(각인·현장·승리)</li><li><i class="l2"></i>숙련</li><li><i class="l3"></i>달인</li></ul></div></div>`;}
function miss(){const M=Object.entries(records.mistakes||{}).sort((a,b)=>b[1].hit-a[1].hit);
 if(!M.length)return `<p class="cx-empty">아직 맞은 함정 기술이 없어요. 전투에서 실수하면 여기에 모이고, 같은 종족을 첫 시도로 이기면 「극복」 도장이 찍혀요.</p>`;
 return `<div class="cx-miss">${M.map(([n,r])=>`<div class="cx-m${r.over?' over':''}"><b>${esc(n)}</b><span class="cx-n">${r.hit}번 맞음</span>${r.over?`<i class="cx-stamp">극복${r.over>1?` ×${r.over}`:''}</i>`:''}
  <small>${Object.keys(r.cs||{}).map(c=>esc(CS().find(x=>x.id===c)?.name||c)).join(' · ')}</small>${r.note?`<p>${esc(r.note)}</p>`:''}</div>`).join('')}</div>`;}
function nums(){const N=window.NUM_SENSE||[],open=N.filter(x=>known(x.concept)).length;
 return `<p class="cx-cap">열린 카드 ${open} / ${N.length} — 개념을 익히면 「실제 세계의 크기」가 열려요.</p><div class="cx-nums">${N.map(x=>{const o=known(x.concept),C=CS().find(c=>c.id===x.concept);
  return o?`<div class="cx-num"><small>${esc(C?.name||x.concept)}</small><b>${esc(x.v)}</b><span>${esc(x.what)}</span><p>${esc(x.note)}</p></div>`:`<div class="cx-num lock"><small>${esc(C?.name||x.concept)}</small><b>???</b><span>이 개념을 익히면 열린다</span></div>`;}).join('')}</div>`;}
function html(){return `<h2>지식</h2><nav class="cx-tabs">${[['star','지식 별자리'],['miss','실수 도감'],['num','숫자 감각']].map(([k,t])=>`<button data-cx="${k}" class="${sub===k?'on':''}">${t}</button>`).join('')}</nav>${sub==='star'?star():sub==='miss'?miss():nums()}`;}
function wire(box,draw){box.querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>{sub=b.dataset.cx;SFX.play('select');draw();});
 box.querySelectorAll('[data-st]').forEach(g=>g.onclick=()=>{pick=g.dataset.st;SFX.play('select');draw();});}
return {html,wire,hit,overcome,known,level,_set:(s,p)=>{sub=s;pick=p??pick;}};
})();
