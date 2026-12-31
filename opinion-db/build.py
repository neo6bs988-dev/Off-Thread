"""Build the student / non-student opinion database (SQLite, standard library only).

Student essays only, the version committed here:
    python build.py --persuade train.csv --no-full-text --out student-opinions.db
Full local version with 2004 blogs, never commit this one:
    python build.py --persuade train.csv --blogs blogs.zip --out local/opinions-full.db

See README.md for where to download the inputs. This script makes no network requests.
"""
import argparse, collections, csv, html, os, random, re, sqlite3, zipfile
from multiprocessing import Pool

SEED = 2026
STUDENT, OTHER = '학생', '비학생'

# Sexual, self-harm and slur vocabulary. Any text that matches is dropped.
SENSITIVE = re.compile(r"\b(sex\w*|porn\w*|penis|vagina\w*|dick|cock|puss(?:y|ies)|boobs?|tits?|breasts?|blow ?jobs?|orgasm\w*|masturbat\w*|horny|naked|nude\w*|erection|condoms?|rap(?:e|ed|ist)|molest\w*|suicid\w*|kill(?:ing)? myself|cut(?:ting)? myself|self[- ]harm|end my life|want to die|wanna die|sack|virgin\w*|slut\w*|whore\w*|nigg\w+|fag\w*|cunt\w*)\b", re.I)
# Phrases that suggest an opinion rather than a diary entry.
OPINION = re.compile(r"\b(i (?:\w+ )?(?:think|believe|feel|hate|love|agree|disagree|support|oppose|wish|prefer|don't think|dont think|can't stand)|should(?:n't|nt)?|ought to|in my opinion|imo|personally|unfair|ridiculous|stupid|pointless|waste of|better if|worse|against|in favou?r|the problem (?:is|with)|need to be|has to be|have the right|must be)\b", re.I)
CONTACT = [(re.compile(r'\S+@\S+\.\w+'), '[email]'),
           (re.compile(r'(?:https?://|www\.)\S+', re.I), ''),
           (re.compile(r'\burl ?link\b', re.I), ''),
           (re.compile(r'\+?\d[\d\-. ()]{7,}\d'), '[number]')]
STOPWORDS = set('the and to of a i that is it in was for my you on'.split())
# Prompts that ask for reading comprehension, not an opinion.
SKIP_PROMPTS = {'The Face on Mars', '"A Cowboy Who Rode the Waves"', 'Exploring Venus'}


def squash(text):
    return re.sub(r'\s+', ' ', text).strip()


def clean(text):
    text = html.unescape(text).replace('\ufffd', "'").replace('\xa0', ' ')
    for pattern, replacement in CONTACT:
        text = pattern.sub(replacement, text)
    return squash(text)


def chunks(text):
    """Split a post at sentence ends into pieces of about 100 words."""
    current, count = [], 0
    for sentence in re.split(r'(?<=[.!?])\s+', text):
        words = len(sentence.split())
        if words > 180:
            sentence, words = ' '.join(sentence.split()[:180]), 180
        if count and count + words > 110:
            yield ' '.join(current)
            current, count = [], 0
        current.append(sentence)
        count += words
    if current:
        yield ' '.join(current)


def parse_blog(item):
    """One blogger's file -> [(blogger, group, age, industry, year, marks, text)]."""
    name, raw = item
    blogger, _, age, industry = name.split('.')[:4]
    age = int(age)
    if industry == 'Student':
        group = STUDENT
    elif industry != 'indUnk' and age >= 23:
        group = OTHER
    else:
        return []
    try:
        raw = raw.decode('utf-8')
    except UnicodeDecodeError:
        raw = raw.decode('cp1252', 'replace')
    out, seen = [], set()
    for date, post in re.findall(r'<date>(.*?)</date>\s*<post>(.*?)</post>', raw, re.S):
        for piece in chunks(clean(post)):
            words = piece.lower().split()
            if not 25 <= len(words) <= 190:
                continue
            if sum(w in STOPWORDS for w in words) / len(words) < .12:  # not English
                continue
            marks = len(OPINION.findall(piece))
            if not marks or piece[:80] in seen:
                continue
            seen.add(piece[:80])
            year = re.search(r'(\d{4})', date)
            if not SENSITIVE.search(piece):
                out.append((blogger, group, age, industry, year and int(year[1]), marks, piece))
    return out


