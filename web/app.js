const $=s=>document.querySelector(s),modal=$('dialog'),tr=(en,et)=>am?et:en
let am=false,room,scene,music,lib,draft,wrapping=false,offline=false,active=false,clock,authError=false,loading=false,graphicsFailed=false,initFailed=false
let invite=new URLSearchParams(location.hash.slice(1)).get('invite')||''
if(invite)history.replaceState(null,'',location.pathname)
try{invite ||= sessionStorage.getItem('gena.family')||''}catch{}
function popup(title,contents){
 clearInterval(clock)
 $('#body').innerHTML='<h2 id="heading"></h2>'+contents;$('#heading').textContent=title;$('#err').textContent=''
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function para(s,cls=''){
 const p=document.createElement('p');p.textContent=s;p.className=cls;$('#body').append(p)
 return p
}
$('#x').onclick=()=>modal.close()
modal.onclose=()=>{clearInterval(clock);$('#body').replaceChildren();$('#err').textContent=''}
modal.oncancel=e=>{if(active)e.preventDefault()}
$('#letter').onclick=()=>{
 const lines=room.letter[am?'am':'en'];popup(lines[0],'')
 lines.slice(1).forEach((s,i)=>para(s,i===lines.length-2?'signature':''))
}
$('#lang').onclick=()=>{am=!am;document.documentElement.lang=am?'am':'en';render();if(wrapping)wrap()}
$('#sound').onclick=async()=>{
 try{if(!music)return;await music.toggle();render()}catch{popup(tr('Music unavailable','ሙዚቃ አይገኝም'),'')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&music?.isPlaying){music.stop();render()}})
