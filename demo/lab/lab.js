'use strict';
const $=id=>document.getElementById(id);
const pct=x=>+(100*x).toFixed(1)+'%';
const num=x=>x.toFixed(3);
const label=x=>x===1?'찬성':x===-1?'반대':x===0?'중립':'판단 유보';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const no=i=>String(i+1).padStart(2,'0');
let result;
window.addEventListener('hashchange',()=>location.reload());
$('reset').onclick=()=>location.reload();
function page(step,title,intro,body){
  document.querySelectorAll('nav span').forEach((el,i)=>{
    if(i===step) el.setAttribute('aria-current','step');
    else el.removeAttribute('aria-current');
  });
  $('error').textContent='';
  $('stage').innerHTML='<h1 tabindex="-1">'+title+'</h1><p>'+intro+'</p>'+body;
  document.querySelector('h1').focus({preventScroll:true});
  window.scrollTo(0,0);
}
async function request(url,options){
  const res=await fetch(url,options);
  if(!res.ok) throw Error();
  return res.json();
}
function slider(id,title){
  return `<label for="${id}"><span class="line">${title}<output for="${id}">50%</output></span>
    <input id="${id}" aria-label="${title}" type="range" min="0" max="100" value="50">
    <small class="line"><span>0%</span><span>100%</span></small></label>`;
}
async function start(){
  const cases=await request('/cases');
  const id=cases.find(c=>c.id===location.hash.slice(1))?.id ?? cases[0].id;
  const p=await request('/preview/'+encodeURIComponent(id));
  page(0,'세 댓글로 전체를 알 수 있을까요?',`합성 댓글 중 처음 세 개를 읽고, 전체 ${p.n}개에서 두 비율을 예상해 보세요.`,
    `<div class="grid"><article class="card dark"><small>토론 선택</small><select aria-label="토론 선택" id="scenario">${cases.map(c=>
      `<option value="${encodeURIComponent(c.id)}" ${id===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select>
    ${p.first.map((text,i)=>`<div class="row"><span class="num">${no(i)}</span>${esc(text)}</div>`).join('')}
    <small>＋ 나머지 ${p.n-p.first.length}개는 예측 후 공개</small></article>
    <form class="card"><h2>나의 첫인상</h2>
    ${slider('topic',esc(p.prompt)+' 언급 비율')}${slider('support','제안에 찬성하는 비율')}
    <small>두 조건은 겹칠 수 있어요. 합이 100%일 필요는 없어요.</small>
    <button class="cta">전체 댓글 공개하기　→</button></form></div>`);
  $('scenario').onchange=e=>location.replace('/#'+e.target.value);
  document.querySelectorAll('input').forEach(el=>el.oninput=()=>{
    el.previousElementSibling.querySelector('output').value=el.value+'%';
    el.setAttribute('aria-valuetext',el.value+'%');
  });
  document.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const button=e.currentTarget.querySelector('button');
    button.disabled=true;
    $('scenario').disabled=true;
    try{
      result=await request('/reveal',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id,topic:+$('topic').value,support:+$('support').value})});
      show();
    }catch{
      button.disabled=false;
      $('scenario').disabled=false;
      $('error').textContent='결과를 불러오지 못했어요. 로컬 서버를 확인한 후 다시 시도하세요.';
    }
  };
}
function chart(title,guess,first,total){
  const n=result.y.length, actual=total/n;
  return `<article class="card"><h2>${title}</h2><div class="note">예측 오차 <b>${+(100*Math.abs(guess-actual)).toFixed(1)}%p</b></div>
    ${[['내 예상',guess],['처음 3개 · '+first+'/3',first/3],['전체 · '+total+'/'+n,actual]].map(([name,value])=>
      `<div class="line">${name}<b>${pct(value)}</b></div><meter aria-label="${name}" min="0" max="1" value="${value}"></meter>`).join('')}</article>`;
}
function evidence(){
  return `<details><summary>전체 댓글과 분류 근거 보기</summary>
    <p>원문에서 ${esc(result.prompt)} 주제가 나오는지, 제안에 찬성하는지 각각 수작업으로 표시했습니다. 판단 유보도 전체에 포함합니다.</p>
    ${result.comments.map((c,i)=>`<p><b>${no(i)} · ${label(result.y[i])}${c.tag?' · '+esc(result.prompt):''}</b>　${esc(c.text)} ${esc(c.reason||'')}</p>`).join('')}</details>`;
}
function show(){
  const {topic,y,support}=result;
  const count=a=>a.filter(v=>v===1).length;
  page(1,`${esc(result.prompt)} · 처음 ${topic.first}개, 전체 ${topic.all}개`,
    '같은 댓글에서 무엇을 이야기했는지와 어떤 입장인지를 따로 셌습니다.',
    `<div class="grid">${chart('주제 · '+esc(result.prompt),topic.guess,topic.first,topic.all)}
    ${chart('입장 · 제안 찬성',support,count(y.slice(0,3)),count(y))}</div>
    ${result.semantic?`<details id="offline"><summary>AI가 놓친 긴급 연락 · 영어 합성 토론</summary>
      <p>별도 안건 · 학교 휴대폰 금지. 팀의 영어 모델을 미리 실행한 결과입니다. 주제는 학습 모델과 단어 군집으로 제안하고 입장은 직접 표현한 문구로 판별합니다.</p>
      <label for="reviewMode">비교할 분류</label>
      <select id="reviewMode"><option value="fixed">고정 주제만</option>
        <option value="hybrid">새 주제 후보 포함</option>
        <option value="reply">가상 검토 · g를 긴급 연락으로 추가</option>
        <option value="empty">가상 검토 · c에 해당 주제 없음 확인</option></select>
      <details id="fixed"><summary>한 건만 확인한다면? · 긴급 연락</summary>
        <p>위 비교와 별개로 a–g 7개를 유지합니다. 무관 표시 h와 잘린 i는 제외합니다. 기본 비교는 혼합 모델의 다섯 제안을 고정하고 c와 g만 바꿉니다.</p>
        <p>긴급 연락 언급률을 전체 7개와 비교합니다. 원래 a·b·c와 대안 a·d·g 중 어느 쪽이 더 가까울까요?</p>
        ${['c','g'].map(id=>`<label for="check-${id}">${id} · ${esc(result.semantic.rows.find(r=>r.id===id).text)}
          <select id="check-${id}"><option value="?">미확정</option><option value="0">가상 검토 · 언급 없음</option><option value="1">가상 검토 · 언급 있음</option></select></label>`).join('')}
        <div id="limits" role="status" aria-atomic="true"></div>
        <fieldset><legend>학생회가 이 결과를 믿어도 될까요?</legend>
          <label><input type="checkbox" id="aiSlip"> AI 제안 다섯 개 중 최대 하나가 틀릴 수 있음</label>
          <label><input type="checkbox" id="humanSlip"> 가상 검토 중 최대 하나가 틀릴 수 있음</label>
          <div id="stress" role="status" aria-atomic="true"></div>
        </fieldset>
        <button id="restoreBounds"  type="button">두 판단 원복</button>
      </details>
      <div id="selection" role="status" aria-atomic="true"></div>
      <details><summary>모델이 본 댓글과 근거 확인</summary><div id="audit"></div></details>
    </details>`:''}
    ${evidence()}
    <details id="panel"><summary>누구의 목소리에 가까울까요? · 합성 비교</summary>
      <p>학생회가 처음 세 댓글만 공유한다면? 같은 안건을 다룬 가상의 다른 게시판 두 곳을 비교해 보세요. 한 사람의 여러 댓글도 각각 세므로 주민 전체의 의견을 뜻하지 않습니다.</p>
      <label for="forum">외부 기준 선택　</label><select id="forum">
        <option value="0">합성 게시판 A</option><option value="1">합성 게시판 B</option>
      </select>
      <div id="contrast" role="status" aria-atomic="true"></div>
      <p>거리(TVD)는 0%일 때 네 범주의 비율이 같습니다. 두 게시판은 가정의 예시이며 실제 조사나 신뢰구간이 아닙니다. 아래 단계의 가상 수정은 이 비교에 반영되지 않습니다.</p>
    </details>
    <details id="slide"><summary>학생회 발표에 댓글 세 개만 싣는다면?</summary>
      <p>직접 붙인 합성 주제표로 비교합니다. 한 댓글이 여러 주제를 다룰 수 있어요. 이 선택은 다음 실험의 순서를 바꾸지 않습니다.</p>
      <label for="priority">세 자리를 고르는 기준</label>
      <select id="priority">
        <option value="original">처음 본 순서</option>
        <option value="greedy">기존 입장 균형 순서</option>
        <option value="topicOnly">주제 비율만 맞추기</option>
        <option value="stanceFirst">입장 우선 → 주제 비율</option>
        <option value="topicFirst">주제 비율 우선 → 입장</option>
        <option value="coverage">놓치는 주제 최소화</option>
      </select>
      <div id="seats" role="status" aria-atomic="true"></div>
      <p>입장 거리는 판단 유보를 포함한 TVD입니다. 주제 오차는 주제마다 세 댓글과 전체의 언급률 차이를 구한 뒤 절댓값을 평균합니다. 둘 다 작을수록 가깝습니다.</p>
    </details><button class="cta" id="next">순서를 바꾸고 결론 시험하기　→</button>`);
  if(result.semantic) reviewPanel(result.semantic);
  function slide(){
    const {original,stanceFirst,topicFirst}=result.slide;
    const row=result.slide[$('priority').value];
    const points=v=>+(100*v).toFixed(1)+'%p';
    const missing=row.topics.filter(t=>!t.count).map(t=>esc(t.name));
    const change=(a,b)=>a<b?'감소':a>b?'증가':'같음';
    $('seats').innerHTML=`<p><b>처음 세 댓글과 비교</b><br>
      입장 거리　${pct(original.stance)} → ${pct(row.stance)} · ${change(row.stance,original.stance)}<br>
      주제 오차　${points(original.topic)} → ${points(row.topic)} · ${change(row.topic,original.topic)}</p>
      <b>놓친 주제 · ${missing.join(' / ')||'없음'}</b>
      ${row.prefix.map(i=>`<p><b>${no(i)} · ${label(y[i])}</b>　${esc(result.comments[i].text)}</p>`).join('')}
      <p>주제별 언급 수 · 선택 / 전체<br>
      ${row.topics.map(t=>`${esc(t.name)}　${t.count}/3 · ${t.total}/${y.length}`).join('<br>')}</p>
      <p>${stanceFirst.topic===topicFirst.topic?'이 사례에서는 입장과 주제 비율을 동시에 최적으로 맞출 수 있습니다.':'입장과 주제 비율의 최적 조합이 다릅니다.'}
      누락을 줄이면 다른 오차가 커질 수도 있습니다.</p>`;
  }
  $('priority').onchange=slide;
  slide();
  function contrast(){
    const ref=result.references;
    const panel=ref.results[Number($('forum').value)];
    const winner=d=>d>0?'대안이 가까움':d<0?'원래가 가까움':'동률';
    const line=(name,a,b)=>`<p><b>${name}</b> · ${winner(a-b)}<br>원래 ${pct(a)} → 대안 ${pct(b)}</p>`;
    $('contrast').innerHTML=`<p>찬성 / 반대 / 중립 / 판단 유보 순 · 댓글 수</p>
      <p>전체 ${y.length}개　${ref.all.join(' / ')}<br>원래 3개　${ref.first.join(' / ')}
      <br>대안 3개　${ref.alternative.join(' / ')}<br>외부 ${panel.n}개　${panel.counts.join(' / ')}</p>
      전체와 외부의 거리 ${pct(panel.observedGap)}
      <div class="grid">${line('전체 기준',result.original,result.frozen)}
      ${line('외부 기준',panel.original,panel.alternative)}</div>
      <b>${ref.decision==='defer'?'외부 기준에서 일관된 우세가 없어 추천 보류':'두 외부 가정 모두 '+winner(panel.direction)}</b>`;
  }
  $('forum').onchange=contrast;
  contrast();
  $('next').onclick=experiment;
}
function experiment(){
  const {comments,y,order,changes,original,frozen,radius,single,review}=result;
  const direction=Math.sign(radius.gain);
  const example=changes.find(c=>Math.sign(c.left-c.right)===-direction && direction!==0);
  const same=order.slice(0,3).every(i=>i<3);
  const status=same?'첫 세 댓글 집합이 같아 고정 순서에서는 항상 동률입니다.'
    :direction<0?(example?'한 건으로 대안 우세 가능':'한 건으로 대안 우세를 찾지 못했습니다.')
    :`${direction===0?'동률에서 원래 우세':'원래 순서로 역전'} · ${radius.reverse.radius===null?'두 건 이내 미발견':'최소 '+radius.reverse.radius+'건'}`;
  const method=result.reverseOrder?'역순 비교용 대안입니다.':'대안은 전체 입장 비율을 따라갑니다.';
  const track=(name,a)=>`<b>${name}</b><div class="track">${a.map(i=>'<b>'+no(i)+'</b>').join('')}</div>`;
  page(2,'판단 하나로 결론이 바뀔까요?',
    '초록색은 먼저 보이는 세 댓글입니다. '+method+' 실험 중에는 두 순서가 고정됩니다.',
    `<div class="grid"><article class="card">${track('원래 순서',y.map((_,i)=>i))}${track('대안 순서',order)}
    <label>다시 읽을 댓글<select id="item">${comments.map((c,i)=>y[i]===null?'':`<option value="${i}">${no(i)} · ${label(y[i])}</option>`).join('')}</select></label>
    <p id="quote" class="note"></p>
    <label>가상 분류<select id="choice"></select></label>
    <button id="undo" disabled>가상 변경 취소</button><p id="short"></p>${example?'<button id="example">결론이 뒤집히는 예시 적용</button>':''}</article>
    <article class="card dark"><small>노출 차이 · TVD　 /　낮을수록 전체와 비슷함</small>
    <h2>원래 순서 vs 대안 순서</h2>
    <p>변경 전　${num(original)} → ${num(frozen)}</p>
    <div id="live" role="status" aria-atomic="true"></div>
    <p>첫 세 댓글과 전체 입장 분포의 차이를 0~1로 표시합니다. 0이면 두 분포가 같습니다.</p>
    <h2>기존 판단의 안정성</h2>
    <p>한 건 변경 시 최저 개선량　${num(single)}</p>
    <p>${status}</p>
    <p>검토 후보 ${no(review.index)}번 · 기대 절대 변화 ${num(review.impact)}</p><small>가정한 확률 80/10/10으로 계산한 참고 순위</small>
    </article></div>
    <p>찬성·반대·중립 사이만 변경합니다. 판단 유보는 고정하며 매번 원본에서 한 건만 바꿉니다. 실제 행동이나 모집단에 대한 결론은 내릴 수 없습니다.</p>
    <article class="card">
    <h2>여러 판단이 동시에 달라진다면?</h2>
    <p>합성 확률 실험입니다. 실제 AI 정확도나 여론을 뜻하지 않습니다. 위에서 바꾼 한 건은 제외하고 원본 분류에서 다시 시작합니다.</p>
    <label>각 원본 분류가 유지될 확률
    <select id="assumption"><option value="0">80% 유지 · 다른 두 입장 각각 10%</option>
    <option value="1">60% 유지 · 다른 두 입장 각각 20%</option></select></label>
    <label>어떤 판단이 함께 바뀔까요?
    <select id="linkage"><option value="independent">각 댓글이 독립적으로 변함</option>
    <option value="tagged">${esc(result.prompt)} 관련 ${result.topicCount}건이 함께 변함</option>
    <option value="all">판단 유보를 제외한 모든 댓글이 함께 변함</option></select></label>
    <div id="joint"  role="status" aria-atomic="true"></div>
    <p>함께 변하는 그룹은 같은 난수를 써서 원래 입장을 유지하거나 동시에 바꿉니다. 각 댓글의 유지 확률은 같습니다. 판단 유보는 그대로 두고 두 순서의 처음 세 댓글을 비교합니다.
    판단 오류가 함께 발생하거나 실제 오류율을 모르면 우열에 대한 판단을 보류하세요.</p>
    <details><summary>같은 확률인데 우열이 바뀌는 반례 보기</summary>
    <p>별도 합성 실험입니다. 세 댓글 A, B, C의 찬성 확률은 80%, 60%, 60%이고 나머지는 반대입니다.
    맨 앞에 A를 둔 순서와 B를 둔 순서에서 한 개만 읽습니다.</p>
    <p>모두 독립일 때 평균 개선량은 ${num(result.example.independent)}입니다.
    B와 C가 항상 같은 입장이면 ${num(result.example.paired)}입니다.
    각 댓글의 확률만으로는 어느 순서가 더 나은지 확정할 수 없습니다.</p></details></article>
    ${evidence()}<button id="back">← 예측 결과 다시 보기</button>`);
  function joint(){
    const stress=result.stress[+$('assumption').value];
    const s=stress[$('linkage').value];
    const verdict={tie:'세 조건의 평균 개선량이 모두 0입니다.',abstain:'조건마다 결론이 달라 판단을 보류합니다.',
      alternative:'세 조건 모두 평균적으로 대안 순서가 더 가깝습니다.',
      original:'세 조건 모두 평균적으로 원래 순서가 더 가깝습니다.'};
    $('joint').innerHTML=[['원래 순서 우세',s.originalWins],['동률',s.tie],['대안 순서 우세',s.alternativeWins]]
      .map(([name,p])=>`<div class="line">${name}<b>${pct(p)}</b></div>
      <meter aria-label="${name}" min="0" max="1" value="${Math.min(1,p)}"></meter>`).join('')+
      `<p>평균 TVD　원래 ${num(s.original)} · 대안 ${num(s.alternative)} · 평균 개선량 ${num(s.gain)}</p>
      <p class="note">${verdict[stress.verdict]}<br>세 조건의 평균 개선량 범위　${num(stress.low)} ~ ${num(stress.high)}</p>
      <small>선택한 유지 확률에서 비교한 세 조건에만 해당합니다. 가능한 모든 경우의 최악값은 아닙니다.</small>`;
  }
  $('linkage').onchange=joint;
  $('assumption').onchange=joint;
  joint();
  function update(){
    const i=+$('item').value;
    const c=changes.find(x=>x.i===i&&x.to===+$('choice').value);
    const a=c?c.left:original,b=c?c.right:frozen;
    $('undo').disabled=!c;
    const changed=y.slice();
    if(c) changed[i]=c.to;
    const indices=y.map((_,j)=>j);
    function cells(value){
      return [indices.slice(0,3),order.slice(0,3),indices].map(group=>{
        const count=labels=>group.filter(j=>labels[j]===value).length;
        const old=count(y),now=count(changed);
        return `<td>${old===now?old:'<strong>'+old+'→'+now+'</strong>'}</td>`;
      }).join('');
    }
    const flip=(a-b)*direction<0;
    $('short').textContent=c?(flip?'역전':a===b?'동률':direction?'우세 유지':'동률 해소')+' · 개선량 '+num(a-b):'';
    $('live').innerHTML=`<h2>${c?'변경 후':'현재'}　${num(a)} → ${num(b)}</h2>
      <b class="verdict">${flip?'역전 · ':''}${a>b?'대안 순서 우세':a===b?'두 순서 동률':'원래 순서 우세'}</b>
      <p>개선량 (원래 − 대안)　${num(a-b)}</p>
      <table><caption>${c?no(i)+'번 가정 · '+label(y[i])+' → '+label(c.to):'원본 분류'} · 댓글 수</caption>
      <thead><tr><th>입장</th><th>원래 3</th><th>대안 3</th><th>전체 ${y.length}</th></tr></thead>
      <tbody>${[1,-1,0,null].map(v=>`<tr><th scope="row">${label(v)}</th>${cells(v)}</tr>`).join('')}</tbody></table>`;
  }
  function select(){
    const i=+$('item').value;
    $('quote').textContent=comments[i].text;
    $('choice').innerHTML=[1,-1,0].map(v=>`<option value="${v}">${label(v)}${v===y[i]?' (원본)':''}</option>`).join('');
    $('choice').value=y[i];update();
  }
  $('undo').onclick=()=>{select();$('choice').focus();};
  $('item').onchange=select;
  $('choice').onchange=update;
  if(example) $('example').onclick=()=>{$('item').value=example.i;select();$('choice').value=example.to;update();$('live').scrollIntoView({block:'nearest'});};
  $('back').onclick=show;
  select();
}
start().catch(()=>{$('error').textContent='시작하지 못했어요. 로컬 서버를 확인하고 처음부터 다시 시도하세요.';});

function reviewPanel(data){
  const c=$('check-c'),g=$('check-g');
  const ai=$('aiSlip'),human=$('humanSlip');
  function refresh(){
    const r=data.limits[c.value+g.value];
    const verdict={defer:'우열 판단 보류',tie:'동률',original:'원래 순서 우세',alternative:'대안 우세'};
    const points=x=>+(100*x).toFixed(1)+'%p';
    const x=data.stress[c.value+g.value+Number(ai.checked)+Number(human.checked)];
    $('stress').textContent='선택한 오류 조건 · '+verdict[x.decision]+' · 전체 언급률 '+x.prevalence.map(pct).join(' ~ ')+
      ' · 오차 차이 '+x.gain.map(points).join(' ~ ')+(x.decision==='defer'?' · 가능한 해석에 따라 결과가 달라집니다. 우열을 단정하지 마세요.':' · 이 조건 안에서만 유지됩니다.');
    $('limits').innerHTML=`<p><b>기본 비교 · 오류 없음 · ${verdict[r.decision]}</b> · 미확정 ${r.unknown.length}개</p>
      <p>전체 언급률 ${r.prevalence.map(pct).join(' ~ ')}<br>
      원래 오차 − 대안 오차 ${r.gain.map(points).join(' ~ ')}<br>
      범위 폭 ${points(r.width)} · 시작 ${points(data.limits['??'].width)}</p>
      <p>${r.next===null?'두 건 검토 완료':`기본 비교에서 먼저 확인할 댓글 ${data.rows[r.next].id} · 검토 후 최대 폭 ${points(r.worst)} (동률이면 앞 댓글)`}</p>
      <p>양수면 대안이 더 가깝습니다. 미확정 값의 모든 조합을 계산한 범위로, 실제 확률이나 신뢰구간은 아닙니다.</p>`;
  }
  ai.onchange=human.onchange=c.onchange=g.onchange=refresh;
  $('restoreBounds').onclick=()=>{ai.checked=human.checked=false;c.value=g.value='?';refresh();};
  refresh();
  const name=t=>({'school_phones.learning':'학습','school_phones.emergency':'긴급 연락',
    'school_phones.autonomy':'자율성'}[t] || data.candidates.find(c=>c.label===t)?.title || t);
  $('audit').innerHTML='<p>고정 주제 옆 숫자는 유사도이며 정답 확률이 아닙니다. 영문 키워드는 자동 군집 후보입니다. 인용문은 작성자의 입장으로 세지 않습니다.</p>'+
    data.rows.map(r=>`<p><b>${esc(r.id)} · ${label(r.stance)}</b>　${esc(r.text)}<br>
    ${r.tags?r.tags.map(t=>esc(name(t))+' '+esc(r.fixed_similarity[t]??'')).join(' / '):'주제 미확정 · '+esc(r.scope)}</p>`).join('');
  function update(){
    const x=data[$('reviewMode').value];
    $('selection').innerHTML=`<p>비교 대상 ${x.ids.length}/${data.rows.length}개 · ${x.ids.map(esc).join(', ')}</p>`+
      (x.held?'세 자리를 채울 수 없어 추천 보류':`<p><b>입장 우선 선택 · ${x.chosen.map(esc).join(' / ')}</b></p>
       ${x.chosen.map(id=>'<p>'+esc(data.rows.find(r=>r.id===id).text)+'</p>').join('')}
       <p>대상 내 첫 세 개 → 선택한 세 개<br>입장 거리 ${pct(x.original)} → ${pct(x.stance)} · 주제 누락률 ${pct(x.missing)}</p>
       <p>${x.reverse===null?'판단 유보를 고정하고 입장 하나를 바꿔도 역전 사례를 찾지 못했습니다.':'현재 또는 한 번의 변경으로 원래 순서가 앞설 수 있습니다.'}</p>`)+
       '<p>미확정 주제는 비교에서 제외합니다. 검토에 따라 분모가 달라져 수치만으로 개선을 판단할 수 없습니다. 가상 검토는 각각 독립적입니다.</p>';
  }
  $('reviewMode').onchange=update;
  update();
}
