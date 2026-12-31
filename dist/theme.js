(()=>{
  const system=matchMedia('(prefers-color-scheme: dark)')
  const key='say-it-theme'
  let choice
  try{choice=localStorage.getItem(key)}catch{}
  function sync(){
    const dark=choice?choice==='dark':system.matches
    document.documentElement.classList.toggle('dark',dark)
    const button=document.getElementById('theme')
    if(button){
      button.setAttribute('aria-pressed',String(dark))
      button.title=dark?'Switch to light mode':'Switch to dark mode'
    }
  }
  sync()
  system.addEventListener('change',sync)
  document.addEventListener('DOMContentLoaded',()=>{
    sync()
    document.getElementById('theme').onclick=()=>{
      choice=document.documentElement.classList.contains('dark')?'light':'dark'
      sync()
      try{localStorage.setItem(key,choice)}catch{}
    }
  })
})()
