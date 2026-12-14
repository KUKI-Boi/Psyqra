import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import WebSocket from 'ws'
import { attachMatches } from './matchServer.js'

test('private invite admits one friend, reports a full room and scores a departure', {timeout:6000}, async t => {
  const server = createServer()
  attachMatches({httpServer:server})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host = '127.0.0.1:' + server.address().port
  const sockets = Array.from({length:3}, () => new WebSocket('ws://'+host+'/match-socket',{origin:'http://'+host}))
  t.after(() => { sockets.forEach(socket => socket.terminate()); server.close() })
  await Promise.all(sockets.map(socket => once(socket,'open')))
  const [owner,friend,late] = sockets
  const next = async socket => JSON.parse((await once(socket,'message'))[0])
  owner.send('room:create')
  const {code} = await next(owner)
  assert.match(code,/^[0-9A-F]{8}$/)
  friend.send('room:join:'+code)
  const pair = await Promise.all([next(owner),next(friend)])
  assert.equal(pair[0].phase,'countdown')
  assert.equal(pair[0].text,pair[1].text)
  late.send('room:join:'+code)
  assert.equal((await next(late)).phase,'unavailable')
  owner.close()
  assert.equal((await next(friend)).result,'Victory')
})

test('different speeds widen, countdown blocks input and both players enter sudden death', {timeout:22000}, async t=>{
  const httpServer=createServer()
  attachMatches({httpServer})
  httpServer.listen(0,'127.0.0.1')
  await once(httpServer,'listening')
  const host='127.0.0.1:'+httpServer.address().port
  const connect=()=>new WebSocket('ws://'+host+'/match-socket',{origin:'http://'+host})
  const a=connect(), b=connect()
  t.after(()=>{a.terminate();b.terminate();httpServer.close()})
  const until=(ws,predicate)=>new Promise(resolve=>{
    function read(raw){
      const state=JSON.parse(raw)
      if(predicate(state)){
        ws.off('message',read)
        resolve(state)
      }
    }
    ws.on('message',read)
  })
  await Promise.all([once(a,'open'),once(b,'open')])
  const start=Date.now()
  a.send('Beginner')
  b.send('Advanced')
  const {text}=await until(a,s=>s.phase==='countdown')
  assert.ok(Date.now()-start>=7900)
  a.send(text[0])
  const live=await until(a,s=>s.phase==='playing')
  assert.equal(live.you.index,0)
  const sudden=until(b,s=>s.text==='strike')
  for(const key of text.slice(0,-1)){
    a.send(key)
    b.send(key)
    await new Promise(resolve=>setTimeout(resolve,21))
  }
  a.send(text.at(-1))
  assert.equal((await sudden).you.index,0)
  const result=until(a,s=>s.result)
  a.send('x')
  const final=await result
  assert.equal(final.result,'Defeat')
  assert.equal(final.recordings.player.passage,text)
  assert.equal(final.recordings.player.sudden.firstEvent,text.length)
  assert.equal(final.recordings.opponent.sudden.firstEvent,text.length-1)
  assert.equal(final.recordings.player.events.at(-1)[2],false)
})
