import {parse,colors,spoken} from './commands.mjs'
import {wireVoice} from './voice.mjs'
const $=id=>document.getElementById(id)
const canvas=$('canvas'), objects=$('objects'), history=[]
import {physics} from './physics.mjs'
import {typography} from './words.mjs'
let items=[],nextId=0
const motionEngine=physics(canvas,objects,()=>items)
const captions=typography($('words'),render)
function render(){
  objects.hidden=captions.active
  const nodes=new Map(Array.from(objects.children,el=>[Number(el.dataset.id),el]))
  for(const [id,el] of nodes)if(!items.some(o=>o.id===id))el.remove()
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
  if(!captions.active)items.forEach((o,i)=>{
    const el=nodes.get(o.id)||objects.insertBefore(document.createElement('div'),objects.children[i]||null)
    el.dataset.id=o.id
    el.dataset.color=o.color
    const old=el.getBoundingClientRect()
    el.motion?.cancel()
    el.style.transform='translate(-50%,-50%) rotate('+(o.angle||0)+'deg)'
    el.className='object '+o.type
    const text=o.type==='text'
    el.textContent=o.text||''
    const w=canvas.clientWidth,h=canvas.clientHeight
    const size=Math.min(o.size,w-12,h-12)
    Object.assign(el.style,{width:text?'max-content':size+'px',height:text?'auto':size+'px',
      fontSize:size+'px',color:colors[o.color],background:text?'transparent':colors[o.color]})
    if(text)el.style.fontSize=Math.floor(size*Math.min(1,(w-16)/Math.max(1,el.offsetWidth)))+'px'
    const clamp=(v,n,d)=>Math.max(d/2+4,Math.min(n-d/2-4,v*n/100))+'px'
    el.style.left=clamp(o.x,w,el.offsetWidth)
    el.style.top=clamp(o.y,h,el.offsetHeight)
    const box=el.getBoundingClientRect()
    if(motion&&!o.spin&&!o.flight&&box.width&&box.height){
      const x=old.x-box.x+(old.width-box.width)/2,y=old.y-box.y+(old.height-box.height)/2
      const from=old.width?'translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+old.width/box.width+','+old.height/box.height+')':'translate(-50%,-50%) scale(.75)'
      if(!nodes.has(o.id)||x||y||old.width!==box.width||old.height!==box.height)
        el.motion=el.animate([{transform:nodes.has(o.id)?from:'translate(-50%,-50%) scale(.75)',opacity:nodes.has(o.id)?1:0},{transform:'translate(-50%,-50%)',opacity:1}],{duration:320,easing:'cubic-bezier(.18,.82,.25,1)'})
    }
  })
  $('tools').hidden=captions.active||(!history.length&&!items.length)
  motionEngine.resume()
  $('undo').disabled=!history.length
  $('clear').disabled=!items.length
  const last=items.at(-1)
  const moving=items.some(o=>o.flight==='bounce'||o.spin)
  const multiple=items.length>1
  const tint=last?.color==='purple'?'Make it green':'Make it purple'
  const motionTip=multiple?'Bounce all':'Make it bounce'
  const list=captions.active
    ? [captions.playing?'Stop replay':captions.length?'Replay my words':'Try a sample','Canvas mode',...(captions.length?['New phrase']:[])]
    : !last ? ['Add a blue square','Draw a red triangle','Add text Hello','Caption mode']
    : moving ? ['Freeze',tint,'Drop everything','Caption mode']
    : [motionTip,tint,last.type==='text'?'Spin it':last.type==='circle'?'Add a square':'Add a circle','Caption mode']
  const example=captions.active?'Build in 60':list[0]
  const field=$('command')
  const compact=matchMedia('(max-width: 510px)').matches
  const cue=compact&&!last?'Add a square':compact&&example==='Make it bounce'?'Bounce it':example
  field.placeholder=captions.active?'Type a phrase…':'Try “'+cue+'”'
  if(field.dataset.mode!==String(captions.active)){
    field.value=''
    field.dataset.mode=String(captions.active)
  }
  field.setAttribute('aria-label',captions.active?'Caption phrase':'Canvas command')
  field.dataset.example=example
  if($('guide').matches(':popover-open'))guide()
  const tray=$('suggestions')
  if(tray.dataset.list!==list.join()){
    tray.scrollLeft=0
    tray.dataset.list=list.join()
    tray.replaceChildren(...list.map(label=>{
      const b=document.createElement('button')
      b.textContent=label
      b.onclick=()=>{
        $('heard').textContent=''
        if($('state').hasAttribute('data-error'))field.value=''
        run(label)
      }
      return b
    }))
  }
  $('empty').style.display=items.length||captions.active?'none':'flex'
  $('count').textContent=items.length+' OBJECT'+(items.length===1?'':'S')
}
function message(s,error=false){
  $('state').toggleAttribute('data-error',error)
  $('state').textContent=s
}
const input=$('command')
function guide(){
  const groups=captions.active
    ? [['Phrase','Build in 60'],...(captions.length?[['Playback',captions.playing?'Stop replay':'Replay my words','New phrase']]:[]),['Exit','Canvas mode']]
    : [['Create','Add a blue square','Draw a red triangle'],['More','Add a circle','Add text Hello'],
       ...(items.length?[
         ['Edit','Move it right','Make it bigger',items.at(-1).color==='red'?'Make it blue':'Make it red'],
         ['Motion',items.length>1?'Bounce all':'Make it bounce','Spin it','Drop all','Freeze'],
         ['Remove','Delete it','Clear canvas']]:[]),
       ['Mode','Caption mode']]
  if(!captions.active&&history.length)groups.push(['History','Undo'])
  const key=JSON.stringify(groups)
  if($('examples').dataset.key===key)return
  $('examples').dataset.key=key
  $('guide-note').textContent=captions.active
    ? 'Speak freely or type a phrase. Replay follows your speech rhythm. Typed words use even timing.'
    : 'Say a command or tap an example to edit it.'+(items.length?' “It” means the newest object.':' Add an object to see editing and motion commands.')
  $('examples').replaceChildren(...groups.map(([title,...labels])=>{
    const row=document.createElement('div')
    row.className='example-row'
    const name=document.createElement('span')
    name.textContent=title
    row.append(name)
    for(const label of labels){
      const b=document.createElement('button')
      b.type='button'
      b.textContent=label
      b.onclick=()=>{
        $('guide').hidePopover()
        input.value=label
        input.focus()
        input.select()
        message('')
      }
      row.append(b)
    }
    return row
  }))
}
$('guide').addEventListener('beforetoggle',e=>{if(e.newState==='open')guide()})
input.oninput=()=>{if($('state').hasAttribute('data-error'))message('')}

