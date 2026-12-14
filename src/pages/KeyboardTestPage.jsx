import TypingBorder from '../components/TypingBorder'
import { Link } from 'react-router-dom'
import { useRef, useState } from 'react'
import KeyboardScene from '../three/LazyKeyboard'
import usePerformanceTier from '../three/usePerformanceTier'
import useKeyboard from '../hooks/useKeyboard'
import { KEY_POSITIONS } from '../three/keyboardLayout'
import './keyboard.css'

const camera = [0,15,15]
const plain = "`1234567890-=[]\\;',./"
const shifted = '~!@#$%^&*()_+{}|:"<>?'

export default function KeyboardTestPage() {
  const {tier,isDetecting,setManualTier,resetTier} = usePerformanceTier()
  const {pressedKeysRef,active,press} = useKeyboard()
  const field = useRef()
  const [orbit,setOrbit] = useState(false)
  const [idle,setIdle] = useState(false)
  const [caps,setCaps] = useState(false)
  const [shift,setShift] = useState(false)
  const [count,setCount] = useState(0)

  function type(code,id) {
    press(code,id)
    const input = field.current
    input.focus({preventScroll:true})
    if (code==='CapsLock') return setCaps(!caps)
    if (code.startsWith('Shift')) return setShift(!shift)
    let start = input.selectionStart, end = input.selectionEnd
    let value = KEY_POSITIONS[code].label
    const upper = shift || active.includes('ShiftLeft') || active.includes('ShiftRight')
    if (code==='Backspace' || code==='Delete') {
      if(start===end) {
        if(code==='Backspace') start=Math.max(0,start-1)
        else end=Math.min(input.value.length,end+1)
      }
      value=''
    } else if(code==='Enter') value='\n'
    else if(code==='Space') value=' '
    else if(code==='Tab') value='\t'
    else if(code.startsWith('Key')) value=upper!==caps ? value : value.toLowerCase()
    else if(plain.includes(value) && value) value=upper ? shifted[plain.indexOf(value)] : value
    else return
    setShift(false)
    input.setRangeText(value,start,end,'end')
    setCount(input.value.length)
    if(input.selectionEnd===input.value.length) input.scrollTop=input.scrollHeight
  }

  return <main className="lab">
    <header>
      <Link to="/"><svg width="34" height="28" viewBox="0 0 34 28" fill="currentColor" aria-hidden="true"><path d="M7 3h26l-3 6H4zm-4 9h10L7 25H0zm14 0h12l-3 6H14zm-4 9h11l-2 4H11z"/></svg>TypeBattle</Link>
      <span>Keyboard lab</span>
      <select aria-label="Rendering quality" value={tier||''} onChange={e=>{
        if(e.target.value==='auto') return resetTier()
        setOrbit(false)
        setManualTier(e.target.value)
        field.current.focus()
      }}>
        <option value="auto">Auto detect</option><option value="high">3D · High</option><option value="low">3D · Low</option><option value="css">2D · Flat</option>
      </select>
    </header>
    <section className="stage">
      {isDetecting ? 'Loading keyboard…' : <KeyboardScene key={String(orbit)} tier={tier} pressedKeysRef={pressedKeysRef}
        onPress={orbit ? undefined : type} showEnvironment={false} cameraPosition={camera} showControls={orbit} idleMotion={idle}/>}
    </section>
    <footer>
      <div className="tools">
        <strong>{[caps && 'Caps',shift && 'Shift',...active].filter(Boolean).join(' + ') || 'Ready'}</strong>
        {tier!=='css' && <>
          <button aria-pressed={idle} onClick={()=>{setIdle(!idle);field.current.focus()}}>Idle motion</button>
          <button aria-pressed={orbit} onClick={()=>{setOrbit(!orbit);field.current.focus()}}>{orbit?'Reset view':'Free camera'}</button>
        </>}
      </div>
      <TypingBorder radius={16} active={tier!==null && tier!=='css'}><div className="pad">
        <textarea autoFocus spellCheck={false} ref={field} aria-label="Typing area" placeholder={orbit ? "Drag to rotate, scroll to zoom. Reset view to click keys." : "Type on your keyboard or click the keys above…"}
          onChange={e=>setCount(e.target.value.length)}/>
        <small>{count} chars</small>
        <button onClick={()=>{field.current.value='';setCount(0);field.current.focus()}}>Clear</button>
      </div></TypingBorder>
    </footer>
  </main>
}
