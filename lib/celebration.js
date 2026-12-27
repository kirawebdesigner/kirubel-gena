import {createHash, timingSafeEqual, randomBytes, createCipheriv, createDecipheriv} from 'node:crypto'

export const opensAt=Date.parse('2027-01-07T00:00:00+03:00')
const prefix='gena-2027/'
const digest=x=>createHash('sha256').update(x).digest()
const validText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max
const fileId=/^[0-9a-f]{4}-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const goodColor=c=>Number.isInteger(c)&&c>=16&&c<6928
const fail=(status,error)=>({status,data:{error}})
const readKey=s=>{
 if(!/^[a-f0-9]{64}$/.test(s))throw Error('Unavailable')
 return Buffer.from(s,'hex')
}
function seal(data,key,path){
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',readKey(key),iv)
 cipher.setAAD(Buffer.from(path))
 const payload=Buffer.concat([cipher.update(JSON.stringify(data),'utf8'),cipher.final()])
 return Buffer.concat([iv,cipher.getAuthTag(),payload])
}
function unseal(buffer,key,path){
 const cipher=createDecipheriv('aes-256-gcm',readKey(key),buffer.subarray(0,12))
 cipher.setAAD(Buffer.from(path))
 cipher.setAuthTag(buffer.subarray(12,28))
 return JSON.parse(Buffer.concat([cipher.update(buffer.subarray(28)),cipher.final()]).toString())
}

const tipRoot='tips/'+prefix
async function ownerTips(store,env,items,gifts){
 const result={total:0,unverified:0}
 const byId=new Map(items.map((item,i)=>[item.id,gifts[i]]))
 let paths
 try{paths=new Set((await store.all(tipRoot)).map(b=>b.pathname))}
 catch{return {...result,unverified:1}}
 const sessions=[...paths].filter(p=>p.startsWith(tipRoot)&&p.endsWith('.session'))
 const deadline=Date.now()+9000
 async function check(path){
  if(paths.has(path+'.expired'))return
  const {id,amount,sessionId}=unseal(await store.read(path),env.GENA_SEAL_KEY,path)
  const gift=byId.get(id)
  if(!gift)return
  if(!paths.has(path+'.completed')){
   const res=await fetch('https://jami.bio/api/jamidev/checkout/'+encodeURIComponent(sessionId),{
    redirect:'error',cache:'no-store',signal:AbortSignal.timeout(3500)
   })
   if(!res.ok)throw Error('Checkout unavailable')
   const payment=await res.json()
   if(payment.sessionId!==sessionId)throw Error('Session mismatch')
   if(payment.status==='open')return
   if(payment.status!=='expired'&&(payment.status!=='completed'||payment.orderStatus!=='paid'||payment.amount!==amount*100||payment.currency!=='ETB'))throw Error('Unconfirmed')
   // Cache terminal status only. Concurrent owner views may create the same marker.
   try{await store.write(path+'.'+payment.status,Buffer.from('1'))}catch{}
   if(payment.status==='expired')return
  }
  gift.tipETB=(gift.tipETB||0)+amount
  result.total+=amount
 }
 sessions.sort((a,b)=>Number(paths.has(b+'.completed'))-Number(paths.has(a+'.completed')))
 for(let i=0;i<sessions.length;i+=8){
  if(Date.now()>deadline){result.unverified+=sessions.length-i;break}
  await Promise.all(sessions.slice(i,i+8).map(path=>check(path).catch(()=>{result.unverified++})))
 }
 return result
}

