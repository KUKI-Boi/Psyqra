import { useEffect, useState } from 'react'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { Link } from 'react-router-dom'
import { db } from '../lib/firebase'
import './arena.css'

export default function LeaderboardPage() {
  const [rows,setRows] = useState(null)
  const [failed,setFailed] = useState(false)
  useEffect(()=>onSnapshot(query(collection(db,'rankings'),orderBy('elo','desc'),limit(50)),
    snapshot=>setRows(snapshot.docs.map(doc=>({id:doc.id,...doc.data()}))),
    ()=>setFailed(true)),[])
  return <main className="arena results"><header><Link to="/">← TypeBattle</Link><Link to="/matchmaking">Battle</Link><Link to="/profile">Profile</Link></header>
    <section><h1>Leaderboard</h1><p>Top 50 players by ranked duel rating.</p>
      {failed ? <p role="alert">Rankings are unavailable.</p> : !rows ? <p>Loading rankings…</p> :
        rows.length ? <ol className="rank-list">{rows.map(row=><li key={row.id}><b>{row.name}</b> · {row.rank} · {row.elo} Elo</li>)}</ol> :
        <p>The first completed ranked duel will appear here.</p>}
      <Link className="arena-action" to="/matchmaking">Play a duel →</Link>
    </section></main>
}
