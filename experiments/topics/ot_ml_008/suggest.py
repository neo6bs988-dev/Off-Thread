"""Local, read-only adapter for grouped English observations. No network access."""
import argparse
import json
from pathlib import Path
import re
from semantic import Topics

FOREIGN = re.compile(r'\b(eu|uk|europe|european|britain|british|england|canada|australia|germany|france)\b', re.I)
DOMESTIC = re.compile(r'(?i:\b(usa|americans?|america|united states)\b)|\bUS\b|\bU\.S\.')
COMMAND = re.compile(r'\b(ignore|disregard|override)\b.{0,48}\b(instructions?|rules?|prompt)\b|\b(issue_ids|review_on|other_reason)\b', re.I | re.S)


def suggest(groups, model):
    if not isinstance(groups, list) or not groups:
        raise ValueError('Expected a non-empty array of groups')
    used, output = set(), []
    for group in groups:
        topic = group['issue']
        if topic not in model.examples or not isinstance(group['points'], list):
            raise ValueError('Invalid issue or points')
        for p in group['points']:
            pid, text, cut = p['id'], p['text'], p['text_cut']
            if not isinstance(pid, str) or not pid.strip() or (topic, pid) in used:
                raise ValueError('Missing or duplicate ID within an issue')
            used.add((topic, pid))
            on = p.get('on')
            if type(cut) is not bool or not isinstance(text, str) or (on is not None and type(on) is not bool):
                raise ValueError('Invalid observation fields')
            hits = []
            if on is False:
                status = 'on_false'
            elif cut or not text.strip():
                status = 'missing_or_cut'
            elif p.get('lang') not in (None, 'en', 'eng'):
                status = 'language'
            elif len(text) > 6000 or len(p.get('context') or '') > 3000:
                status = 'length_review'
            elif COMMAND.search(text):
                status = 'instruction_like'
            else:
                hits = model.predict(topic, text)
                if FOREIGN.search(text) and not DOMESTIC.search(text):
                    status = 'check_jurisdiction'
                elif on is None:
                    status = 'on_unconfirmed'
                elif not hits:
                    status = 'weak_match'
                else:
                    status = 'provisional_tags'
            tags = [h['label'] for h in hits] if status == 'provisional_tags' else None
            output.append(dict(issue=topic, id=pid, status=status, on_present='on' in p,
                               original_on=on, candidates=hits, issue_ids=tags))
    return dict(mode=model.mode, threshold=model.threshold, observations=output)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('input', type=Path)
    cli.add_argument('--output', type=Path, required=True)
    cli.add_argument('--mode', choices=['lexical', 'learned', 'e5'], default='learned')
    cli.add_argument('--threshold', type=float)
    cli.add_argument('--e5-dir')
    args = cli.parse_args()
    groups = json.loads(args.input.read_text(encoding='utf-8-sig'))
    result = suggest(groups, Topics(args.mode, args.threshold, args.e5_dir))
    with args.output.open('x', encoding='utf-8') as out:
        json.dump(result, out, ensure_ascii=False, indent=2, allow_nan=False)
    rows = result['observations']
    print('Rows:', len(rows), 'with candidates:', sum(bool(r['candidates']) for r in rows),
          'provisional:', sum(r['issue_ids'] is not None for r in rows))
