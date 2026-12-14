import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { env } from 'node:process'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import WebSocket from 'ws'
import { attachMatches } from './matchServer.js'
import { nextRatings } from './rankedServer.js'

test('Elo rewards an upset more than a predicted win and preserves an even draw',()=>{
  assert.deepEqual(nextRatings(1000,1000,0),[1000,1000])
  assert.deepEqual(nextRatings(1000,1000,1),[1016,984])
  assert.ok(nextRatings(800,1200,1)[0] > 816)
})

const emulated = env.GCLOUD_PROJECT === 'demo-typebattle' &&
  env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:9099' && env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:8080'

test('verified players finish a ranked duel and receive server-owned leaderboard entries',
  {skip:!emulated,timeout:30000}, async t=>{
    const server=createServer()
    attachMatches({httpServer:server})
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const host='127.0.0.1:'+server.address().port
    const sockets=[]
    t.after(()=>{sockets.forEach(socket=>socket.terminate());server.close()})
    async function player() {
      const response=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:randomUUID()+'@example.test',password:'local-emulator-only',returnSecureToken:true}),
      })
      assert.ok(response.ok)
      const account=await response.json()
      const socket=new WebSocket('ws://'+host+'/match-socket',{origin:'http://'+host})
      sockets.push(socket)
      await once(socket,'open')
      return {socket,...account}
    }
    function until(socket,predicate) {
      return new Promise(resolve=>{
        const listener=raw=>{
          const message=JSON.parse(raw)
          if(predicate(message)){socket.off('message',listener);resolve(message)}
        }
        socket.on('message',listener)
      })
    }
    const [a,b]=await Promise.all([player(),player()])
    const live=until(a.socket,state=>state.phase==='playing')
    for(const p of [a,b]) p.socket.send('ranked Beginner '+p.idToken)
    const {text}=await live
    const typed=until(a.socket,state=>state.you?.index===1 && state.opponent?.index===1)
    a.socket.send(text[0]);b.socket.send(text[0])
    await typed
    const finished=until(a.socket,state=>state.result)
    b.socket.close()
    assert.equal((await finished).result,'Victory')
    const url='http://127.0.0.1:8080/v1/projects/demo-typebattle/databases/(default)/documents/rankings/'+a.localId
    const ranking=await fetch(url)
    assert.equal(ranking.status,200)
    assert.equal(Number((await ranking.json()).fields.elo.integerValue),1016)
    const forged=await fetch(url,{method:'PATCH',headers:{Authorization:'Bearer '+a.idToken,'Content-Type':'application/json'},
      body:JSON.stringify({fields:{elo:{integerValue:'9000'}}})})
    assert.equal(forged.status,403)
  })
