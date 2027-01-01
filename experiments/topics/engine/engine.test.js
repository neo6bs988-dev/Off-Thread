// The branch's standard Node checks can exercise the dependency-free path.
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
test('English review contract, holds, quoting, local model guardrails', () => {
  const run = spawnSync(process.env.PYTHON || 'python3', ['-B', '-c', [
    'import unittest, test_engine, importlib.util',
    'tests = unittest.TestLoader().loadTestsFromTestCase(test_engine.EngineTest)',
    'optional = {"test_discovery","test_optional_encoder_route","test_preservation"}',
    'full = importlib.util.find_spec("sklearn") is not None',
    'suite = unittest.TestSuite(t for t in tests if full or t._testMethodName not in optional)',
    'result = unittest.TextTestRunner().run(suite)',
    'assert result.testsRun >= 10 and result.wasSuccessful()'
  ].join('\n')], {cwd: __dirname, encoding: 'utf8', timeout: 90000});
  assert.equal(run.status, 0, run.stderr);
});
