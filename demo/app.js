'use strict';
const $ = id => document.getElementById(id);
const target = {id:'lunch', text:'Ban smartphone use during lunch'};
const rows = [
  ['support','I support this.'],
  ['support','I support this.'],
  ['support','Yes. Let’s actually talk over lunch.'],
  ['oppose','I oppose the ban because my family may need to reach me.'],
  ['neutral','I have no preference either way.'],
  ['support','I vote for a phone-free lunch.'],
  ['oppose','No ban, please. I read on my phone.'],
  ['unresolved','Great, another rule…','Tone is ambiguous.'],
  ['oppose','I’m against it. Lunch is our own time.'],
  ['unresolved','Does this include the courtyard?','A question expresses no clear position.'],
  ['support','I would welcome the ban.'],
  ['support','Yes to a break from screens.']
];
const comments = rows.map(([stance,text,reason],i)=>({
  id:'c'+String(i+1).padStart(2,'0'), originalIndex:i, text, stance,
  targetId:target.id, evidence:reason ? [] : [text], uncertaintyReason:reason ?? null,
  confidence:null, classificationMethod:'manual'
}));
const lookup = new Map(comments.map(x=>[x.id,x]));
const percent = x => (100*x).toFixed(1)+'%';
let exercise, result, replay;
function element(tag,text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function show(items) {
  $('progress').textContent = items.length+' / '+exercise.preview.totalCount;
  $('comments').replaceChildren(...items.map(item=>{
    const li = document.createElement('li');
    li.append(element('div',item.id+(item.stance ? ' · '+item.stance.toUpperCase() : '')),element('span',item.text));
    if (item.uncertaintyReason) li.append(element('p',item.uncertaintyReason));
    return li;
  }));
}
function start() {
  exercise = Replay.session({schemaVersion:'0.1',discussionId:'lunch-01',target,comments});
  result = null;
  replay = false;
  $('prediction').reset();
  $('depth').value = 3;
  $('results').hidden = true;
  $('prediction').hidden = false;
  for (const key of ['score','bars','rates','metric']) $(key).replaceChildren();
  $('order').textContent = 'First impressions';
  $('target').textContent = 'Proposal · '+exercise.preview.target;
  show(exercise.preview.items);
}
function draw() {
  const k = $('depth').valueAsNumber;
  const a = result.originalTvd[k-1], b = result.greedyTvd[k-1];
  $('metric').textContent = 'Depth '+k+' · Original '+percent(a)+' / Replay '+percent(b)+
    (a === b ? ' · Tie' : a < b ? ' · Original closer' : ' · Replay closer');
  $('order').textContent = replay ? 'Replay' : 'Original order';
  $('toggle').textContent = replay ? 'Restore original order' : 'Replay order';
  show(replay ? result.greedyIds.slice(0,k).map(id=>lookup.get(id)) : comments.slice(0,k));
}
$('prediction').onsubmit = event => {
  event.preventDefault();
  const guess = $('guess').valueAsNumber;
  result = exercise.predict(guess);
  $('prediction').hidden = true;
  $('results').hidden = false;
  $('score').textContent = 'You predicted '+guess+'. Actual support: '+result.counts.support+' of '+result.totalCount+'. Error: '+result.error+'.';
  for (const [label,count] of Object.entries(result.counts)) {
    const bar = document.createElement('meter');
    bar.max = result.totalCount;
    bar.value = count;
    bar.setAttribute('aria-label', label);
    const line = element('div',label);
    line.append(bar,String(count));
    $('bars').append(line);
  }
  $('rates').textContent = percent(result.supportAll)+' overall · '+percent(result.supportResolved)+
    ' among '+result.classifiableCount+' resolved. If unresolved votes go either way: '+
    percent(result.supportBounds.lower)+' to '+percent(result.supportBounds.upper)+'.';
  draw();
  $('score').focus();
};
$('depth').oninput = draw;
$('toggle').onclick = () => { replay = !replay; draw(); };
$('reset').onclick = () => { start(); $('guess').focus(); };
start();
