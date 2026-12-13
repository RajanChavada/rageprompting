const $=selector=>document.querySelector(selector)
const $$=selector=>Array.from(document.querySelectorAll(selector))
const stations=[
  {name:'Moon jelly',frequency:891,track:'bell',scene:'jelly'},
  {name:'The shoal',frequency:964,track:'school',scene:'shoal'},
  {name:'Manta ray',frequency:1048,track:'eclipse',scene:'ray'}
]
for(let i=0;i<=100;i++) {
  const tick=document.createElement('i')
  tick.style.setProperty('--x',i+'%')
  tick.className=i%10===0?'big':(i%5===0?'mid':'')
  $('#ticks').append(tick)
}
for(let i=0;i<=10;i++) {
  const label=document.createElement('span')
  label.style.setProperty('--x',(i*10)+'%')
  label.textContent=88+2*i
  $('#ticks').append(label)
}

const receiver=$('#receiver'), mark=$('tide-mark'), slider=$('#frequency')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const known=new Set()
let index=0, live=false, silent=false, frozen=reduced.matches, tuning=false
let yaw=0,pitch=0,water,jelly,seconds=0,pulseAt=-10,frameId,last=0
let player,track='',soundOn=false, synth
function setSound(on) {
  soundOn=on
  $('#sound').setAttribute('aria-pressed',String(on))
  $('#sound span').textContent=on?'Sound on':'Sound off'
  if(!on)player?.pause()
}
function listen(to) {
  if(silent)return
  if(track!==to) {
    player?.pause()
    player=new Audio('media/'+to+'.m4a')
    track=to
    player.loop=to!=='outbound'&&to!=='return'
    player.volume=.82
  }
  const target=player
  setSound(true)
  player.play().catch(()=>{
    if(player===target&&!target.paused)return
    if(player===target&&soundOn) {
      setSound(false)
      $('#notice').textContent='Sound unavailable. Use the sound button to try again.'
    }
  })
}
function blip(f,duration=.09) {
  if(silent||!window.AudioContext)return
  synth??=new AudioContext()
  if(synth.state==='suspended')synth.resume()
  const g=synth.createGain(), osc=synth.createOscillator(), start=synth.currentTime
  osc.frequency.setValueAtTime(f,start)
  osc.frequency.exponentialRampToValueAtTime(f*.92,start+duration)
  g.gain.setValueAtTime(.0001,start)
  g.gain.exponentialRampToValueAtTime(.07,start+.004)
  g.gain.exponentialRampToValueAtTime(.0001,start+duration)
  osc.connect(g).connect(synth.destination)
  osc.start(start)
  osc.stop(start+duration+.01)
}
$('#sound').onclick=()=>{
  silent=soundOn
  if(silent)setSound(false)
  else listen(stations[index].track)
}

