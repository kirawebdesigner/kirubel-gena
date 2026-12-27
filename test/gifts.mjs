import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {run,opensAt} from '../lib/celebration.js'
const sample={id:randomUUID(),sender:'Sample',message:'መልካም ገና!',color:1,created:42}
const code=randomBytes(18).toString('hex')
const invite=randomBytes(24).toString('base64url')
const env={GENA_OWNER_DIGEST:createHash('sha256').update(code).digest('hex'),GENA_FAMILY:invite,GENA_ARCHIVE:JSON.stringify([sample]),GENA_SEAL_KEY:randomBytes(32).toString('hex')}
function setup(){
 const records=new Map()
 const store={
 async write(p,b){if(records.has(p))throw Error('Previously stored');records.set(p,b)},
 async all(){return Array.from(records.keys(),pathname=>({pathname,uploadedAt:101}))},
 async read(p){return records.get(p)}
 }
 const call=(body,when=opensAt-1)=>run(body,store,env,when)
 return {records,call}
}
const gift={op:'gift',name:'Guest',message:'A sealed message',invite,color:6927,id:'1b0f-'+randomUUID()}
test('access requires the correct credential',async()=>{
 const {call}=setup()
 for(const item of [{op:'room'},{op:'owner',invite},{op:'owner',code:'12345'},{op:'gift',code},{...gift,invite:'x'}]){
  const r=await call(item);assert.equal(r.status,403);assert(!r.data.gifts)
 }
})
test('legacy and new names and notes stay hidden until midnight, including from the owner',async()=>{
 const {call,records}=setup()
 const sent=await call(gift)
 assert.equal(sent.status,200);assert.equal(sent.data.gifts.length,2)
 assert.equal([...records.values()][0].includes(Buffer.from(gift.message)),false)
 for(const r of [sent,await call({op:'room',invite}),await call({op:'owner',code}),await call({op:'room',invite},opensAt)]){
   for(const g of r.data.gifts)assert.deepEqual(Object.keys(g),['id','color'])
 }
 const r=await call({op:'owner',code},opensAt)
 assert.equal(r.data.gifts[0].message,gift.message)
 assert.equal(r.data.gifts[1].message,sample.message)
 assert.equal(r.data.invite,invite)
 assert.equal((await call({...gift,id:'1b0f-'+randomUUID()},opensAt)).status,409)
})
test('safe retries, no accidental overwrites',async()=>{
 const {call,records}=setup();await call(gift);await call(gift);assert.equal(records.size,1)
 assert.equal((await call({...gift,name:'new name'})).status,409)
 assert.equal((await call({op:'owner',code},opensAt)).data.gifts[0].sender,gift.name)
})
test('invalid, empty or oversized submissions rejected',async()=>{
 const {call,records}=setup()
 for(const item of [{id:'invalid'},{color:0},{color:6928},{message:' '},{message:'a'.repeat(601)},{name:'x'.repeat(41)}])assert.equal((await call({...gift,...item})).status,400)
 assert.equal(records.size,0)
})
test('guests never receive the invitation in an API response',async()=>{
 const {call}=setup();const result=await call({op:'room',invite});assert.equal(result.data.invite,undefined)
})
