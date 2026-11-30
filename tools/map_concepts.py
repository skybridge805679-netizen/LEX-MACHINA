#!/usr/bin/env python3
"""문항 → 개념 표. 기사 600문항 + 공기업 610제를 data/concepts.js의 개념 하나씩에 꿴다.

  python3 tools/map_concepts.py          → data/qmap.js, docs/개념-문항표.md
  python3 tools/map_concepts.py --show 개념id   (그 개념에 붙은 문항 제목 보기)
  python3 tools/map_concepts.py --weak           (점수가 낮아 손으로 확인할 문항 보기)

규칙: 개념마다 키워드(정규식). 제목에 걸리면 3점, 문제 글 2점, 해설의 용어·구할 것·핵심 1점. 가장 높은 개념으로.
기사 문항은 과목 번호로 고를 수 있는 개념을 좁힌다. 손으로 정한 것은 OVERRIDE에 적는다(자동 결과보다 우선).
문항 키: 기사 = 회차-번호(2024-1-23), 공기업 610제 = P세트-번호(P12-40).
"""
import json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, '기계공부-학습사이트', 'site')

# ── 개념별 키워드. 앞에 있을수록 동점에서 이긴다(구체적인 것을 앞에).
R = {
 # 기초
 'unit-convert': [r'단위\s*환산', r'환산', r'화씨', r'℉', r'단위계', r'SI\s*단위', r'중력단위', r'kgf'],
 'dimension': [r'차원(?!해석)', r'F-L-T', r'M-L-T', r'\[ML', r'\[FL'],
 'friction': [r'마찰계수', r'마찰각', r'정지\s*마찰'],
 'centroid': [r'도심', r'무게중심', r'합성단면의 도심'],
 'equilibrium': [r'트러스', r'장력', r'강선', r'부재력', r'축력', r'평형'],
 'power': [r'효율', r'동력'],
 'temperature': [r'온도\s*눈금', r'섭씨', r'켈빈'],
 # 재료역학
 'buckling': [r'좌굴', r'세장비', r'오일러(?!\s*기술)', r'장주', r'단주', r'단말\s*계수'],
 'combined-stress': [r'주응력', r'모어', r'평면응력', r'조합응력', r'최대전단응력', r'로제트', r'경사면.*응력', r'회전면의 수직응력', r'30도', r'45도', r'굽힘.*비틀림', r'비틀림.*굽힘', r'상당'],
 'indeterminate-beam': [r'양단\s*고정', r'고정보', r'일단고정\s*타단지지', r'받침 외팔보', r'지지된 외팔보', r'고정지지보', r'연속보', r'부정정보', r'변곡점'],
 'deflection': [r'처짐', r'경사각', r'회전각', r'처짐각', r'탄성곡선'],
 'beam-shear': [r'보.*전단응력', r'전단응력.*보', r'십자형 단면', r'직사각형 보의 최대 전단', r'굽힘과 전단응력비', r'원형보 최대전단'],
 'bending-stress': [r'굽힘응력', r'휨응력', r'단면계수', r'굽힘\s*강도', r'허용굽힘'],
 'sfd-bmd': [r'굽힘모멘트', r'전단력', r'모멘트 선도', r'최대모멘트', r'단면모멘트', r'C점 모멘트', r'선도'],
 'beam-reaction': [r'반력', r'단순보', r'외팔보', r'돌출보', r'정정보'],
 'torsion': [r'비틀림', r'토크', r'중공축', r'원형축', r'전달동력', r'동력.*축', r'축.*동력', r'극단면계수', r'비틀림각'],
 'section': [r'단면\s*2차', r'단면2차', r'관성모멘트', r'극관성', r'회전반경', r'회전반지름', r'상승모멘트', r'단면\s*1차'],
 'thin-vessel': [r'압력\s*용기', r'압력용기', r'원통.*내압', r'내압', r'후프', r'원주응력', r'회전하는.*링', r'회전체의 응력', r'얇은 원통', r'구형'],
 'strain-energy': [r'변형에너지', r'탄성에너지', r'레질리언스', r'충격', r'낙하', r'비틀림에너지', r'에너지 밀도'],
 'indeterminate-bar': [r'복합봉', r'부정정', r'강성판', r'하중 분담', r'양단고정 축봉', r'양단 고정축', r'병렬'],
 'thermal-stress': [r'열응력', r'열팽창', r'선팽창', r'온도.*응력'],
 'stress-strain-diagram': [r'진응력', r'진변형률', r'공칭응력', r'비례한도', r'항복', r'응력-변형률', r'인장강도', r'네킹'],
 'safety-factor': [r'안전율', r'안전계수', r'허용응력', r'사용응력'],
 'poisson': [r'푸아송', r'포아송', r'횡변형률', r'직경 감소', r'체적변화', r'세 탄성계수', r'탄성계수의 관계'],
 'hooke': [r'탄성계수', r'신장량', r'늘어난 길이', r'신장', r'인장 변형', r'후크', r'전단탄성', r'종탄성'],
 'strain': [r'변형률', r'전단변형'],
 'stress': [r'응력', r'인장력', r'압축응력', r'전단', r'핀', r'볼트'],
 # 열역학
 'thermo-relations': [r'맥스웰', r'편미분', r'미분변수', r'관계식'],
 'refrigeration': [r'냉동', r'냉매', r'성능계수', r'성적계수', r'COP', r'제빙', r'응축기', r'증발기', r'팽창밸브'],
 'steam': [r'랭킨', r'건도', r'포화', r'증기', r'습증기', r'재열', r'재생', r'보일러', r'급수펌프', r'펌프일', r'복수기'],
 'gas-cycle': [r'내연기관', r'공기표준', r'오토', r'디젤', r'사바테', r'브레이[튼턴]', r'가스터빈', r'압축비', r'체절비', r'차단비', r'역일비', r'개스킷', r'스털링', r'에릭슨'],
 'heat-transfer': [r'열전달', r'전도', r'대류', r'복사', r'열유속', r'열전도', r'스테판', r'흑체', r'열관류', r'열저항', r'방사'],
 'entropy': [r'엔트로피', r'클라우지우스', r'비가역', r'T-S', r'T-s'],
 'second-law': [r'카르노', r'제2법칙', r'2법칙', r'영구기관', r'열펌프', r'열기관', r'폐열', r'최고효율', r'최고 효율'],
 'open-system': [r'엔탈피', r'터빈', r'노즐', r'정상류', r'정상유동', r'압축기', r'유동장치', r'디퓨저', r'충전'],
 'gas-process': [r'폴리트로픽', r'단열', r'등온', r'정압', r'정적', r'상태\s*변화', r'과정'],
 'ideal-gas': [r'이상기체', r'기체상수', r'비열비', r'정압비열', r'정적비열', r'상태식', r'마이어', r'아보가드로', r'보일', r'샤를'],
 'calorimetry': [r'혼합온도', r'혼합 평형', r'열량', r'잠열', r'융해', r'혼합'],
 'first-law': [r'제1법칙', r'1법칙', r'내부에너지', r'에너지 수지', r'열과 일'],
 'work-heat': [r'경계일', r'p-V', r'P-V', r'스프링 피스톤', r'일입력', r'순일'],
 'thermo-system': [r'시량', r'extensive', r'intensive', r'열역학적 평형', r'1기압', r'상태량', r'강도성', r'종량성', r'온도눈금', r'대기압', r'계의', r'밀폐계', r'열역학적 평형', r'제0법칙'],
 # 유체
 'fluid-machine': [r'펌프', r'수차', r'수력\s*터빈', r'수력터빈', r'공동\s*현상', r'캐비테이션', r'수격', r'서징', r'비교회전도', r'비속도', r'송풍기'],
 'compressible': [r'음속', r'마하', r'충격파', r'압축성\s*유동'],
 'open-channel': [r'개수로', r'프루드', r'비에너지', r'수력도약', r'수로', r'조파'],
 'drag-lift': [r'항력', r'양력', r'스토크스', r'종속도', r'종단속도', r'낙하산', r'침강', r'마그누스'],
 'boundary-layer': [r'경계층', r'박리', r'배제두께', r'운동량 두께', r'역압력구배'],
 'similarity': [r'프란틀수', r'누셀', r'상사', r'무차원', r'버킹엄', r'파이 정리', r'π\s*정리', r'웨버', r'모형', r'차원해석'],
 'minor-loss': [r'부차적', r'국부손실', r'손실계수', r'돌연', r'수력반경', r'수력반지름', r'수력기울기', r'에너지선'],
 'laminar-pipe': [r'층류.*(관|원관|속도분포|전단응력|최대속도|압력강하)', r'하겐', r'푸아죄유', r'포아죄유', r'포물선 속도분포', r'중심부만'],
 'pipe-loss': [r'관마찰', r'마찰손실', r'손실수두', r'달시', r'무디', r'마찰계수.*관', r'수두손실'],
 'reynolds': [r'레이놀즈', r'층류', r'난류', r'임계\s*속도', r'임계 레이놀즈', r'천이'],
 'potential-flow': [r'포텐셜', r'유동함수', r'흐름함수', r'순환', r'와류', r'와도', r'원기둥', r'소스', r'싱크'],
 'momentum': [r'분류', r'운동량', r'분사', r'제트', r'꺾인 관', r'곡면.*힘', r'평판.*힘', r'추력'],
 'flow-measure': [r'피토', r'벤[츄투]리', r'오리피스', r'위어', r'유량계', r'유속계', r'로터미터', r'피에조미터', r'열선'],
 'bernoulli': [r'노즐.*압력차', r'베르누이', r'토리첼리', r'속도수두', r'수두', r'출구속도', r'방출'],
 'continuity': [r'연속\s*방정식', r'연속방정식', r'유량', r'평균속도', r'평균유속', r'질량유량', r'체적유량', r'축소관'],
 'flow-kinematics': [r'유선', r'유적선', r'유맥선', r'라그랑주', r'오일러 기술', r'대류가속도', r'물질가속도', r'속도장', r'정상유동', r'비정상'],
 'rigid-motion': [r'회전.*(용기|원통|액체|자유수면)', r'자유수면', r'등가속도로 용기', r'가속.*용기'],
 'buoyancy': [r'부력', r'떠\s*있', r'잠긴 물체', r'수중 무게', r'해빙', r'아르키메데스', r'경심', r'메타센터'],
 'plane-force': [r'압력중심', r'수문', r'잠긴 평면', r'평판의 수압', r'수압합력', r'정수압력', r'정수압 합력', r'평면의 합력', r'원판 압력중심'],
 'hydrostatic': [r'절대압', r'게이지압', r'액주', r'마노미터', r'U자관', r'수은', r'수심', r'정수압', r'진공계', r'파스칼'],
 'compressibility': [r'체적탄성', r'압축률'],
 'surface-tension': [r'표면장력', r'모세관', r'물방울', r'비누방울'],
 'viscosity': [r'점성', r'점도', r'뉴턴유체', r'뉴턴의 점성', r'포아즈', r'푸아즈', r'스토크\b', r'동점성', r'윤활유 간극', r'비뉴턴'],
 'density': [r'비중량', r'비중', r'밀도', r'비체적'],
 # 재료·유압
 'hyd-circuit': [r'회로', r'미터\s*인', r'미터인', r'미터\s*아웃', r'미터아웃', r'블리드', r'로크', r'로킹', r'시퀀스', r'기호', r'파선', r'카운터밸런스', r'무부하', r'감속'],
 'hyd-accessory': [r'드레인', r'축압기', r'어큐뮬레이터', r'오일\s*탱크', r'오일탱크', r'격판', r'필터', r'스트레이너', r'유압관', r'배관'],
 'actuator': [r'실린더', r'유압\s*모터', r'유압모터', r'요동', r'스테핑', r'액추에이터', r'로터리'],
 'hyd-valve': [r'밸브', r'채터링', r'크래킹', r'오버라이드', r'포트', r'릴리프', r'리듀싱', r'언로딩', r'체크'],
 'hyd-pump': [r'펌프', r'폐입', r'토크컨버터', r'변위량', r'용적형'],
 'hydraulic-fluid': [r'작동유', r'유압유', r'인화점', r'점도지수', r'압축성', r'비압축'],
 'pascal': [r'파스칼', r'유압의', r'유압 장치', r'유공압', r'공압'],
 'surface-hardening': [r'침탄', r'질화', r'보로나이징', r'붕소', r'세라다이징', r'칼로라이징', r'크로마이징', r'실리코나이징', r'확산', r'고주파', r'화염\s*경화', r'숏\s*피닝', r'표면경화'],
 'heat-treat': [r'담금질', r'뜨임', r'풀림', r'불림', r'심랭', r'심냉', r'오스템퍼', r'마템퍼', r'마퀜칭', r'오스포밍', r'항온', r'베이나이트', r'마텐자이트', r'열처리', r'수인', r'조질', r'잔류 오스테나이트'],
 'cast-iron': [r'주철', r'흑연', r'칠드', r'냉경', r'가단'],
 'alloy-steel': [r'고속도강', r'스테인리스', r'고망간', r'공구강', r'게이지강', r'특수강', r'합금강', r'피아노선', r'쾌삭강', r'초경', r'스텔라이트', r'세라믹 공구', r'산화알루미늄'],
 'fe-c': [r'Fe-C', r'상태도', r'공석', r'공정', r'포정', r'레데뷰라이트', r'펄라이트', r'페라이트', r'시멘타이트', r'오스테나이트', r'탄소량', r'탄소강', r'탄소의 함유', r'순철', r'변태'],
 'nonferrous': [r'알루미늄', r'두랄루민', r'실루민', r'Y\s*합금', r'Al-', r'황동', r'청동', r'구리', r'문쯔', r'배빗', r'화이트메탈', r'켈밋', r'베어링\s*합금', r'마그네슘', r'티타늄', r'아연', r'주석', r'납', r'니켈', r'코발트', r'텅스텐', r'형상기억', r'비철'],
 'nonmetal': [r'플라스틱', r'수지', r'ABS', r'에폭시', r'세라믹', r'복합재', r'FRP', r'고무', r'목재'],
 'material-test': [r'시험', r'경도', r'브리넬', r'로크웰', r'비커스', r'쇼어', r'샤르피', r'아이조드', r'커핑', r'에릭센'],
 'mech-property': [r'피로\s*파손', r'합금원소', r'원소의 영향', r'피로', r'크리프', r'연성', r'전성', r'인성', r'취성', r'전도율', r'자기', r'퀴리', r'비중이', r'용융점', r'기계적 성질', r'물리적 성질', r'가공경화', r'재결정', r'냉간가공 축적'],
 'crystal': [r'결정', r'격자', r'배위수', r'체심', r'면심', r'조밀육방', r'원자', r'결합', r'전위', r'고용체', r'금속간'],
 # 제작·동역학
 'forced-vib': [r'강제진동', r'진동\s*절연', r'진동 절연', r'전달률', r'공진', r'진동수비', r'힘절연'],
 'damped-vib': [r'감쇠', r'대수\s*감소', r'임계감쇠', r'쿨롱'],
 'vibration': [r'고유진동', r'고유주기', r'고유 진동', r'진동', r'단진자', r'진자', r'조화운동', r'스프링상수', r'등가강성', r'직렬', r'병렬 스프링', r'1자유도', r'진폭'],
 'rigid-body': [r'관성모멘트', r'구름', r'굴러', r'플라이휠', r'각감속', r'각가속', r'회전 운동', r'강체', r'낙하봉', r'링크', r'관성반경'],
 'collision': [r'충돌', r'반발계수', r'결합속도', r'말뚝', r'해머'],
 'energy-momentum': [r'보존력', r'운동에너지', r'위치에너지', r'에너지 보존', r'충격량', r'운동량', r'일-에너지', r'인양일'],
 'particle-dynamics': [r'경사면', r'마찰', r'가속도.*블록', r'블록', r'엘리베이터', r'제동', r'도르래'],
 'circular-motion': [r'원운동', r'구심', r'법선', r'원심력', r'인공위성', r'회전 홈'],
 'kinematics': [r'자유낙하', r'투사체', r'포물선 운동', r'속도-시간', r'가속도 그래프', r'위치다항식', r'변위', r'상대속도', r'속력', r'스칼라'],
 'measuring': [r'측정', r'마이크로미터', r'버니어', r'캘리퍼스', r'게이지', r'삼침법', r'다이얼', r'진직도', r'평면도', r'공기\s*마이크로미터', r'오토콜리메이터', r'블록게이지', r'사인바', r'광선정반'],
 'nontraditional': [r'방전', r'초음파', r'전해', r'레이저', r'전자빔', r'워터젯', r'화학\s*가공', r'특수\s*가공', r'숏\s*블라스트', r'버니싱'],
 'grinding': [r'연삭', r'숫돌', r'센터리스', r'플런지', r'래핑', r'호닝', r'슈퍼피니싱', r'폴리싱', r'버핑', r'드레싱', r'트루잉', r'글레이징', r'로딩'],
 'machine-tool': [r'지그', r'고정구', r'선반', r'밀링', r'드릴', r'보링', r'셰이퍼', r'세이퍼', r'플레이너', r'브로칭', r'기어\s*가공', r'호빙', r'CNC', r'NC', r'수치제어', r'교환기어', r'나사\s*절삭', r'절삭시간', r'상향 절삭', r'하향 절삭', r'리머', r'탭'],
 'cutting': [r'절삭', r'칩', r'구성인선', r'공구\s*수명', r'공구수명', r'테일러', r'절삭유', r'극압', r'경사각', r'여유각', r'거칠기', r'절삭온도', r'절삭동력'],
 'welding': [r'용접', r'테르밋', r'아크', r'서브머지드', r'스폿', r'심\s*용접', r'프로젝션', r'납땜', r'브레이징', r'용접봉', r'피복제', r'언더컷', r'오버랩', r'블로홀'],
 'press': [r'프레스', r'펀칭', r'블랭킹', r'전단가공', r'드로잉', r'스프링백', r'비딩', r'컬링', r'벌징', r'스피닝', r'판재', r'굽힘 반지름', r'코이닝', r'엠보싱'],
 'forming': [r'단조', r'압연', r'인발', r'압출', r'소성', r'전조', r'냉간', r'열간', r'튜브.*성형', r'충격 압출'],
 'casting': [r'주조', r'주물', r'주형', r'목형', r'현형', r'라이저', r'압탕', r'탕구', r'주입', r'코어', r'기공', r'스캡', r'수축', r'응고', r'쇼보리노프', r'다이캐스팅', r'원심주조', r'인베스트먼트', r'셸\s*몰드', r'목재 자연건조', r'사형'],
 # 기계설계
 'fatigue': [r'피로', r'응력집중', r'응력비', r'평균응력', r'굿맨', r'조더버그', r'소더버그', r'파손\s*(기준|이론|설)'],
 'tolerance': [r'공차', r'끼워맞춤', r'죔새', r'IT\s*등급', r'기하공차', r'표준 규격', r'KS\b', r'ISO'],
 'screw': [r'나사', r'볼트', r'너트', r'리드', r'피치', r'자립', r'와셔', r'로크너트'],
 'key-pin': [r'(묻힘|평행|반달|접선|미끄럼|안장|둥근|새들|성크|페더|우드러프|원뿔)\s*키', r'키의', r'키\(', r'[Kk]ey', r'스플라인', r'코터', r'세레이션', r'너클', r'테이퍼 핀', r'분할 핀'],
 'joint': [r'리벳', r'용접\s*이음', r'이음 효율', r'필릿', r'맞대기'],
 'shaft': [r'축\s*지름', r'축 설계', r'차축', r'상당\s*굽힘', r'상당\s*비틀림', r'위험속도', r'축의'],
 'coupling': [r'커플링', r'축이음', r'클러치', r'유니버설', r'올덤', r'플랜지'],
 'bearing': [r'베어링', r'저널', r'페트로프', r'좀머펠트', r'정격수명', r'기본 동정격'],
 'friction-drive': [r'마찰차', r'원판 마찰', r'원추 마찰', r'홈 마찰'],
 'gear': [r'기어', r'모듈', r'치형', r'이뿌리', r'잇수', r'피치원', r'인벌류트', r'사이클로이드', r'언더컷', r'전위', r'물림률', r'유성', r'웜', r'래크'],
 'belt-chain': [r'벨트', r'체인', r'로프', r'풀리', r'스프로킷', r'장력비', r'유효장력'],
 'brake': [r'브레이크', r'블록 브레이크', r'밴드 브레이크', r'제동'],
 'spring': [r'스프링', r'코일', r'소선', r'판스프링', r'스프링 지수', r'왈'],
 'pipe-fitting': [r'앵글밸브', r'관이음', r'관 이음', r'이음쇠', r'유니언', r'소켓', r'니플', r'엘보', r'개스킷', r'패킹', r'실\b', r'O링', r'밸브.*관'],
}
# 넓게 걸리는 개념은 점수를 낮춰, 더 구체적인 개념과 겹칠 때 진다.
GENERIC = {'power', 'equilibrium', 'unit-convert', 'friction', 'temperature', 'stress', 'strain', 'hooke', 'beam-reaction',
           'density', 'continuity', 'gas-process', 'particle-dynamics', 'kinematics', 'dimension', 'crystal', 'mech-property',
           'fe-c', 'hyd-valve', 'reynolds', 'thermo-system', 'first-law', 'open-system', 'bernoulli', 'viscosity'}
