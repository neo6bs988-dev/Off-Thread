'use strict';
// Synthetic mentions by zero-based source position, alongside the existing tag.
const additional={
  lunch:{'친구와 교류':[0,2],'눈·화면 휴식':[5,11],'개인 활동':[6,10]},
  park:{'수면·정숙':[1,4],'주차':[3],'공연 관람':[6,8]},
  books:{'주말 이용':[0],'운영 시간':[4]},
  bus:{'학생 부담':[1],'교통량·혼잡':[2,4],'배차':[5]}
};
module.exports=function reasons({id,rows,prompt}){
  return rows.map((row,i)=>[...(row[2]?[prompt]:[]),
    ...Object.keys(additional[id]).filter(t=>additional[id][t].includes(i))]);
};