def blog_rows(path):
    with zipfile.ZipFile(path) as archive:
        names = sorted((n for n in archive.namelist() if n.endswith('.xml')), key=os.path.basename)
        files = ((os.path.basename(n), archive.read(n)) for n in names)
        with Pool() as pool:
            found = [row for rows in pool.imap(parse_blog, files, 50) for row in rows]
    # Replace blogger ids with shuffled numbers so a row does not point back to a blog.
    bloggers = sorted({row[0] for row in found})
    random.Random(SEED).shuffle(bloggers)
    number = {blogger: i for i, blogger in enumerate(bloggers, 1)}
    rows = []
    for blogger, group, age, industry, year, marks, text in found:
        student = group == STUDENT
        who = ('13~17세' if age < 18 else '23세 이상 학생') if student else industry
        rows.append((group, 'blog2004', number[blogger], None if student else age, who, year, None, text, None, marks))
    return rows, len(bloggers)


def essay_rows(path, first_number, full_text):
    csv.field_size_limit(10**8)
    essays = collections.defaultdict(lambda: {'Position': [], 'Claim': []})
    with open(path, newline='', encoding='utf-8') as file:
        for row in csv.DictReader(file):
            if row['prompt_name'] in SKIP_PROMPTS:
                continue
            essay = essays[row['essay_id_comp']]
            essay.setdefault('row', row)
            if row['discourse_type'] in ('Position', 'Claim'):
                essay[row['discourse_type']].append(squash(row['discourse_text']))
    rows = []
    for _, essay in sorted(essays.items()):
        if not essay['Position']:
            continue
        text = (' '.join(essay['Position']) + ' ' + ' / '.join(essay['Claim']))[:700]
        if SENSITIVE.search(text):
            continue
        row = essay['row']
        grade = row['grade_level']
        who = f'미국 {int(float(grade))}학년' if grade else '미국 중·고등학생'
        rows.append((STUDENT, 'persuade2', first_number + len(rows), None, who, None, row['prompt_name'],
                     text, squash(row['full_text']) if full_text else None, 3))
    return rows


SOURCES = {
    'persuade2': ('PERSUADE 2.0 (Crossley et al., 2024)', 'https://github.com/scrosseye/persuade_corpus_2.0', 'CC BY 4.0',
                  'Essays by US students in grades 6-12, training file. Changed: text joins the Position and Claim passages, cut at 700 characters.'),
    'blog2004': ('Blog Authorship Corpus (Schler et al., 2006)', 'https://u.cs.biu.ac.il/~koppel/BlogCorpus.htm', 'Non-commercial research use only',
                 'Public blogger.com posts, 2004. Local use only, do not redistribute. Changed: split, filtered and renumbered.'),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--persuade', required=True, help='PERSUADE 2.0 training CSV')
    parser.add_argument('--blogs', help='zip of Blog Authorship Corpus XML files')
    parser.add_argument('--no-full-text', action='store_true', help='leave full_text empty')
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    if os.path.exists(args.out):
        parser.error(args.out + ' already exists')

    rows, bloggers = blog_rows(args.blogs) if args.blogs else ([], 0)
    rows += essay_rows(args.persuade, bloggers + 1, not args.no_full_text)

    os.makedirs(os.path.dirname(args.out) or '.', exist_ok=True)
    db = sqlite3.connect(args.out)
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'schema.sql'), encoding='utf-8') as schema:
        db.executescript(schema.read())
    used = {row[1] for row in rows}
    db.executemany('insert into sources values(?,?,?,?,?)', [(k, *v) for k, v in SOURCES.items() if k in used])
    db.executemany('insert into posts(grp,source_id,author_no,age,who,year,assignment,text,full_text,opinion_marks) '
                   'values(?,?,?,?,?,?,?,?,?,?)', rows)
    db.execute("insert into posts_fts(posts_fts) values('rebuild')")
    db.commit()
    db.execute('vacuum')
    for line in db.execute('select source_id, grp, count(*) from posts group by 1,2'):
        print(*line)
    db.close()


if __name__ == '__main__':
    main()
