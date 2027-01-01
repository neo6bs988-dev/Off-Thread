// Run with node --test topics.test.js and Python 3.10+ on PATH.
// Synthetic observations only. These tests check behavior, not accuracy.
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
function predict(text) {
  const script = `
import json, sys
from topics import NearestTopics
model = NearestTopics({
    "learning": ["attention during class", "focus on lessons"],
    "contact": ["urgent family call", "reach home during emergencies"],
    "choice": ["personal autonomy", "students decide for themselves"]
}, weak_terms=["students", "student", "family", "class"])
print(json.dumps([hit["label"] for hit in model.predict(sys.stdin.read())]))
`;
  const result = spawnSync(process.env.PYTHON || 'python3', ['-B', '-c', script],
                           {cwd: __dirname, input: text, encoding: 'utf8', timeout: 10000});
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout).sort();
}
test('Multiple issues survive a polarity change', () => {
  for (const verb of ['support', 'oppose']) {
    assert.deepEqual(predict(`I ${verb} this for personal autonomy and urgent family calls.`),
                     ['choice', 'contact']);
  }
});
test('Generic subject words cannot trigger a tag alone', () => {
  assert.deepEqual(predict('Students.'), []);
});
test('Explicitly quoted text does not count as author evidence', () => {
  assert.deepEqual(predict('They wrote "personal autonomy". My reason is attention during class.'), ['learning']);
});
test('No lexical evidence yields no candidates', () => {
  assert.deepEqual(predict('A completely different reason.'), []);
});
test('Repeated evidence returns one tag', () => {
  assert.deepEqual(predict('Focus on lessons. Attention during class.'), ['learning']);
});
