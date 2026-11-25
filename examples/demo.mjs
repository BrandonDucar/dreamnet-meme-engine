import { compareVariants, createDraft, deriveDraft, markPerformance } from '../src/engine.mjs';

const original=createDraft({format:'beforeAfter',setup:'One draft in a chat',twist:'One draft with its history intact'});
const left=deriveDraft(original,{kind:'VARIANT',top:original.top,bottom:'The remix keeps its trail'});
const right=deriveDraft(original,{kind:'REMIX',top:original.top,bottom:'Now the next builder knows what changed'});
const estimate=(draft, reactions)=>({draft,
  performance:markPerformance(draft,{status:'ESTIMATED',shown:100,reactions,evidence:null})});
console.log(JSON.stringify({scope:'DEMO_ESTIMATES_ONLY',original,drafts:[left,right],
  comparison:compareVariants(estimate(left,12),estimate(right,8))},null,2));
