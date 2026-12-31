const {test}=require('node:test');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

test('offline topic report input and evidence checks',()=>{
  execFileSync(process.platform==='win32'?'python':'python3',['-B','report_test.py'],{cwd:__dirname});
});
test('browser script parses after inserting synthetic data',()=>{
  const template=fs.readFileSync(path.join(__dirname,'report.template'),'utf8');
  assert.equal(template.split('PAYLOAD').length,2);
  const script=template.split('<script>')[1].split('</script>')[0];
  new (require('node:vm').Script)(script.replace('PAYLOAD','{}'));
});