SUBJ_ALLOW = {1: {'기초', '재료역학', '기계설계'}, 2: {'기초', '기계열역학'}, 3: {'기초', '기계유체역학'},
              4: {'기계재료 및 유압기기'}, 5: {'기초', '기계제작법 및 기계동력학', '기계설계'}}
# 손으로 정한 것: 키 → 개념 id (자동 분류가 틀리거나 애매한 것)
OVERRIDE = {  # 2026.11.30 전수 검토(제목·문제 글을 읽고 고침)
    'P7-24': 'fe-c',
    'P8-4': 'thermal-stress',
    '2026-1-13': 'hooke',
    'P4-22': 'pipe-loss',
    '2025-2-18': 'bending-stress',
    '2026-1-8': 'torsion',
    '2025-3-12': 'hooke',
    'P1-7': 'hooke',
    'P12-32': 'fatigue',
    'P4-35': 'fatigue',
    'P5-26': 'key-pin',
    'P10-7': 'poisson',
    'P4-6': 'poisson',
    'P7-35': 'fe-c',
    'P11-30': 'alloy-steel',
    'P14-1': 'dimension',
    'P12-27': 'alloy-steel',
    'P2-35': 'machine-tool',
    'P13-31': 'machine-tool',
    'P8-39': 'fluid-machine',
    'P13-33': 'coupling',
    'P1-39': 'shaft',
    '2025-2-2': 'combined-stress',
    'P3-1': 'stress-strain-diagram',
    'P4-8': 'steam',
    'P6-21': 'viscosity',
    'P9-9': 'entropy',
    'P10-6': 'stress-strain-diagram',
    'P6-2': 'beam-shear',
    'P8-5': 'thin-vessel',
    '2025-2-11': 'torsion',
    '2026-2-20': 'indeterminate-bar',
    'P5-2': 'strain-energy',
    'P12-3': 'hooke',
    '2026-2-13': 'beam-shear',
    '2025-1-16': 'indeterminate-bar',
    'P5-3': 'stress',
    'P3-16': 'hydrostatic',
    'P5-6': 'thermo-system',
    'P9-13': 'compressible',
    'P11-21': 'bernoulli',
    'P14-10': 'bernoulli',
    'P1-16': 'thermo-system',
    'P3-28': 'mech-property',
    'P5-7': 'ideal-gas',
    'P6-17': 'ideal-gas',
    'P13-18': 'hydrostatic',
    'P14-23': 'hydrostatic',
    '2026-1-24': 'gas-process',
    '2026-2-21': 'ideal-gas',
    '2025-2-24': 'first-law',
    '2026-2-36': 'first-law',
    '2025-3-28': 'entropy',
    'P1-14': 'entropy',
    '2026-1-34': 'gas-process',
    'P3-11': 'gas-process',
    'P6-13': 'gas-cycle',
    'P11-12': 'gas-process',
    'P13-13': 'gas-process',
    'P13-14': 'gas-process',
    '2025-2-30': 'gas-process',
    'P2-14': 'steam',
    '2025-1-35': 'gas-cycle',
    'P12-10': 'thermo-system',
    'P10-11': 'thermo-system',
    'P11-8': 'first-law',
    '2025-2-29': 'entropy',
    'P1-29': 'mech-property',
    'P6-31': 'nonmetal',
    'P9-15': 'calorimetry',
    'P10-43': 'bearing',
    'P11-40': 'cutting',
    'P12-35': 'coupling',
    'P13-11': 'open-system',
    'P10-13': 'thermo-system',
    'P10-14': 'thermo-system',
    'P3-8': 'work-heat',
    'P2-13': 'work-heat',
    'P11-7': 'work-heat',
    'P14-18': 'work-heat',
    'P14-20': 'open-system',
    'P8-15': 'gas-process',
    '2026-1-23': 'work-heat',
    '2026-1-38': 'unit-convert',
    'P5-12': 'hydrostatic',
    'P5-16': 'buoyancy',
    'P12-15': 'dimension',
    'P13-22': 'bernoulli',
    'P3-26': 'mech-property',
    'P4-15': 'density',
    'P9-18': 'reynolds',
    'P10-19': 'reynolds',
    'P8-19': 'dimension',
    'P11-16': 'similarity',
    'P10-24': 'dimension',
    'P7-16': 'dimension',
    'P10-18': 'drag-lift',
    'P4-14': 'surface-tension',
    'P10-21': 'minor-loss',
    'P5-40': 'heat-transfer',
    'P6-39': 'heat-transfer',
    '2024-1-52': 'reynolds',
    'P1-25': 'minor-loss',
    'P9-23': 'reynolds',
    'P9-39': 'hydraulic-fluid',
    'P2-18': 'continuity',
    'P2-19': 'bernoulli',
    'P5-18': 'flow-kinematics',
    'P8-18': 'viscosity',
    'P13-23': 'potential-flow',
    'P7-12': 'minor-loss',
    'P4-19': 'buoyancy',
    'P7-14': 'flow-measure',
    'P6-22': 'bernoulli',
    'P12-57': 'bernoulli',
    'P1-22': 'flow-kinematics',
    'P4-21': 'minor-loss',
    '2026-1-62': 'mech-property',
    'P6-29': 'fe-c',
    'P3-33': 'safety-factor',
    'P4-24': 'alloy-steel',
    'P7-21': 'alloy-steel',
    'P13-29': 'alloy-steel',
    'P3-37': 'nontraditional',
    'P13-25': 'mech-property',
    '2026-2-75': 'nonferrous',
    '2025-1-78': 'nonferrous',
    '2025-2-69': 'alloy-steel',
    '2025-3-78': 'alloy-steel',
    '2026-1-68': 'alloy-steel',
    'P4-29': 'alloy-steel',
    'P14-30': 'mech-property',
    'P2-25': 'crystal',
    'P3-25': 'alloy-steel',
    'P5-20': 'mech-property',
    'P7-33': 'mech-property',
    'P10-32': 'mech-property',
    'P9-25': 'mech-property',
    'P12-19': 'mech-property',
    'P14-28': 'mech-property',
    'P14-29': 'mech-property',
    'P10-31': 'alloy-steel',
    '2025-1-75': 'hydraulic-fluid',
    '2025-3-67': 'hydraulic-fluid',
    '2026-1-80': 'alloy-steel',
    'P3-39': 'pipe-fitting',
    'P11-38': 'hyd-valve',
    'P12-54': 'hyd-valve',
    'P10-40': 'alloy-steel',
    'P13-28': 'mech-property',
    '2026-2-71': 'crystal',
    'P10-27': 'alloy-steel',
    'P12-28': 'fe-c',
    'P7-30': 'fe-c',
    'P12-59': 'tolerance',
    'P10-39': 'alloy-steel',
    '2025-3-92': 'circular-motion',
    'P10-45': 'friction-drive',
    '2025-1-81': 'damped-vib',
    '2025-1-92': 'forced-vib',
    '2025-1-96': 'forced-vib',
    '2025-1-91': 'energy-momentum',
    '2025-3-89': 'damped-vib',
    '2026-1-100': 'energy-momentum',
    '2025-2-88': 'machine-tool',
    '2026-1-87': 'machine-tool',
    '2026-2-81': 'measuring',
    'P1-36': 'machine-tool',
    'P12-45': 'machine-tool',
    'P9-30': 'belt-chain',
    'P8-40': 'force-vector',
    '2025-1-98': 'particle-dynamics',
    '2026-1-96': 'particle-dynamics',
    '2024-1-81': 'energy-momentum',
    '2024-1-93': 'energy-momentum',
    '2025-3-83': 'energy-momentum',
    'P8-30': 'screw',
    '2025-1-85': 'surface-hardening',
    '2025-2-10': 'moment',
    '2025-2-84': 'heat-treat',
    '2025-3-82': 'heat-treat',
    '2026-2-100': 'surface-hardening',
    '2025-3-47': 'fluid-machine',
    '2026-1-92': 'energy-momentum',
    'P11-25': 'collision',
    'P11-26': 'energy-momentum',
    'P9-37': 'unit-prefix',
    'P14-39': 'joint',
    '2026-1-55': 'laminar-pipe',
    '2026-1-46': 'continuity',  # 보스 검토: 질량 유량으로 탱크 밀도 변화율  # 보스 검토(2026.11.30): 하겐-푸아죄유 압력손실 × 유량
}


