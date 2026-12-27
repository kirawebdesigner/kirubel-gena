import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {run,opensAt} from '../lib/celebration.js'
import {letter} from '../lib/letter.js'

const code=randomBytes(18).toString('hex')
const invite=randomBytes(24).toString('base64url')
const env={GENA_FAMILY:invite,GENA_OWNER_DIGEST:createHash('sha256').update(code).digest('hex'),GENA_SEAL_KEY:randomBytes(32).toString('hex'),GENA_ARCHIVE:JSON.stringify([{id:'demo',color:1227,sender:'Guest',message:'መልካም ገና!',created:opensAt-50000}])}
const records=new Map()
const store={
 async write(pathname,body){
   if(records.has(pathname))throw Error('Already sealed')
   records.set(pathname,{body,uploadedAt:new Date()})
 },
 async read(path){return records.get(path)?.body},
 async all(){return [...records].map(([pathname,v])=>({pathname,uploadedAt:v.uploadedAt}))}
}
const open=process.argv.includes('--open')
const port=Number(process.env.PORT||4175)
createServer(async(req,res)=>{
 try{
  const path=req.url.split('?')[0]
  if(req.method==='POST'&&path==='/api/gena'){
   let raw='';req.setEncoding('utf8')
   for await (const chunk of req){raw+=chunk;if(raw.length>8192)throw Error('Too large')}
   const r=await run(JSON.parse(raw),store,env,open?opensAt:opensAt-86400000)
   if(r.status===200)r.data.letter=letter
   res.writeHead(r.status,{'Content-Type':'application/json','Cache-Control':'no-store'})
   return res.end(JSON.stringify(r.data))
  }
  const file=path==='/'?'index.html':path.slice(1)
  if(!/^[A-Za-z0-9-]+(\.[a-z0-9]+)?$/.test(file))throw Error()
  const body=await readFile(new URL('../public/'+file,import.meta.url))
  res.writeHead(200,{'Content-Type':{js:'text/javascript',html:'text/html;charset=utf-8',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml'}[file.split('.').pop()]||'text/plain'})
  res.end(body)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Demo only','http://127.0.0.1:'+port+'/#invite='+invite,'Demo owner code',code))
