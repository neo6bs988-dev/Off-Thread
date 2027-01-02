"""Runs the whole selection on invented comments: python3 opinion-tools/scoring/example.py
The comments below are invented. The vote counts are the real totals from ../calibration/more-posts/counts_after.json."""
import json, os, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import comparison, prepared_samples as ps

AXES = [dict(id='stance', name='Stance', low='Against stricter gun control', high='For stricter gun control'),
        dict(id='aggression', name='Aggressiveness', low='Mild', high='Aggressive')]
SPEC = dict(issue='guns', topic='Should US gun control be stricter?', axes=AXES, correction=dict(axis='stance'))
B, H, N = ['커뮤니티_' + x for x in ('블루스카이', '해커뉴스_사회이슈', '노스트르')]        # Bluesky, Hacker News, Nostr
COMMENTS = [                                                                        # community, stance, aggressiveness, text
    (B, 1, -1, 'Background checks should cover every sale, including private ones.'),
    (B, 1, -.5, 'I own a rifle and I would still accept a waiting period.'),
    (B, 1, 1, 'How many more times do we have to watch this before Congress grows a spine?'),
    (B, 1, 0, 'Safe storage laws are the least we can ask of gun owners.'),
    (B, .5, -1, 'A licensing system like the one for cars sounds reasonable to me.'),
    (H, 1, -1, 'States with permit laws are worth copying at the federal level.'),
    (H, .5, -.5, 'I lean toward tighter rules, mostly for high-capacity magazines.'),
    (B, -1, 0, 'The laws we already have are not enforced, so new ones will not help.'),
    (H, -1, -1, 'Rural police can be an hour away. People there need a way to defend themselves.'),
    (H, -.5, -1, 'I doubt another federal law would change much.'),
    (N, -1, 1, 'Hands off. It is a right and you do not get to vote it away.'),
    (N, -1, .5, 'Criminals ignore the rules, so you only disarm everyone else.'),
    (H, 0, -1, 'I can see both sides and would like better data first.')]


THREAD = [                                                                          # an invented discussion in which everyone agrees
    (1, -1, 'A waiting period is a small price to pay.'),
    (1, 0, 'Every other rich country has figured this out.'),
    (.5, -.5, 'Red flag laws seem like a fair middle ground.'),
    (1, 1, 'Anyone voting against this should be ashamed.'),
    (1, -.5, 'My school has lockdown drills. That should not be normal.'),
    (1, .5, 'Thoughts and prayers again. Pass the bill.'),
    (.5, -1, 'I would start with background checks at gun shows.'),
    (1, 0, 'The loopholes have been known for decades.'),
    (1, -1, 'Licensing works for cars, so it can work here.'),
    (1, .5, 'The gun lobby has bought enough senators.')]


def samples():
    raw = dict(scored_by='invented', points=[dict(id='c%02d' % i, text=t, context=None, group='미상', source=dict(file=f), scores=dict(stance=s, aggression=a))
                                             for i, (f, s, a, t) in enumerate(COMMENTS, 1)])
    with open(os.path.join(HERE, '..', 'calibration', 'more-posts', 'counts_after.json'), encoding='utf-8') as f: votes = json.load(f)['guns']['cells']
    with tempfile.TemporaryDirectory() as d:
        with open(os.path.join(d, 'guns.json'), 'w', encoding='utf-8') as f: json.dump(ps.prepare(raw, SPEC, stats=votes), f)
        return ps.Samples(d)


def main(count=8): return samples().serve(SPEC['topic'], AXES, count, issue='guns')


def missing(**filters):
    thread = [dict(id='t%02d' % i, text=t, context=None, scores=dict(stance=s, aggression=a)) for i, (s, a, t) in enumerate(THREAD, 1)]
    return comparison.compare(samples(), 'absent', SPEC['topic'], AXES, thread, issue='guns', filters=filters)


if __name__ == '__main__':
    r = main(); c = r['correction']
    print(json.dumps(dict(estimate=c['estimate'], before=c['before'], after=c['after'], selection=r['selection']), indent=1))
    for p in r['points']: print('%s  stance %+.1f  aggressiveness %+.1f  %s' % (p['id'], p['scores']['stance'], p['scores']['aggression'], p['text']))
    for title, r in (('Absent from the invented thread', missing()), ('The same, mild comments only', missing(axes={'aggression': 'low'}))):
        print('\n%s: %s' % (title, [{k: x[k] for k in ('words', 'outside', 'count', 'of', 'expected', 'chance')} for x in r['regions']]))
        for p in r['points']: print('%s  stance %+.1f  aggressiveness %+.1f  %s' % (p['id'], p['scores']['stance'], p['scores']['aggression'], p['text']))
