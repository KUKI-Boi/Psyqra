import { useRef, useState, useEffect, useCallback } from 'react'

export default function useKeyboard({enabled=true}={}) {
  const pressedKeysRef = useRef(new Set())
  const sources = useRef(new Map())
  const releases = useRef(new Map())
  const [active,setActive] = useState([])
  const change = useCallback((source,code)=>{
    const held = sources.current
    if (code) held.set(source,code)
    else if (!held.delete(source)) return
    const keys = pressedKeysRef.current
    const current = new Set(held.values())
    if (code) {
      clearTimeout(releases.current.get(code))
      releases.current.delete(code)
      keys.add(code)
    }
    // Keep very quick taps visible through at least one render frame.
    for (const key of keys) {
      if (!current.has(key) && !releases.current.has(key)) {
        releases.current.set(key,setTimeout(()=>{
          keys.delete(key)
          releases.current.delete(key)
        },75))
      }
    }
    setActive([...current])
  },[])
  useEffect(()=>{
    if (!enabled) return
    const heldSources = sources.current
    const heldKeys = pressedKeysRef.current
    const timers = releases.current
    const reset = ()=>{
      timers.forEach(clearTimeout)
      timers.clear()
      sources.current.clear()
      pressedKeysRef.current.clear()
      setActive([])
    }
    const down = e=>{
      if (!enabled || e.repeat) return
      change(e.code,e.code)
    }
    const up = e=>change(e.code)
    const release = e=>change(e.pointerId)
    const events = {keydown:down,keyup:up,pointerup:release,pointercancel:release,blur:reset}
    for(const [name,fn] of Object.entries(events)) window.addEventListener(name,fn)
    return ()=>{
      heldSources.clear()
      heldKeys.clear()
      timers.forEach(clearTimeout)
      for(const [name,fn] of Object.entries(events)) window.removeEventListener(name,fn)
    }
  },[enabled,change])
  return {pressedKeysRef,active,press:(code,id)=>change(id,code)}
}
