import {learningTools} from './learning-tools.js?v=20261010';
import {coachHTML} from './learning-coach.js?v=20261004-specific1';
import {deep,reviewedIds,lessonLabels} from './study-catalog.js?v=20261004-specific1';
import {figureHTML,relatedResources,bindResources} from './resource-reader.js?v=20261001-integrated1';
export {deep};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paragraphs=s=>String(s).split('\n').map(t=>`<span>${esc(t)}</span>`).join('');
const terms=rows=>`<dl class="deep-terms">${rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
const count=Object.keys(deep).length;
export function coverageHTML(q){
  return `<details class="deep-coverage"><summary><span>${deep[q.id]?.sourceChecked?'원문 대조한 상세 해설':'상세 해설 · 클로드 검수본'}</span><span>상세 해설 ${count}/610</span></summary><p>610문항의 상세 해설을 제공합니다. 이 중 별도 원문 대조를 마친 문항은 ${reviewedIds.length}개입니다. 전체 해설을 독립적으로 검수 완료했다는 뜻은 아닙니다.</p><p>원문 대조한 문항: ${reviewedIds.map(id=>`<button type="button" class="text-button" data-deep-go="${id}">${id.replace('-','회 ')}번</button>`).join(' ')}</p><p>사용자가 제공한 클로드 검수본에서 160문항의 수정 사항을 반영했습니다. 기존 별도 검수 해설도 보존했습니다. 교재와 해석이 갈릴 수 있는 부분은 각 해설의 주의 메모를 함께 읽어 주세요.</p></details>`;
}
function diagram(key){
  if(!key)return '';
  const drawings={
    circle:['반지름 4 cm는 중심부터 테두리까지, 지름 8 cm는 원 전체를 가로지르는 길이입니다.',`<circle cx="225" cy="110" r="75" fill="#edf3ff" stroke="#2858c7" stroke-width="3"/><circle cx="225" cy="110" r="4" fill="#26354d"/><path d="M150 110H300" stroke="#63758b" stroke-dasharray="5 4"/><path d="M225 110H300" stroke="#d25b2b" stroke-width="4"/><text x="230" y="96" fill="#a5401e">r = 4 cm</text><path d="M150 200H300M150 193V207M300 193V207" stroke="#2858c7" stroke-width="2"/><text x="225" y="231" text-anchor="middle">d = 8 cm</text><text x="210" y="132">중심</text>`],
    gear:['안쪽 점선은 피치원, 바깥 실선은 이끝원입니다. 이끝 높이는 반지름 방향이고 바깥지름에는 양쪽 높이를 더합니다. 간격은 설명을 위해 확대했습니다.',`<circle cx="220" cy="110" r="88" fill="#fff3e9" stroke="#bd5620" stroke-width="3"/><circle cx="220" cy="110" r="66" fill="#edf3ff" stroke="#2858c7" stroke-width="3" stroke-dasharray="7 5"/><path d="M154 110H286" stroke="#2858c7" stroke-width="2"/><text x="220" y="104" text-anchor="middle" fill="#214aa1">피치원 d = 200 mm</text><path d="M286 110H308" stroke="#bd5620" stroke-width="4"/><path d="M308 110H356V72" fill="none" stroke="#bd5620"/><text x="350" y="48" text-anchor="middle" fill="#a5401e">이끝 높이</text><text x="350" y="68" text-anchor="middle" fill="#a5401e">5 mm</text><path d="M132 214H308M132 207V220M308 207V220" stroke="#bd5620" stroke-width="2"/><text x="220" y="244" text-anchor="middle">이끝원 dₐ = 210 mm</text>`],
    beam:['A와 B의 벽은 회전도 막는 고정단입니다. A에서 7 m, B에서 3 m 떨어진 C에 25 kN이 아래로 작용하고, 두 받침의 수직 반력은 위를 향합니다.',`<rect x="42" y="72" width="18" height="100" fill="#8b98a9"/><rect x="400" y="72" width="18" height="100" fill="#8b98a9"/><path d="M60 120H400" stroke="#37475d" stroke-width="8"/><path d="M298 40V108l-7 -12m7 12l7 -12" fill="none" stroke="#c8532c" stroke-width="3"/><text x="298" y="28" text-anchor="middle" fill="#a5401e">P = 25 kN</text><path d="M75 190V138l-6 10m6 -10l6 10M385 190V138l-6 10m6 -10l6 10" fill="none" stroke="#2858c7" stroke-width="3"/><text x="78" y="213" fill="#214aa1">Rᴬ ↑</text><text x="352" y="213" fill="#214aa1">Rᴮ ↑</text><text x="66" y="106">A</text><text x="303" y="106">C</text><text x="380" y="106">B</text><path d="M60 235H400M60 228V242M298 228V242M400 228V242" stroke="#63758b"/><text x="174" y="257" text-anchor="middle">a = 7 m</text><text x="349" y="257" text-anchor="middle">b = 3 m</text>`]
  };
  const d=drawings[key];if(!d)return '';
  return `<figure class="deep-diagram"><svg viewBox="0 0 460 280" role="img" aria-label="${esc(d[0])}" xmlns="http://www.w3.org/2000/svg">${d[1]}</svg><figcaption>${esc(d[0])}</figcaption></figure>`;
}
export function deepHTML(q,base,sourceHTML){
  const e=deep[q.id],label=lessonLabels[e.kind];
  return `<header class="reader-head" data-deep="${q.id}"><span class="small-label">${label.intro}</span><h2>${esc(base.title)}</h2><span class="answer-pill">${q.source?'제공 PDF 정답':'교재 정답'} ${q.answer}</span></header>
    <div class="reader-summary"><span>이번 문항의 출발점</span><p>${esc(e.key||e.reason)}</p></div>
    ${coachHTML(q,true)}
    <section class="reader-section deep-start"><h3>1. ${label.start}</h3>${terms(e.given)}<div class="deep-find"><b>${label.find}</b><p>${esc(e.find)}</p></div></section>
    <section class="reader-section"><h3>2. ${label.conditions}</h3><ul class="deep-conditions">${e.conditions.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>
    ${e.flag?`<aside class="deep-caution"><h3>교재를 읽을 때 주의할 점</h3><p>${esc(e.flag)}</p><p class="local-note">${q.source?'제공 PDF의 정답표와 구분해 읽어 주세요. 채점은 PDF 정답표를 따릅니다.':'상세 해설에 포함된 검토 메모입니다. 채점은 교재 답안 기준입니다.'}</p></aside>`:''}
    ${diagram(e.diagram)||figureHTML(e.figure)}
    ${(q.diagrams||[]).filter(d=>d.field==='explanation').map(d=>`<figure class="engineer-diagram"><img src="${esc(d.src)}" alt="${esc(d.alt)}" loading="lazy"><figcaption>${esc(d.alt)}</figcaption><button type="button" class="outline" data-diagram-src="${esc(d.src)}">그림 크게 보기</button></figure>`).join('')}
    <section class="reader-section"><h3>3. ${label.terms}</h3>${terms(e.terms)}${e.prep?.map(([title,body])=>`<details class="deep-prep"><summary>잠깐 기초 · ${esc(title)}</summary><p>${esc(body)}</p></details>`).join('')||''}</section>
    <section class="reader-section deep-method"><h3>4. ${label.method}</h3><p>${esc(e.reason)}</p>${e.formula?`<div class="reader-formula deep-math">${paragraphs(e.formula)}</div>`:''}</section>
    <section class="reader-section"><h3>5. ${label.steps}</h3><ol class="reader-steps">${e.steps.map(([title,body,math],i)=>`<li><span class="reader-step-no">${i+1}</span><div><h4>${esc(title)}</h4><p>${esc(body)}</p>${math?`<div class="reader-formula deep-math">${paragraphs(math)}</div>`:''}</div></li>`).join('')}</ol></section>
    ${learningTools(q,e)}
    ${relatedResources(e)}
    ${e.comparison?`<section class="reader-section deep-comparison"><h3>방법을 나란히 비교하기</h3><table><caption>이 문항의 다섯 표면경화 방법</caption><thead><tr>${e.comparison.head.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${e.comparison.rows.map(row=>`<tr>${row.map((cell,i)=>i===0?`<th scope="row">${esc(cell)}</th>`:`<td data-label="${esc(e.comparison.head[i])}">${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="local-note">대표 적용 예시이며, 실제 선택은 강종·형상·필요 경화 깊이 등에 따라 달라집니다.</p></section>`:''}
    ${e.options?`<section class="reader-section"><h3>보기는 이렇게 구별해요</h3><div class="deep-options">${e.options.map(([label,verdict,why])=>`<article><h4>${esc(label)} <span>${esc(verdict)}</span></h4><p>${esc(why)}</p></article>`).join('')}</div></section>`:''}
    <section class="reader-section"><h3>6. 틀린 생각을 고쳐 보기</h3>${e.mistakes.map(([wrong,correction])=>`<div class="deep-mistake"><h4>${e.imported?'막히기 쉬운 지점':'헷갈리는 생각'}: ${esc(wrong)}</h4><p>${esc(correction)}</p></div>`).join('')}</section>
    <section class="reader-section deep-check bx-skip" data-deep-id="${q.id}"><h3>7. ${label.check}</h3><p>${esc(e.check.prompt)}</p><div class="deep-check-choices" role="group" aria-label="이해 확인 답 선택">${e.check.choices.map((x,i)=>`<button type="button" class="outline" data-deep-choice="${i}" aria-pressed="false">${esc(x)}</button>`).join('')}</div><div class="deep-check-feedback" aria-live="polite"></div><p class="local-note">학습을 위해 만든 짧은 확인 문제입니다. 교재 문항 채점과 별도로 이 브라우저에 기록됩니다. 이것만 맞혔다고 ‘이해 완료’로 바꾸지는 않습니다.</p></section>
    <p class="local-note deep-source">${q.source?esc(q.source):`출처 · 문제 PDF ${q.qpage}쪽 · 해설 PDF ${q.apage}${q.aend!==q.apage?'–'+q.aend:''}쪽 (파일 페이지 기준)`}</p>
    ${e.references?.length?`<p class="reader-references">추가 확인 자료: ${e.references.map(([title,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`).join(' · ')}</p>`:''}
    ${sourceHTML?`<details class="source-reference"><summary>교재 원문과 비교하기</summary><p class="local-note">채점은 교재 답안 기준입니다. 상세 설명과 원문을 비교할 수 있습니다. 별도 검수 상태는 문항 위쪽에 표시합니다.</p>${sourceHTML}</details>`:''}`;
}
export function validDeepCheck(id,value){
  const e=deep[id];return !!(e&&value&&value.version===e.version&&Number.isInteger(value.choice)&&value.choice>=0&&value.choice<e.check.choices.length);
}
export function bindDeep(main,q){
  bindResources(main);
  main.querySelectorAll('[data-deep-go]').forEach(b=>b.onclick=()=>window.mechanicsStudyOpen(b.dataset.deepGo));
  const panel=main.querySelector('.deep-check');if(!panel)return;
  const e=deep[q.id];
  function paint(value,previous=false){
    if(!validDeepCheck(q.id,value))return;
    const correct=value.choice===e.check.answer;
    panel.querySelectorAll('[data-deep-choice]').forEach(b=>{const active=Number(b.dataset.deepChoice)===value.choice;b.setAttribute('aria-pressed',String(active));b.classList.toggle('active',active)});
    panel.querySelector('.deep-check-feedback').innerHTML=`<div class="${correct?'deep-correct':'deep-retry'}"><b>${previous?'지난 확인: ':''}${correct?'맞았어요.':'다시 짚어 볼까요?'}</b><p>${esc(e.check.explain)}</p>${correct?'':'<button type="button" class="text-button" data-deep-revisit>풀이 단계 다시 보기 ↑</button>'}<button type="button" class="text-button" data-deep-reset>선택 지우고 다시 확인</button></div>`;
    const revisit=panel.querySelector('[data-deep-revisit]');if(revisit)revisit.onclick=()=>main.querySelector('.deep-method').scrollIntoView({block:'start',behavior:'smooth'});
    panel.querySelector('[data-deep-reset]').onclick=()=>{window.mechanicsStudyUpdateStudy(q.id,{deepCheck:null});panel.querySelectorAll('[data-deep-choice]').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false')});panel.querySelector('.deep-check-feedback').innerHTML=''};
  }
  const previous=window.mechanicsStudyGetState()?.study?.[q.id]?.deepCheck;
  if(previous && e.version===102 && previous.version===101){
    panel.querySelector('.deep-check-feedback').textContent='검수 과정에서 확인 질문이 수정됐어요. 새 질문으로 다시 확인해 주세요.';
  }
  paint(previous,true);
  panel.querySelectorAll('[data-deep-choice]').forEach(b=>b.onclick=()=>{const choice=Number(b.dataset.deepChoice),value={choice,version:e.version};window.mechanicsStudyUseHelp(q.id);window.mechanicsStudyUpdateStudy(q.id,{deepCheck:value});paint(value)});
}
