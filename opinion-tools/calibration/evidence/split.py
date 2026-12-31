"""여론조사 값을 찾기 전에, 치우침을 배울 안건과 나중 시험에 쓸 안건을 무작위로 나눈다. 실행: python3 split.py"""
import random

USED = 'tariffs drugs ai_rules healthcare unions nuclear school_choice guns gaza death_penalty ukraine gambling'.split()   # 이미 값을 씀
SEEN = 'voting school_phones'.split()                                                   # 찾다가 값을 이미 봄
REST = ('abortion immigration climate trans_rights same_sex_marriage min_wage wealth_tax ubi housing student_debt dei kids_social '
        'ai_school surveillance police vaccines self_driving cars_transit books free_speech religion assisted_dying meat remote_work').split()

r = random.Random(20270101)
order = sorted(REST); r.shuffle(order)
test, learn = sorted(order[:10]), sorted(order[10:])

if __name__ == '__main__':
    print('시험용(값을 찾지 않음):', test)
    print('배우는 용:', sorted(USED + SEEN + learn), len(USED + SEEN + learn))
