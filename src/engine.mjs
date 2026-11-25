import { createHash } from 'node:crypto';

const formats = {
  contrast: (setup, twist) => [setup, twist],
  beforeAfter: (setup, twist) => ['Before: ' + setup, 'After: ' + twist],
};
const sources = new Set(['UNMEASURED', 'ESTIMATED', 'OBSERVED']);
const kinds = new Set(['ORIGINAL', 'VARIANT', 'REMIX']);
const text = (value, max) => typeof value === 'string' && value.length <= max
  && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/u.test(value);
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const isDigest = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const count = v => Number.isSafeInteger(v) && v >= 0;
const exact = (value, keys) => value && Object.getPrototypeOf(value) === Object.prototype
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const need = (ok, reason) => { if (!ok) throw new TypeError(reason); };

const draftFields=['schema','kind','parent','format','top','bottom','id'];

function buildDraft({kind,parent,format,top,bottom}) {
  need(kinds.has(kind) && (kind==='ORIGINAL' ? parent===null : isDigest(parent)), 'INVALID_LINEAGE');
  need(Object.hasOwn(formats,format) && text(top,240) && text(bottom,240),'INVALID_CAPTION');
  const body={schema:'dreamnet.meme-draft.v1',kind,parent,format,top,bottom};
  return Object.freeze({...body,id:hash(body)});
}

export function verifyDraft(record) {
  if (!exact(record,draftFields) || record.schema!=='dreamnet.meme-draft.v1' || !isDigest(record.id)) return false;
  try { return buildDraft(record).id===record.id; }
  catch { return false; }
}

export function createDraft(input) {
  need(exact(input,['format','setup','twist']) && Object.hasOwn(formats,input.format)
    && text(input.setup,210) && text(input.twist,210),'INVALID_BRIEF');
  const [top,bottom]=formats[input.format](input.setup.trim(),input.twist.trim());
  return buildDraft({kind:'ORIGINAL',parent:null,format:input.format,top,bottom});
}

export function deriveDraft(parent, input) {
  need(verifyDraft(parent),'INVALID_PARENT');
  need(exact(input,['kind','top','bottom']) && ['VARIANT','REMIX'].includes(input.kind)
    && text(input.top,240) && text(input.bottom,240),'INVALID_DERIVATIVE');
  need(input.top.trim()!==parent.top || input.bottom.trim()!==parent.bottom,'UNCHANGED_DERIVATIVE');
  return buildDraft({kind:input.kind,parent:parent.id,format:parent.format,top:input.top.trim(),bottom:input.bottom.trim()});
}

export function markPerformance(draft, input) {
  need(verifyDraft(draft),'INVALID_DRAFT');
  need(exact(input,['status','shown','reactions','evidence']) && sources.has(input.status),'INVALID_PERFORMANCE');
  const { status,shown,reactions,evidence } = input;
  if (status==='UNMEASURED') {
    need(shown===null && reactions===null && evidence===null,'UNMEASURED_REQUIRES_NULLS');
  } else {
    need(count(shown) && shown>0 && count(reactions) && reactions<=shown,'INVALID_COUNTS');
    need(status==='OBSERVED'?isDigest(evidence):evidence===null,'INVALID_EVIDENCE_REFERENCE');
  }
  const body={schema:'dreamnet.meme-performance.v1',draft:draft.id,status,shown,reactions,evidence};
  return Object.freeze({...body,id:hash(body)});
}

export function compareVariants(a, b) {
  need(exact(a,['draft','performance']) && exact(b,['draft','performance'])
    && verifyDraft(a.draft) && verifyDraft(b.draft),'INVALID_COMPARISON');
  need(a.draft.id!==b.draft.id && a.draft.parent!==null && a.draft.parent===b.draft.parent,
    'DISTINCT_SIBLING_VARIANTS_REQUIRED');
  const valid=p=>{
    const r=p.performance;
    need(exact(r,['schema','draft','status','shown','reactions','evidence','id']),'INVALID_PERFORMANCE');
    const checked=markPerformance(p.draft,{status:r.status,shown:r.shown,reactions:r.reactions,evidence:r.evidence});
    need(r.draft===checked.draft && r.id===checked.id && r.schema===checked.schema,'UNBOUND_PERFORMANCE');
    return checked;
  };
  const left=valid(a),right=valid(b);
  need(left.status===right.status,'MIXED_EVIDENCE_TYPES');
  need(left.status!=='UNMEASURED','COMPARISON_UNMEASURED');
  return {
    schema:'dreamnet.meme-comparison.v1',status:left.status,commonParent:a.draft.parent,
    variants:[left,right].map(r=>({draft:r.draft,performance:r.id,shown:r.shown,reactions:r.reactions,
      descriptiveRate:r.reactions/r.shown})),
    causalWinner:null,independentlyVerified:false,
  };
}
