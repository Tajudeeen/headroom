import assert from "node:assert/strict";
import test from "node:test";
import worker, { valid } from "./worker.mjs";
const row={pays:'yes',rating:'4',again:'maybe',friction:'limit',stage:'changed'};
test("accept only the stated fields and opt-in measurements",()=>{
  assert(valid(row));
  assert(valid({...row,seconds:20,overLimit:1}));
  for(const extra of [{address:'private'},{seconds:0},{seconds:-1,overLimit:1},{rating:'0'},{stage:'bogus'}])
    assert(!valid({...row,...extra}));
});
test("no public reads or cross-origin writes",async()=>{
  const writes=[];
  const send=(method,origin='https://useheadroom.vercel.app')=>worker.fetch(new Request('https://example.org/v1/feedback',{
    method,headers:{origin,'Content-Type':'application/json','Content-Length':String(JSON.stringify(row).length)},
    body:method==='POST'?JSON.stringify(row):undefined
  }),{REPLIES:{put:(...args)=>writes.push(args)}});
  assert.equal((await send('GET')).status,405);
  assert.equal((await send('POST','https://example.org')).status,403);
  assert.equal((await send('POST')).status,201);
  assert.equal(writes.length,1);
  assert.deepEqual(JSON.parse(writes[0][1]),row);
  assert.equal(writes[0][2].expirationTtl,2592000);
});
