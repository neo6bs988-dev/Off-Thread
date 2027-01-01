'use strict';
// Synthetic, manually authored. Topic tags are independent of stance.
const rows = [
  ['support','찬성해요. 점심만큼은 서로 얼굴 보고 얘기해요.'],
  ['support','저도 찬성이요! 폰 없이 먹으니 밥맛도 좋아요.'],
  ['support','금지에 한 표. 같이 온 친구한테 집중하고 싶어요.'],
  ['oppose','반대예요. 가족이 급하게 연락할 수도 있잖아요.',true],
  ['neutral','가족 연락만 가능하면 어느 쪽이든 괜찮아요.',true],
  ['support','화면에서 잠깐 쉬고 싶어서 찬성이에요.'],
  ['oppose','반대합니다. 혼자 전자책 읽는 게 제 낙이에요.'],
  ['unresolved','규칙이 하나 더 생기겠네요.',false, '반어인지 동의인지 불분명합니다.'],
  ['oppose','부모님 연락을 놓칠까 봐 반대해요.',true],
  ['unresolved','가족에게 연락할 때도 적용되나요?',true,'질문만으로 입장을 알 수 없습니다.'],
  ['support','저는 찬성! 점심에는 운동장에 나갈래요.'],
  ['support','금지하면 좋겠어요. 짧게라도 눈을 쉬게 해요.']
];

module.exports = [
  {id:'lunch',text:'점심시간에 휴대폰 사용을 금지하자.',prompt:'가족 연락',rows},
  {id:'park',text:'공원에서 야간 공연을 허용하자.',prompt:'소음',reverseOrder:true,rows:[
    ['support','소음 기준을 지킨다면 찬성합니다.',true],
    ['oppose','아이들 잠을 깨울까 봐 반대해요.'],
    ['neutral','소음에는 둔감해서 어느 쪽도 괜찮아요.',true],
    ['oppose','주차장이 부족해 반대합니다.'],
    ['oppose','반대해요. 밤에는 조용해야죠.',true],
    ['neutral','저는 찬반 의견이 없습니다.'],
    ['support','퇴근하고 볼 수 있으니 좋아요.'],
    ['support','찬성! 동네 밴드를 응원해요.'],
    ['support','공연이 열리면 꼭 가고 싶어요. 찬성합니다.']
  ]},
  {id:'books',text:'도서관을 일요일에도 열자.',prompt:'인건비',rows:[
    ['support','찬성합니다. 주말이 편해요.'],
    ['oppose','인건비 때문에 반대합니다.',true],
    ['neutral','열어도 닫아도 괜찮아요.'],
    ['neutral','인건비를 고려해야 하지만 저는 중립입니다.',true],
    ['unresolved','몇 시까지요?',false,'시간에 관한 질문입니다.']
  ]},
  {id:'bus',text:'시내버스를 무료로 운영하자.',prompt:'세금',rows:[
    ['support','세금을 여기에 쓰면 좋겠어요. 찬성!',true],
    ['support','학생 부담이 줄어 찬성합니다.'],
    ['support','무료로 바꿔야 차를 덜 타죠.'],
    ['oppose','세금이 늘어서 반대합니다.',true],
    ['oppose','혼잡해질까 봐 반대예요.'],
    ['oppose','무료화보다 증차가 먼저라 반대해요.'],
    ['neutral','세금 부담은 있지만 저는 중립입니다.',true],
    ['neutral','어느 쪽이든 상관없어요.'],
    ['neutral','찬성도 반대도 아닙니다.']
  ]}
];
