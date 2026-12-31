export function typography(panel,update){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let words=[],mode=false,playing=false,animations=[],previous=0
  function draw(list,focus=-1,live=false){
    panel.hidden=!mode
    if(!mode)return
    while(panel.children.length>list.length)panel.lastChild.remove()
    list.forEach((word,i)=>{
      if(panel.firstElementChild?.tagName==='SMALL')panel.replaceChildren()
      const el=panel.children[i]||panel.appendChild(document.createElement('span'))
      if(el.textContent!==word.text){
        el.textContent=word.text
        if(!playing&&!reduced.matches)el.animate([{opacity:.1,transform:'translateY(.18em) scale(.91)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})
      }
      el.className=i===focus?'accent':live&&i>=words.length?'draft':''
    })
    if(!list.length){
      const prompt=document.createElement('small')
      prompt.textContent='Speak or type a phrase…'
      panel.replaceChildren(prompt)
    }
    let px=Math.min(104,panel.clientWidth*.12,panel.clientHeight*.34)
    panel.style.fontSize=px+'px'
    while((panel.scrollHeight>panel.clientHeight||panel.scrollWidth>panel.clientWidth)&&px>12){
      px*=.90
      panel.style.fontSize=px+'px'
    }
  }
  function stop(){
    for(const a of animations)a.cancel()
    animations=[]
    playing=false
  }
  function show(on){
    stop()
    mode=on
    draw(words)
    update()
  }
  function clear(){words=[];previous=0;show(true)}
  function append(batch){
    if(!batch?.length)return
    stop()
    const shift=words.length&&batch[0].start<previous?previous+.35-batch[0].start:0
    for(const w of batch){
      const start=w.start+shift
      words.push({text:w.text,start,end:w.end+shift})
      previous=w.end+shift
    }
    words=words.slice(-24)
    draw(words,words.length-1)
    update()
  }
  function replay(){
    if(!words.length)return false
    stop()
    mode=playing=true
    panel.hidden=false
    draw(words)
    update()
    // Lay out the entire line before revealing any word, so earlier words stay still.
    const origin=words[0].start
    const timeline=document.timeline.currentTime
    const schedule=(el,frames,options)=>{
      const animation=el.animate(frames,options)
      if(timeline!==null)animation.startTime=timeline
      animations.push(animation)
      return animation
    }
    Array.from(panel.children).forEach((el,i)=>{
      el.getAnimations().forEach(a=>a.cancel())
      const delay=Math.round((words[i].start-origin)*1000)
      const duration=Math.max(80,Math.round((words[i].end-words[i].start)*1000))
      schedule(el,[{opacity:0,transform:reduced.matches?'none':'translateY(.15em) scale(.92)'},{opacity:1,transform:'none'}],
        {delay,duration:reduced.matches?1:Math.min(135,duration),fill:'backwards',easing:'ease-out'})
      schedule(el,[{color:'var(--accent)'},{color:'var(--accent)'}],{delay,duration})
    })
    const end=animations.at(-1)
    end.onfinish=()=>{
      if(animations.at(-1)!==end)return
      stop()
      draw(words)
      update()
    }
    return true
  }
  function preview(batch){
    if(!mode||playing||!batch?.length)return
    if(/^(repl|play back|clear|canvas|stop|exit|start over|new phrase)/i.test(batch[0].text))return
    draw([...words,...batch].slice(-24),-1,true)
  }
  new ResizeObserver(()=>{if(mode&&!playing)draw(words)}).observe(panel)
  return {show,clear,append,replay,preview,get active(){return mode},get playing(){return playing},get length(){return words.length}}
}
