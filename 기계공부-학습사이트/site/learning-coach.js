import {walkthroughs} from './learning-coach-data.js?v=20261001-coach1';
import {deep,lessonLabels} from './study-catalog.js?v=20261004-specific1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lines=s=>esc(s).replace(/\n/g,'<br>');
const definitions=rows=>`<dl class="coach-defs">${rows.map(([term,meaning])=>`<dt>${esc(term)}</dt><dd>${lines(meaning)}</dd>`).join('')}</dl>`;
const detail=(key,title,body)=>`<details class="coach-detail" data-guide="${key}"><summary>${esc(title)}</summary>${body}</details>`;
export function coachHTML(q,expanded=false){
 const e=deep[q.id];if(!e)return '';
 const calc=e.kind==='calc',label=lessonLabels[e.kind];
 const terms=e.terms.map(([term])=>term).slice(0,3).join(' · ');
 const route=detail('route',calc?'이 문제에서는 어느 식부터 시작하나요?':e.kind==='select'?'이 문제의 보기는 어떤 기준으로 나누나요?':'이 문제의 보기는 무엇을 근거로 판단하나요?',`<p>${lines(e.key||e.reason)}</p>${definitions(e.given)}<p><b>${label.find}</b> ${esc(e.find)}</p><p>${lines(e.reason)}</p>`);
 const words=detail('words',`${calc?'기호·용어':'용어·특징'}가 헷갈려요: ${terms}`,definitions(e.terms));
 const conditions=detail('conditions',calc?'이 식을 쓰기 전에 무엇을 확인하나요?':'이 설명은 어떤 조건과 범위에서 맞나요?',`<ul>${e.conditions.filter(Boolean).map(c=>`<li>${lines(c)}</li>`).join('')}</ul>`);
 const mistakes=e.mistakes.map(([name,body],i)=>detail(`pitfall-${i}`,`${name} · 헷갈리는 지점 ${i+1}`,`<p>${lines(body)}</p>`)).join('');
 const calculation=calc?detail('arithmetic','이 문제의 식과 계산 과정을 다시 보고 싶어요',`<ol>${e.steps.map(([title,body,math])=>`<li><b>${esc(title)}</b><p>${lines(body)}</p>${math?`<div class="coach-equation">${lines(math)}</div>`:''}</li>`).join('')}</ol>`):'';
 return `<details class="learning-coach" data-coach-id="${q.id}" data-question-kind="${e.kind}"><summary><span>막힌 부분부터 이해하기</span><small>${esc(q.title)} · ${calc?'식 선택과 계산':e.kind==='select'?'분류 기준과 대상 구별':'개념과 보기 판단'}</small></summary><div class="coach-content"><p class="local-note">${q.source?esc(q.roundTitle)+' · '+esc(q.subject)+' '+q.n+'번':q.set+'회 '+q.n+'번'}에 해당하는 도움입니다. 필요한 항목을 열면 풀이의 단서나 정답 근거가 나올 수 있어요.</p>${words}${route}${conditions}${mistakes}${calculation}${calc&&walkthroughs[q.id]?detail('walkthrough','이 문항의 숫자·단위를 더 잘게 나눠 보기',walkthroughHTML(q)):''}<p class="local-note">도움을 열어 본 뒤 채점한 답은 도움을 받아 푼 기록으로 구분합니다. 기존 정답·이해 완료 기록은 바꾸지 않습니다.</p></div></details>`;
}
function walkthroughHTML(q){const d=walkthroughs[q.id];if(!d)return '';return `<section class="coach-walk"><h3>공식 전에, 상황부터 이해하기</h3><p>${esc(d.scene)}</p><h4>구할 값에서 거꾸로 찾아보기</h4><ol class="coach-route">${d.route.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><fieldset class="coach-first"><legend>${esc(d.first)}</legend>${d.choices.map((c,i)=>`<button type="button" class="outline" data-first="${i}" aria-pressed="false">${esc(c)}</button>`).join('')}<p class="coach-feedback" aria-live="polite"></p></fieldset><details class="coach-detail"><summary>숫자와 단위를 나눠서 따라가기</summary>${d.steps.map(s=>`<article class="coach-calc"><h4>${esc(s[0])}</h4><dl><dt>숫자·식</dt><dd class="coach-equation">${lines(s[1])}</dd><dt>단위</dt><dd class="coach-equation">${lines(s[2])}</dd><dt>이유</dt><dd>${esc(s[3])}</dd></dl></article>`).join('')}${d.calculator?`<aside><h4>계산식 입력 확인</h4><p>${esc(d.calculator)}</p></aside>`:''}</details></section>`;}

export function bindCoach(main,q){const box=main.querySelector('.learning-coach');if(!box)return;
 const use=()=>window.mechanicsStudyUseHelp?.(q.id);
 box.addEventListener('toggle',()=>{if(box.open)use()});
 box.querySelectorAll('.coach-detail').forEach(el=>el.addEventListener('toggle',()=>{if(el.open)use()}));
 box.querySelectorAll('[data-first]').forEach(b=>b.onclick=()=>{use();const d=walkthroughs[q.id],i=Number(b.dataset.first);box.querySelectorAll('[data-first]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));box.querySelector('.coach-feedback').textContent=d.feedback[i];});
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-coach-focus]');if(!button)return;const box=document.querySelector('.learning-coach');if(!box)return;box.open=true;const key=button.dataset.coachFocus==='units'?'arithmetic':button.dataset.coachFocus;const target=box.querySelector('[data-guide="'+key+'"]')||box.querySelector('[data-guide="conditions"]');if(!target)return;target.open=true;window.mechanicsStudyUseHelp?.(box.dataset.coachId);target.scrollIntoView({block:'center',behavior:'smooth'});target.querySelector('summary').focus({preventScroll:true});});
