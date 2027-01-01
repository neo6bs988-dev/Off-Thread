"""배우는 안건의 여론조사 값. 시험용 안건(split.py)은 넣지 않는다. 실행: python3 polls.py -> polls.json"""
import json, os
from split import test
P = 'https://www.pewresearch.org/'
# 안건: (물은 것, 찬성 %, 반대 %, s, 조사 시기, 응답자 수, 출처). 반대 비율을 확인하지 못한 것은 None
NEW = {
 'abortion': ('모두 또는 대부분의 경우 합법', 60, 38, 1, '2026-01', 8512, P + 'politics/2026/03/12/majority-of-americans-continue-to-say-abortion-should-be-legal-in-all-or-most-cases/'),
 'immigration': ('불법 체류 이민자를 모두 추방', 39, 58, -1, '2026-06', 1001, 'https://news.gallup.com/poll/712289/americans-support-immigration-down-strong.aspx'),
 'vaccines': ('정부가 부모에게 자녀 백신을 요구', 56, 40, 1, '2026-10', 1200, 'https://news.gallup.com/poll/717203/perceived-importance-childhood-vaccines-edges.aspx'),
 'books': ('공립학교의 책 제한', 34, 65, -1, '2024-03', 4567, 'https://knightfoundation.org/wp-content/uploads/2024/08/Americans-Views-on-Book-Restrictions-in-U.S.-Public-Schools-2024.pdf'),
 'religion': ('교실에 십계명 걸기', 50, 48, -1, '2026-04', None, P + 'short-reads/2026/06/22/many-americans-favor-prayer-in-public-schools-but-few-think-it-should-be-mandatory/'),
 'school_phones': ('학교에서 하루 종일 휴대폰 금지', 48, 43, 0, '2026-05', 9750, P + 'short-reads/2026/07/29/more-americans-now-support-than-oppose-all-day-school-cellphone-bans/'),
 'police': ('경찰의 면책 특권 없애기', 54, 31, 1, '2025-10', None, 'https://blog.fiftyplusone.news/p/how-popular-are-marquee-dsa-policies'),
 'remote_work': ('원격으로 할 수 있는 일은 재택근무를 허용하게 하기', 72, 13, 1, '2026-10', 4659, 'https://yougov.com/en-us/daily-results/20261029-2d337-3'),
 'trans_rights': ('트랜스젠더 선수를 태어난 성별 팀에서 뛰게 하기', 66, 15, -1, '2025-02', 2565, P + 'wp-content/uploads/sites/20/2025/02/SR_24.02.26_transgender-policies_topline.pdf'),
 'self_driving': ('우리 도시의 무인 택시 허용', 32, 54, 0, '2024-12', 1110, 'https://yougov.com/en-us/articles/51199-americans-warm-to-driverless-cars-though-skepticism-remains'),
 'same_sex_marriage': ('동성 결혼을 법으로 인정', 65, None, 1, '2026-05', 1001, 'https://news.gallup.com/poll/710810/support-lgbtq-issues-remains-down-peak'),
 'voting': ('투표할 때 사진 신분증 요구', 83, None, -1, '2025-08', 3554, P + 'politics/2025/08/22/majority-of-americans-continue-to-back-expanded-early-voting-voting-by-mail-voter-id/'),
 'meat': ('공장식 축산 금지', 45, None, 1, '2026-02', None, 'https://www.socialchangelab.org/research/factory-farming-attitudes.html'),
}
NOT_FOUND = ['housing', 'student_debt', 'free_speech']     # 찬반을 물은 믿을 만한 전국 조사를 찾지 못함

if __name__ == '__main__':
    assert not set(NEW) & set(test) and not set(NOT_FOUND) & set(test)
    old = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'random-12-issues', 'result.json')))
    out = {k: dict(share=round(v['poll'], 1), source='random-12-issues') for k, v in old.items()}
    for k, (q, a, b, s, when, n, url) in NEW.items():
        out[k] = dict(question=q, support=a, oppose=b, share=None if b is None else round(100 * a / (a + b), 1), direction=s, when=when, n=n, source=url)
    json.dump(dict(polls=out, not_found=NOT_FOUND, held_out=test), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'polls.json'), 'w'), ensure_ascii=False, indent=1)
    for k, v in out.items(): print(k, v['share'])
    print('쓸 수 있는 안건', sum(v['share'] is not None for v in out.values()))
