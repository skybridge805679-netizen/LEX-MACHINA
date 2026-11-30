#!/usr/bin/env python3
"""공기업 기계직 610제(레퍼런스 사이트 모의고사 1~12회 + 서울교통공사 2회) → 게임 데이터.

  python3 tools/import_public.py

읽는 것(기계공부-학습사이트/site/): data.js(정답·세트), question-text.js(문제·보기 글과 HTML),
        claude-explanations.js(풀이), question-diagrams/*.svg(다시 그린 도식)·manifest.json, question-figures/*.jpeg(원본 그림)
        + data/qmap.js·data/concepts.js(과목 정하기), tools/qfix.json(검증 결과, 키 P세트-번호)
만드는 것(손으로 고치지 않는다 — 다시 돌리면 덮어쓴다):
  data/qs-public.js            window.QS 뒤에 붙인다       문항(키 = P세트-번호, 예 P12-40)
  data/explanations-public.js  window.QUESTION_EXPLANATIONS에 더한다
  data/figures-public.js       window.QUESTION_FIGURES에 더한다(assets/qfig/pub/)

문항 한 줄: {r:'P12', n:40, subj, s, sn, t, kind:'calc'|'concept', q, ch:[…×5(2문항은 4)], a:1~5, step:6,
            qh?:문제 HTML(수식·표·<보기>), chh?:[보기 HTML](수식이 든 보기), v?/x?(검증)}
  · 과목 s: 1 재료역학 2 기계열역학 3 기계유체역학 4 기계재료 및 유압기기 5 기계제작법 및 기계동력학 6 기계설계(공기업만)
    문항의 개념(data/qmap.js)이 속한 과목으로 정하고, 0부(기초) 개념이면 레퍼런스 topic으로 정한다.
  · sn = 그 세트 안에서 과목별 차례.
  · 풀이(claude-explanations) → 게임 풀이 필드: read.given → given, read.find → find, read.key → key, why → reason,
    cond → conditions, symbols → terms, steps{t,b,m} → steps[제목, 설명, 식], pitfalls{c,t} → mistakes, blank → check,
    choices(ok:false 보기별 메모) → wrong, flag(레퍼런스가 단 의심 메모) → caution.
"""
import json, os, re, shutil, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '기계공부-학습사이트', 'site')
FIG_DIR = os.path.join(ROOT, 'assets', 'qfig', 'pub')
SUBJ = {1: '재료역학', 2: '기계열역학', 3: '기계유체역학', 4: '기계재료 및 유압기기', 5: '기계제작법 및 기계동력학', 6: '기계설계'}
SUBJ_NO = {v: k for k, v in SUBJ.items()}
TOPIC_S = {'torsion': 1, 'beam': 1, 'stress': 1, 'thermal': 1, 'heat': 2, 'flow': 3, 'units': 3, 'material': 4, 'process': 5, 'machine': 6}
SET_NAME = {}
NUM = '①②③④⑤'

