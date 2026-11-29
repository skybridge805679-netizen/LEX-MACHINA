import {MATH,MATH_ORDER,TABLES,FIGURES} from './learning-resources.js?v=20261001-integrated1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let serial=0;
export function figureHTML(f){
  const x=f&&FIGURES[f.key];if(!x)return '';
  let svg=x.svg;
  for(const part of f.focus||[])svg=svg.replaceAll(`data-part="${part}"`,`data-part="${part}" class="hl"`);
  const prefix=`learning-fig-${++serial}-`;
  svg=svg.replace(/id="([^"]+)"/g,(_,id)=>`id="${prefix}${id}"`).replace(/url\(#([^)]*)\)/g,(_,id)=>`url(#${prefix}${id})`);
  svg=svg.replace('<svg ',`<svg aria-label="${esc(x.title+' '+(f.caption||''))}" `);
  return `<figure class="resource-figure">${svg}<figcaption><b>${esc(x.title)}</b> · ${esc(f.caption||'기본 원리를 나타내는 개념도입니다. 실제 문제의 수치·하중 조건과 구별하세요.')}</figcaption></figure>`;
}
function mathCard(id){
  const x=MATH[id];if(!x)return '';
  return `<details class="resource-card" data-resource="math-${id}"><summary>${esc(x.title)}<small>${esc(x.when)}</small></summary><div class="resource-inner">${x.points.map(t=>`<p>${esc(t)}</p>`).join('')}<dl class="deep-terms">${x.rules.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><div class="resource-example"><h4>짧은 예제 · ${esc(x.ex.q)}</h4><ol>${x.ex.steps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol><p><b>${esc(x.ex.a)}</b></p></div><section class="resource-quiz" data-math-quiz="${id}"><h4>직접 확인하기</h4><p>${esc(x.quiz.q)}</p><div class="deep-check-choices" role="group" aria-label="${esc(x.title)} 확인 문제">${x.quiz.options.map((t,i)=>`<button type="button" class="outline" data-math-pick="${i}" aria-pressed="false">${esc(t)}</button>`).join('')}</div><p class="resource-feedback" aria-live="polite"></p></section></div></details>`;
}
function tableCard(id){
  const x=TABLES[id];if(!x)return '';
  return `<details class="resource-card" data-resource="table-${id}"><summary>${esc(x.title)}</summary><div class="resource-inner deep-comparison"><table><caption>${esc(x.title)}</caption><thead><tr>${x.cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${x.rows.map(row=>`<tr>${row.map((v,i)=>i===0?`<th scope="row">${esc(v)}</th>`:`<td data-label="${esc(x.cols[i])}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>${x.tip?`<p class="resource-tip">${esc(x.tip)}</p>`:''}</div></details>`;
}
export function relatedResources(e){
  const math=(e.math||[]).filter(id=>MATH[id]);const tables=(e.tables||[]).filter(id=>TABLES[id]);
  return `${math.length?`<section class="reader-section"><h3>막히는 수학·단위, 여기서 확인하기</h3>${math.map(mathCard).join('')}</section>`:''}${tables.length?`<section class="reader-section"><h3>비슷한 보기 비교하기</h3>${tables.map(tableCard).join('')}</section>`:''}`;
}
export function resourcesHTML(){
  return `<div class="resource-library"><p class="local-note">필요한 자료를 펼쳐 보고, 닫기를 누르면 공부하던 문항으로 돌아갑니다. 문항의 적용 조건도 함께 확인하세요.</p><nav class="resource-jumps" aria-label="자료 종류"><button class="outline" data-resource-jump="math">수학·단위 14</button><button class="outline" data-resource-jump="tables">비교표 28</button><button class="outline" data-resource-jump="figures">설명 그림 24</button></nav><section id="resources-math"><h3>수학·단위</h3>${MATH_ORDER.map(mathCard).join('')}</section><section id="resources-tables"><h3>비교표</h3>${Object.keys(TABLES).map(tableCard).join('')}</section><section id="resources-figures"><h3>설명 그림</h3>${Object.keys(FIGURES).map(key=>`<details class="resource-card"><summary>${esc(FIGURES[key].title)}</summary>${figureHTML({key})}</details>`).join('')}</section></div>`;
}
export function bindResources(root){
  root.querySelectorAll('.resource-card').forEach(el=>el.addEventListener('toggle',()=>{if(el.open)window.mechanicsStudyUseHelp?.()}));
  root.querySelectorAll('[data-math-pick]').forEach(b=>b.onclick=()=>{
    const box=b.closest('[data-math-quiz]'),x=MATH[box.dataset.mathQuiz].quiz;
    box.querySelectorAll('[data-math-pick]').forEach(t=>{const on=t===b;t.classList.toggle('active',on);t.setAttribute('aria-pressed',String(on))});
    box.querySelector('.resource-feedback').textContent=(Number(b.dataset.mathPick)===x.correct?'맞았어요. ':'다시 확인해 보세요. ')+x.explain;
    window.mechanicsStudyUseHelp?.();
  });
  root.querySelectorAll('[data-resource-jump]').forEach(b=>b.onclick=()=>root.querySelector('#resources-'+b.dataset.resourceJump)?.scrollIntoView({block:'start',behavior:'smooth'}));
}
