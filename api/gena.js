import {get,list,put} from '@vercel/blob'
import {run} from '../lib/celebration.js'
import {letter} from '../lib/letter.js'

const store={
 async write(path,body){
  await put(path,body,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/octet-stream'})
 },
 async read(path){
  const file=await get(path,{access:'private',useCache:false})
  if(file?.statusCode!==200)return null
  return Buffer.from(await new Response(file.stream).arrayBuffer())
 },
 async all(prefix){
  const entries=[]
  let cursor
  do{
   const page=await list({prefix,cursor,limit:1000})
   entries.push(...page.blobs)
   cursor=page.hasMore?page.cursor:undefined
  }while(cursor)
  return entries
 }
}

export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST')return res.status(405).json({error:'method'})
 if(req.headers['content-type']?.split(';')[0]!=='application/json')return res.status(415).json({error:'format'})
 if(req.headers['sec-fetch-site']==='cross-site')return res.status(403).json({error:'denied'})
 if(Number(req.headers['content-length'])>8192)return res.status(413).json({error:'size'})
 try{
  const result=await run(req.body,store,process.env)
  if(result.status===200)result.data.letter=letter
  return res.status(result.status).json(result.data)
 }catch(e){
  console.error('Gift service unavailable',e?.name||'Error')
  return res.status(503).json({error:'unavailable'})
 }
}
