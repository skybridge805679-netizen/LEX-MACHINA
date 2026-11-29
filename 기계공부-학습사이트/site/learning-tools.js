import {examples} from './calculator-examples.js';
import {modules} from './shared-learning-data.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function learningTools(q,e){
 const links=modules.filter(m=>m.originalIds.includes(q.id)||m.engineerIds.includes(q.id));
 const x=examples[q.id];
 const math=e.steps.map(s=>s[2]||'').join('\n');
 const tips=[];
 if(/[÷/]/.test(math))tips.push('분모가 여러 항이면 전체를 괄호로 묶으세요. 분수 입력 틀을 쓸 때는 분모 칸을 벗어났는지 확인하세요.');
 if(/[√²³^]/.test(math))tips.push('제곱·제곱근의 적용 범위를 확인하세요. 거듭제곱 입력 후 다음 연산 전에 지수 칸을 벗어나세요.');
 if(/sin|cos|tan/.test(math))tips.push('삼각함수에 넣는 각도가 °이면 DEG, 라디안이면 RAD입니다. 최종 답의 단위만 보고 모드를 정하지 마세요.');
 if(/ln|log/.test(math))tips.push('ln은 자연로그, log는 상용로그입니다. 해설에서 사용한 함수를 그대로 고르세요.');
 const panel=q.source&&(e.kind==='calc'||x)?`<details class="study-tool calculator-panel"><summary>계산기로 확인하기 · 카시오 fx-570 / fx-991</summary><p>먼저 위 해설의 조건과 식을 확인하고 계산기에 옮겨 보세요.</p>${x?`<p><b>각도 설정: ${esc(x.mode)}</b></p><p class="tool-note">아래는 입력할 수식입니다. *는 ×, /는 ÷, ^는 거듭제곱, sqrt는 √, pi는 π 키를 뜻합니다. 문자 그대로 입력하는 명령어가 아닙니다.</p>${x.entries.map(a=>`<article class="calc-entry"><h4>${esc(a.label)}</h4><code>${esc(a.input)}</code><p>표시값 ≈ <strong>${esc(a.expected)}</strong> ${esc(a.unit)}</p><p>${esc(a.why)}</p></article>`).join('')}<ul>${x.pitfalls.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:`<p><b>이 문항의 계산 목표</b> · ${esc(e.find)}</p><p>숫자를 대입하는 문제는 해설의 수식 순서대로 입력하세요. 기호 관계나 식을 고르는 문제는 식의 형태를 먼저 판단합니다.</p>${math?`<pre class="calc-formula">${esc(math)}</pre>`:''}<ul>${tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`}<p>중간값은 너무 일찍 반올림하지 말고 Ans 또는 메모리를 이용하세요. 마지막에 요구 단위와 보기의 자릿수를 맞춥니다.</p><a href="/calculator.html">모델별 설정·분수·지수 입력 안내 →</a></details>`:'';
 return panel+(links.length?`<aside class="study-tool"><h3>같은 원리로 이어 공부하기</h3><p>610제에서 익힌 개념을 기사 기출에 적용해 보세요.</p><div class="tool-links">${links.map(m=>`<a href="/shared-learning.html#${esc(m.id)}">${esc(m.title)} →</a>`).join('')}</div></aside>`:'');
}
