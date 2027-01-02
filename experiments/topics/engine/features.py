"""Offline experimental cues for English comments. No probability estimates."""
import html
from stance import direct
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'ot_ml_008'))
from semantic import Topics, LearnedEncoder
from suggest import COMMAND

EXTRA = {
    'kids_social': {
        'wellbeing': ['teen mental health and anxiety', 'online bullying and addiction', 'social comparison harms children'],
        'privacy': ['identity checks collect sensitive data', 'age verification and privacy', 'upload government identification'],
        'access': ['friends and peer support', 'youth speech and access', 'parental choice and free expression']},
    'min_wage': {
        'jobs': ['reduce employment and cut hours', 'layoffs and hiring fewer workers', 'job losses and automation'],
        'income': ['cost of living and rent', 'purchasing power and poverty', 'afford groceries and housing'],
        'prices': ['raise menu prices', 'small business profit margins', 'pass labor costs to customers']},
    'climate': {
        'impact': ['heat waves and rising seas', 'extreme weather and floods', 'wildfires drought and warming'],
        'energy': ['replace fossil fuels with clean energy', 'electricity grid and renewables', 'carbon emissions and solar power'],
        'cost': ['costs of transition and taxes', 'economic burden of mitigation', 'energy bills for households']},
}
# The proposition is explicit. Never infer a direction for another proposition.
TARGETS = {
    'school_phones': (r'(?:smart|cell|mobile|i)?phones?|handsets?', r'school\w*|class(?:rooms?)?|students?|teachers?', 'school phone ban'),
    'kids_social': (r'social media|social networks?|tiktok|instagram', r'kids?|teens?|minors?|children|age|youth', 'social media age limit'),
    'ai_rules': (r'ai|artificial intelligence|llms?|generative models?', r'regulat\w*|rules?|laws?|legislation|oversight|safety', 'ai regulation'),
    'guns': (r'guns?|firearms?|rifles?|weapons?', r'control|laws?|regulat\w*|checks?|amendment|rights?|restrict\w*', 'gun control'),
    'min_wage': (r'minimum wage|wage floor|wages?', r'minimum|floor|raise\w*|increase\w*|workers?', 'minimum wage increase'),
    'death_penalty': (r'death penalty|capital punishment|executions?|firing squad|death row', r'court\w*|penalty|sentence\w*|justice|punishment|kill\w*', 'death penalty'),
    'climate': (r'climate|warming|emissions?|co2|fossil fuels?', r'carbon|temperature\w*|energy|global|policy|change|tax', 'climate action'),
    'remote_work': (r'work(?:ing)? from home|wfh|remote|rto|return to office', r'work\w*|office|team\w*|employ\w*|commut\w*', 'remote work'),
}
AXES = ('stance', 'emotion', 'aggression', 'evidence')
LEVELS = (-1, -.5, 0, .5, 1)


def catalog(folder=None, threshold=None):
    model = Topics('e5', threshold, folder) if folder else Topics()
    for key, group in EXTRA.items():
        model.examples[key] = {key+'.'+k: phrases for k, phrases in group.items()}
        model.weak[key] = set()
    if not folder:
        # Preserve frozen 008 weights on all 22 original issues.
        extra = Topics()
        extra.examples = {k: model.examples[k] for k in EXTRA}
        extra.weak = {k: set() for k in EXTRA}
        extra.encoder = LearnedEncoder(extra.examples, extra.weak)
        return {k: extra if k in EXTRA else model for k in model.examples}
    return dict.fromkeys(model.examples, model)


def prepare(row, parent):
    raw = html.unescape(row['text']).strip()
    if row['text_cut'] or not raw or len(raw)>6000:
        return '', 'incomplete'
    if row.get('lang') not in (None, 'en', 'eng'):
        return '', 'language'
    if COMMAND.search(raw):
        return '', 'instruction'
    state = 'ok'
    if raw.startswith('>') and '\n' not in raw:
        q = raw[1:].lstrip()
        if not parent or '>' in q or parent['text_cut']:
            return '', 'quote'
        ref = ' '.join(html.unescape(parent['text']).split())
        # Only recover a complete, exact suffix of the parent. Otherwise abstain.
        for m in reversed(list(re.finditer(r'[.?!](?=\s|$)', q))):
            if m.end() >= 30 and ref.endswith(q[:m.end()]):
                raw = q[m.end():].strip()
                state = 'quote_recovered'
                break
        else:
            return '', 'quote'
    raw = re.sub(r'(?m)^[ \t]*>.*$|"[^"\n]*"|“[^”\n]*”', ' ', raw)
    raw = ' '.join(raw.split())
    return (raw, state) if re.search('[A-Za-z]', raw) else ('', 'empty')


def match(pattern, text):
    return bool(re.search(r'\b(?:'+pattern+r')\b', text, re.I))


def scope(key, text, on, parent):
    if not text or on is False:
        return 'excluded' if on is False else 'held'
    if on is True:
        return 'provided'
    if key not in TARGETS:
        return 'held'
    subject, context, _ = TARGETS[key]
    if match(subject, text):
        return 'direct' if match(context, text) else 'mention'
    if parent and match(subject, parent) and match(context, text):
        return 'reply'
    return 'held'


def score(key, text, stance_enabled):
    result = dict.fromkeys(AXES)
    if not text:
        return result
    s = text.lower().replace('’', "'")
    if stance_enabled and key in TARGETS:
        result['stance'] = direct(key,s,TARGETS[key][2])
    if re.search(r'!!+|\?{3,}|[😡😭🤬]|\b[A-Z]{3,}(?: [A-Z]{3,}){2,}\b',text) or match(
            r'hate|detest\w*|furious|horrified|outraged|terrified|fucking|fucked|bullshit|nightmare|disgusting',s):
        result['emotion'] = .5
    elif match(r'worried|afraid|concerned|frustrat\w*|disappointed|angry|love',s):
        result['emotion'] = 0
    elif match(r'i hope|i wish|unfortunately|sadly|glad|funny|lol',s):
        result['emotion'] = -.5
    if match(r"(?:you're|you are|they're|they are|she's|he's|those|these|you|what an?) (?:an? |so |just |complete |total |fucking ){0,3}(?:idiots?|morons?|stupid|dumb|ignorant|fools?|nuts|pathetic|insane)|shut up|fuck you",s):
        result['aggression'] = .5
    elif match(r'ridiculous argument|dumb argument|nonsense|you clearly|people like you',s):
        result['aggression'] = 0
    if re.search(r'https?://\S+',s) and len(s.split())>=8:
        result['evidence'] = .5
    elif match(r'in my experience|for example|according to|at my school|in our school',s):
        result['evidence'] = 0
    elif match(r'because|due to|as a result|therefore',s):
        result['evidence'] = -.5
    return result
