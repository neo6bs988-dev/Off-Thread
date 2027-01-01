"""비슷한 안건을 묶은 표. 순열검정과 한 안건 빼기를 묶음 단위로 하는 데 쓴다. 넓힌 안건의 묶음은 wider/issues.tsv의 cluster 열."""
import csv, os
T = """vote: voter_id proof_citizenship mail_voting election_2020
politics: electoral_college gerrymander ranked_choice campaign_money filibuster court_expand third_term impeach doge epstein
immig: border_wall birthright sanctuary ice_abolish ice_masks h1b immigration national_guard
guns: assault_ban concealed_carry guns
college: free_college standard_tests college_worth legacy_admission student_debt
housing: rent_control build_housing
welfare: childcare welfare snap_work
econ: four_day right_to_work socialism estate_tax tip_tax unions remote_work paid_leave
trade: tariffs
medical: drug_prices obamacare insurer_denial healthcare
sexmoral: contraception abortion_pill abortion same_sex
covid: covid_mandate mask_mandate vaccines
drugs: decriminalize_hard psychedelics vape_ban drugs
crime: defund_police body_cameras private_prisons tough_crime dp_fair death_penalty police
trans: gender_care trans_military trans_bathroom trans_rights
race: reparations columbus crt_schools
religion: christian_nation religion
speech: campus_protest hate_speech
media: social_moderation public_broadcast
family: low_birthrate
school: charter homeschool homework dept_education school_choice books school_phones
world: nato ukraine_nato iran_strike venezuela greenland foreign_aid military_spend palestine_state genocide taiwan nukes draft gaza ukraine
tech: tiktok_ban ai_art ai_jobs ai_harm data_centers ai_rules snowden
betting: prediction_markets crypto gambling_ads lottery casino gambling
driverless: self_driving
spend: space_mars
energy: nuclear
food: lab_meat vegetarian"""
C = {k: l.split(":")[0] for l in T.split("\n") for k in l.split(": ")[1].split()}
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../wider/issues.tsv")
C.update({r["key"]: r["cluster"] for r in csv.DictReader(open(p), delimiter="\t", quoting=csv.QUOTE_NONE)})
