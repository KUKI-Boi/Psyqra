import { HEALTH } from './constants.js'

export const packs = {
  common: 'house garden river light bridge window morning quiet street road open table chair dream water breeze',
  literary: 'lantern meadow whisper twilight amber drift wander horizon velvet moonlit echo breath silver distant',
  technical: 'array function buffer stream socket kernel render object packet cache binary async thread runtime',
  speed: 'go up if we on run jet mix tap sun win key fox zip row cut',
  endurance: 'understanding transformation architecture extraordinary consistency imagination concentration determination'
}

export function makePassage(pack, count) {
  const words = packs[pack].split(' ')
  return Array.from({length:count},()=>words[Math.floor(Math.random()*words.length)]).join(' ')
}

export function newRound({text,battle=false,pace=45,seconds=0}) {
  return {text,initialText:text,battle,pace,seconds,started:null,elapsed:0,index:0,correct:0,errors:0,
    events:[],streak:0,dirty:false,wrong:false,recovered:false,hp:100,botHp:100,botIndex:0,
    sudden:false,outcome:'',notice:''}
}

function finishPassage(state) {
  if (!state.battle) return {...state,outcome:'Practice complete'}
  if (Math.abs(state.hp-state.botHp)>HEALTH.SUDDEN_DEATH_THRESHOLD)
    return {...state,outcome:state.hp>state.botHp?'Victory':'Defeat',notice:'Passage ended. Higher health wins.'}
  return {...state,sudden:true,text:'strike',index:0,botIndex:0,suddenStart:state.elapsed,
    suddenEventIndex:state.events.length,
    wrong:false,notice:'Sudden death. Type strike before the bot. One mistake ends the duel.'}
}

export function tick(round,now) {
  if(round.started===null || round.outcome) return round
  const elapsed=Math.max(round.elapsed,now-round.started)
  if(round.seconds && elapsed>=round.seconds*1000)
    return {...round,elapsed:round.seconds*1000,outcome:'Time up'}
  const state={...round,elapsed}
  if(!state.battle) return state
  const since=elapsed-(state.suddenStart||0)
  const botIndex=Math.min(state.text.length,Math.floor(since*state.pace/12000))
  if(state.sudden && botIndex===state.text.length)
    return {...state,botIndex,outcome:'Defeat',notice:'The bot finished the tiebreaker first.'}
  if(!state.sudden && botIndex>state.botIndex){
    const completed=state.text.slice(state.botIndex,botIndex).split(' ').length-1
      + Number(botIndex===state.text.length)
    state.hp=Math.max(0,state.hp-completed*3)
  }
  state.botIndex=botIndex
  if(!state.hp) return {...state,outcome:'Defeat',notice:'Your health reached zero.'}
  if(botIndex===state.text.length){
    state.elapsed=state.text.length*12000/state.pace
    const result=finishPassage(state)
    return result.sudden ? tick(result,now) : result
  }
  return state
}

export function stroke(round,key,now) {
  if(round.outcome || key.length!==1) return round
  const state=tick({...round,started:round.started??now},now)
  if(state.outcome || (state.sudden && !round.sudden)) return state
  const expected=state.text[state.index]
  state.events=[...state.events,[Math.round(state.elapsed),expected,key===expected]]
  if(key!==expected){
    state.errors++
    state.dirty=true
    state.wrong=true
    state.streak=0
    if(state.battle && state.errors>HEALTH.ERROR_BUFFER) state.hp=Math.max(0,state.hp-6)
    if(state.battle) state.notice=state.errors<=2?'Mistake buffered.':'Mistake · −6 health'
    if(state.sudden || !state.hp) return {...state,outcome:'Defeat'}
    return state
  }
  state.correct++
  state.index++
  state.wrong=false
  if(state.sudden && state.index===state.text.length) return {...state,outcome:'Victory',notice:'You won sudden death.'}
  if(key===' ' || state.index===state.text.length){
    state.streak=state.dirty?0:state.streak+1
    state.dirty=false
    if(state.battle && !state.sudden){
      state.botHp=Math.max(0,state.botHp-3)
      state.notice='Word landed · −3 opponent health'
      if(!state.recovered && state.streak>=HEALTH.STREAK_THRESHOLD){
        state.hp=Math.min(100,state.hp+HEALTH.STREAK_RECOVERY)
        state.recovered=true
        state.notice='10 perfect words · health restored'
      }
      if(!state.botHp) return {...state,outcome:'Victory'}
    }
  }
  return state.index===state.text.length ? finishPassage(state) : state
}