def load_concepts():
    s = open(os.path.join(ROOT, 'data', 'concepts.js'), encoding='utf-8').read()
    out = []
    for m in re.finditer(r"\{id:'([^']+)',name:'([^']+)',part:'([^']+)',subj:'([^']+)',kind:'([^']+)'", s):
        out.append(dict(id=m[1], name=m[2], part=m[3], subj=m[4], kind=m[5]))
    return out


def js_obj(path, name):
    s = open(path, encoding='utf-8').read()
    i = s.index('=', s.index(name)) + 1
    j = s.rindex(';') if s.rstrip().endswith(';') else len(s)
    return json.loads(s[i:j].strip().rstrip(';'))


def items():
    """(키, 출처, 과목번호|None, 제목, 문제 글, 해설 글, kind)"""
    d = json.load(open(os.path.join(REF, 'engineer-data.json'), encoding='utf-8'))
    for q in d['questions']:
        e = q['explanation']
        exp = ' '.join([e.get('find', ''), e.get('key', '')] + [t[0] for t in e.get('terms', [])])
        yield (f"{q['round']}-{q['number']}", '기사', q['subjectIndex'], q['title'], q['stem'] + ' ' + ' '.join(q['choices']), exp, e.get('kind'))
    text = js_obj(os.path.join(REF, 'question-text.js'), 'questionText')
    s = open(os.path.join(REF, 'claude-explanations.js'), encoding='utf-8').read()
    cl = json.loads(s[s.index('{'):s.rindex('}') + 1])
    data = open(os.path.join(REF, 'data.js'), encoding='utf-8').read()
    qs = json.loads(data[data.index('['):data.index('];') + 1])
    for q in qs:
        t = text.get(q['id'], {}); c = cl.get(q['id'], {})
        stem = t.get('stemText', '') + ' ' + t.get('bodyText', '') + ' ' + ' '.join(o.get('text', '') for o in t.get('options', []))
        exp = ' '.join([' '.join(c.get('read', {}).get('find', [])), c.get('read', {}).get('key', '')] + [x[1].split(':')[0] for x in c.get('symbols', []) if len(x) > 1])
        yield ('P' + q['id'], '공기업', None, q['title'] if not q['title'].startswith(('아래', '다음', '그림')) else '', stem, exp, c.get('kind'))


