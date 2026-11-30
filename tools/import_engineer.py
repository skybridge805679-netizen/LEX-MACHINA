#!/usr/bin/env python3
"""일반기계기사 필기 기출(레퍼런스 사이트 engineer-data.json) → 게임 데이터.

  python3 tools/import_engineer.py

읽는 것: 기계공부-학습사이트/site/engineer-data.json, engineer-diagrams/*.svg
만드는 것(손으로 고치지 않는다 — 다시 돌리면 덮어쓴다):
  data/qs.js            window.QS                  문항(키 = 회차-번호, 예 2024-1-23)
  data/explanations.js  window.QUESTION_EXPLANATIONS 풀이(given·find·key·steps·mistakes·check …)
  data/figures.js       window.QUESTION_FIGURES    문제 그림(assets/qfig/eng/*.svg)

문항 한 줄: {r:'2024-1', n:23, subj:'기계열역학', s:2, sn:3, t:'제목', kind:'calc'|'concept',
            q:'문제', ch:['…'×4], a:1~4, step:6, audit?:'…'}
  · s = 과목 번호(1 재료역학 … 5 제작법·동역학), sn = 과목 안 번호(1~20), n = 시험지 번호(1~100)
  · step = 학습 계단 단(6 = 실전 기출). 연습 문제(data/drills.js)는 1~5.
  · audit = 레퍼런스가 정답을 다시 확인하다 의심을 남긴 문항(source_error 등). 점검 도구가 경고로 보여 준다.
"""
import json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '기계공부-학습사이트', 'site')
FIG_DIR = os.path.join(ROOT, 'assets', 'qfig', 'eng')
SUBJ_SHORT = {1: '재료역학', 2: '기계열역학', 3: '기계유체역학', 4: '기계재료 및 유압기기', 5: '기계제작법 및 기계동력학'}


def js(name, obj, head):
    body = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return f'{head}\nwindow.{name}=Object.freeze({body});\n'


def main():
    data = json.load(open(os.path.join(SRC, 'engineer-data.json'), encoding='utf-8'))
    qs, ex, figs = [], {}, {}
    os.makedirs(FIG_DIR, exist_ok=True)
    for q in data['questions']:
        r, n = q['round'], q['number']
        key = f'{r}-{n}'
        e = q['explanation']
        item = {'r': r, 'n': n, 'subj': q['subject'], 's': q['subjectIndex'], 'sn': q['n'],
                't': q['title'], 'kind': e.get('kind', 'calc'), 'q': q['stem'], 'ch': q['choices'],
                'a': q['answer'], 'step': 6}
        st = (e.get('answerAudit') or {}).get('status')
        if st in ('source_error', 'source-ambiguity-or-numerical-discrepancy', 'unverifiable'):
            item['audit'] = st
        qs.append(item)
        ex[key] = {k: e[k] for k in ('given', 'find', 'key', 'conditions', 'terms', 'reason', 'steps', 'mistakes', 'check', 'caution') if e.get(k)}
        stem = [g for g in q['diagrams'] if g['field'] == 'stem']
        pics = sorted((g for g in q['diagrams'] if isinstance(g['field'], int)), key=lambda g: g['field'])
        expl = [g for g in q['diagrams'] if g['field'] == 'explanation']

        def copy(g):
            name = os.path.basename(g['src'])
            shutil.copyfile(os.path.join(SRC, g['src'].lstrip('/')), os.path.join(FIG_DIR, name))
            return f'assets/qfig/eng/{name}'
        f = {}
        if stem:
            f['src'] = copy(stem[0]); f['alt'] = stem[0].get('alt', '')
        if len(pics) == len(q['choices']):
            f['choices'] = [{'src': copy(g), 'name': g.get('alt', '')} for g in pics]
        if expl:
            f['exp'] = copy(expl[0]); f['expAlt'] = expl[0].get('alt', '')
        if f:
            figs[key] = f
    head = '// 자동 생성: python3 tools/import_engineer.py (원본 = 기계공부-학습사이트/site/engineer-data.json). 손으로 고치지 않는다.'
    open(os.path.join(ROOT, 'data', 'qs.js'), 'w', encoding='utf-8').write(
        head + '\n// 일반기계기사 필기 기출. 연습 문제는 data/drills.js가 이 뒤에 붙인다.\n'
        + 'window.QS=' + json.dumps(qs, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(ROOT, 'data', 'explanations.js'), 'w', encoding='utf-8').write(
        head + '\nwindow.QUESTION_EXPLANATIONS=' + json.dumps(ex, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(ROOT, 'data', 'figures.js'), 'w', encoding='utf-8').write(
        head + '\nwindow.QUESTION_FIGURES=' + json.dumps(figs, ensure_ascii=False, separators=(',', ':')) + ';\n')
    rounds = sorted({q['r'] for q in qs})
    print(f'문항 {len(qs)} · 회차 {", ".join(rounds)} · 그림 {len(figs)} · 정답 의심 {sum(1 for q in qs if "audit" in q)}')


if __name__ == '__main__':
    sys.exit(main())
