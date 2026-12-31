'use strict';
const {spawnSync} = require('node:child_process');
const {existsSync} = require('node:fs');
const path = require('node:path');
const cwd = path.resolve(__dirname,'..');
const mode = process.argv[2] ?? '--full';
if (!['--quick','--full'].includes(mode) || process.argv.length>3) {
  console.error('Usage: node tools/verify.js [--quick|--full]');
  process.exit(2);
}
const start = performance.now();
const node = process.execPath;
const python = process.platform==='win32' ? 'python' : 'python3';
const steps = [
  ['git','rev-parse','HEAD'],
  [node,'tools/integrity.js'],
  [node,'--test','--test-reporter=tap',...(mode==='--quick' ?
    ['demo/engine.test.js','demo/robustness.test.js'] : [])],
];
if(mode==='--full') steps.push([python,'-B','benchmarks/ranking/benchmark.py'],
  [python,'-B','benchmarks/ranking/compare.py']);
const report = {mode,platform:process.platform,node:process.version,planned:steps.length,
  attempted:0,passed:0,failed:0,checks:[]};
for(const [cmd,...args] of steps) {
  const command = [cmd===node?'node':cmd,...args].join(' ');
  const begin = performance.now();
  const result = spawnSync(cmd,args,{cwd,encoding:'utf8',timeout:120000,shell:false});
  const output = result.stdout || '';
  const check = {command,ms:Math.round(performance.now()-begin)};
  report.checks.push(check);
  report.attempted++;
  let error = result.error?.message || (result.status!==0 && ('exit '+result.status));
  if(cmd==='git') report.revision=output.trim();
  if(args[0]==='tools/integrity.js') {
    for(const file of ['tests/capture-context.test.js','demo/robustness.test.js']) {
      if(!existsSync(path.join(cwd,file))) error='Missing '+file;
    }
  }
  if(args[0]==='--test') {
    const summary = Object.fromEntries([...output.matchAll(/^# (tests|pass|fail|skipped|cancelled|todo) (\d+)\s*$/gm)]
      .map(m=>[m[1],Number(m[2])]));
    check.tests=summary;
    if(!summary.tests || summary.tests!==summary.pass || summary.skipped!==0 ||
       summary.todo!==0 || summary.fail!==0 || summary.cancelled!==0)
      error ||= 'Incomplete Node test run';
  }
  if(error) {
    report.failed++;
    report.failure = {command,error,detail:(result.stderr || output).slice(-2000)};
    process.exitCode=1;
    break;
  }
  report.passed++;
}
report.skipped = steps.length-report.attempted;
report.status = report.failed?'FAIL':mode==='--quick'?'PARTIAL':'PASS';
report.durationMs = Math.round(performance.now()-start);
console.log(JSON.stringify(report,null,2));
