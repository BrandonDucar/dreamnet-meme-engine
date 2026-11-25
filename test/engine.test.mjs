import assert from 'node:assert/strict';
import test from 'node:test';
import { compareVariants, createDraft, deriveDraft, markPerformance, verifyDraft } from '../src/engine.mjs';

const make=()=>createDraft({format:'contrast',setup:'Same idea',twist:'A new angle'});
const variant=(r,top)=>deriveDraft(r,{kind:'VARIANT',top,bottom:r.bottom});
const measured=(draft,n=10)=>({draft,performance:markPerformance(draft,
  {status:'OBSERVED',shown:100,reactions:n,evidence:'a'.repeat(64)})});
const estimated=(draft,n=10)=>({draft,performance:markPerformance(draft,
  {status:'ESTIMATED',shown:100,reactions:n,evidence:null})});

test('local templates create deterministic, verifiable drafts',()=>{
  const a=make();
  assert.equal(a.id,make().id);
  assert.equal(a.parent,null);
  assert(verifyDraft(a));
  assert(Object.isFrozen(a));
  const b=createDraft({format:'beforeAfter',setup:'Idea',twist:'Remix'});
  assert.deepEqual([b.top,b.bottom],['Before: Idea','After: Remix']);
});

test('lineage binds exact parent and derivative content',()=>{
  const a=make(),b=variant(a,'Variant');
  assert.equal(a.id,b.parent);
  assert.notEqual(a.id,b.id);
  assert(!verifyDraft({...b,top:'changed'}));
  assert.throws(()=>variant({...a,id:'b'.repeat(64)},'child'),/INVALID_PARENT/);
  assert.throws(()=>variant(a,a.top),/UNCHANGED_DERIVATIVE/);
});

test('invalid, oversized, and hidden payload fields are refused',()=>{
  assert.throws(()=>createDraft({format:'contrast',setup:' ',twist:'x'}),/INVALID_BRIEF/);
  assert.throws(()=>createDraft({format:'contrast',setup:'a'.repeat(211),twist:'x'}),/INVALID_BRIEF/);
  assert.throws(()=>createDraft({format:'contrast',setup:'ok',twist:'\nextra'}),/INVALID_BRIEF/);
  assert.throws(()=>createDraft({format:'contrast',setup:'ok',twist:'ok',allowPublish:true}),/INVALID_BRIEF/);
});

test('unknown measurements stay null and observations require evidence',()=>{
  const a=make();
  const unknown=markPerformance(a,{status:'UNMEASURED',shown:null,reactions:null,evidence:null});
  assert.equal(unknown.reactions,null);
  assert.throws(()=>markPerformance(a,{status:'UNMEASURED',shown:0,reactions:0,evidence:null}),/UNMEASURED_REQUIRES_NULLS/);
  assert.throws(()=>markPerformance(a,{status:'OBSERVED',shown:20,reactions:0,evidence:null}),/INVALID_EVIDENCE_REFERENCE/);
  assert.throws(()=>markPerformance(a,{status:'ESTIMATED',shown:20,reactions:21,evidence:null}),/INVALID_COUNTS/);
  assert.throws(()=>markPerformance(a,{status:'ESTIMATED',shown:20,reactions:10,evidence:'a'.repeat(64)}),/INVALID_EVIDENCE_REFERENCE/);
});

test('A/B outcomes are descriptive, not a winner or independent verification',()=>{
  const a=make(),b=variant(a,'Left'),c=variant(a,'Right');
  const comparison=compareVariants(measured(b,12),measured(c,8));
  assert.deepEqual(comparison.variants.map(v=>v.descriptiveRate),[.12,.08]);
  assert.equal(comparison.causalWinner,null);
  assert.equal(comparison.independentlyVerified,false);
  assert.equal(compareVariants(estimated(b),estimated(c)).status,'ESTIMATED');
  assert.throws(()=>compareVariants(measured(b),estimated(c)),/MIXED_EVIDENCE_TYPES/);
  assert.throws(()=>compareVariants(measured(b),measured(b)),/DISTINCT_SIBLING_VARIANTS_REQUIRED/);
  assert.throws(()=>compareVariants({draft:b,performance:measured(c).performance},measured(c)),/UNBOUND_PERFORMANCE/);
});
