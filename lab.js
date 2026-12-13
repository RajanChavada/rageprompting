const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const names={Plain:'Plain',V5:'Default',V6:'Challenge'}
const methods={plain:'Plain',v5:'V5',v6:'V6'}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const tasks={
  animation:['Animation','Which jellyfish feels most alive?'],
  photography:['Photography','Which frame belongs on a magazine cover?'],
  writing:['Writing','Which broadcast changes meaning in reverse?'],
  video:['Video','Which opening belongs on the big screen?'],
  motion:['Motion','Which mark tells you when the radio locks on?'],
  captions:['Code','Which tool would you use on a deadline?']
}
const order=Object.keys(tasks)
const picks={}, layouts={}, revealed=new Set()
let current,paused=reduced.matches,back=false,mode='off'
function el(tag,cls,text) {
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
}
function link(label,href) {
  const a=el('a','',label)
  a.href=/\.(md|json)$/.test(href)?'https://github.com/RajanChavada/rageprompting/blob/main/evidence/'+href:href
  return a
}
function button(text,action,cls) {
  const b=el('button',cls,text)
  b.onclick=action
  return b
}
function shuffle(items){
  for(let i=items.length-1;i>0;i--){
    const k=Math.floor(Math.random()*(i+1))
    ;[items[i],items[k]]=[items[k],items[i]]
  }
  return items
}
function playLoop(run){
  paused=!run
  $$('.animation video').forEach(v=>paused?v.pause():v.play().catch(()=>{}))
  $('#loops').textContent=paused?'Play all':'Pause all'
}
function reverse(){
  back=!back
  $('#direction').textContent=back?'Read forward':'Reverse all'
  $$('.writing .media').forEach(p=>{
    p.textContent=p.textContent.split('\n').reverse().join('\n')
  })
}
function flipClass(cls,b,a,alt) {
  b.textContent=$('#cards').classList.toggle(cls)?alt:a
}
function setMark(next) {
  mode=next
  $$('.motion iframe').forEach(frame=>frame.contentWindow.postMessage(mode,'*'))
  $$('#tools button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent.toLowerCase()===next)))
}
function showTool(tab) {
  $$('#tools button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)))
  $$('.captions .media').forEach(panel=>{
    Array.from(panel.children).forEach((item,i)=>item.hidden=i!==tab)
  })
}
function toolbar() {
  const tools=$('#tools')
  tools.replaceChildren()
  back=false
  if(current==='animation') {
    const b=button(paused?'Play all':'Pause all',()=>playLoop(paused))
    b.id='loops'
    tools.append(b,button('Replay',()=>{
      $$('.animation video').forEach(v=>v.currentTime=0)
      playLoop(true)
    }))
  }
  if(current==='photography')tools.append(button('Try a masthead',e=>flipClass('cover',e.currentTarget,'Try a masthead','Remove masthead')))
  if(current==='writing'){
    const b=button('Reverse all',reverse)
    b.id='direction'
    tools.append(b)
  }
  if(current==='motion'){
    for(const name of ['Off','Seeking','Locked'])tools.append(button(name,()=>setMark(name.toLowerCase())))
    setMark('off')
  }
  if(current==='captions'){
    for(const [i,name] of ['Help','Blank line','10 bugs'].entries()){
      tools.append(button(name,()=>showTool(i)))
    }
  }
  if(current==='video')tools.append(button('Phone crop',e=>flipClass('phone',e.currentTarget,'Phone crop','Full width')))
}
function media(side) {
  const node=el('div','media')
  const base='deliveries/'+current+'/'+side+'/'
  if(current==='animation'||current==='video'){
    const v=el('video')
    const loop=current==='animation'
    if(!loop)v.preload='metadata'
    v.src=loop?'previews/'+side+'-jelly.mp4':base+'ident.mp4'
    if(loop)v.poster='previews/'+side+'-jelly.jpg'
    v.playsInline=true
    v.muted=v.loop=loop
    v.controls=!loop
    v.autoplay=loop&&!paused
    v.onplay=()=>{if(!loop)$$('.video video').forEach(o=>{if(o!==v)o.pause()})}
    node.append(v)
  }else if(current==='photography'){
    const image=el('img')
    image.src=base+'cover.png'
    image.alt=gallery.photos[side]
    node.append(image,el('div','nameplate','CURRENT'))
  }else if(current==='writing'){
    node.textContent=gallery.words[side].join('\n')
  }else if(current==='captions'){
    const ul=el('ul')
    for(const [name,pass] of Object.entries(gallery.breaks[side])){
      const item=el('li',pass?'hit':'miss')
      item.append(el('span','',pass?'✓':'×'),pass?'Caught · '+name:'Missed · '+name)
      ul.append(item)
    }
    node.append(...gallery.terminal[side].map(text=>el('pre','',text)),ul)
  }else{
    const frame=el('iframe')
    frame.title='Live radio mark'
    frame.src='previews/mark.html?side='+side
    frame.onload=()=>frame.contentWindow.postMessage(mode,'*')
    node.append(frame)
  }
  return node
}
function reveal(pick) {
  revealed.add(current)
  if(pick)picks[current]=pick
  const result=gallery.results[current]
  const named=picks[current]?'You picked '+names[methods[picks[current]]]+'. ':''
  $('#choice').textContent=named+'Blind review · '+names[result.winner]
  $('#reveal').hidden=true
  $$('#cards .entry').forEach((entry,i)=>{
    const side=layouts[current][i],hit=side===picks[current]
    entry.classList.toggle('picked',hit)
    const b=entry.querySelector('.choose')
    b.textContent=hit?'✓ Your pick':'Pick this'
    b.setAttribute('aria-pressed',String(hit))
    entry.querySelector('.label .grade').textContent=names[methods[side]]+' · '+result.pass[side]+'/6'
    const notes=entry.querySelector('.notes')
    notes.dataset.choice='Take '+'ABC'[i]+' · '+names[methods[side]]
    notes.hidden=false
  })
  $('#categories [aria-pressed=true] i').textContent=picks[current]?'✓':''
}
function choose(task,scroll=false) {
  current=task
  $('#cards').className=''
  $('#cards').replaceChildren()
  $('#question').textContent=tasks[task][1]
  $('#choice').textContent=({photography:'All three photographs are synthetic. Each got one image generation.',captions:'Compare the real help, an error on a blank line, and which of ten planted mistakes the author’s tests caught.',writing:'The same eight lines play in both directions.',animation:'Six seconds each. Replay to start them together.',motion:'Switch states quickly, then stop on one.',video:'Play a movie with sound, then try the center crop.'})[task]
  $('#reveal').hidden=false
  $('#request').textContent=gallery.requests[task]
  $('#spec').href='https://github.com/RajanChavada/rageprompting/blob/main/evidence/briefs/'+task+'/DELIVERY.md'
  $('#brief').open=false
  $$('#categories button').forEach((b,i)=>b.setAttribute('aria-pressed',String(task===order[i])))
  toolbar()
  const result=gallery.results[task]
  layouts[task]??=shuffle(Object.keys(methods))
  layouts[task].forEach((side,i)=>{
    const entry=el('article','entry '+task)
    const label=el('div','label','Take '+'ABC'[i])
    label.append(el('span','grade'))
    const notes=el('div','notes',result.notes[side])
    const path='deliveries/'+task+'/'+side+'/'
    const target={captions:'retime.py',writing:'air.txt',photography:'cover.png',animation:'index.html',video:'ident.mp4',motion:'index.html'}[task]
    notes.append(el('br'),link('Original ↗',path+target))
    if(task==='photography')notes.append(link('Image prompt ↗',path+'shot.txt'))
    if(task==='captions')notes.append(link('Author checks ↗','checks/'+side+'.py'))
    notes.hidden=true
    entry.append(label,media(side),button('My pick',()=>reveal(side),'choose'),notes)
    entry.querySelector('.choose').setAttribute('aria-label','Choose take '+'ABC'[i])
    $('#cards').append(entry)
  })
  if(current==='captions')showTool(0)
  if(revealed.has(current))reveal()
  if(scroll){
    const nav=$('#categories')
    const active=nav.querySelector('[aria-pressed=true]')
    nav.scrollLeft=active.offsetLeft-nav.offsetLeft-20
    nav.scrollIntoView({block:'start'})
    history.replaceState(null,'','#'+task)
  }
}
function summary() {
  const points={plain:0,v5:0,v6:0}
  for(const task of order){
    const category=button(tasks[task][0],()=>choose(task,true))
    category.append(el('i'))
    $('#categories').append(category)
    const result=gallery.results[task]
    const row=el('tr')
    const first=el('td')
    first.append(button(tasks[task][0],()=>{choose(task,true);reveal()}))
    row.append(first)
    for(const side of Object.keys(methods)){
      points[side]+=result.pass[side]
      row.append(el('td','',result.pass[side]+'/6'))
    }
    const last=el('td','',result.winner)
    last.append(link('Notes ↗','review/'+task+'.md'))
    row.append(last)
    $('#tally').append(row)
    const reread=el('tr')
    reread.append(el('td','',tasks[task][0]))
    for(const key of ['original','river','delta'])
      reread.append(el('td','',gallery.repeats[task][key].join(' / ')))
    $('#repeats').append(reread)
  }
  const total=el('tr')
  total.append(el('td','','Total'))
  for(const side in methods){
    total.append(el('td','',points[side]+'/36'))
    const number=Object.values(gallery.breaks[side]).filter(Boolean).length
    const row=el('div','',methods[side])
    row.style.setProperty('--value',number*10+'%')
    row.append(el('i'),el('span','',number+'/10'))
    $('#errors').append(row)
  }
  total.append(el('td','','6 reviews'))
  $('#total').append(total)
  for(const key of ['headline','finding','second','different'])$('#'+key).textContent=gallery[key]
}
summary()
$('#reveal').onclick=()=>reveal()
$('#advance').onclick=()=>choose(order[(order.indexOf(current)+1)%order.length],true)
choose(order.includes(location.hash.slice(1))?location.hash.slice(1):'animation')
function followUp() {
  const times=gallery.timing
  $('#timing').append(
    el('strong','',times.first+' s → '+times.last+' s. '),
    'The V5 author changed how the subtitle tool finds overlapping lines. I ran both versions three times on the same 12,000 shots. These are the middle times. The 24,000 resulting subtitles matched byte for byte. ',
    link('See times ↗','data/revision.json')
  )
  if (gallery.repairs) {
    $('#caseIntro').textContent=gallery.caseIntro
    for(const [task,open,assisted] of gallery.repairs){
      const row=el('tr')
      row.append(el('td','',task),el('td','',open),el('td','',assisted))
      $('#cases').append(row)
    }
  } else $('#repairs').hidden=true
  if (gallery.more) {
    const stories=$('#stories')
    for(const [id,lines] of Object.entries(gallery.more)){
      const extra=id.startsWith('wide')
      const article=el('article',extra?'entry wide':'entry')
      article.append(el('h4','',(extra?'V6 + paragraph':'V6')+' · '+id.at(-1)),el('p','',lines.join('\n')))
      stories.append(article)
    }
    let otherWay=false
    $('#switches').append(button('Reverse six stories',e=>{
      otherWay=!otherWay
      e.currentTarget.textContent=otherWay?'Read all forward':'Reverse six stories'
      $$('#stories p').forEach(p=>p.textContent=p.textContent.split('\n').reverse().join('\n'))
    }))
  } else $('#encore').hidden=true
}
followUp()
function musicJoin(){
  const player=new Audio()
  let currentButton
  function reset(){
    if(!currentButton)return
    currentButton.setAttribute('aria-pressed','false')
    currentButton.textContent='Play '+currentButton.dataset.caption
    currentButton=null
  }
  player.onended=reset
  for(const b of $$('#samples button')){
    const key=b.dataset.version
    const points=gallery.join[key].levelDifferenceDB
    const path=points.map((v,i)=>(i?'H':'M')+(56+i*18.45)+(i?'V':' ')+(22-v*2.75)).join('')+'H425'
    $(key==='early'?'#earlier':'#later').setAttribute('d',path)
    b.dataset.caption=b.textContent.slice(5)
    b.onclick=()=>{
      const stop=b===currentButton
      player.pause()
      reset()
      if(stop)return
      currentButton=b
      b.setAttribute('aria-pressed','true')
      b.textContent='Stop '+b.dataset.caption
      player.src='previews/loop-'+key+'.wav'
      player.play().catch(error=>{
        if(error.name==='AbortError')return
        reset()
        b.textContent='Retry '+b.dataset.caption
      })
    }
  }
}
musicJoin()
