const movieFps=24, movieSeconds=6

async function makeMovie({station,time,yaw,pitch,pulseAt,width,height,soundTime},signal,progress) {
  const canvas=document.createElement('canvas')
  const view=station.scene==='jelly'?buildJelly(canvas):initOcean(canvas)
  const samples=[], keys=[], count=movieSeconds*movieFps
  let config, failure, encoder
  try {
    view.size(width,height)
    encoder=new VideoEncoder({
      output(chunk,metadata) {
        if(Math.round(chunk.timestamp*movieFps/1e6)!==samples.length)failure=new Error('Missing or reordered frame')
        if(metadata.decoderConfig)config=metadata.decoderConfig.description
        if(chunk.type==='key')keys.push(samples.length+1)
        const bytes=new Uint8Array(chunk.byteLength)
        chunk.copyTo(bytes)
        samples.push(bytes)
      },
      error(error){failure=error}
    })
    encoder.configure({
      codec:'avc1.640032',avc:{format:'avc'},width,height,framerate:movieFps,
      bitrate:Math.round(width*height*8),latencyMode:'realtime'
    })
    // The camera runs on frame numbers, independent of the live radio and the speed of this Mac.
    for(let i=0;i<count;i++) {
      if(i%3===0||encoder.encodeQueueSize>4) {
        progress(Math.floor(i*100/count))
        await new Promise(requestAnimationFrame)
      }
      signal.throwIfAborted()
      if(failure)throw failure
      if(view.renderer.getContext().isContextLost())throw new Error('Lost the drawing surface')
      paintView(view,station.scene,time+i/movieFps,yaw,pitch,pulseAt)
      const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/movieFps)})
      try {encoder.encode(frame,{keyFrame:i%movieFps===0})}
      finally {frame.close()}
    }
    await encoder.flush()
    signal.throwIfAborted()
    if(failure||!config?.byteLength||samples.length!==count||keys[0]!==1||view.renderer.getContext().isContextLost())
      throw failure||new Error('Incomplete movie')
    return movieFile(width,height,config,samples,keys,station.track,soundTime)
  } finally {
    if(encoder&&encoder.state!=='closed')encoder.close()
    view.renderer.dispose()
    view.renderer.forceContextLoss()
  }
}

// MP4 with one chunk per track. The 48 kHz clock also represents each video frame exactly.
function movieFile(width,height,config,video,keys,track,soundTime) {
  const rate=48000, duration=rate*movieSeconds
  function words(...values) {
    const view=new DataView(new ArrayBuffer(values.length*4))
    values.forEach((v,i)=>view.setUint32(i*4,v))
    return view
  }
  function box(type,...parts) {
    const body=new Blob(parts)
    return new Blob([words(body.size+8),type,body])
  }
  const matrix=words(65536,0,0,0,65536,0,0,0,1073741824)
  const file=box('ftyp','isom',words(512),'isomiso2avc1mp41')
  const header=box('mvhd',words(0,0,0,rate,duration,65536,0x01000000,0,0),matrix,words(0,0,0,0,0,0,3))
  const data=box('dinf',box('dref',words(0,1),box('url ',words(1))))
  function makeTrack(samples,entry,offset,edits) {
    const isAudio=!!edits, n=samples.length, step=isAudio?1024:rate/movieFps
    const tkhd=box('tkhd',words(7,0,0,isAudio?2:1,0,duration,0,0,0,isAudio?0x01000000:0),
      matrix,words(isAudio?0:width<<16,isAudio?0:height<<16))
    const trim=isAudio?box('edts',box('elst',words(0,edits.length,...edits.flat()))):''
    const mdhd=box('mdhd',words(0,0,0,rate,n*step,0x55c40000))
    const handler=box('hdlr',words(0,0),isAudio?'soun':'vide',words(0,0,0),isAudio?'Sound\0':'Video\0')
    const media=isAudio?box('smhd',words(0,0)):box('vmhd',words(1,0,0))
    const table=box('stbl',
      box('stsd',words(0,1),entry),
      box('stts',words(0,1,n,step)),
      isAudio?'':box('stss',words(0,keys.length,...keys)),
      box('stsc',words(0,1,1,n,1)),
      box('stsz',words(0,0,n,...samples.map(s=>s.byteLength))),
      box('stco',words(0,1,offset)),
      // Each AAC sample needs its preceding packet. Without this, macOS skips 44 ms.
      isAudio?box('sgpd',words(1<<24),'roll',words(2,1),new Uint8Array([255,255])):'',
      isAudio?box('sbgp',words(0),'roll',words(1,n,1)):'')
    return box('trak',tkhd,trim,box('mdia',mdhd,handler,box('minf',media,data,table)))
  }
  const avc=box('avc1',words(0,1,0,0,0,0,width<<16|height,0x480000,0x480000,0),
    new Uint8Array([0,1]),new Uint8Array(32),words(0x0018ffff),box('avcC',config))
  const offset=file.size+8, frames=new Blob(video)
  const tracks=[makeTrack(video,avc,offset)]
  const audio=[]
  if(soundTime!==null) {
    const {entry,packets}=stationMusic[track]
    const length=(packets.length-1)*1024, edits=[]
    let start=Math.round(soundTime*rate)%length, left=duration
    // One lead-in packet primes the AAC decoder at the start and again if the song loops.
    while(left>0) {
      const count=Math.min(left,length-start)
      const first=Math.floor(start/1024), skip=1024+start%1024
      edits.push([count,audio.length*1024+skip,65536])
      const end=first+Math.ceil((count+skip)/1024)
      for(const packet of packets.slice(first,end))audio.push(Uint8Array.fromBase64(packet))
      left-=count
      start=0
    }
    tracks.push(makeTrack(audio,Uint8Array.fromBase64(entry),offset+frames.size,edits))
  }
  return new Blob([file,box('mdat',frames,...audio),box('moov',header,...tracks)],{type:'video/mp4'})
}
