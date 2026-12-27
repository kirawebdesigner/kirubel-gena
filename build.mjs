import {build} from 'esbuild'
import {mkdir,copyFile} from 'node:fs/promises'
await mkdir('public',{recursive:true})
for(const name of ['index.html','style.css','mark.svg','three-LICENSE'])await copyFile('web/'+name,'public/'+name)
await build({entryPoints:['web/app.js','web/island.js'],external:['/island.js'],bundle:true,minify:true,outdir:'public',format:'esm',target:'es2022'})
for(const f of ['dm-sans','cormorant-garamond']){
 for(const type of f==='dm-sans'?['normal']:['normal','italic']){
  await copyFile('node_modules/@fontsource-variable/'+f+'/files/'+f+'-latin-wght-'+type+'.woff2','public/'+f+'-'+type+'.woff2')
 }
 await copyFile('node_modules/@fontsource-variable/'+f+'/LICENSE','public/'+f+'-license.txt')
}
await copyFile('node_modules/@fontsource/noto-sans-ethiopic/files/noto-sans-ethiopic-ethiopic-400-normal.woff2','public/am.woff2')
await copyFile('node_modules/@fontsource/noto-sans-ethiopic/LICENSE','public/am-license.txt')
