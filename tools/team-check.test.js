const test = require('node:test');
const assert = require('node:assert/strict');
const check = require('./team-check');
const a = {id:'OT-101',owner:'C',reviewer:'A',outcome:'normalize',paths:['core/input']};
const b = {id:'OT-203',owner:'B',reviewer:'D',outcome:'rank',paths:['core/rank']};
test('independent responsibilities',()=>check([a,b],a.id,['core/input/a.js']));
for(const change of [{id:a.id},{outcome:' Normalize '},{reviewer:'b'},
  {paths:['core']},{paths:['Core/input/a']},{paths:['../demo']},{paths:[]}])
  test(JSON.stringify(change),()=>assert.throws(()=>check([a,{...b,...change}],a.id)));
test('similar prefix is outside task',()=>assert.throws(()=>check([a],a.id,['core/input2/x'])));
test('unknown assignment',()=>assert.throws(()=>check([a],b.id)));

const {execFileSync, spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

test('reject malformed claims and aliases', () => {
  for (const tasks of [null, {}, [], [null], [{...a,paths:[null]}],
    [{...a,paths:['core.']}], [{...a,paths:['.git/config']}],
    [{...a,id:[a.id]}], [{...a,reviewer:' '}],
    [{...a,outcome:'two words'},{...b,outcome:'TWO   WORDS'}]])
    assert.throws(()=>check(tasks,a.id));
});

test('CLI checks both sides of moves and refuses unrelated bases', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'ot-check-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const cwd = path.join(root,'repo');
  fs.mkdirSync(cwd);
  const git = (...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  git('init','-q');
  git('config','user.email','test@example.invalid');
  git('config','user.name','Test');
  git('config','commit.gpgsign','false');
  const registry = path.join(root,'tasks.json');
  fs.writeFileSync(registry,JSON.stringify([a]));
  const put = file=>fs.writeFileSync(path.join(cwd,file),'test');
  fs.mkdirSync(path.join(cwd,'core/input'),{recursive:true});
  put('outside');
  git('add','.');
  git('commit','-qm','initial');
  const base = git('rev-parse','HEAD');
  const run = (ref=base)=>spawnSync(process.execPath,
    [path.join(__dirname,'team-check.js'),registry,a.id,ref],{cwd,encoding:'utf8'});
  assert.match(run().stderr,/No changes/);
  put('core/input/file');
  assert.equal(run().status,0);
  put('outside2');
  assert.match(run().stderr,/Outside assignment/);
  git('add','outside2');
  assert.match(run().stderr,/Outside assignment/);
  git('commit','-qm','outside');
  git('mv','outside','core/input/moved');
  assert.match(run(git('rev-parse','HEAD')).stderr,/Outside assignment/);
  const unrelated = git('commit-tree','HEAD^{tree}','-m','separate root');
  assert.notEqual(run(unrelated).status,0);
  assert.notEqual(run('0'.repeat(40)).status,0);
});