function active() {
  return index===0?$('#moon'):$('#sea')
}
const cameraEdge=2160
function size(exporting=false) {
  const c=active(), r=c.getBoundingClientRect()
  if(!r.width||!r.height)return
  const longest=Math.max(r.width,r.height)
  const ratio=exporting?cameraEdge/longest:Math.min(devicePixelRatio,1.7,2120/longest)
  const w=Math.round(r.width*ratio), h=Math.round(r.height*ratio)
  if(index===0) jelly.size(w,h)
  else water.size(w,h)
}
function paint() {
  paintView(index===0?jelly:water,stations[index].scene,seconds,yaw,pitch,pulseAt)
}
function paintView(view,scene,seconds,yaw,pitch,pulseAt) {
  const pulse=clamp(1-(seconds-pulseAt)/1.75)
  if(scene==='jelly')view.paint(seconds,yaw,pitch,pulse)
  else {
    const ray=scene==='ray'
    view.paint(scene,seconds,{
      pitch:pitch+(ray?.18:0),yaw,pulse,day:ray?.72:.96,
      zoom:(ray?.92:.94)*(1+pulse*.11),
      lift:.21
    })
  }
}
function tick(ms) {
  if(!live||frozen||document.hidden||$('dialog[open]')||!$('#fallback').hidden)return
  if(last)seconds+=Math.min(.08,(ms-last)/1000)
  last=ms
  paint()
  frameId=requestAnimationFrame(tick)
}
function resume() {
  cancelAnimationFrame(frameId)
  last=0
  if(!live||!$('#fallback').hidden)return
  paint()
  frameId=requestAnimationFrame(tick)
}
const moment=$('#moment')
function showMoment() {
  $('#frameNo').textContent=String(moment.value).padStart(3,'0')
}
moment.oninput=()=>{
  seconds=Number(moment.value)/24
  pulseAt=-10
  showMoment()
  paint()
}
function still(value) {
  frozen=value
  const action=(value?'Play':'Pause')+' scene'
  $('#freeze use').setAttribute('href',value?'#play':'#pause')
  $('#hint').hidden=frozen
  $('#timing').hidden=!frozen||!$('#fallback').hidden
  if(frozen) {
    const start=index===0?0:Math.max(0,Math.floor(seconds-8))
    moment.min=24*start
    moment.max=24*(start+(index===0?6:16))-1
    moment.value=Math.floor(24*(index===0?seconds%6:seconds))
    showMoment()
  }
  $('#freeze').title=action
  $('#freeze').setAttribute('aria-label',action)
  resume()
}
function needle(v) {
  $('#reading').textContent=(v/10).toFixed(1)
  slider.value=v
  slider.setAttribute('aria-valuetext',(v/10).toFixed(1)+' FM')
  $('.ruler').style.setProperty('--pos',(v-880)/2+'%')
}
function tune(i) {
  const s=stations[i], change=i!==index||!live
  index=i
  tuning=false
  live=true
  known.add(i)
  $('#intro').hidden=true
  $('#shore').hidden=true
  $('#now').hidden=false
  $('#water').hidden=false
  $('#moon').hidden=i!==0
  $('#sea').hidden=i===0
  receiver.classList.add('live')
  needle(s.frequency)
  slider.setAttribute('aria-valuetext',(s.frequency/10).toFixed(1)+' FM, '+s.name)
  mark.setAttribute('state','locked')
  $$('#presets button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.i)===i)))
  $('#title').textContent=s.name
  $('#band').textContent='Station 0'+(i+1)+' / '+(s.frequency/10).toFixed(1)+' FM'
  $('#bonus').hidden=known.size<3
  $('#notice').textContent=s.name+(known.size===3?'. Fourth transmission available.':'')
  listen(s.track)
  if(change) {
    seconds=[.8,1.4,2.9][i]
    yaw=pitch=0
    pulseAt=-10
    if(soundOn)blip(440+110*i,.25)
  }
  try {
    if(i===0)jelly??=buildJelly($('#moon'))
    else water??=initOcean($('#sea'))
    $('#fallback').hidden=true
    size()
    still(frozen)
  } catch(error) {
    console.warn('Unable to draw the selected station',error)
    $('#fallback').hidden=false
    $('#timing').hidden=$('#hint').hidden=true
  }
  $('#freeze').hidden=$('#capture').hidden=$('#movie').hidden=!$('#fallback').hidden
}
function home(e) {
  e?.preventDefault()
  cancelAnimationFrame(frameId)
  live=false
  movieJob?.abort()
  setSound(false)
  $('#intro').hidden=$('#shore').hidden=false
  $('#now').hidden=$('#water').hidden=true
  receiver.classList.remove('live')
  mark.setAttribute('state','off')
  $('#start').focus({preventScroll:true})
}
function seek(value) {
  if(!tuning||Math.floor(Number($('#reading').textContent))!==Math.floor(value/10))blip(1490,.034)
  tuning=true
  needle(value)
  mark.setAttribute('state','seeking')
}
function settle() {
  if(!tuning)return
  const distance=stations.map(s=>Math.abs(Number(slider.value)-s.frequency))
  tune(distance.indexOf(Math.min(...distance)))
}
slider.oninput=()=>seek(Number(slider.value))
slider.onchange=settle
slider.onblur=settle
slider.onpointercancel=settle
slider.onkeydown=e=>{
  const keys={ArrowRight:index+1,ArrowLeft:index-1,ArrowDown:index-1,ArrowUp:index+1,Home:0,End:2,PageUp:index+1,PageDown:index-1}
  if(e.key in keys){e.preventDefault();tune((keys[e.key]+3)%3)}
}
const dial=$('#dial')
let start
dial.onpointerdown=e=>{
  start=[e.clientX,e.clientY,+slider.value]
  dial.setPointerCapture(e.pointerId)
}
dial.onpointermove=e=>{
  if(!start||!dial.hasPointerCapture(e.pointerId))return
  const change=e.clientX-start[0]+start[1]-e.clientY
  if(Math.abs(change)>3)seek(Math.round(880+200*clamp((start[2]-880+change)/200)))
}
dial.onpointerup=()=>tuning?settle():tune(index)
dial.onpointercancel=()=>{tuning=false;needle(stations[index].frequency);mark.setAttribute('state','off')}
dial.onclick=e=>{if(!e.detail)tune(index)}
$('#home').onclick=$('#back').onclick=home
$('#start').onclick=()=>{tune(index);$('#freeze').focus({preventScroll:true})}
$$('#presets button').forEach(button=>button.onclick=()=>tune(Number(button.dataset.i)))
$('#freeze').onclick=()=>still(!frozen)
reduced.onchange=()=>{
  still(reduced.matches)
  if(reduced.matches) {
    clearInterval(poemTimer)
    $('#poem').classList.remove('reading')
  }
}
addEventListener('resize',()=>{
  if(live&&$('#fallback').hidden){size();paint()}
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)player?.pause()
  else if(soundOn&&(!$('dialog[open]')||$('#reverseStory').open))listen(track)
  resume()
})

