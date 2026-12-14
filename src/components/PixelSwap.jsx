import { useLayoutEffect, useRef, useState } from 'react'
import { Routes, useLocation } from 'react-router-dom'
import './PixelSwap.css'

// Route-sized adaptation of React Bits' PixelSwap. Each square reveals the
// corresponding piece of the incoming page over the previous page.
function reveal(layer, origin, finish, returningHome) {
  const width = layer.clientWidth
  const height = window.innerHeight
  const x = origin?.x ?? width / 2
  const y = origin?.y ?? height / 2
  const reach = Math.hypot(Math.max(x,width-x),Math.max(y,height-y)) || 1
  const wave = returningHome ? 135 : 400
  const growthTime = returningHome ? 140 : 350
  let size = returningHome ? 80 : 48
  while (Math.ceil(width/size)*Math.ceil(height/size)>600) size++
  const tiles = []
  for (let top=0;top<height;top+=size) {
    for (let left=0;left<width;left+=size) {
      const cx=left+size/2, cy=top+size/2
      const distance=Math.hypot(cx-x,cy-y)/reach
      tiles.push({cx,cy,delay:wave*(distance*.8+Math.random()*.2)})
    }
  }
  const start=performance.now()
  let frame
  function paint(now) {
    const elapsed=now-start
    if(elapsed>=wave+growthTime){finish();return}
    let path=''
    for(const {cx,cy,delay} of tiles){
      const t=Math.min(1,(elapsed-delay)/growthTime)
      if(t<=0) continue
      const growth=1-Math.exp(-6*t)*Math.cos(5*t)
      const half=(size/2+.7)*growth
      path+='M'+(cx-half).toFixed(1)+' '+(cy-half).toFixed(1)+'h'+(2*half).toFixed(1)+'v'+(2*half).toFixed(1)+'h-'+(2*half).toFixed(1)+'Z'
    }
    layer.style.clipPath=path ? 'path("'+path+'")' : 'inset(100%)'
    frame=requestAnimationFrame(paint)
  }
  paint(start)
  return ()=>cancelAnimationFrame(frame)
}

export default function PixelSwap({children,renderHome}) {
  const location=useLocation()
  const [pages,setPages]=useState({current:location,previous:null,visitedHome:location.pathname==='/'})
  const incoming=useRef(null)
  const click=useRef(null)
  if(pages.current.pathname!==location.pathname){
    const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches && CSS.supports('clip-path','path("M0 0h1v1Z")')
    setPages({current:location,previous:animate ? pages.current : null,visitedHome:pages.visitedHome || location.pathname==='/'})
  }
  useLayoutEffect(()=>{
    const record=event=>{
      click.current=event.detail ? {x:event.clientX,y:event.clientY,time:performance.now()} : null
    }
    window.addEventListener('click',record,true)
    return ()=>window.removeEventListener('click',record,true)
  },[])
  useLayoutEffect(()=>{
    if(!pages.previous) return
    const layer=incoming.current
    const origin=click.current
    click.current=null
    const finish=()=>{
      layer.style.clipPath=''
      setPages(last=>last===pages ? {...last,previous:null} : last)
    }
    const startPoint=origin && performance.now()-origin.time<500 ? origin : null
    const stop=reveal(layer,startPoint,finish,pages.current.pathname==='/')
    window.addEventListener('resize',finish,{once:true})
    return ()=>{

      stop?.()
      layer.style.clipPath=''
      window.removeEventListener('resize',finish)
    }
  },[pages])
  useLayoutEffect(()=>{window.scrollTo(0,0)},[location.pathname])
  const visiblePages=[pages.previous,location].filter(Boolean)
  // Keep the WebGL host at one DOM position across navigation.
  const layers=pages.visitedHome
    ? [{pathname:'/'}, ...visiblePages.filter(page=>page.pathname!=='/')] : visiblePages
  return <div className="pixel-swap">
    {layers.map(page=>{
      const outgoing=page.pathname===pages.previous?.pathname
      const parked=!outgoing && page.pathname!==location.pathname
      return <div key={page.pathname} ref={outgoing||parked?null:incoming}
        className={'pixel-page'+(outgoing?' outgoing':'')+(parked?' parked':pages.previous&&!outgoing?' revealing':'')}
        inert={outgoing||parked} aria-hidden={outgoing||parked||undefined}>
        {page.pathname==='/' ? renderHome(location.pathname==='/') : <Routes location={page}>{children}</Routes>}
      </div>
    })}
  </div>
}
