import TypingBorder from '../components/TypingBorder'
import { useAuth } from '../context/useAuth'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { makePassage, newRound, stroke, tick } from '../lib/typingEngine'
import { TEXT_PACKS } from '../lib/constants'
import { saveGuestMatch } from '../lib/sessionStorage'
import { recordRound } from '../lib/roundRecording'
import { coachingDrill } from '../lib/coaching'
import './arena.css'

export default function BattlePage({battle=true}) {
  const { user }=useAuth()
  const playerId=user?.uid
  const { kind, target }=useParams()
  const drill=useMemo(()=>battle ? null : coachingDrill(kind,target),[battle,kind,target])
  const [saved,setSaved]=useState(null)
  const [pack,setPack]=useState('common')
  const [format,setFormat]=useState('24 words')
  const [pace,setPace]=useState(45)
  const [custom,setCustom]=useState('')
  const [round,setRound]=useState(null)
  const field=useRef(null)
  const cursor=useRef(null)
  const recorded=useRef(false)
  const started=round?.started, outcome=round?.outcome
  useEffect(()=>{
    if(started==null || outcome) return
    const timer=setInterval(()=>setRound(s=>tick(s,performance.now())),90)
    return ()=>clearInterval(timer)
  },[started,outcome])
  const wpm=round?.elapsed ? Math.round(round.correct*12000/round.elapsed) : 0
  const accuracy=round?.correct || round?.errors ? Math.round(100*round.correct/(round.correct+round.errors)) : 100
  useEffect(()=>{
    if(outcome && !recorded.current){
      recorded.current=true
      const result={...recordRound(round,{mask:!drill && pack==='custom'}),
        mode:battle?'battle':'practice',outcome,reason:round.notice,createdAt:Date.now(),
        pack:drill?'coach':pack,format:drill?'Coach drill · '+drill.label:battle?pace+' WPM bot':pack==='custom'?'Custom':format}
      let savedResult
      try{savedResult=saveGuestMatch(result,playerId)}catch{savedResult=result}
      setSaved(savedResult)
    }
  },[outcome,battle,pack,format,pace,round,drill,playerId])
  useEffect(()=>{
    cursor.current?.scrollIntoView({block:'nearest'})
  },[round?.index])
  function start(){
    const seconds=!drill && !battle && format.endsWith('seconds') && pack!=='custom' ? parseInt(format):0
    const count=battle?24:seconds?1500:parseInt(format)
    const text=drill?.text ?? (pack==='custom'?custom.trim().replace(/\s+/g,' '):makePassage(pack,count))
    if(!text) return
    setSaved(null)
    recorded.current=false
    setRound(newRound({text,battle,pace,seconds}))
    requestAnimationFrame(()=>field.current?.focus())
  }
  function enter(key){
    const now=performance.now()
    setRound(s=>stroke(s,key,now))
  }
  const name=battle?'Typing duel':drill?'Coach drill':'Typing practice'
  return <main className={battle ? 'arena battle-arena' : 'arena practice-arena'}><header><Link to="/">← TypeBattle</Link><Link to="/matchmaking">Online</Link><Link to="/results">Results</Link><Link to={battle?'/practice':'/battle/bot'}>{battle?'Practice':'Battle a bot'} →</Link></header>
    <section><h1>{outcome || name}</h1>
    {!round ? drill ? <>
      <small className="practice-drill">{drill.label}</small>
      <p>Type the 12 words at your own pace. Your first keystroke starts the clock.</p>
      <button onClick={start}>Start drill</button>
      <Link className="practice-exit" to="/practice">Regular practice →</Link>
    </> : <>
      <p>{battle?'Race the bot through 24 words. Each completed word deals 3 damage. The first two mistakes are free, then each costs 6 health. Ten perfect words in a row restore up to 8 health once.':'Choose a passage and type at your own pace. Your first keystroke starts the clock.'}</p>
      <div className="options"><label>Text pack<select value={pack} onChange={e=>setPack(e.target.value)}>{TEXT_PACKS.map(p=><option value={p.id} key={p.id}>{p.label}</option>)}{!battle && <option value="custom">Custom text</option>}</select></label>
      {battle ? <label>Opponent speed<select value={pace} onChange={e=>setPace(Number(e.target.value))}>{[30,45,60,90].map(n=><option value={n} key={n}>{n} WPM</option>)}</select></label>:
      pack!=='custom' && <label>Test length<select value={format} onChange={e=>setFormat(e.target.value)}>{['12 words','24 words','50 words','15 seconds','30 seconds','60 seconds','120 seconds'].map(v=><option key={v}>{v}</option>)}</select></label>}</div>
      {pack==='custom' && <><label htmlFor="custom-passage">Your passage</label><TypingBorder className="entry-border"><textarea id="custom-passage" maxLength={4000} value={custom} onChange={e=>setCustom(e.target.value)}/></TypingBorder></>}
      <button disabled={pack==='custom' && !custom.trim()} onClick={start}>{battle?'Start duel':'Start practice'}</button>
    </> : <>
      <div className="metrics">{[[wpm,'WPM'],[accuracy+'%','Accuracy'],[round.errors,'Errors'],[(round.seconds?Math.max(0,round.seconds-round.elapsed/1000):round.elapsed/1000).toFixed(1)+'s',round.seconds?'Remaining':'Elapsed']].map(([v,k])=><div key={k}><strong>{v}</strong><small>{k}</small></div>)}</div>
      {battle && <div className="fighters">{[['You',round.hp,round.index],['Bot · '+pace+' WPM',round.botHp,round.botIndex]].map(([label,hp,index])=><div key={label}><b>{label}</b><span>{hp} HP</span><progress aria-label={label+' health'} value={hp} max="100"/><small>{index} / {round.text.length} characters</small></div>)}</div>}
      {!outcome && <><TypingBorder radius={14}><div className="target" onClick={()=>field.current?.focus()}>
        <span>{round.text.slice(Math.max(0,round.index-140),round.index)}</span><mark ref={cursor} className={round.wrong?'wrong':''}>{round.text[round.index]}</mark>{round.text.slice(round.index+1,round.index+320)}
      </div></TypingBorder><TypingBorder className="entry-border"><input ref={field} aria-label="Type the highlighted character" placeholder="Type the highlighted character here" autoComplete="off" autoCapitalize="off" spellCheck={false} onPaste={e=>e.preventDefault()} onDrop={e=>e.preventDefault()} onKeyDown={e=>{
        if(e.ctrlKey || e.metaKey || e.altKey || e.key.length!==1 || e.isComposing)return
        e.preventDefault()
        if(!e.repeat)enter(e.key)
      }} onChange={e=>{const key=e.target.value;e.target.value='';if(key.length===1)enter(key)}}/></TypingBorder></>}
      <p role="status">{round.notice || (started==null?'Start typing to begin.':outcome?'Round finished.':round.streak+' perfect words in a row')}</p>
      {outcome && saved && <Link className="arena-action" to={'/results/'+(saved.id || 'current')}
        state={saved.id ? null : {result:saved}}>View results and replay →</Link>}
      {outcome && <button onClick={start}>{battle?'Rematch':'Try again'}</button>}
      <button className="secondary" onClick={()=>setRound(null)}>{outcome?(drill?'Drill setup':'Change settings'):'End round'}</button>
    </>}</section></main>
}
