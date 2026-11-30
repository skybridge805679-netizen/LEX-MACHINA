'use strict';
// 판정 함수 — 문항 → 페이즈(장벽) 만들기, 문자 보스 판정, 숫자·단위 읽기, 실수 이름 붙이기.
//  전투(engine/battle.js — 앞으로 파티 전투 엔진)와 결전이 함께 쓴다. 상태(B)를 갖지 않는 순수 함수만.
const Judge=(()=>{
const N='①②③④⑤';
const cardBy=id=>(window.CARDS||[]).find(c=>c.id===id);
const bossOf=k=>(window.BOSSES||{})[k]||(window.BOSSES_OX||{})[k]||null;
const fmt=v=>{if(!isFinite(v))return '?';const a=Math.abs(v);if(a!==0&&(a>=1e6||a<1e-3)){const [m,e]=v.toExponential(3).split('e');return `${+m}×10${String(+e).replace(/./g,c=>({'-':'⁻'}[c]||'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]))}`;}return String(+v.toPrecision(5));};
const close=(a,b,tol=1e-6)=>Math.abs(a-b)<=Math.max(Math.abs(b)*tol,1e-12);
// ── 페이즈 만들기. 보스 영창 페이즈는 정답 값을 미리 계산(앞 페이즈 결과는 참값으로 흘려보냄)
// opts.vary: 재영창(docs/파티-설계.md §8-4) — 숫자를 바꾼 변주. 보스는 주어진 값(in의 숫자)을 ±15% 흔들고 마지막 일격은 값 입력으로,
//  연습 문제는 q.vary({이름:[최소,최대,간격]})로 새 숫자(calc·q의 {이름}에 넣는다). 바꿀 수 없으면 원문 그대로.
const sig3=v=>v===0?0:+v.toPrecision(3);
// 보스 변주 숫자: 같은 원래 값은 같은 새 값으로(memo), 정수였으면 정수로, 아니면 유효숫자 3자리
// 본문에 그 숫자가 보이지 않으면 바꾸지 않는다(본문과 계산이 어긋나지 않게 — 단위를 바꿔 넣은 값 등)
const numRe=v=>new RegExp('(^|[^\\d.,])'+String(v).replace('.','\\.')+'(?![\\d.])');
function jiggle(v,memo,text){if(v===0)return 0;if(memo.has(v))return memo.get(v);if(text!=null&&!numRe(v).test(text)){memo.set(v,v);return v;}const r=v*(0.85+Math.random()*0.3);const n=Number.isInteger(v)?Math.max(1,Math.round(r)):sig3(r);memo.set(v,n);return n;}
// 문제 본문의 숫자를 바꾼 값으로 다시 쓴다(숫자 앞뒤가 다른 숫자·소수점이 아닌 자리만)
function rewrite(text,memo){let t=String(text||'');for(const [a,b] of memo){if(a===b)continue;const pat=String(a).replace('.','\\.');t=t.replace(new RegExp('(^|[^\\d.,])'+pat+'(?![\\d.])','g'),(m,p1)=>p1+b);}return t;}
function pickVary(spec){const o={};for(const [n,[a,b,st]] of Object.entries(spec||{})){const steps=Math.max(0,Math.round((b-a)/(st||1)));o[n]=+(a+(st||1)*Math.floor(Math.random()*(steps+1))).toPrecision(6);}return o;}
function fillText(t,vals){return String(t||'').replace(/\{(\w+)\}/g,(m,n)=>n in vals?String(vals[n]):m);}
function build(k,opts={}){
 const q=QBY[k],b=bossOf(k);const ph=[];const vary=!!opts.vary&&!b?.test;const memo=new Map();
 if(b){const env={...(b.test||{})};
  for(const p of b.phases){
   if(p.type==='ox'){ph.push({type:'ox',text:p.text,truth:p.truth,note:p.note});continue;}
   const c=cardBy(p.card);const known={},src={};
   for(const [s,v] of Object.entries(p.in||{})){known[s]=typeof v==='number'?(vary?jiggle(v,memo,q.q):v):Spell.evaluate(Spell.parse(String(v)),env);src[s]=typeof v==='number'?'given':'calc';}
   const target=p.solve||c.lhs;let val;
   try{val=p.solve?Spell.solve(c,target,known):Spell.evaluate(Spell.parse(c.rhs),known);}catch(e){val=NaN;}
   const deps=[],links={};for(const [sy,v] of Object.entries(p.in||{}))if(typeof v==='string'){for(const id of Spell.vars(v)){const j=ph.findIndex(x=>x.as===id);if(j>=0&&!deps.includes(j))deps.push(j);}
    if(/^[A-Za-z_]\w*$/.test(v)){const j=ph.findIndex(x=>x.as===v);if(j>=0)links[sy]=j;}}
   env[p.as]=val;ph.push({type:'spell',card:p.card,say:p.say,known,src,target,val,unit:p.unit,as:p.as,deps,links});
  }
  let fv=NaN;try{fv=Spell.evaluate(Spell.parse(String(b.final?.value??'')),env);}catch(e){}
  const fu=String(q.ch[q.a-1]||'').match(/^[-−]?[\d.,]+\s*(×\s*10\S*)?\s*(.*)$/);
  const ans={val:fv,unit:b.test?'':(fu?fu[2].trim():''),expr:b.final?.value};
  // 변주에선 보기 숫자가 맞지 않으므로 마지막 일격 = 답 값 입력
  if(vary&&ph.some(x=>x.type==='spell')&&isFinite(fv))ph.push({type:'input',final:true,val:fv,unit:ans.unit,units:unitChoices(ans.unit),ans,vtext:rewrite(q.q,memo)});
  else ph.push({type:'choice',final:true,test:b.test,ans});
 }else if(q.r==='연습'&&q.calc){   // 원문은 q.def(기본 숫자), 변주는 q.vary 범위에서
  const vals=vary&&q.vary?pickVary(q.vary):(q.def||null);let v;
  try{v=vals?Function(...Object.keys(vals),'"use strict";return ('+q.calc+')')(...Object.values(vals)):Function('"use strict";return ('+q.calc+')')();}catch{v=NaN;}
  const unit=String(q.ch[q.a-1]).replace(/^[-−]?[\d.,]+\s*(×\s*10\S*)?\s*/,'').trim();ph.push({type:'input',val:v,unit,units:unitChoices(unit),vtext:vals?fillText(q.q,vals):null,vvals:vals});}
 else ph.push({type:'choice',ans:directAns(q)});
 return ph;
}
// 실전 기출(보기 고르기)의 「직격」: 보기가 모두 숫자(+단위)면 계산한 값으로 바로 친다 → {val, unit, vals:[보기 값…]}
function choiceNum(t){const m=String(t).replace(/,/g,'').replace(/−/g,'-').match(/^\s*(-?\d+(?:\.\d+)?)\s*(?:[×x]\s*10\s*\^?\s*([-⁻]?[\d⁰¹²³⁴⁵⁶⁷⁸⁹]+))?\s*([^\d=+]*)$/);if(!m)return null;
 let e=0;if(m[2]){const sup='⁰¹²³⁴⁵⁶⁷⁸⁹';e=+m[2].replace(/⁻/,'-').replace(/[⁰-⁹¹²³]/g,c=>sup.indexOf(c));}return {v:+m[1]*10**e,u:m[3].trim()};}
function directAns(q){if(!q||q.kind!=='calc')return null;const xs=q.ch.map(choiceNum);if(xs.some(x=>!x||!isFinite(x.v)))return null;const a=xs[q.a-1];
 if(xs.some((x,i)=>i!==q.a-1&&Math.abs(x.v-a.v)<=Math.abs(a.v)*.03))return null;return {val:a.v,unit:a.u,vals:xs.map(x=>x.v),direct:true};}
function chainAt(k,env){const b=bossOf(k),e={...env},known=[],val=[];
 b.phases.forEach((p,i)=>{if(p.type==='ox'||!p.card)return;const c=cardBy(p.card),kn={};
  for(const [s,v] of Object.entries(p.in||{}))kn[s]=typeof v==='number'?v:Spell.evaluate(Spell.parse(String(v)),e);
  let x;try{x=p.solve?Spell.solve(c,p.solve,kn):Spell.evaluate(Spell.parse(c.rhs),kn);}catch(er){x=NaN;}known[i]=kn;val[i]=x;e[p.as]=x;});
 let fin=NaN;try{fin=Spell.evaluate(Spell.parse(String(b.final?.value)),e);}catch(er){}
 return {known,val,env:e,fin};}
// 적은 기호식 판정: 문자 값을 흔든 여러 env에서 truth(C)와 같은가. allowVars = 쓸 수 있는 기호(문제의 문자 + 깬 장벽의 결과 이름)
function symCheck(k,expr,truth,allowVars){let t;try{t=Spell.parse(String(expr));}catch(e){return {ok:false,why:'식을 읽을 수 없어요 — 곱하기는 *, 거듭제곱은 ^ 로 적어요.'};}
 const allow=new Set(allowVars||Object.keys(bossOf(k).test||{})),bad=Spell.vars(t).filter(v=>!allow.has(v));if(bad.length)return {ok:false,why:`쓸 수 없는 기호 ${bad.join(', ')} — 아래 목록의 기호만 써요.`};
 const test=bossOf(k).test||{};let good=0;
 for(let n=0;n<16&&good<6;n++){const env=Object.fromEntries(Object.entries(test).map(([k,v])=>[k,v*(1+(Math.random()-.5)*.3)]));let C,a,b;
  try{C=chainAt(k,env);a=truth(C);b=Spell.evaluate(t,C.env);}catch(e){continue;}if(!isFinite(a)||!isFinite(b))continue;
  if(Math.abs(a-b)>Math.max(Math.abs(a)*1e-6,1e-12))return {ok:false,why:'문자 값을 바꿔 넣으면 어긋나요 — 대입한 자리나 정리를 다시 봐요.'};good++;}
 return good>=3?{ok:true}:{ok:false,why:'이 식은 시험할 수 없었어요.'};}
// 단위 고르기 후보: 정답 단위 + 접두어만 바꾼 것(접두어 착시를 걸러 낸다)
function unitChoices(u){if(!u)return [];const m=u.match(/^(k|M|G|m|μ|c)?(N|Pa|W|J|g|m|L|s|N\/mm²|mm²|m²|mm|cm|km)(.*)$/);
 const fam={N:['N','kN','MN'],Pa:['Pa','kPa','MPa','GPa'],W:['W','kW','MW'],J:['J','kJ','MJ'],g:['g','kg'],m:['mm','cm','m','km'],mm:['mm','cm','m','km'],cm:['mm','cm','m'],km:['m','km'],'mm²':['mm²','cm²','m²'],'m²':['mm²','cm²','m²']};
 if(!m)return [u];const base=m[2],list=(fam[base]||fam[(m[1]||'')+base]||[u]).map(x=>x+(m[3]||''));return list.includes(u)?list:[u,...list].slice(0,4);}

function parseNum(s){s=String(s||'').trim().replace(/,/g,'').replace(/[×x]\s*10\s*\^?\s*/i,'e').replace(/−/g,'-').replace(/\s+/g,'');if(!s)return null;const v=Number(s);return isFinite(v)?v:null;}
function trapName(v,w){if(!w||!v)return '헛짚기';const r=Math.abs(v/w),l=Math.log10(r);
 if(Math.abs(l-Math.round(l))<.005&&Math.round(l)!==0)return Math.abs(Math.round(l))%3===0?'접두어 착시':'자릿수 함정';
 if([2,.5,4,.25].some(x=>Math.abs(r-x)<.01))return '지름 바꿔치기';if([Math.PI,1/Math.PI].some(x=>Math.abs(r-x)/x<.01))return 'π 빠뜨리기';
 if(Math.abs(v+w)<Math.abs(w)*.01)return '부호 뒤집기';if([60,1/60,9.55,1/9.55,9.8,1/9.8].some(x=>Math.abs(r-x)/x<.02))return '단위 혼선';return '계산 미끄러짐';}
function trapNote(v,w){return {'접두어 착시':'정확히 1000의 거듭제곱만큼 어긋났어요. k·M·G, mm·m를 다시 봐요.','자릿수 함정':'10의 거듭제곱만큼 어긋났어요. 단위 변환이나 소수점을 확인해요.','지름 바꿔치기':'2배(또는 4배) 어긋났어요. 지름과 반지름, 제곱을 다시 봐요.','π 빠뜨리기':'π만큼 어긋났어요.','부호 뒤집기':'크기는 맞는데 부호가 반대예요.','단위 혼선':'60·9.55·9.8 같은 환산 한 번이 빠졌거나 더해졌어요.'}[trapName(v,w)]||'대입한 값과 계산 순서를 하나씩 다시 짚어 봐요.';}

return {N,cardBy,bossOf,fmt,close,build,fillText,pickVary,choiceNum,directAns,chainAt,symCheck,unitChoices,parseNum,trapName,trapNote};
})();
