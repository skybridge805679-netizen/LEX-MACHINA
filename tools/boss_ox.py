#!/usr/bin/env python3
"""식별형(개념) 보스 = 「보기 쪼개기」 보스 페이즈를 만든다(docs/배틀-설계.md §3).

  python3 tools/boss_ox.py   → data/bosses-ox.js

data/plan.js에서 5단 분해 기출(split)이 계산형이 아닌 개념의 것만 골라,
보기 하나하나를 O/X 페이즈로 만든다(공기업 610제는 보기별 해설 claude-explanations의 choices: ok·note).
마지막 페이즈는 그 기출 통째(객관식 결정타). 보기별 해설이 없거나 「몇 개인가」형이면 manual로 표시해 손으로 쓴다(data/bosses.js).
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, '기계공부-학습사이트', 'site')


def jsobj(path, name):
    s = open(path, encoding='utf-8').read(); i = s.index(name + '=') + len(name) + 1
    return json.loads(s[i:s.rindex(';')])


def main():
    plan = jsobj(os.path.join(ROOT, 'data', 'plan.js'), 'window.PLAN')
    s = open(os.path.join(ROOT, 'data', 'concepts.js'), encoding='utf-8').read()
    kind = dict(re.findall(r"\{id:'([^']+)',name:'[^']+',part:'[^']+',subj:'[^']+',kind:'([^']+)'", s))
    t = open(os.path.join(REF, 'question-text.js'), encoding='utf-8').read(); T = json.loads(t[t.index('{'):t.rindex('}') + 1])
    c = open(os.path.join(REF, 'claude-explanations.js'), encoding='utf-8').read(); CL = json.loads(c[c.index('{'):c.rindex('}') + 1])
    d = open(os.path.join(REF, 'data.js'), encoding='utf-8').read(); QS = {q['id']: q for q in json.loads(d[d.index('['):d.index('];') + 1])}
    out, manual = {}, []
    for cid, p in plan['concepts'].items():
        k = p['split']
        if not k or kind[cid] == 'calc': continue
        if k[0] != 'P': manual.append(k); continue
        qid = k[1:]; opts = [o['text'] for o in T[qid]['options']]; ch = CL[qid].get('choices') or []
        count = all(re.fullmatch(r'\s*\d+\s*개\s*', o) for o in opts)
        if count and ch and all(re.fullmatch(r'[㉠-㉻]', x.get('n', '')) for x in ch):
            # 「모두 고르면 몇 개」: <보기>의 ㉠~㉤ 항목을 하나씩 O/X로, 결정타는 O의 개수
            body = T[qid]['bodyText']; parts = re.split(r'([㉠-㉻])', body)
            items = {parts[i]: parts[i + 1].strip() for i in range(1, len(parts) - 1, 2)}
            if not all(x['n'] in items for x in ch): manual.append(k); continue
            ans = QS[qid]['correctChoice']; nok = sum(1 for x in ch if x['ok'])
            if opts[ans - 1].strip().rstrip('개').strip() != str(nok): print('검산 불일치', k, f'O {nok}개인데 정답은 {opts[ans - 1]}'); manual.append(k); continue
            out[k] = {'concept': cid, 'stem': T[qid]['stemText'], 'ask': 'count',
                      'phases': [{'type': 'ox', 'text': x['n'] + ' ' + items[x['n']], 'truth': bool(x['ok']), 'note': x.get('note', '')} for x in ch],
                      'final': {'type': 'choice', 'answer': ans}}
            continue
        if len(ch) != len(opts) or count or any('ok' not in x for x in ch):
            manual.append(k); continue
        neg = bool(re.search(r'옳지\s*(않|못)|틀린|아닌|없는', T[qid]['stemText']))
        out[k] = {'concept': cid, 'stem': T[qid]['stemText'], 'ask': 'false' if neg else 'true',
                  'phases': [{'type': 'ox', 'text': o, 'truth': bool(x['ok']), 'note': x.get('note', '')} for o, x in zip(opts, ch)],
                  'final': {'type': 'choice', 'answer': QS[qid]['correctChoice']}}
        # 결정타 검산: 「옳지 않은 것」이면 정답 보기가 X여야 하고, 「옳은 것」이면 O여야 한다
        a = QS[qid]['correctChoice'] - 1
        if out[k]['phases'][a]['truth'] == neg: print('검산 불일치', k, '정답 보기의 O/X가 질문과 안 맞음')
    open(os.path.join(ROOT, 'data', 'bosses-ox.js'), 'w', encoding='utf-8').write(
        '// 자동 생성: python3 tools/boss_ox.py — 식별형 보스(보기 쪼개기). 손으로 고치지 않는다.\n'
        'window.BOSSES_OX=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
        '// 손으로 써야 하는 것(data/bosses.js): ' + ' '.join(manual) + '\n')
    print(f'보기 쪼개기 보스 {len(out)} · 손으로 쓸 것 {len(manual)}: {" ".join(manual)}')


if __name__ == '__main__':
    main()