const gesture=$('#gesture')
let drag
gesture.onpointerdown=e=>{
  drag=[e.clientX,e.clientY,yaw,pitch]
  gesture.setPointerCapture(e.pointerId)
}
gesture.onpointermove=e=>{
  if(!gesture.hasPointerCapture(e.pointerId))return
  yaw=drag[2]+(e.clientX-drag[0])*4/gesture.clientWidth
  pitch=max(-1.55,min(1.55,drag[3]+(e.clientY-drag[1])*3/gesture.clientHeight))
  if(frozen)paint()
}
gesture.onpointerup=e=>{
  if(!drag||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>7)return
  gesturePulse()
}
$('#capture').onclick=()=>{
  const canvas=active(), filename=stations[index].track
  size(true)
  paint()
  canvas.toBlob(blob=>{
    if(!blob){$('#notice').textContent='Unable to save this frame.';return}
    const link=document.createElement('a')
    link.download='low-tide-'+filename+'.png'
    link.href=URL.createObjectURL(blob)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),2000)
    $('#notice').textContent='Still saved.'
  })
  size()
  paint()
}

const movie=$('#movie'), movieText=$('#movie span'), lastClip=$('#lastClip')
let movieJob,movieTimer
movie.onclick=async ()=>{
  if(movieJob){movieJob.abort();return}
  const station=stations[index], soundTime=soundOn?player.currentTime:null
  const rect=active().getBoundingClientRect()
  const scale=cameraEdge/Math.max(rect.width,rect.height)
  const even=value=>2*Math.round(value*scale/2)
  movieJob=new AbortController()
  clearTimeout(movieTimer)
  movie.title='Cancel movie export'
  movie.setAttribute('aria-label',movie.title)
  movie.setAttribute('aria-busy','true')
  $('#movie use').setAttribute('href','#exit')
  $('#notice').textContent='Saving a 6-second movie '+(soundTime===null?'without sound.':'with station music.')
  try {
    const blob=await makeMovie({
      station,time:seconds,yaw,pitch,pulseAt,soundTime,width:even(rect.width),height:even(rect.height)
    },movieJob.signal,percent=>{movieText.textContent=percent+'%'})
    const url=URL.createObjectURL(blob)
    if(lastClip.href)URL.revokeObjectURL(lastClip.href)
    lastClip.href=url
    lastClip.download='low-tide-'+station.track+'.mp4'
    lastClip.title='Save '+station.name+' again '+(soundTime===null?'without sound':'with music')
    lastClip.setAttribute('aria-label',lastClip.title)
    $('#lastClip span').textContent={bell:'Jelly',school:'Shoal',eclipse:'Ray'}[station.track]
    lastClip.hidden=false
    lastClip.click()
    movieText.textContent='Ready'
    $('#notice').textContent=station.name+' movie ready. '+lastClip.title+'.'
  } catch(error) {
    const cancelled=movieJob.signal.aborted
    const unsupported=!window.VideoEncoder||!window.VideoFrame||!Uint8Array.fromBase64
    movieText.textContent=cancelled?'6s clip':unsupported?'Still only':'Retry'
    $('#notice').textContent=cancelled?'Movie cancelled.':unsupported?'This browser can only save a still.':'Unable to save this movie. Try again.'
    if(!cancelled)console.warn('Unable to save movie',error)
  } finally {
    movieJob=null
    movie.removeAttribute('aria-busy')
    movie.title='Save a 6-second movie (M)'
    movie.setAttribute('aria-label','Save a 6-second movie')
    $('#movie use').setAttribute('href','#movieCamera')
    movieTimer=setTimeout(()=>{movieText.textContent='6s clip'},2500)
  }
}

const shots=[
  ['shore','Landfall','The receiver rests on wet black rocks in the morning surf.'],
  ['touch','Contact','A moon jelly catches on the handle of the sinking radio.'],
  ['drift','Lift','Air escapes from the speaker under a glowing jelly.'],
  ['veil','Veil','Light passes through a bell onto the orange housing.'],
  ['dusk','Night watch','The light is still on as night falls.'],
  ['portrait','The crossing','A gull crosses the bay in the last light.']
]
let shot=0
function selectPhoto(i) {
  shot=(i+shots.length)%shots.length
  const [key,name,alt]=shots[shot]
  if($('#plate').getAttribute('src')==='plates/'+key+'.png')return
  $('#plate').style.visibility='hidden'
  $('#plate').onload=()=>{$('#plate').style.visibility='visible'}
  $('#plate').src=$('#original').href='plates/'+key+'.png'
  $('#plate').alt=alt
  $('#credit').textContent='0'+(shot+1)+' / 0'+shots.length+'   '+name
}
$('#prev').onclick=()=>selectPhoto(shot-1)
$('#next').onclick=()=>selectPhoto(shot+1)