SUP = dict(zip('0123456789+-−=()nixyIQa,', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁼⁽⁾ⁿⁱˣʸᴵ\x00ᵃ\x00'))
SUB = dict(zip('0123456789aehijklmnoprstuvx', '₀₁₂₃₄₅₆₇₈₉ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ'))


def sup(s):
    out = [SUP.get(c, '\x00') for c in s]
    return ''.join(out) if '\x00' not in out else '^(' + s + ')'


def sub(s):
    out = [SUB.get(c, '\x00') for c in s]
    return ''.join(out) if '\x00' not in out else '_' + (s if len(s) == 1 else '(' + s + ')')


def plain(t):
    """question-text.js의 stemText 표기(x^(2), H_2O, A_(max)) → 유니코드 첨자. 못 바꾸는 것은 그대로 둔다."""
    # 원본이 지수를 쪼개 적은 꼴 ^(−)^(3) → ^(−3)
    while re.search(r'\^\(([^()]*)\)\^\(', t): t = re.sub(r'\^\(([^()]*)\)\^\(([^()]*)\)', r'^(\1\2)', t)
    t = re.sub(r'\^\(\(([^()]*)\)', lambda m: '^(' + m[1] + ')', t)
    t = re.sub(r'\^\(([^()]*)\)', lambda m: sup(m[1]), t)
    t = re.sub(r'_\(([^()]*)\)', lambda m: sub(m[1]), t)
    t = re.sub(r'(?<=[A-Za-zα-ωΑ-Ω)])_([A-Za-z0-9])', lambda m: sub(m[1]), t)
    t = re.sub(r'\s*(<보기>)\s*', r'\n\1\n', t)
    t = re.sub(r'\s+(?=[㉠-㉻㉮-㉱])', '\n', t)
    return re.sub(r'[ \t]{2,}', ' ', t).strip()


def clean_html(h):
    """문제 HTML에서 그림 칸(QUESTION_FIGURES로 따로 보임)·버튼을 뺀다. 수식(MathML)·표·<보기> 목록은 남긴다."""
    h = re.sub(r'<figure class="question-figure.*?</figure>', '', h, flags=re.S)
    h = re.sub(r'<button.*?</button>', '', h, flags=re.S)
    h = re.sub(r'\s(?:tabindex|role|aria-[a-z]+|loading)="[^"]*"', '', h)
    return h.strip()


def needs_html(h):
    return bool(re.search(r'<(math|table|svg|ul|div|sub|sup)', h))


def tidy_deep(x):
    if isinstance(x, str):   # 풀이 글의 u_max·d_1 → uₘₐₓ·d₁(바꿀 수 있는 글자만)
        x = re.sub(r'(?<=[A-Za-zα-ωΑ-Ω])_([a-z0-9]+)\b', lambda m: sub(m[1]) if all(c in SUB for c in m[1]) else m[0], x)
        return x.strip()
    if isinstance(x, list): return [tidy_deep(i) for i in x]
    if isinstance(x, dict): return {k: tidy_deep(v) for k, v in x.items()}
    return x


def js_obj(path, name):
    s = open(path, encoding='utf-8').read(); i = s.index(name + '=') + len(name) + 1
    return json.loads(s[i:s.rindex(';')])


def main():
    d = open(os.path.join(SRC, 'data.js'), encoding='utf-8').read()
    qi = d.index('export const questions=') + len('export const questions=')
    si = d.index('export const sets=')
    questions = json.loads(d[qi:d.rindex(';', 0, si)])
    for s in json.loads(d[si + len('export const sets='):d.rindex(';')]): SET_NAME[s['id']] = s['name']
    t = open(os.path.join(SRC, 'question-text.js'), encoding='utf-8').read(); T = json.loads(t[t.index('{'):t.rindex('}') + 1])
    c = open(os.path.join(SRC, 'claude-explanations.js'), encoding='utf-8').read(); CL = json.loads(c[c.index('{'):c.rindex('}') + 1])
    man = json.load(open(os.path.join(SRC, 'question-diagrams', 'manifest.json'), encoding='utf-8'))
    qmap = js_obj(os.path.join(ROOT, 'data', 'qmap.js'), 'window.QMAP')
    con = open(os.path.join(ROOT, 'data', 'concepts.js'), encoding='utf-8').read()
    csubj = dict(re.findall(r"\{id:'([^']+)',name:'[^']+',part:'[^']+',subj:'([^']+)'", con))
    fix = json.load(open(os.path.join(ROOT, 'tools', 'qfix.json'), encoding='utf-8'))
    jpgs = {}
    for f in sorted(os.listdir(os.path.join(SRC, 'question-figures'))):
        jpgs.setdefault(f.rsplit('-', 1)[0], []).append(f)
    if os.path.isdir(FIG_DIR): shutil.rmtree(FIG_DIR)
    os.makedirs(FIG_DIR)
    qs, ex, figs, sn, mismatch = [], {}, {}, {}, []
    for q in questions:
        k, key = q['id'], 'P' + q['id']
        st, n = q['set'], q['n']
        x, e = T[k], CL[k]
        cid = qmap.get(key)
        s = SUBJ_NO.get(csubj.get(cid, ''), 0) or TOPIC_S[q['topic']]
        sn[(st, s)] = sn.get((st, s), 0) + 1
        # 그림 칸만 있는 body(그림 설명·「그림 크게 보기」 단추 글)는 문제 글에 넣지 않는다
        body_real = re.sub(r'<[^>]+>|\s', '', clean_html(x['body']))
        qtext = plain(x['stemText'] + ('\n' + x['bodyText'] if x['bodyText'] and body_real else ''))
        item = {'r': f'P{st}', 'n': n, 'subj': SUBJ[s], 's': s, 'sn': sn[(st, s)], 't': q['title'],
                'kind': 'calc' if e.get('kind') == 'calc' else 'concept', 'q': qtext,
                'ch': [plain(o['text']) for o in x['options']], 'a': q['correctChoice'], 'step': 6}
        qh = clean_html(x['stem'] + x['body'])
        if needs_html(qh): item['qh'] = qh
        if any(needs_html(o['html']) for o in x['options']): item['chh'] = [o['html'] for o in x['options']]
        # 레퍼런스 풀이가 고른 보기와 정답표가 다르면 기록(점검용)
        # (ok = 그 보기 진술이 옳음. 「옳지 않은 것」 문항은 ok:false 하나가 답)
        nb = [ch for ch in e.get('choices', []) if ch.get('n') in NUM]
        oks = [NUM.index(ch['n']) + 1 for ch in nb if ch.get('ok')]
        nos = [NUM.index(ch['n']) + 1 for ch in nb if not ch.get('ok')]
        guess = oks[0] if len(oks) == 1 and len(nos) != 1 else nos[0] if len(nos) == 1 and len(oks) != 1 else None
        if len(oks) == 1 and len(nos) == 1: guess = oks[0] if item['a'] in oks else nos[0]
        if guess and guess != item['a']: mismatch.append((key, item['a'], guess))
        r = e.get('read', {})
        xp = {}
        if r.get('given'): xp['given'] = [[g[0], g[1]] for g in r['given'] if len(g) > 1]
        fd = r.get('find')
        if fd: xp['find'] = (fd[1] if fd[0] in fd[1] else f'{fd[1]} ({fd[0]})') if isinstance(fd, list) else fd
        if r.get('key'): xp['key'] = r['key']
        if e.get('cond'): xp['conditions'] = [e['cond']]
        if e.get('symbols'): xp['terms'] = e['symbols']
        if e.get('why'): xp['reason'] = e['why']
        if e.get('steps'): xp['steps'] = [[st_.get('t', ''), st_.get('b', ''), st_.get('m', '')] for st_ in e['steps']]
        if e.get('pitfalls'): xp['mistakes'] = [[p.get('c', ''), p.get('t', '')] for p in e['pitfalls']]
        b = e.get('blank')
        if b and b.get('options'): xp['check'] = {'prompt': b['q'], 'choices': b['options'], 'answer': b['answer'], 'explain': b.get('why', '')}
        w = {str(NUM.index(ch['n']) + 1): ch['note'] for ch in nb if NUM.index(ch['n']) + 1 != item['a'] and ch.get('note')}
        if w: xp['wrong'] = w
        sel = [[ch['n'], bool(ch.get('ok')), ch.get('note', '')] for ch in e.get('choices', []) if ch.get('n') not in NUM]
        if sel: xp['items'] = sel        # <보기> ㉠~㉤ 하나하나의 옳고 그름(보스 O/X 페이즈와 같은 재료)
        if e.get('flag'): xp['caution'] = e['flag']
        f = fix.get(key)
        if f:
            if f.get('stem'): item['q'] = f['stem']
            for cn, ct in (f.get('choices') or {}).items(): item['ch'][int(cn) - 1] = ct
            if f.get('answer'): item['a'] = f['answer']
            item['v'] = f['status']
            if f['status'] == 'excluded': item['x'] = 1
            if f.get('note'): xp['caution'] = f['note'] + (' ' + xp['caution'] if xp.get('caution') else '')
        ex[key] = tidy_deep(xp)
        # 그림: 다시 그린 도식(svg)이 있으면 그것, 없으면 원본 그림(jpeg). 원본은 orig로 함께 둔다.
        fig = {}
        if os.path.exists(os.path.join(SRC, 'question-diagrams', k + '.svg')):
            shutil.copy(os.path.join(SRC, 'question-diagrams', k + '.svg'), os.path.join(FIG_DIR, k + '.svg'))
            fig = {'src': f'assets/qfig/pub/{k}.svg', 'alt': (man.get(k) or {}).get('alt', '')}
        for j in jpgs.get(k, []):
            shutil.copy(os.path.join(SRC, 'question-figures', j), os.path.join(FIG_DIR, j))
            if not fig: fig = {'src': f'assets/qfig/pub/{j}', 'alt': ''}
            else: fig.setdefault('orig', f'assets/qfig/pub/{j}')
        if fig: figs[key] = fig
        elif x.get('figureCount') and not item.get('x'): print('그림 없음(검증 필요):', key)
        qs.append(item)
    head = '// 자동 생성: python3 tools/import_public.py (원본 = 기계공부-학습사이트/site/ data.js·question-text.js·claude-explanations.js). 손으로 고치지 않는다.\n'
    sets = ' · '.join(f'P{i} {SET_NAME[i]}' for i in sorted(SET_NAME))
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(ROOT, 'data', 'qs-public.js'), 'w', encoding='utf-8').write(
        head + f'// 공기업 기계직 610제: {sets}\nwindow.QS=(window.QS||[]).concat({dump(qs)});\nwindow.PUB_SETS={dump({f"P{i}": SET_NAME[i] for i in sorted(SET_NAME)})};\n')
    open(os.path.join(ROOT, 'data', 'explanations-public.js'), 'w', encoding='utf-8').write(
        head + f'window.QUESTION_EXPLANATIONS=Object.freeze({{...(window.QUESTION_EXPLANATIONS||{{}}),...{dump(ex)}}});\n')
    open(os.path.join(ROOT, 'data', 'figures-public.js'), 'w', encoding='utf-8').write(
        head + f'window.QUESTION_FIGURES=Object.freeze({{...(window.QUESTION_FIGURES||{{}}),...{dump(figs)}}});\n')
    from collections import Counter
    print(f'문항 {len(qs)} · 풀이 {len(ex)} · 그림 {len(figs)} · HTML 문제 {sum("qh" in q for q in qs)} · HTML 보기 {sum("chh" in q for q in qs)} · 결함 제외 {sum(q.get("x", 0) for q in qs)}')
    print('과목', dict(sorted(Counter(q['s'] for q in qs).items())))
    if mismatch: print('정답표 ≠ 풀이가 고른 보기:', mismatch)


if __name__ == '__main__':
    main()
