import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import TypingBorder from '../components/TypingBorder'
import { useAuth } from '../context/useAuth'
import { saveGuestMatch } from '../lib/sessionStorage'
import './arena.css'

export default function MatchmakingPage(){
  const { user }=useAuth()
  const socket=useRef(null)
  const field=useRef(null)
  const cursor=useRef(null)
  const [band,setBand]=useState('Intermediate')
  const [code,setCode]=useState(() => new URLSearchParams(location.search).get('room')?.toUpperCase() || '')
  const [game,setGame]=useState({})
  const [seconds,setSeconds]=useState(0)
  const {phase,you,opponent,text,remaining,result}=game
  const playing=phase==='playing'

  function disconnect(){
    const current=socket.current
    socket.current=null
    current?.close()
  }
  function leave(){
    disconnect()
    setGame({})
  }
  useEffect(()=>disconnect,[])
  useEffect(()=>{
    const mark=cursor.current
    if(!mark)return
    const box=mark.parentElement
    const offset=mark.getBoundingClientRect().top-box.getBoundingClientRect().top
    if(offset<0 || offset+mark.offsetHeight>box.clientHeight)
      box.scrollTop+=offset-box.clientHeight/2
  },[you?.index,text])
  useEffect(()=>{
    if(playing)field.current?.focus()
    if(phase!=='waiting')return
    const id=setInterval(()=>setSeconds(n=>n+1),1000)
    return ()=>clearInterval(id)
  },[playing,phase])

  function join(command = band){
    disconnect()
    setSeconds(0)
    setGame({phase:'connecting'})
    const socketUrl = import.meta.env.VITE_MATCH_SOCKET_URL ||
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/match-socket'
    const ws = new WebSocket(socketUrl)
    socket.current=ws
    ws.onopen=async ()=>{
      try {
        const message = command === 'ranked' ? 'ranked '+band+' '+await user.getIdToken() : command
        if(socket.current===ws && ws.readyState===WebSocket.OPEN)ws.send(message)
      } catch { if(socket.current===ws){disconnect();setGame({phase:'rank-error'})} }
    }
    ws.onmessage=e=>{
      if(socket.current!==ws)return
      const data=JSON.parse(e.data)
      if (data.phase === 'unavailable' || data.phase === 'rank-error') disconnect()
      if(data.result){
        disconnect()
        if(data.recordings){
          const summary={...data.recordings.player, opponent:data.recordings.opponent,
            mode:'online', format:'1 vs 1', createdAt:Date.now(), outcome:data.result, reason:data.reason}
          try{data.saved=saveGuestMatch(summary,user?.uid)}catch{data.saved=summary}
        }
      }
      setGame(data)
    }
    ws.onclose=()=>{
      if(socket.current===ws)setGame({phase:'offline'})
    }
  }
  function type(key){
    if(playing && key.length===1 && socket.current?.readyState===1)socket.current.send(key)
  }
  const lobby=!phase || phase==='offline' || phase==='unavailable' || phase==='rank-error'
  return <main className="arena battle-arena"><header>
    <Link onClick={disconnect} to="/">← TypeBattle</Link>
    <Link onClick={disconnect} to="/battle/bot">Battle a bot →</Link>
  </header><section>
    <h1 aria-live="polite">{result || (lobby?'Online battle':phase==='private'?'Waiting for your friend':phase==='waiting'?'Finding a rival':phase==='connecting'?'Connecting…':playing?text==='strike'?'Sudden death':'Live duel':'Starting in '+remaining)}</h1>
    {lobby ? <>
      {phase==='offline' && <p role="alert">Connection lost. Check your connection and try again.</p>}
      <p>Unranked · 1 vs 1 · 24 words</p>
      <p>Each word deals 3 damage. After two free mistakes, each error costs 6 HP. Higher health wins at the finish. Within 5 HP, race to type “strike” without a mistake.</p>
      <div className="options"><label>Your typing speed<select value={band} onChange={e=>setBand(e.target.value)}>
        <option value="Beginner">Under 40 WPM</option><option value="Intermediate">40–70 WPM</option><option value="Advanced">Over 70 WPM</option>
      </select></label></div>
      <button onClick={()=>join()}>Find opponent</button>
      {user && <button className="secondary" onClick={()=>join('ranked')}>Join ranked queue</button>}
      <p>{user ? 'Ranked games publish your display name and rating once both players have typed.' : 'Sign in on your profile to play ranked games.'} <Link to="/leaderboard">Leaderboard →</Link></p>
      {phase==='rank-error' && <p role="alert">Ranked sign-in is unavailable. Try again or play unranked.</p>}
      <h2>Play a friend</h2>
      <button className="secondary" onClick={()=>join('room:create')}>Create private room</button>
      <label>Room code<input value={code} maxLength={8} autoCapitalize="characters"
        onChange={event=>setCode(event.target.value.toUpperCase().trim())}/></label>
      <button disabled={!/^[0-9A-F]{8}$/.test(code)} onClick={()=>join('room:join:'+code)}>Join room</button>
      {phase==='unavailable' && <p role="alert">Room closed or already full.</p>}
    </> : <>
      {phase==='private' && <><p>Room code <strong>{game.code}</strong></p>
        <label>Share this invite link<input readOnly value={location.origin+'/matchmaking?room='+game.code}
          onFocus={event=>event.target.select()}/></label></>}
      {phase==='waiting' && <p>{seconds}s · {seconds<8?'Looking in your speed range':'Searching all speeds'}</p>}
      {you && <>
        <div className="fighters">{[you,opponent].map((p,i)=><div key={i}>
          <b>{i?'Opponent':'You'}</b><span>{p.hp} HP</span><progress value={p.hp} max="100"/>
          <small>{p.index} / {text.length} characters · {p.errors} errors</small>
        </div>)}</div>
        {!result && <>
          <TypingBorder radius={14}><div className="target" onClick={()=>field.current?.focus()}>
            <span>{text.slice(0,you.index)}</span><mark ref={cursor} className={you.wrong?'wrong':''}>{text[you.index]}</mark>{text.slice(you.index+1)}
          </div></TypingBorder>
          <TypingBorder className="entry-border"><input ref={field} disabled={!playing} aria-label="Type the highlighted character" placeholder={playing?'Type the highlighted character':'Get ready…'} autoComplete="off" autoCapitalize="off" spellCheck={false}
            onPaste={e=>e.preventDefault()} onDrop={e=>e.preventDefault()}
            onKeyDown={e=>{
              if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.key.length!==1)return
              e.preventDefault()
              if(!e.repeat)type(e.key)
            }} onChange={e=>{type(e.target.value);e.target.value=''}}/></TypingBorder>
          {playing && <p>{remaining}s left · {text==='strike'?'One mistake ends the duel.':'Ten perfect words restore up to 8 HP once.'}</p>}
        </>}
      </>}
      {result && <>
        <p>{game.reason}</p>
        {game.saved && <Link className="arena-action" to={'/results/'+(game.saved.id || 'current')}
          state={game.saved.id ? null : {result:game.saved}}>View results and replay →</Link>}
        <button onClick={()=>join()}>Find another opponent</button>
      </>}
      <button className="secondary" onClick={leave}>{result?'Change speed':you?'Leave duel':'Cancel'}</button>
    </>}
  </section></main>
}