def classify(concepts):
    by = {c['id']: c for c in concepts}
    order = list(R.keys())
    miss = [k for k in by if k not in R]
    res = {}
    for key, src, s, title, stem, exp, kind in items():
        allow = SUBJ_ALLOW.get(s)
        sc = defaultdict(float)
        for cid in order:
            if cid not in by: continue
            if allow and by[cid]['subj'] not in allow: continue
            w = 0.5 if cid in GENERIC else 1
            for pat in R[cid]:
                if re.search(pat, title): sc[cid] += 3 * w
                if re.search(pat, stem): sc[cid] += 2 * w
                if re.search(pat, exp): sc[cid] += 1 * w
        if key in OVERRIDE:
            best, score = OVERRIDE[key], 99
        elif sc:
            best = max(sc, key=lambda k: (sc[k], -order.index(k)))
            score = sc[best]
        else:
            best, score = None, 0
        res[key] = dict(c=best, score=score, src=src, s=s, title=title or stem[:40], kind=kind,
                        alt=sorted(((v, k) for k, v in sc.items() if k != best), reverse=True)[:2])
    return res, miss


def main():
    concepts = load_concepts()
    res, miss = classify(concepts)
    if miss: print('키워드가 없는 개념:', ', '.join(miss))
    if '--show' in sys.argv:
        cid = sys.argv[sys.argv.index('--show') + 1]
        for k, v in res.items():
            if v['c'] == cid: print(k, v['score'], v['title'], v['alt'])
        return
    if '--weak' in sys.argv:
        for k, v in res.items():
            if v['score'] < 3 or (v['alt'] and v['alt'][0][0] >= v['score']): print(k, v['c'], v['score'], v['title'][:50], v['alt'])
        return
    qmap = {k: v['c'] for k, v in res.items() if v['c']}
    open(os.path.join(ROOT, 'data', 'qmap.js'), 'w', encoding='utf-8').write(
        '// 자동 생성: python3 tools/map_concepts.py — 문항 키 → 개념 id(data/concepts.js). 손으로 고칠 것은 tools/map_concepts.py의 OVERRIDE에.\n'
        '// 키: 기사 = 회차-번호, 공기업 610제 = P세트-번호.\nwindow.QMAP=' + json.dumps(qmap, ensure_ascii=False, separators=(',', ':')) + ';\n')
    # 문서
    cnt = defaultdict(lambda: {'기사': [], '공기업': []})
    for k, v in res.items():
        if v['c']: cnt[v['c']][v['src']].append(k)
    none = [k for k, v in res.items() if not v['c']]
    weak = [k for k, v in res.items() if v['c'] and v['score'] < 3]
    L = ['# 개념-문항표 (자동 생성)', '',
         '> `python3 tools/map_concepts.py`가 만든다. 손으로 고치지 않는다(분류를 바꾸려면 도구의 `R`·`OVERRIDE`).',
         '> 기사 600문항(2024-1 ~ 2026-2) + 공기업 610제를 개념 하나씩에 꿴 결과. 계단 5·6단 문항은 여기서 고른다.', '',
         f'- 분류됨 {len(qmap)} / {len(res)} · 분류 못 함 {len(none)} · 점수 낮음(확인 필요) {len(weak)}',
         '- ★ = 기사 6회 중 4문항 이상(회당 평균 0.7문항 이상) — 실전 비중이 높은 개념', '',
         '| 마디 | 개념 | 종류 | 기사 | 공기업 | 기사 문항 |', '|---|---|---|---:|---:|---|']
    for c in concepts:
        e, p = cnt[c['id']]['기사'], cnt[c['id']]['공기업']
        star = ' ★' if len(e) >= 4 else ''
        L.append(f"| {c['part']} | {c['name']} `{c['id']}`{star} | {c['kind']} | {len(e)} | {len(p)} | {' '.join(e[:8])}{' …' if len(e) > 8 else ''} |")
    by_part = defaultdict(lambda: [0, 0])
    for c in concepts:
        by_part[c['part']][0] += len(cnt[c['id']]['기사']); by_part[c['part']][1] += len(cnt[c['id']]['공기업'])
    L += ['', '## 마디별 합계', '', '| 마디 | 기사 | 공기업 |', '|---|---:|---:|']
    L += [f'| {k} | {v[0]} | {v[1]} |' for k, v in sorted(by_part.items(), key=lambda x: [int(t) for t in x[0].split('-')])]
    zero = [c for c in concepts if not cnt[c['id']]['기사'] and not cnt[c['id']]['공기업']]
    L += ['', '## 기출에 직접 나오지 않는 개념', '', '계단을 놓기 위한 개념(0부 등). 계단 5·6단 대신 다음 개념의 기출이 그 확인을 맡는다.', '',
          ', '.join(f"`{c['id']}`" for c in zero) or '없음']
    if none:
        L += ['', '## 분류 못 한 문항', ''] + [f"- {k} {res[k]['title'][:60]}" for k in none]
    open(os.path.join(ROOT, 'docs', '개념-문항표.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print(f'분류 {len(qmap)}/{len(res)} · 못 함 {len(none)} · 점수 낮음 {len(weak)}')


if __name__ == '__main__':
    main()
