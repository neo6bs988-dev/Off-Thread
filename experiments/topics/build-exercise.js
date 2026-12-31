const fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const texts=['수업에 집중하기 좋아요.','알림이 오면 집중이 깨져요.','공부에 집중할 수 있어요.','가족에게 연락해야 해요.','귀가 시간을 연락해야 해요.','쉬는 시간은 자유롭게 써요.'];
const sample={title:'학교 휴대전화 규칙 · 합성 예시',note:'수업 중 휴대전화 사용을 제한하자는 제안에 달린 가상 댓글입니다.',
 question:'집중에 관해 이야기한 댓글은 몇 퍼센트일까?',method:'직접 지정한 합성 예시의 주제 분류',
 topics:[{name:'수업에 집중할 수 있는 환경',ids:[1,2,3]},{name:'가족과 연락할 필요',ids:[4,5]},{name:'쉬는 시간의 자유',ids:[6]}],
 records:texts.map((text,i)=>({text,comment_id:String(i+1),parent_id:null,original_position:i+1}))};
function render(data){
 return read('exercise.template').replace('/*ENGINE*/',()=>read('exercise.js'))
   .replace('/*SAMPLE*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
}
module.exports={render};
if(require.main===module) process.stdout.write(render(sample));