function render(){
 const unlocked=room?.open
 $('#lang').textContent=tr('አማርኛ','English');$('#lang').lang=am?'en':'am'
 $('#date').textContent=tr('መልካም ገና　·　JAN 7, 2027','መልካም ገና　·　ታኅሣሥ ፳፱')
 $('#sound span').textContent=music?.isPlaying?tr('Mute','አጥፋ'):tr('Music','ሙዚቃ')
 $('#sound').disabled=!music;$('#sound').setAttribute('aria-pressed',!!music?.isPlaying)
 $('#sound').setAttribute('aria-label',$('#sound span').textContent)
 $('#help').setAttribute('aria-label',tr('Help and owner access','እገዛ እና የባለቤት መግቢያ'))
 $('#x').setAttribute('aria-label',tr('Close','ዝጋ'))
 $('#title').innerHTML=room?tr('Kirubel’s <em>Gena</em>','የኪሩቤል <em>ገና</em>'):tr('Gena by <em>Candlelight</em>','የገና <em>ብርሃን</em>')
 $('#letter').hidden=!room
 $('#letter span').textContent=tr('My letter','ደብዳቤዬ')
 $('#hint span').textContent=tr('Drag to explore Lalibela','ላሊበላን ለማየት ይጎትቱ')
 let intro=unlocked?tr('Thank you for celebrating with me. The gifts are ready to open.','አብራችሁኝ ስላከበራችሁ አመሰግናለሁ። ስጦታዎቹን የመክፈቻ ጊዜ ደርሷል።'):tr('Leave me a memory, a prayer, or a little joke. I’ll unwrap your note on Gena morning.','ትዝታ፣ ጸሎት ወይም ቀልድ ጻፉልኝ። የገና ዕለት ጠዋት መልዕክታችሁን እከፍታለሁ።')
 let cta=unlocked?tr('Owner inbox','የባለቤት መግቢያ'):tr('Wrap a gift','ስጦታ ሸፍን')
 const n=room?.gifts.length||0
 let status=(n?n+tr(n===1?' gift':' gifts',' ስጦታዎች')+'  ·  ':'')+(unlocked?tr('Happy Gena','መልካም ገና'):tr('Sealed until January 7','እስከ ታኅሣሥ ፳፱ የታሸገ'))
 if(!room){
  intro=loading?tr('Opening your invitation…','ግብዣዎ እየተከፈተ ነው…'):authError?tr('That invitation didn’t work. Please check the full link.','የግብዣ ሊንኩን ያረጋግጡ።'):tr('Use your family invitation link to join the celebration, or enter your owner code.','በቤተሰብ ግብዣ ሊንክ ይግቡ ወይም የባለቤት ኮድ ያስገቡ።')
  cta=tr('Open invitation','ግብዣ ክፈት')
  status=tr('Private celebration','የግል ዝግጅት')
 }
 if(offline||initFailed){intro=tr('We couldn’t load the celebration. Please check your connection.','ግንኙነትዎን ያረጋግጡ።');cta=tr('Try again','እንደገና ይሞክሩ')}
 $('#intro').textContent=intro;$('#give span').textContent=cta;$('#count').textContent=status
 $('#give').disabled=(!room&&loading)||(!lib&&!initFailed&&!!room)
}
async function api(op,data={}){
 const res=await fetch('/api/gena',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...(op==='owner'?{}:{invite}),...data}),signal:AbortSignal.timeout(24000)})
 if(!res.ok)throw Error(String(res.status))
 return res.json()
}
function enter(){
 popup(tr('Enter Gena','ወደ ገና ይግቡ'),'<form><label>'+tr('Family invitation link','የግብዣ ሊንክ')+'<input type=text name=link required autocomplete=off></label><button class=primary>'+tr('Join','ይግቡ')+'</button></form><button id="owner">'+tr('Use owner code','የባለቤት ኮድ ይጠቀሙ')+'</button>')
 $('#owner').onclick=owner
 $('#body form').onsubmit=e=>{
  e.preventDefault()
  const v=e.target.elements.link.value.trim()
  const entry=v.includes('#')?new URLSearchParams(v.split('#')[1]).get('invite'):v
  if(!entry||!/^[a-zA-Z0-9_-]{32}$/.test(entry)){$('#err').textContent=tr('Paste the full invitation link.','ሙሉ ሊንኩን ያስገቡ።');return}
  invite=entry;modal.close();refresh()
 }
}
function owner(){
 popup(tr('Owner access','የባለቤት መግቢያ'),'<form><label>'+tr('Private owner code','የግል ኮድ')+'<input type=password name=code required autocomplete=off></label><button class=primary>'+tr('Open inbox','ስጦታዎቼን ክፈት')+'</button></form>')
 $('#body form').onsubmit=async e=>{
  e.preventDefault();const f=e.target;f.querySelector('button').disabled=true
  try{
   const r=await api('owner',{code:f.elements.code.value.trim()});if(!f.isConnected||!modal.open)return
   f.reset()
   invite=r.invite
   setGuestState({open:r.open,gifts:r.gifts.map(({id,color})=>({id,color})),letter:r.letter,now:r.now,opensAt:r.opensAt})
   inbox(r)
  }catch(e){if(f.isConnected)$('#err').textContent=e.message==='403'?tr('Please check the owner code.','ኮድዎን ያረጋግጡ።'):tr('Please retry in a moment.','እንደገና ይሞክሩ።')}
  finally{f.querySelector('button').disabled=false}
 }
}
function inbox(r){
 popup(tr('My gifts','ስጦታዎቼ')+' · '+r.gifts.length,'')
 if(r.tips){
  para(tr('Confirmed tips: ','የተረጋገጡ ስጦታዎች፦ ')+r.tips.total.toLocaleString('en-US')+tr(' ETB',' ብር'))
  if(r.tips.unverified)para(tr('Some tips could not be verified. Reopen to retry.','አንዳንድ ስጦታዎች አልተረጋገጡም። እንደገና ይክፈቱ።'),'meta')
 }
 if(!r.open){
  para(tr('Your notes open at midnight on January 7, 2027 in Addis Ababa.','መልዕክቶቹ ታኅሣሥ ፳፱ እኩለ ሌሊት ይከፈታሉ።'))
  const timer=para('');timer.id='timer'
  const start=performance.now()
  function tick(){
   const left=Math.ceil((r.opensAt-r.now-performance.now()+start)/1000)
   if(left<=0){clearInterval(clock);timer.textContent=tr('Reopen your inbox to read your gifts.','ለማንበብ እንደገና ይክፈቱ።');return}
   const day=Math.floor(left/86400),t=[Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map(v=>String(v).padStart(2,'0')).join(':')
   timer.textContent=day+tr(' days ',' ቀን ')+t
  }
  tick();clock=setInterval(tick,1000)
  const copy=document.createElement('button')
  copy.textContent=tr('Copy family invitation','የቤተሰብ ሊንክ ቅዳ');copy.className='primary'
  const link=location.origin+'/#invite='+invite
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(link);copy.textContent=tr('Invitation copied','ሊንኩ ተቀድቷል')}
   catch{const field=document.createElement('input');field.readOnly=true;field.value=link;copy.replaceWith(field);field.focus();field.select()}
  }
  $('#body').append(copy)
  para(tr('Anyone with this link can leave a note. Keep your owner code to yourself.','ሊንኩን ያገኘ ሰው መልዕክት መላክ ይችላል። የግል ኮድዎን አያጋሩ።'),'meta')
 }else for(const gift of r.gifts){
  const item=document.createElement('article'),sender=document.createElement('strong')
  sender.textContent=gift.unavailable?tr('Reopen the inbox to retry','እንደገና ይሞክሩ'):gift.sender
  if(gift.tipETB)sender.textContent+=' · '+gift.tipETB.toLocaleString('en-US')+tr(' ETB tip',' ብር ስጦታ')
  item.append(sender,document.createTextNode(gift.message||''));$('#body').append(item)
 }
}
$('#help').onclick=()=>{
 popup(tr('How it works','እንዴት ይሠራል?'),'<p>'+tr('Drag the island to look around. Choose a shape, paper and ribbon, then write your free note. Guests see the wrapping. Only the owner can read notes from midnight on January 7 in Addis Ababa.','ደሴቱን ለማየት ይጎትቱ። ቅርጽ፣ መጠቅለያና ሪባን መርጠው በነፃ መልዕክት ይጻፉ። እንግዶች መጠቅለያውን ብቻ ያያሉ። መልዕክቱን በገና ዕለት ማንበብ የሚችለው ባለቤቱ ብቻ ነው።')+'</p><button id="owner">'+tr('Owner access','የባለቤት መግቢያ')+'</button>')
 $('#owner').onclick=owner
 if(room){
  const leave=document.createElement('button');leave.textContent=tr('Leave this celebration','ከዚህ ገጽ ውጣ')
  leave.onclick=()=>{try{sessionStorage.removeItem('gena.family')}catch{}location.replace('/')}
  $('#body').append(leave)
 }
}
const keys=['shape','pattern','color','ribbon']
function lists(){return [lib.GIFT_SHAPES,lib.GIFT_PATTERNS,lib.GIFT_COLORS,lib.GIFT_RIBBONS]}
function encode(config){return 16+lists().reduce((v,list,i)=>v*list.length+list.findIndex(a=>a.id===config[keys[i]]),0)}
function decode(v){
 if(v<16)return {...lib.DEFAULT_GIFT_CONFIG,color:['crimson','forest','indigo','plum'][v],ribbon:'gold'}
 v-=16;let conf={};const choices=lists()
 for(let i=3;i>=0;i--){const list=choices[i];conf[keys[i]]=list[v%list.length].id;v=Math.floor(v/list.length)}
 return conf
}
function showGifts(){
 if(!scene||!room)return
 scene.setGifts(room.gifts.slice(0,16).reverse().map(g=>({id:g.id,config:decode(g.color)})))
 if(!room.gifts.length)scene.setShowcaseGifts(lib.GIFT_IDEAS.slice(0,4))
}
function wrap(){
 wrapping=true;document.body.classList.add('wrapping');$('#welcome').hidden=true
 const pane=$('#compose');pane.hidden=false
 const label=a=>am?a.am:a.label,labels=tr(['Shape','Pattern','Paper','Ribbon'],['ቅርጽ','ጥለት','ቀለም','ሪባን'])
 pane.innerHTML='<small>'+tr('01 / 02　·　WRAPPING','፩ ከ ፪　·　መጠቅለያ')+'</small><h2>'+tr('Wrap your gift','ስጦታዎን ይጠቅልሉ')+'</h2><div class=grid>'+lists().map((l,i)=>'<label>'+labels[i]+'<select id="'+keys[i]+'">'+l.map(a=>'<option value="'+a.id+'" '+(draft.config[keys[i]]===a.id?'selected':'')+'>'+label(a)+'</option>').join('')+'</select></label>').join('')+'</div><div id=swatches></div><div class=row><button id="cancel">'+tr('Back','ተመለስ')+'</button><button id="next" class=primary>'+tr('Write note','መልዕክት ጻፍ')+'</button></div>'
 scene?.setMode('wrap')
 function update(){
  scene?.showPreviewGift(draft.config)
  for(const b of $('#swatches').children)b.setAttribute('aria-pressed',b.value===draft.config.color)
 }
 for(const color of lib.GIFT_COLORS){
  const b=document.createElement('button');b.value=color.id;b.setAttribute('aria-label',label(color));b.title=label(color);b.style.setProperty('--paper',color.hex)
  b.onclick=()=>{$('#color').value=color.id;draft.config.color=color.id;update()}
  $('#swatches').append(b)
 }
 for(const k of keys)$('#'+k).onchange=e=>{draft.config[k]=e.target.value;update()}
 update()
 $('#cancel').onclick=finish;$('#next').onclick=note
 window.scrollTo(0,0)
}
function finish(){
 wrapping=false;document.body.classList.remove('wrapping');$('#welcome').hidden=false;$('#compose').hidden=true;scene?.hidePreviewGift();scene?.setMode('landing');draft=null
}
function note(){
 popup(tr('A note for Kirubel','ለኪሩቤል መልዕክት'),'<small class=meta>'+tr('02 / 02　·　PRIVATE NOTE','፪ ከ ፪　·　የግል መልዕክት')+'</small><form><label>'+tr('Your name','ስምዎ')+'<input required maxlength=40 name=sender></label><label>'+tr('Your message','መልዕክትዎ')+'<textarea required maxlength=600 name=note rows=5></textarea></label><button class=primary>'+tr('Seal and send','አሽግና ላክ')+'</button></form>')
 const f=$('#body form')
 for(const k of ['sender','note']){const el=f.elements[k];el.value=draft[k]||'';el.oninput=()=>draft[k]=el.value}
 f.onsubmit=async e=>{
  e.preventDefault();if(active)return
  const name=f.elements.sender.value.trim(),message=f.elements.note.value.trim()
  if(!name||!message){$('#err').textContent=tr('Enter your name and message.','ስምና መልዕክት ይጻፉ።');return}
  const color=encode(draft.config)
  const id=color.toString(16).padStart(4,'0')+'-'+draft.id
  active=true;$('#x').disabled=true;for(const el of f.elements)el.disabled=true
  f.querySelector('button').textContent=tr('Sealing…','በመላክ ላይ…')
  try{
   const result=await api('gift',{name,message,id,color})
   room=result;finish();render()
   popup(tr('Gift sealed ✦','ስጦታዎ ታሽጓል'),'<p>'+tr('Thank you! I’ll open your note on Gena morning.','አመሰግናለሁ! መልዕክትዎን የገና ዕለት ጠዋት እከፍታለሁ።')+'</p>'+(result.tipAmounts?.length?'':'<iframe src="https://jami.bio/v1/widget/itzkira16" style="border:none; width:100%; min-height:360px;" title="Send a gift on Jami"></iframe>')+'<button id=done class=primary>'+tr('See the island','ደሴቱን ይመልከቱ')+'</button>')
   if(result.tipAmounts?.length){
    const form=document.createElement('form')
    form.style.cssText='border:1px solid #f4cf834d;border-radius:16px;padding:14px;margin-bottom:16px;background:#f4cf830a'
    form.innerHTML='<label>'+tr('Optional Jami tip for Kirubel','ለኪሩቤል የፈቃድ ስጦታ')+'<select name="preset"></select></label><label hidden>'+tr('Custom amount (ETB, minimum 1,000)','የስጦታ መጠን (ቢያንስ 1,000 ብር)')+'<input name="custom" type="number" min="1000" step="1" inputmode="numeric" required disabled></label><button>'+tr('Continue to Jami','ወደ Jami ይቀጥሉ')+'</button><p role="status"></p>'
    for(const value of result.tipAmounts)form.elements.preset.add(new Option(value+tr(' ETB',' ብር'),value))
    const {preset,custom}=form.elements
    preset.add(new Option(tr('Custom amount','ሌላ መጠን'),'custom'))
    preset.onchange=()=>{
     custom.disabled=custom.parentElement.hidden=preset.value!=='custom'
     custom.parentElement.style.display=custom.disabled?'none':'block'
     if(!custom.disabled)custom.focus()
    }
    preset.onchange()
    $('#done').before(form)
    form.onsubmit=async event=>{
     event.preventDefault()
     const button=form.querySelector('button')
     if(button.disabled)return
     const amount=preset.value==='custom'?custom.valueAsNumber:Number(preset.value)
     button.disabled=preset.disabled=custom.disabled=true
     const status=form.querySelector('p')
     status.textContent=tr('Opening Jami…','Jami በመክፈት ላይ…')
     try{
      const {checkoutUrl}=await api('tip',{id,amount})
      if(modal.open&&form.isConnected)location.assign(checkoutUrl)
     }catch{
      status.textContent=tr('Your gift is saved. Jami is unavailable. Try again or skip.','ስጦታዎ ተቀምጧል። Jami አልተገኘም። ይድገሙ ወይም ይለፉ።')
      button.disabled=preset.disabled=false
      custom.disabled=preset.value!=='custom'
     }
    }
   }
   $('#done').onclick=()=>{modal.close();scene?.triggerBurstAtLatestGift()}
  }catch(e){
   $('#err').textContent=e.message==='409'?tr('Gift collection has closed or this gift was already sealed.','ስጦታ መቀበል ተዘግቷል ወይም ስጦታው ቀድሞ ታሽጓል።'):tr('Could not confirm delivery. Retry with the same note.','መላኩን ማረጋገጥ አልተቻለም። እንደገና ይሞክሩ።')
   f.querySelector('button').textContent=tr('Try again','እንደገና ይሞክሩ');return
  }finally{active=false;$('#x').disabled=false;for(const el of f.elements)el.disabled=false}
  showGifts();if(music?.isPlaying)music.playChime()
 }
}
$('#give').onclick=()=>{
 if(offline||initFailed)return location.reload()
 if(!room)return enter()
 if(room.open)return owner()
 draft={id:crypto.randomUUID(),config:{...lib.DEFAULT_GIFT_CONFIG}};wrap()
}
function setGuestState(r){
 const changed=room?.gifts[0]?.id!==r.gifts[0]?.id||!room
 room=r;offline=false;authError=false
 try{sessionStorage.setItem('gena.family',invite)}catch{}
 if(changed)showGifts()
 render()
}
async function refresh(){
 if(!invite||loading)return
 loading=true;render()
 try{
  const r=await api('room')
  if(!wrapping&&!active)setGuestState(r)
 }catch(e){
  if(e.message==='403'){invite='';room=null;authError=true;try{sessionStorage.removeItem('gena.family')}catch{}}
  else if(!room)offline=true
 }finally{loading=false;render()}
}
render();refresh()
setInterval(()=>{if(!document.hidden&&!wrapping&&!modal.open&&room&&!room.open)refresh()},90000)
try{
 lib=await import('/island.js');music=new lib.GenaSoundEngine();render()
 scene=new lib.GenaScene($('#island'),{onGiftClick:id=>{
 const g=room?.gifts.find(a=>a.id===id);if(!g)return
 const conf=decode(g.color)
 popup(tr('Wrapped with love','በፍቅር የታሸገ'),'<p>'+lists().map((list,i)=>list.find(v=>v.id===conf[keys[i]])[am?'am':'label']).join(' · ')+'</p><p>'+tr('The note is private to Kirubel.','መልዕክቱ ለኪሩቤል ብቻ ነው።')+'</p>')
 }})
 if(room)showGifts();else scene.setShowcaseGifts(lib.GIFT_IDEAS.slice(0,4))
 render()
}catch(e){if(lib)fallback();else{initFailed=true;render()}}
function fallback(){scene=null;$('#island').replaceWith($('#island').cloneNode());render();
const canvas=$('#island'),ctx=canvas.getContext('2d'),colors=['#c73436','#128579','#4864bf','#a64586']
let gifts=[],yaw=.63,drag=null,w,h,scale,cx,cy,small
function resize(){
 w=$('#stage').clientWidth;h=$('#stage').clientHeight;small=w<=850
 let d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d;canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(d,0,0,d,0,0)
 scale=small?Math.min(w/12,h/14):Math.min(w/14,h/13)
 cx=w*.5;cy=h*.58
}
resize();addEventListener('resize',resize)
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag!==null){yaw+=(e.clientX-drag)*.009;drag=e.clientX}}
canvas.onlostpointercapture=()=>drag=null
const rand=i=>Math.abs(Math.sin(i*378.32+1)*3748)%1
function glow(x,y,r,c){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
const cross=[[-1,-3],[1,-3],[1,-1],[3,-1],[3,1],[1,1],[1,3],[-1,3],[-1,1],[-3,1],[-3,-1],[-1,-1]]
const ring=Array.from({length:80},(_,i)=>{let r=5.22+rand(i)*.6;return [Math.cos(i*Math.PI/40)*r,Math.sin(i*Math.PI/40)*r]})
const square=[[-1,-1],[1,-1],[1,1],[-1,1]]
function draw(t){
 if(wrapping&&draft){
 const {shape,color,ribbon,pattern}=draft.config;
 const size=Math.min(w*.41,h*.43),c=lib.getRibbonMeta(ribbon).hex
 ctx.save();ctx.fillStyle='#11142a';ctx.fillRect(0,0,w,h)
 glow(cx,cy,size*1.35,'#654850')
 ctx.translate(cx,cy+Math.sin(t*.002)*3);ctx.scale(size,size)
 let a=shape==='tall'?.32:.5,b=shape==='flat'?.22:.4
 ctx.beginPath()
 if(shape==='star'||shape==='hexagon'){
 const n=shape==='star'?10:6
 for(let j=0;j<n;j++){let radius=n===10&&j%2?.31:.53;ctx.lineTo(Math.sin(j*Math.PI*2/n)*radius,-Math.cos(j*Math.PI*2/n)*radius)}
 ctx.closePath()
 }else if(shape==='round')ctx.arc(0,0,.45,0,Math.PI*2)
 else if(shape==='mesob'){ctx.moveTo(0,-.46);ctx.lineTo(.49,-.1);ctx.lineTo(.25,.4);ctx.lineTo(-.25,.4);ctx.lineTo(-.49,-.1);ctx.closePath()}
 else ctx.roundRect(-a,-b,a*2,b*2,shape==='chest'?[.23,.23,.03,.03]:.03)
 ctx.save();ctx.clip()
 ctx.drawImage(lib.getGiftPatternTexture(pattern,color).image,-.55,-.55,1.1,1.1)
 ctx.fillStyle=c;ctx.fillRect(-.05,-.55,.1,1.1);ctx.fillRect(-.55,-.05,1.1,.1)
 ctx.restore();ctx.strokeStyle=c;ctx.lineWidth=.017;ctx.stroke()
 for(const d of [-1,1]){ctx.beginPath();ctx.ellipse(d*.105,-.07,.125,.068,-d*.58,0,Math.PI*2);ctx.lineWidth=.038;ctx.stroke()}
 ctx.restore();return
 }

 let a=yaw+.058*Math.sin(t/5200),s=Math.sin(a),c=Math.cos(a)
 ctx.fillStyle='#0c1126';ctx.fillRect(0,0,w,h)
 glow(cx,cy-scale*2,scale*8,'#415697')
 glow(cx,cy+scale*1.6,scale*4.8,'#ac523d80')
 for(let i=1;i<420;i++){
 let x=w*rand(i),y=h*rand(i+444)
 if(small?y>h*.49:x<w*.4&&y>h*.3)continue
 let r=rand(i+7)**5*1.4+.35
 ctx.globalAlpha=.54+.36*Math.sin(t*.001+i);ctx.fillStyle='#fff2ce';ctx.fillRect(x,y,r,r)
 if(i%29===0){glow(x,y,14,'#ffd58a99');ctx.fillRect(x-4,y,9,.7);ctx.fillRect(x,y-5,.7,11)}
 }
 ctx.globalAlpha=1
 ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale)
 const depth=([x,z])=>x*s+z*c
 const point=([x,z],y)=>[x*c-z*s,depth([x,z])*.51-y*.86]
 function poly(ps,col,line){
 ctx.beginPath();ps.forEach(p=>ctx.lineTo(...p));ctx.closePath()
 if(col){ctx.fillStyle=col;ctx.fill()}
 if(line){ctx.strokeStyle=line;ctx.lineWidth=.023;ctx.stroke()}
 }
 function block(base,y,top,lid,left,right,carve=false){
 let faces=[]
 base.forEach((p,i)=>{
 let q=base[(i+1)%base.length],dx=q[0]-p[0],dz=q[1]-p[1]
 if(dz*s-dx*c<=0)return
 faces.push({p,q,dx,dz,i})
 })
 faces.sort((u,v)=>depth(u.p)+depth(u.q)-depth(v.p)-depth(v.q))
 for(let {p,q,dx,dz,i} of faces){
 const at=(f,b)=>point([p[0]+dx*f,p[1]+dz*f],b)
 const panel=(f,g,b,d,col)=>poly([at(f,b),at(g,b),at(g,d),at(f,d)],col)
 panel(0,1,y,top,Array.isArray(left)?left[i%left.length]:dz*s>0?left:right)
 if(carve){
 for(let j=1;j<150;j++){
 let f=rand(j+i),b=y+rand(j+50)*(top-y)
 panel(f,Math.min(1,f+rand(j+10)*.09),b,b+.027,j%2?'#ffcf8726':'#45142c22')
 }
 for(let f of [.18,.5,.82]){
 let door=f===.5&&i%3===0
 for(let b of [door?.43:.85,2.02,3.14]){
 if(b<y||b>top)continue
 let m=door&&b<1?.108:.057,k=b+(door&&b<1?.96:.48)
 panel(f-m-.025,f+m+.025,b-.05,k+.04,'#e99155')
 panel(f-m,f+m,b,k,'#381f30')
 if(b>3){
 poly([at(f-m,k),at(f,k+.18),at(f+m,k)],'#472430')
 panel(f-.017,f+.017,b+.04,k+.05,'#ffcf6c');panel(f-.047,f+.047,b+.28,b+.34,'#ffdc82')
 glow(...at(f,b+.28),.37,'#ff9d3188')
 }else if(door&&b<1){panel(f-.078,f+.078,b,k-.07,'#ffb143');glow(...at(f,b+.38),.9,'#ffb127aa')}
 }
 }
 }
 }
 poly(base.map(p=>point(p,top)),lid)
 }
 const scaled=(base,k,x=0,z=0)=>base.map(([u,v])=>[u*k+x,v*k+z])
 block(scaled(ring,.96),-1.5,-.55,'#543747',['#29243c','#372c46','#443046','#30273d','#25233c'])
 block(ring,-.65,0,'#704040',['#714042','#512e39','#643845','#804148'])
 poly(scaled(ring,.91).map(p=>point(p,.01)),'#472733')
 for(let i=0;i<950;i++){
 let r=3+rand(i)*2.37
 ctx.fillStyle=i%2?'#ffa95e38':'#28172d55';ctx.fillRect(...point([Math.sin(i)*r,Math.cos(i)*r],.02),.07,.04)
 }
 function surroundings(front){
 for(let i=0;i<42;i++){
 let angle=i*Math.PI/21,r=4.46+.47*rand(i),x=r*Math.cos(angle),z=r*Math.sin(angle)
 if((depth([x,z])>0)!==front)continue
 let [u,v]=point([x,z],0)
 if(i%5===1){
 let k=(front?.55:1.2)+rand(i)*.65
 ctx.fillStyle='#231e2e';ctx.fillRect(u-.05,v-k,.1,k)
 for(let j=0;j<3;j++){
 let b=v-k*(.15+j*.2),m=.34-j*.06
 poly([[u-m,b],[u,b-k*.5],[u+m,b],[u,b+.1]],'#132b39')
 poly([[u-m,b],[u,b-k*.5],[u,b+.1]],'#256060')
 }
 }else if(i%3===0){
 const v=room?.gifts[i/3]?.color;let col=v==null?colors[i%4]:lib.getColorMeta(decode(v).color).hex
 block(scaled(square,.24,x,z),0,.42,col,col,col)
 for(let k of [1,-1])block(square.map(([l,n])=>[x+l*(k===1?.042:.244),z+n*(k===1?.244:.042)]),0,.435,'#ffe797','#ffb94f','#ffb94f')
 }else{
 ctx.fillStyle='#ffd78c';ctx.fillRect(u-.024,v-.22,.048,.22)
 glow(u,v-.24,.7+.09*Math.sin(i+t*.005),'#ff952c')
 ctx.fillStyle='#fff9bc';ctx.fillRect(u-.028,v-.32,.056,.12)
 }
 }
 }
 surroundings(false)
 for(let j=0;j<4;j++)block(scaled(cross,1.19-j*.05),j*.12,j*.12+.12,'#d48656','#ab573c','#713537')
 for(let [bottom,top] of [[.48,1.61],[1.72,2.76],[2.87,3.93]]){block(cross,bottom,top,'#ffa866','#bd6241','#873f38',true);block(scaled(cross,1.018),top,top+.11,'#eea16a','#d7804c','#692f32')}
 for(let y of [3.93,4.09])block(scaled(cross,y>3?1.046:1.018),y,y+.11,'#eea16a','#d7804c','#692f32')
 for(let k of [.94,.87,.67,.59,.38,.29])poly(scaled(cross,k).map(p=>point(p,4.21)),null,k===.87||k===.59?'#ffe09b':'#87382b')
 surroundings(true)
 for(let i=0;i<44;i++){
 const q=(rand(i+43)+t*.000105)%1
 ctx.globalAlpha=Math.sin(q*Math.PI)*.85
 const u=10*rand(i+83)-5+.18*Math.sin(t*.002+i),v=1.5-6*q
 glow(u,v,.14,'#ffb444');ctx.fillStyle='#fff4bc';ctx.fillRect(u,v,.034,.034)
 }
 ctx.restore()
}
let then=0
function animate(t){if(t-then>40){draw(t);then=t}requestAnimationFrame(animate)}
requestAnimationFrame(animate)

new ResizeObserver(resize).observe($("#stage"))}