export async function run(data,store,env,now=Date.now()){
 if(!data||Array.isArray(data)||typeof data!=='object')return fail(400,'invalid')
 const {op,code,invite}=data
 if(!['owner','room','gift','tip'].includes(op))return fail(400,'invalid')
 const owner=op==='owner'
 if(!env.GENA_FAMILY||env.GENA_FAMILY.length<30)throw Error('Missing configuration')
 if(owner){
  if(!validText(code,100)||!timingSafeEqual(digest(code.trim()),readKey(env.GENA_OWNER_DIGEST)))return fail(403,'denied')
 }else if(!validText(invite,100)||!timingSafeEqual(digest(invite),digest(env.GENA_FAMILY)))return fail(403,'denied')
 const open=now>=opensAt
 const tipAmounts=env.JAMI_TOKEN?.trim()?[1000,2000,4000]:[]
 if(op==='tip'){
  const {id,amount}=data
  if(typeof id!=='string'||!fileId.test(id)||!tipAmounts.length||!Number.isSafeInteger(amount)||amount<tipAmounts[0]||!Number.isSafeInteger(amount*100))return fail(400,'invalid')
  if(!await store.read(prefix+id+'.bin'))return fail(404,'missing')
  const response=await fetch('https://jami.bio/api/jamidev/checkout',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
   headers:{Authorization:'Bearer '+env.JAMI_TOKEN.trim(),'Content-Type':'application/json'},
   body:JSON.stringify({amount:amount*100,description:'Optional Gena tip for Kirubel'})
  })
  if(!response.ok)return fail(502,'checkout')
  const {checkoutUrl,sessionId}=await response.json()
  const url=new URL(checkoutUrl)
  if(url.origin!=='https://jami.bio'||!url.pathname.startsWith('/jamidev/pay/cs_'))return fail(502,'checkout')
  if(typeof sessionId!=='string'||!sessionId)return fail(502,'checkout')
  const path=tipRoot+digest(sessionId).toString('hex')+'.session'
  await store.write(path,seal({id,sessionId,amount},env.GENA_SEAL_KEY,path))
  return {status:200,data:{checkoutUrl:url.href}}
 }
 let pending
 if(op==='gift'){
  if(open)return fail(409,'closed')
  const {id,name,message,color}=data
  if(!validText(name,40)||!validText(message,600)||!goodColor(color)||typeof id!=='string'||!fileId.test(id)||parseInt(id.slice(0,4),16)!==color)return fail(400,'invalid')
  const path=prefix+id+'.bin', item={sender:name.trim(),message:message.trim()}
  const blob=seal(item,env.GENA_SEAL_KEY,path)
  try{
   await store.write(path,blob)
  }catch(e){
   // Retries of a completed write must not generate a second gift.
   const found=await store.read(path)
   if(!found)throw e
   const old=unseal(found,env.GENA_SEAL_KEY,path)
   if(old.sender!==item.sender||old.message!==item.message)return fail(409,'conflict')
  }
  pending={path,id,color,created:now}
 }
 const previous=JSON.parse(env.GENA_ARCHIVE||'[]')
 const items=previous.map(({id,color,created},index)=>({id,color,created,index}))
 for(const b of await store.all(prefix)){
  const id=b.pathname.slice(prefix.length,-4),color=parseInt(id.slice(0,4),16)
  if(b.pathname.endsWith('.bin')&&fileId.test(id)&&goodColor(color))
   items.push({id,color,created:+new Date(b.uploadedAt),path:b.pathname})
 }
 if(pending&&!items.some(i=>i.id===pending.id))items.push(pending)
 items.sort((a,b)=>b.created-a.created||a.id.localeCompare(b.id))
 const gifts=items.map(({id,color})=>({id:digest(id).toString('hex').slice(0,24),color}))
 const tips=owner?await ownerTips(store,env,items,gifts):null
 if(owner&&open){
  for(let start=0;start<items.length;start+=6){
   await Promise.all(items.slice(start,start+6).map(async (item,i)=>{
    const g=gifts[start+i]
    try{
     const note=item.path?unseal(await store.read(item.path),env.GENA_SEAL_KEY,item.path):previous[item.index]
     g.sender=note.sender;g.message=note.message
    }catch{g.unavailable=true}
   }))
  }
 }
 return {status:200,data:{open,gifts,now,opensAt,...(pending&&tipAmounts.length?{tipAmounts}:{}),...(owner?{tips,invite:env.GENA_FAMILY}:{})}}
}
