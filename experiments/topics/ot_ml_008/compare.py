"""Reproducible topic retrieval evaluation on synthetic text only."""
import argparse
from collections import Counter
import json
from statistics import mean
from semantic import HERE, Topics, load_examples


def cases():
    refs, _ = load_examples()
    train = {p.casefold() for group in refs.values() for phrases in group.values() for p in phrases}
    seen = set()
    for index, line in enumerate((HERE / 'cases.txt').read_text(encoding='utf-8').splitlines(), 1):
        spec, text = line.split('|')
        key = text.strip().casefold()
        topic = spec.split('.')[0]
        labels = set() if spec == topic + '.-' else set(spec.split(','))
        if not key or key in seen or key in train or not labels.issubset(refs[topic]):
            raise ValueError('Invalid or repeated synthetic case ' + str(index))
        seen.add(key)
        yield index, topic, labels, text


def ratio(a, b):
    return a / b if b else None


def scores(tp, fp, fn):
    return dict(tp=tp, fp=fp, fn=fn, precision=ratio(tp, tp+fp), recall=ratio(tp, tp+fn),
                f1=ratio(2*tp, 2*tp+fp+fn))


def measure(model):
    labels = {label: Counter() for group in model.examples.values() for label in group}
    slices = {k: Counter(n=0, exact=0, emitted=0) for k in ('none', 'single', 'multi')}
    predictions = {}
    for index, topic, expected, text in cases():
        got = {item['label'] for item in model.predict(topic, text)}
        predictions[index] = sorted(got)
        if not got.issubset(model.examples[topic]):
            raise ValueError('Cross-topic prediction')
        for tag in expected | got:
            labels[tag]['tp' if tag in expected & got else 'fp' if tag in got else 'fn'] += 1
        row = slices['none' if not expected else 'single' if len(expected) == 1 else 'multi']
        row.update(n=1, exact=int(expected == got), emitted=int(bool(got)))
    per = {k: scores(v['tp'], v['fp'], v['fn']) for k, v in labels.items()}
    total = sum(labels.values(), Counter())
    summary = dict(threshold=model.threshold, slices=slices,
                   micro=scores(total['tp'], total['fp'], total['fn']),
                   macro_f1=mean(v['f1'] for v in per.values() if v['f1'] is not None))
    return dict(summary=summary, per_label=per, predictions=predictions)


def compare(models):
    results = {m.mode: measure(m) for m in models}
    base = results['lexical']['predictions']
    for name, report in results.items():
        if name == 'lexical':
            continue
        better, worse = [], []
        for i, _, target, _ in cases():
            old = set(base[i]) == target
            new = set(report['predictions'][i]) == target
            if new and not old:
                better.append(i)
            if old and not new:
                worse.append(i)
        report['summary'].update(gained=better, lost=worse)
    return results


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--full', action='store_true')
    cli.add_argument('--e5-dir')
    cli.add_argument('--e5-threshold', type=float)
    cli.add_argument('--threshold', type=float, help='learned encoder only')
    args = cli.parse_args()
    models = [Topics('lexical'), Topics('learned', args.threshold)]
    if args.e5_dir or args.e5_threshold is not None:
        models.append(Topics('e5', args.e5_threshold, args.e5_dir))
    results = compare(models)
    if not args.full:
        results = {k: result['summary'] for k, result in results.items()}
    print(json.dumps(results, indent=2, allow_nan=False))
