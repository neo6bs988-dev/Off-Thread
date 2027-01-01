'use strict';
const schema = require('../../youtube-capture-demo/src/shared/schema');
const {normalizeYouTube} = require('../normalize/observation');

module.exports = function fixture() {
  const session = schema.createSession({videoId:'001',reportedCommentCount:7});
  session.sessionId='synthetic';
  session.capturedAt='2026-01-01T00:00:00Z';
  session.comments=['lunch price','reply','lunch menu','lunch costs','bus fare','bus route','other']
    .map((text,i)=>({commentKey:'c'+i,text,observedOrder:i+1,isReply:i===1,likeCount:null}));
  const doc = normalizeYouTube(schema.formatExportPayload(session,
    {anonymizeAuthors:true,includeScreenshots:false}),'synthetic');
  const target = {id:'lunch',text:'Change the lunch schedule'};
  const labels = {version:'ot-labels-1',discussionId:doc.discussionId,revision:doc.revision,
    targetId:target.id,targetText:target.text,entries:doc.comments.map(({id},i)=>({
      id,stance:['support','oppose','support','support','oppose','neutral','unresolved'][i],
      uncertaintyReason:i===6?'insufficient context':null,spans:[]
    }))};
  return {doc,target,labels};
};
