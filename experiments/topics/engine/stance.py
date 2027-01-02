"""High-abstention stance proposals on eight explicit propositions."""
import re

# Verb pair is relative to the target (the death penalty itself, not abolition).
PATTERNS = {
    'school_phones': (r'(?:ban(?:ning)?|prohibit(?:ing)?) (?:smart|cell |cell)?phones (?:at|in|from) (?:schools?|class)',r'(?:allow(?:ing)?|permit(?:ting)?) (?:smart|cell |cell)?phones (?:at|in) (?:schools?|class)'),
    'kids_social': (r'(?:require|set) (?:a |an )?(?:minimum age|age limit) for social media',r'(?:remove|end) (?:the )?age limit for social media'),
    'ai_rules': (r'regulate (?:ai|artificial intelligence)',r'deregulate (?:ai|artificial intelligence)'),
    'guns': (r'tighten gun laws',r'loosen gun laws'),
    'min_wage': (r'(?:raise|increase) the minimum wage',r'(?:cut|lower) the minimum wage'),
    'death_penalty': (r'(?:keep|retain|restore) (?:the )?death penalty',r'(?:abolish|end|ban) (?:the )?death penalty'),
    'climate': (r'(?:cut|reduce) carbon emissions',r'abandon climate action'),
    'remote_work': (r'allow remote work',r'ban remote work'),
}

def direct(key,s,target):
    if '?' in s or re.search(r'\b(?:but|unless|except|if|however|only|sarcasm|used to|although|yet|neither|ironic|wish|said|says|quoted|joke|until)\b|/s\b',s):
        return None
    options = re.escape(target)
    if key=='school_phones':
        options = r'(?:school (?:cell )?phone bans?|banning (?:smart|cell )?phones (?:in|at) schools?|(?:a )?ban on phones in schools?)'
    nouns = r'(?:(?:the|a|this) )?'+options
    directions = set()
    def check(pattern):
        return re.search(r'(?:^|[.!;]\s+)'+pattern+r'(?=[.!;,]|$| because\b)',s)
    for value,verb in [(1,'support|favor|am in favor of|agree with'),(-1,'oppose|reject|am against|disagree with'),(0,'am neutral on')]:
        if check(r'i (?:'+verb+r') '+nouns):
            directions.add(value)
    for direction,verb in zip((1,-1),PATTERNS[key]):
        for sign,modal in [(1,r'should|must|need to'),(-1,r"shouldn't|should not|must not")]:
            if check(r'(?:we|schools|the government|employers|companies) (?:'+modal+r') (?:'+verb+r')'):
                directions.add(sign*direction)
    if key=='school_phones':
        for sign,modal in [(1,r'should|must|need to'),(-1,r"shouldn't|should not|must not")]:
            if check(r'(?:cell |smart)?phones (?:'+modal+r') be banned (?:in|at|from) (?:schools?|class(?:rooms?)?)'):
                directions.add(sign)
            if check(r'schools (?:'+modal+r') ban (?:cell |smart)?phones'):
                directions.add(sign)
    return directions.pop() if len(directions)==1 else None
