"""이미 배우는 데 쓰던 안건 22개의 값을 보정 폴더에서 모은다(그 폴더는 claude/representative-comments 브랜치에 있다).
실행: python3 make_learned.py <그 브랜치의 opinion-tools/calibration 경로>  →  learned.json. 트루스소셜(t) 칸은 넣지 않는다."""
import json, os, sys
H = sys.argv[1]; L = lambda f: json.load(open(os.path.join(H, f)))
P, Q, C = L("evidence/polls.json")["polls"], L("composition/party.json")["값"], L("more-posts/counts_after.json")
# 이름: (문장, 주제, 진보, 제한, 변화, 정부). 표시 규칙은 issues.json과 같다
T = dict(tariffs=("관세 올리기", "경제", -1, 1, 1, 1), drugs=("마리화나 합법화", "사법", 1, -1, 1, -1), ai_rules=("AI를 더 규제하기", "기술", 1, 1, 1, 1),
  healthcare=("정부가 모두의 의료보험을 보장하기", "의료", 1, 0, 1, 1), unions=("노조 지지", "경제", 1, 0, 0, 0), nuclear=("원자력 발전 늘리기", "기술", -1, 0, 1, 0),
  school_choice=("사립학교 바우처", "교육", -1, 0, 1, -1), guns=("총기법 강화", "총기", 1, 1, 1, 1), gaza=("이스라엘 군사 지원", "외교", -1, 0, 0, 1), death_penalty=("살인범 사형", "사법", -1, 1, 0, 1),
  ukraine=("우크라이나 군사 지원", "외교", 1, 0, 0, 1), gambling=("합법 스포츠 도박", "기술", 0, -1, 0, 0), abortion=("낙태 합법", "의료", 1, -1, 0, 0), immigration=("불법 체류자 모두 추방", "이민", -1, 1, 1, 1),
  vaccines=("자녀 백신 의무", "의료", 1, 1, 0, 1), books=("공립학교의 책 제한", "교육", -1, 1, 1, 1), religion=("교실에 십계명 걸기", "교육", -1, 0, 1, 1), school_phones=("학교에서 휴대폰 금지", "교육", 0, 1, 1, 1),
  police=("경찰 면책 특권 없애기", "사법", 1, 1, 1, 0), remote_work=("재택근무를 허용하게 하기", "경제", 1, 1, 1, 1), trans_rights=("트랜스젠더 선수를 태어난 성별 팀에", "사회", -1, 1, 1, 1), self_driving=("무인 택시 허용", "기술", 0, -1, 1, 0))
out = {}
for k, t in T.items():
    q = Q.get(k, {}); sh = lambda v: None if not v else round(100 * v[0] / sum(v), 1) if len(v) > 1 else v[0]
    out[k] = dict(zip(("statement", "topic", "progressive", "restrict", "change", "government"), t), share=P[k]["share"], R=sh(q.get("보수")), D=sh(q.get("진보")),
                  source=P[k]["source"], party_source=q.get("출처"), cells={c: C[k]["cells"][c] for c in "bhn"})
json.dump(out, open("learned.json", "w"), ensure_ascii=False, indent=1); print(len(out))
