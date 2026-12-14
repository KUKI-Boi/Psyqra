import { memo } from 'react'

export default memo(function ReplayAnalysis({ recording }) {
  const events = recording.events || []
  if (!events.length) return null
  const duration = Math.max(1, recording.elapsed || 0, events.at(-1)[0])
  const count = Math.min(24, Math.ceil(duration / 1000))
  let cursor = 0
  let correct = 0
  const misses = new Map()
  const samples = Array.from({length:count}, (_,i) => {
    const end = duration * (i+1) / count
    while (cursor < events.length && events[cursor][0] <= end) {
      const [,key,hit] = events[cursor++]
      if (hit) correct++
      else if (key) misses.set(key, (misses.get(key) || 0) + 1)
    }
    return Math.round(correct * 12000 / end)
  })
  const peak = Math.max(1,...samples)
  const hottest = Math.max(1,...misses.values())
  return <section className="replay-analysis">
    <h3>WPM over time</h3>
    <div className="replay-bars" role="img" aria-label={'Cumulative speed, peak '+peak+' WPM, final '+samples.at(-1)+' WPM'}>
      {samples.map((value,i)=><i key={i} style={{height:Math.max(2,100*value/peak)+'%'}}
        title={((i+1)*duration/count/1000).toFixed(1)+'s · '+value+' WPM'}/>)}
    </div>
    <small>0s — {(duration/1000).toFixed(1)}s</small>
    {misses.size>0 && <><h3>Error heatmap</h3>
      <div className="error-keyboard" aria-hidden="true">
        {['1234567890','qwertyuiop','asdfghjkl','zxcvbnm',' '].map(row=><div key={row}>
          {[...row].map(key=>{
            const hits = misses.get(key) || 0
            return <kbd key={key} style={{backgroundColor:hits ? 'rgb(165 82 160 / '+(.22+.72*hits/hottest)+')' : undefined}}>
              {key===' '?'Space':key.toUpperCase()}
            </kbd>
          })}
        </div>)}
      </div>
      <ul>{[...misses].sort((a,b)=>b[1]-a[1]).map(([key,hits])=>
        <li key={key}><kbd>{key===' '?'Space':key.toUpperCase()}</kbd> × {hits}</li>)}</ul>
    </>}
  </section>
})
