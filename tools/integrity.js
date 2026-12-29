'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const git = (...args) => execFileSync('git',args,{encoding:'utf8'});
const files = new Set(git('ls-files','-z').split('\0').filter(Boolean));
const read = file => fs.readFileSync(file,'utf8');
const required = file => assert(files.has(file), 'Missing tracked file: '+file);

for (const file of ['AGENTS.md','README.md','CONTRIBUTING.md','SECURITY.md',
  'docs/CONTRACT.md','docs/TESTING.md','.github/PULL_REQUEST_TEMPLATE.md',
  'demo/index.html','demo/app.js','demo/style.css','demo/engine.js','demo/engine.test.js',
  'tools/team-check.js','tools/team-check.test.js']) required(file);
for (const name of ['bug_report','feature_request','research'])
  required('.github/ISSUE_TEMPLATE/'+name+'.md');

let capture = files.has('tests/capture-context.test.js');
if (process.env.GITHUB_ACTIONS === 'true') {
  const previous = git('ls-tree','-r','--name-only','HEAD^').split('\n');
  for (const file of previous.filter(f=>f.endsWith('.test.js'))) required(file);
}
for (const site of ['instagram','reddit','youtube']) {
  const root = site+'-capture-demo/';
  const manifest = JSON.parse(read(root+'manifest.json'));
  assert.equal(manifest.manifest_version,3);
  const worker = manifest.background.service_worker;
  capture ||= read(root+worker).includes('captureForSender');
  for (const file of [worker,manifest.action.default_popup,...Object.values(manifest.icons),
    ...manifest.content_scripts.flatMap(x=>[...x.js,...(x.css||[])]),
    'tests/schema.test.js','tests/extractor-utils.test.js']) required(root+file);
}
if (capture) required('tests/capture-context.test.js');
else console.log('Capture guard absent on this branch. Run combined checks with PR #3 separately.');

let links = 0;
for (const file of files) {
  if (file.endsWith('.json')) JSON.parse(read(file));
  if (!file.endsWith('.md')) continue;
  const body = read(file).replaceAll('\r\n','\n');
  if (file.startsWith('.github/ISSUE_TEMPLATE/')) {
    const header = /^---\n([\s\S]*?)\n---$/m.exec(body);
    assert(header && header.index === 0,file);
    for (const key of ['name','about','title'])
      assert(new RegExp('^'+key+': +[^ ]','m').test(header[1]),file+' '+key);
  }
  let fence = false;
  for (const line of body.split('\n')) {
    if (/^\s*```/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    for (const [,url] of line.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/i.test(url)) continue;
      const [relative,anchor] = url.split('#');
      const dest = relative ? path.posix.join(path.posix.dirname(file),decodeURIComponent(relative)) : file;
      if (dest.endsWith('/')) {
        assert([...files].some(f=>f.startsWith(dest)),file+' '+url);
      } else required(dest);
      if (anchor && dest.endsWith('.md')) {
        const headings = [...read(dest).matchAll(/^#+ +(.+)$/gm)].map(m=>
          m[1].trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu,'').replaceAll(' ','-'));
        assert(headings.includes(decodeURIComponent(anchor)),file+' '+url);
      }
      links++;
    }
  }
  assert(!fence,'Unclosed code fence in '+file);
}
console.log(links+' internal links checked');
