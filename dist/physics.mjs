// Positions stay in canvas percentages so resizing and undo preserve composition.
export function physics(canvas,objects,getItems){
  let frame,last
  function animate(now){
    frame=0
    if(objects.hidden)return
    const dt=Math.min(.04,(now-last)/1000)
    last=now
    const w=canvas.clientWidth,h=canvas.clientHeight
    let running=false
    getItems().forEach((o,i)=>{
      if(!o.flight&&!o.spin)return
      const el=objects.children[i]
      if(!el)return
      const r=o.spin?Math.min(Math.hypot(el.offsetWidth,el.offsetHeight)/2,Math.min(w,h)/2-4):0
      const a=(r||el.offsetWidth/2)+3,b=(r||el.offsetHeight/2)+3
      let x=o.x*w/100,y=o.y*h/100
      if(o.flight){
        o.vy+=h*2.8*dt
        x+=o.vx*dt
        y+=o.vy*dt
        if(x<a||x>w-a)o.vx=x<a?Math.abs(o.vx):-Math.abs(o.vx)
        if(y<b)o.vy=Math.abs(o.vy)
        if(y>=h-b){
          if(o.flight==='bounce')o.vy=-h*1.55
          else{
            o.vy=-Math.abs(o.vy)*.48
            o.vx*=.65
            if(Math.abs(o.vy)<h*.13)o.flight=null
          }
        }
      }
      if(o.spin)o.angle=((o.angle||0)+dt*145)%360
      x=Math.max(a,Math.min(w-a,x))
      y=Math.max(b,Math.min(h-b,y))
      o.x=x/w*100
      o.y=y/h*100
      el.style.left=x+'px'
      el.style.top=y+'px'
      el.style.transform='translate(-50%,-50%) rotate('+(o.angle||0)+'deg)'
      running ||= !!(o.spin||o.flight)
    })
    if(running)frame=requestAnimationFrame(animate)
  }
  function resume(){
    if(!frame){last=performance.now();frame=requestAnimationFrame(animate)}
  }
  function apply(action,targets){
    targets.forEach((o,i)=>{
      if(action==='spin')o.spin=true
      if(action==='freeze'||action==='drop'){
        o.spin=false
        o.angle=0
        o.flight=null
      }
      if(action==='bounce'||action==='drop'){
        o.flight=action
        o.vx=action==='drop'?0:Math.min(260,canvas.clientWidth*.32)*(i%2?-1:1)
        o.vy=action==='drop'?0:-canvas.clientHeight
      }
    })
    resume()
  }
  return {resume,apply}
}