function run(raw,timed){
  const s=raw.trim().toLowerCase().replace(/[.,!?]+$/,'')
  if(/^(caption mode|captions|kinetic typography|word mode|start captions)$/.test(s)){
    captions.show(true)
    message('Speak or type a phrase, then try “Replay my words”.')
    return true
  }
  if(/^(canvas mode|back to canvas|exit captions|exit caption mode|stop captions)$/.test(s)){
    captions.show(false)
    message('')
    return true
  }
  if(/^(replay my words|replay|play it back|play back my words)$/.test(s)||(timed&&captions.active&&/^repl(oy|ay)ing my words$/.test(s))){
    if(!captions.replay())return message('Try Caption mode and speak first.')
    message('')
    return true
  }
  if(captions.active){
    if(s==='stop replay'){captions.show(true);message('');return true}
    if(['new phrase','clear','start over','clear words'].includes(s)){captions.clear();message('');return true}
    if(!s)return
    if(timed?.length){captions.append(timed);message('');return true}
    if(s==='try a sample')raw='Build in 60'
    captions.clear()
    captions.append(raw.trim().split(/\s+/).slice(0,24).map((text,i)=>({text,start:i*.42,end:i*.42+.34})))
    captions.replay()
    message('Typed sample · even timing')
    return true
  }
  const cmd=parse(raw)
  if(!cmd)return message('Command not recognized. Try “'+input.dataset.example+'”.',true)
  const {action,target,value,type,color,text}=cmd
  if(action==='undo'){
    if(!history.length)return message('Nothing to undo.')
    items=history.pop()
    render()
    message('Undid the last change.')
    return true
  }
  const idx=items.findLastIndex(o=>!target||['it','that','this'].includes(target)||o.type===target||(target==='shape'&&o.type!=='text'))
  const o=items[idx],before=structuredClone(items)
  if(action==='add'){
    const n=items.length
    items.push({id:++nextId,type,color,text,x:n? [50,30,70,50][n%4]:50,y:text&&n?78:48,size:text?36:100})
  }else if(action==='clear')items=[]
  else if(!o){
    const example=target==='text'?'Add text Hello':['circle','triangle','square'].includes(target)?'Add a '+target:'Add a blue square'
    return message('No matching object. Try “'+example+'”.',true)
  }
  else if(['bounce','spin','drop','freeze'].includes(action)){
    motionEngine.apply(action,cmd.all?items:[o])
  }
  else if(action==='delete')items.splice(idx,1)
  else if(action==='color')o.color=value
  else if(action==='size')o.size=Math.max(20,Math.min(260,o.size*(value==='smaller'?.75:1.3)))
  else if(action==='move'){
    const key=['left','right'].includes(value)?'x':'y'
    const el=objects.children[idx], margin=100*(key==='x'?(el.offsetWidth/2+4)/canvas.clientWidth:(el.offsetHeight/2+4)/canvas.clientHeight)
    o[key]=Math.max(margin,Math.min(100-margin,o[key]+(['right','down'].includes(value)?10:-10)))
  }
  if(JSON.stringify(before)===JSON.stringify(items))return message('No change.')
  history.push(before)
  if(history.length>50)history.shift()
  render()
  message(raw)
  return true
}
$('command-form').onsubmit=e=>{e.preventDefault();$('heard').textContent='';if(run(input.value))input.value='';else input.select()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('details'))$('stats').open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('stats').open=false})
$('clear').onclick=()=>run('Clear canvas')
$('undo').onclick=()=>run('Undo')
new ResizeObserver(render).observe(canvas)
render()
wireVoice((text,words)=>{
  if(captions.active)return run(text,words)
  const commands=spoken(text)
  if(!commands.length)message('Cancelled. Canvas unchanged.')
  const changed=commands.map(command=>run(command)).some(Boolean)
  if(changed&&!$('state').hasAttribute('data-error'))message('')
  return changed
},captions.preview)
