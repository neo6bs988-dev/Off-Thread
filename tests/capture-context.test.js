const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

for (const site of ['instagram','reddit','youtube']) {
  const file = path.join(__dirname,'..',site+'-capture-demo','src/background/service-worker.js');
  const code = fs.readFileSync(file,'utf8');
  const tab = {id:5,windowId:2,url:'https://www.'+site+'.com/'};
  for (const [name,states,expected,retry] of [
    ['same tab',[tab,tab],1],
    ['different tab',[{...tab,id:6}],0],
    ['pending navigation',[{...tab,pendingUrl:'about:blank'}],0],
    ['no active tab',[],0],
    ['discard after change',[tab,{...tab,url:'about:blank'}],1],
    ['recheck before retry',[tab,{...tab,id:6}],1,true],
    ['successful retry',[tab,tab,tab],2,true]
  ]) {
    test(site+' '+name, async () => {
      let listener, calls = 0, reads = 0;
      const chrome = {
        runtime:{onMessage:{addListener(fn){ listener = fn; }}},
        tabs:{
          async query(filter) {
            assert.equal(filter.windowId,tab.windowId);
            assert.equal(filter.active,true);
            return [states[reads++]];
          },
          async captureVisibleTab(windowId) {
            assert.equal(windowId,tab.windowId);
            calls++;
            if (retry && calls===1) throw Error('MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND');
            return 'synthetic-image';
          }
        }
      };
      vm.runInNewContext(code,{chrome,importScripts(){},setTimeout(fn){fn();}});
      const response = await new Promise(resolve=>listener({type:'CAPTURE_TAB'},{tab},resolve));
      assert.equal(calls,expected);
      const allowed = name==='same tab'||name==='successful retry';
      assert.equal(response.ok,allowed);
      assert.equal(response.dataUrl,allowed?'synthetic-image':undefined);
    });
  }
}