let backward=false,poemTimer,wasPlaying=false
const film=$('#cinema video')
const localFiles=location.protocol==='file:'
if (localFiles) {
  for (const a of $$('#original,#saveFilm')) {
    a.removeAttribute('download')
    a.target='_blank'
    a.rel='noopener'
    a.querySelector('use').setAttribute('href','#out')
  }
  $('#original').title='Open original photograph'
  $('#original').setAttribute('aria-label',$('#original').title)
  $('#saveFilm span').textContent='Open'
}
function verse() {
  const lines=backward?[...broadcast].reverse():broadcast
  const poem=$('#poem')
  clearInterval(poemTimer)
  poem.replaceChildren(...lines.map(line=>{
    const p=document.createElement('p')
    p.textContent=line
    return p
  }))
  $('#turn span').textContent=backward?'Play forward':'Play in reverse'
  $('#turn svg').classList.toggle('rev',!backward)
  poem.classList.toggle('reading',!reduced.matches)
  if(!silent){
    listen(backward?'return':'outbound')
    player.currentTime=0
  }
  if(reduced.matches)return
  const started=performance.now()
  let current=-1
  function step(){
    const time=soundOn?(player.ended?16:player.currentTime):(performance.now()-started)/1000
    const line=Math.floor(time/2)
    if(line===current)return
    current=line
    for(const [n,p] of Array.from(poem.children).entries())p.classList.toggle('lit',n===line)
    if(line>=lines.length) {
      clearInterval(poemTimer)
      poem.classList.remove('reading')
    }
  }
  step()
  poemTimer=setInterval(step,90)
}
$('#turn').onclick=()=>{backward=!backward;verse()}
function playCut(short) {
  const path=short?'media/teaser.mp4':'media/low-tide.mp4'
  $('#cinema').classList.toggle('short',short)
  $('#movieName small').textContent=short?'00:24':'01:28'
  $('#cut').textContent=short?'Film · 1:28':'Trailer · 0:24'
  $('#saveFilm').href=path
  $('#saveFilm').setAttribute('aria-label',(localFiles?'Open ':'Save ')+(short?'trailer':'film'))
  if(film.getAttribute('src')!==path) {
    film.poster=short?'plates/portrait.png':'plates/dusk.png'
    film.src=path
  }
  film.currentTime=0
  film.play().catch(e=>{if(e.name!=='AbortError')$('#notice').textContent='Press play to start the film.'})
}
$('#cut').onclick=()=>playCut(!$('#cinema').classList.contains('short'))
function openPanel(id) {
  const panel=$('#'+id)
  const prior=$('dialog[open]')
  if(prior){
    if(prior.id==='cinema')film.pause()
    prior.close()
  }
  else wasPlaying=soundOn
  player?.pause()
  cancelAnimationFrame(frameId)
  panel.showModal()
  if(id==='cinema') {
    film.muted=silent
    playCut(false)
  }
  if(id==='album')selectPhoto(shot)
  if(id==='reverseStory'){backward=false;verse()}
}
$$('button[data-open]').forEach(b=>b.onclick=()=>openPanel(b.dataset.open))
$$('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$$('dialog').forEach(panel=>{
  panel.onclose=()=>{
    if(panel.id==='cinema')film.pause()
    if(panel.id==='reverseStory'){clearInterval(poemTimer);setSound(false)}
    if(!$('dialog[open]')){
      if(wasPlaying)listen(stations[index].track)
      resume()
    }
  }
  panel.onclick=e=>{
    const rect=panel.getBoundingClientRect()
    if(e.target===panel&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))panel.close()
  }
})
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if($('#album').open){
    if(e.key==='ArrowLeft')selectPhoto(shot-1)
    if(e.key==='ArrowRight')selectPhoto(shot+1)
    return
  }
  if($('dialog[open]'))return
  if(e.key==='Escape'&&live)return home()
  if((e.target===slider||e.target===moment)&&e.key.startsWith('Arrow'))return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')tune((index+(e.key==='ArrowRight'?1:2))%3)
  if(!live||!$('#fallback').hidden)return
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault()
    pitch+=e.key==='ArrowUp'?.24:-.24
    paint()
  }
  if(e.key.toLowerCase()==='p')still(!frozen)
  if(e.key.toLowerCase()==='s')$('#capture').click()
  if(!e.repeat&&e.key.toLowerCase()==='m')movie.click()
  if(e.key.toLowerCase()==='r')gesturePulse()
})
function gesturePulse(){
  pulseAt=seconds
  blip([659,880,330][index],.81)
  if(frozen)paint()
}
