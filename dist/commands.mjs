export const colors={blue:'#497fdc',red:'#ed604e',green:'#72ad42',yellow:'#f5cf37',pink:'#ec8fb8',purple:'#9675d9',orange:'#eb9134',black:'#24352c',white:'#fff'}
const shape='circle|triangle|square'
const tint=Object.keys(colors).join('|')
const target='(?:(?:the |my )?(it|this|that|shape|text|'+shape+'))'
export function parse(input){
  const raw=input.trim().replace(/[.!?]+$/,'').replace(/^please\s+/i,'')
  const s=raw.toLowerCase().replace(/[,;:]/g,'').replace(/\s+/g,' ').trim()
  const motion=s.match(/^(?:make (it|everything|them|them all) (bounce|spin)|(?:start )?(bounce|spin|drop|freeze|stop)(?: (it|everything|all|them|them all|moving|motion|spinning|bouncing))?)$/)
  if(motion){
    const action=motion[2]||motion[3]
    return {action:action==='stop'?'freeze':action,all:!['it'].includes(motion[1]||motion[4])}
  }
  let m=raw.match(/^(?:add|write|put|create) (?:the )?(?:words?|text)[:,]?\s+(.+)$/i)
  if(m)return {action:'add',type:'text',text:m[1].replace(/^build in (sixty|60)$/i,'Build in 60').slice(0,120),color:'black'}
  if(/^(clear|reset)( (the )?canvas)?$/.test(s))return {action:'clear'}
  if(/^undo( that)?$/.test(s))return {action:'undo'}
  m=s.match(new RegExp('^(?:add|make|create|draw|put) (?:a |an )?(?:('+tint+') )?('+shape+')$'))
  if(m)return {action:'add',type:m[2],color:m[1]||'blue'}
  for(const [action,pattern] of [
    ['size','(?:make )?'+target+' (bigger|larger|smaller)'],
    ['move','(?:move|shift) '+target+' (?:to (?:the )?)?(left|right|up|down)'],
    ['color','(?:make|change|turn|colou?r) '+target+' (?:to )?('+tint+')'],
    ['delete','(?:delete|remove) '+target]
  ]){
    m=s.match(new RegExp('^'+pattern+'$'))
    if(m)return {action,target:m[1],value:m[2]}
  }
  if(/^(delete|remove)$/.test(s))return {action:'delete'}
  if(/^(bigger|larger|smaller)$/.test(s))return {action:'size',value:s}
  if(/^(move|shift) (left|right|up|down)$/.test(s))return {action:'move',value:s.split(' ')[1]}
  return null
}

export function spoken(text){
  if(/\b(no|never|not|don't|don’t|dont|cancel)\b/i.test(text))return []
  if(/^(add|write|put|create) (the )?(words?|text)\b/i.test(text))return [text]
  return text.split(/(?:[,;.!?]\s+|\s+(?:and |and then |then ))(?=(?:add|change|move|make|draw|turn|create|shift|write)\b)/i)
    .map(s=>s.replace(/^and (a|an) /i,'add $1 ').replace(/^(make (?:it|the circle|the square|the triangle)) bitter[.!?]*$/i,'$1 bigger'))
}
