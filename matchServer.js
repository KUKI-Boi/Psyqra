import { WebSocketServer } from 'ws'
import { randomBytes, randomUUID } from 'node:crypto'
import { verifiedPlayer, recordRankedMatch } from './rankedServer.js'
import { makePassage, newRound, stroke } from './src/lib/typingEngine.js'
import { MATCHMAKING } from './src/lib/constants.js'
import { recordRound } from './src/lib/roundRecording.js'

function send(player, data) {
  if (player.readyState === 1) player.send(JSON.stringify(data))
}

function duel(a,b,ranked = false) {
  const players = [a,b]
  const id = randomUUID()
  const start = Date.now()+3000
  let text = makePassage('common',24)
  const rounds = players.map(()=>({...newRound({text,battle:true,pace:0}),started:start}))
  let phase = 'countdown'
  let remaining = 3
  function broadcast(reason, winner) {
    const scores = rounds.map(({index,hp,errors,wrong})=>({index,hp,errors,wrong}))
    const elapsed = Math.min(120000, Math.max(0, Date.now() - start))
    const recordings = reason ? rounds.map(round=>recordRound(round,{elapsed})) : null
    players.forEach((p,i)=>send(p,{phase,text,remaining,you:scores[i],opponent:scores[1-i],
      reason,result:reason ? winner===0?'Draw':winner===(i? -1:1)?'Victory':'Defeat':undefined,
      recordings:recordings ? {player:recordings[i],opponent:recordings[1-i]} : undefined}))
  }
  async function finish(reason,winner) {
    if (phase === 'finished') return
    clearInterval(clock)
    phase='finished'
    if (ranked && Date.now() >= start && rounds.every(round=>round.events.length > 0)) {
      try {
        const ratings = await recordRankedMatch(id, players.map(p=>p.identity), winner)
        reason += ' · Elo '+ratings.join(' / ')
      } catch { reason += ' · Rating update unavailable' }
    }
    players.forEach(p=>{p.duel=null;p.identity=null})
    broadcast(reason,winner)
  }
  const clock=setInterval(()=>{
    const now=Date.now()
    const next=Math.ceil((start-now)/1000)
    if((next>0?next:120+next)===remaining)return
    phase='playing'
    if(next>0)phase='countdown'
    remaining=next>0?next:120+next
    if(remaining<=0) return finish('Time expired',Math.sign(rounds[0].hp-rounds[1].hp || rounds[0].index-rounds[1].index))
    broadcast()
  },100)
  players.forEach((p,i)=>{
    p.waiting=false
    p.duel={
      leave:()=>finish('Opponent left',i?1:-1),
      type(key){
        const now=Date.now()
        if(phase!=='playing'||now>=start+120000)return
        if (ranked && rounds[i].events.length >= 30 &&
            now - start - rounds[i].events.at(-30)[0] < 1000) return
        const other=rounds[1-i]
        const r=stroke({...rounds[i],botHp:other.hp},key,now)
        rounds[i]=r
        other.hp=r.botHp
        if(r.outcome)return finish(r.sudden?'Sudden death decided the duel':'Duel complete',(r.outcome==='Victory'?1:-1)*(i?-1:1))
        if(r.sudden && !other.sudden){
          text=r.text
          Object.assign(other,{text,index:0,sudden:true,suddenStart:r.suddenStart,
            suddenEventIndex:other.events.length,wrong:false})
        }
        broadcast()
      }
    }
  })
  broadcast()
}

export function attachMatches({httpServer}) {
  if(!httpServer)return
  const wss=new WebSocketServer({noServer:true,maxPayload:8192})
  httpServer.on('upgrade',(req,socket,head)=>{
    if(req.url!=='/match-socket')return
    const origin = req.headers.origin
    const allowedOrigins = (process.env.MATCH_ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean)
    if (origin?.split('//')[1] !== req.headers.host && !allowedOrigins.includes(origin)) return socket.destroy()
    wss.handleUpgrade(req,socket,head,p=>wss.emit('connection',p))
  })
  const queue=new Set()
  const rooms = new Map()
  function pair(){
    const now=Date.now()
    for(const a of queue){
      const b=Array.from(queue).find(p=>p!==a && Boolean(p.identity)===Boolean(a.identity) &&
        (!p.identity || p.identity.uid!==a.identity.uid) && (p.band===a.band ||
        now-Math.min(a.since,p.since)>=MATCHMAKING.INITIAL_SEARCH_RADIUS_MS))
      if(b){
        queue.delete(a)
        queue.delete(b)
        duel(a,b,Boolean(a.identity))
      }
    }
  }
  const timer=setInterval(pair,500)
  const heartbeat=setInterval(()=>{
    for(const p of wss.clients){
      if(p.pending)p.terminate()
      else {p.pending=true;p.ping()}
    }
  },10000)
  httpServer.once('close',()=>{
    clearInterval(timer)
    clearInterval(heartbeat)
    for(const p of wss.clients)p.terminate()
    wss.close()
  })
  wss.on('connection',p=>{
    p.on('pong',()=>{p.pending=false})
    p.on('error',()=>p.terminate())
    p.on('close',()=>{
      queue.delete(p)
      if (p.room) rooms.delete(p.room)
      p.duel?.leave()
    })
    let windowStart=Date.now(),count=0
    p.on('message',async raw=>{
      let msg=raw.toString()
      if(Date.now()-windowStart>=1000){windowStart=Date.now();count=0}
      if(++count>60)return p.close(1008)
      if (p.verifying) return
      if (!p.duel && !queue.has(p) && !p.room && msg.startsWith('ranked ')) {
        const [,band,token] = msg.split(' ')
        if (!['Beginner','Intermediate','Advanced'].includes(band)) return p.close(1008)
        p.verifying = true
        try { p.identity = await verifiedPlayer(token) }
        catch { send(p,{phase:'rank-error'}); return p.close(1008) }
        finally { p.verifying = false }
        if (p.readyState !== 1) return
        msg = band
      }
      if(p.duel){
        if(msg.length===1)p.duel.type(msg)
      } else if (queue.has(p) || p.room) {
        return
      } else if (msg === 'room:create') {
        let code
        do { code = randomBytes(4).toString('hex').toUpperCase() } while (rooms.has(code))
        rooms.set(code, p)
        p.room = code
        send(p, {phase:'private', code})
      } else if (/^room:join:[0-9A-F]{8}$/.test(msg)) {
        const code = msg.slice(10)
        const host = rooms.get(code)
        if (!host || host.readyState !== 1) return send(p, {phase:'unavailable'})
        rooms.delete(code)
        host.room = null
        duel(host, p)
      } else if(['Beginner','Intermediate','Advanced'].includes(msg)){
        p.since=Date.now()
        p.band=msg
        queue.add(p)
        send(p,{phase:'waiting'})
        pair()
      }
    })
  })
}
