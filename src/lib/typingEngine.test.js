import test from 'node:test'
import assert from 'node:assert/strict'
import {newRound,stroke,tick} from './typingEngine.js'
import {recordRound,replayFrame} from './roundRecording.js'

test('third mistake damages health, ten clean words heal once',()=>{
  const text=Array(24).fill('a').join(' ')
  let state=newRound({text,battle:true})
  for(let i=0;i<3;i++){
    state=stroke(state,'x',i)
    assert.equal(state.hp,i===2?94:100)
  }
  for(const key of 'a '.repeat(11)) state=stroke(state,key,3)
  assert.equal(state.hp,100)
  assert.equal(state.recovered,true)
  state=stroke(state,'x',4)
  for(const key of 'a '.repeat(11)) state=stroke(state,key,5)
  assert.equal(state.hp,94)
})
test('same health at finish starts a fresh sudden death passage',()=>{
  let state=stroke(newRound({text:'a',battle:true}),'a',0)
  assert.equal(state.text,'strike')
  assert.equal(stroke(state,'z',10).outcome,'Defeat')
  assert.equal(tick(state,1700).outcome,'Defeat')
  for(const key of 'strike')state=stroke(state,key,100)
  assert.equal(state.outcome,'Victory')
})
test('delayed timer resolves both the passage and tiebreaker',()=>{
  const state=stroke(newRound({text:'hello',battle:true}),'h',100)
  assert.equal(tick(state,10000).outcome,'Defeat')
})
test('timed practice clamps the clock and excludes late keys',()=>{
  let state=stroke(newRound({text:'abc',seconds:15}),'a',100)
  state=stroke(state,'b',15101)
  assert.equal(state.elapsed,15000)
  assert.equal(state.index,1)
  assert.equal(state.outcome,'Time up')
})

test('replay switches passages at sudden death and masks private practice text',()=>{
  let battle=stroke(newRound({text:'a',battle:true}),'a',100)
  battle=stroke(battle,'s',100)
  assert.deepEqual(replayFrame(recordRound(battle),0),
    {passage:'strike',index:1,errors:0,wrong:false,suddenDeath:true})
  const practice=stroke(stroke(newRound({text:'secret'}),'x',100),'s',120)
  const recording=recordRound(practice,{mask:true})
  assert.deepEqual(recording.events,[[0,'',false],[20,'',true]])
  assert.equal(recording.passage,'••••••')
  assert.equal(replayFrame(recording,0).wrong,true)
  assert.equal(replayFrame(recording,20).index,1)
})
