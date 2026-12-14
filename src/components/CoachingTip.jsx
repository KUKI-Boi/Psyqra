import { useEffect, useRef, useState } from 'react'

const modelOptions = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
}

const responseConstraint = {
  type: 'object',
  properties: { tip: { type: 'string', maxLength: 320 } },
  required: ['tip'],
  additionalProperties: false,
}

export default function CoachingTip({ analysis }) {
  const [availability, setAvailability] = useState('checking')
  const [status, setStatus] = useState('idle')
  const [tip, setTip] = useState('')
  const [progress, setProgress] = useState(null)
  const active = useRef(null)
  const busy = status === 'preparing' || status === 'generating'

  useEffect(() => {
    let mounted = true
    async function check() {
      let state
      try { state = await globalThis.LanguageModel?.availability(modelOptions) } catch { state = null }
      if (mounted) setAvailability(state || 'unavailable')
    }
    check()
    return () => {
      mounted = false
      const request = active.current
      active.current = null
      request?.abort()
    }
  }, [])

  async function generate() {
    if (active.current) return
    const request = new AbortController()
    active.current = request
    setTip('')
    setProgress(null)
    setStatus('preparing')
    let session
    try {
      // Create directly from the button click so the browser can initiate a model download.
      session = await globalThis.LanguageModel.create({
        ...modelOptions,
        signal: request.signal,
        monitor(monitor) {
          monitor.addEventListener('downloadprogress', event => {
            if (active.current === request && event.total > 0)
              setProgress(Math.round(Math.min(1, event.loaded / event.total) * 100))
          })
        },
      })
      if (active.current !== request) return
      setAvailability('available')
      setStatus('generating')
      const data = {
        rounds: analysis.sample,
        measurements: analysis.evidence,
        trainingFocus: analysis.recommendation.title,
        exercise: analysis.recommendation.note,
      }
      const prompt = [
        'You are a concise typing coach. Give one practical cue to try during the suggested exercise.',
        'Use only the measurements below. Do not invent scores, comparisons, causes or guarantees.',
        'Use one or two short plain-English sentences. Return a JSON object with a single tip field.',
        JSON.stringify(data),
      ].join('\n')
      const raw = await session.prompt(prompt, { responseConstraint, signal: request.signal })
      if (active.current !== request) return
      const answer = JSON.parse(raw).tip
      if (typeof answer !== 'string' || !answer.trim() || answer.length > 320) throw new Error('Invalid coaching tip')
      setTip(answer.trim())
      setStatus('idle')
    } catch {
      if (active.current === request) setStatus('error')
    } finally {
      if (active.current === request) active.current = null
      session?.destroy()
    }
  }

  function cancel() {
    const request = active.current
    active.current = null
    request?.abort()
    setStatus('idle')
  }

  return <div className="coach-ai">
    <h2>AI tip</h2>
    {availability === 'unavailable' ? <p>This browser can show the training plan above. AI tips require a compatible browser with a local model.</p> :
      availability === 'checking' ? <p role="status">Checking for a local AI model…</p> : <>
        {tip ? <p role="status">{tip}</p> :
          <p>Generate a practice cue using your aggregate stats and your browser’s local model.</p>}
        {(availability === 'downloadable' || availability === 'downloading') && !busy &&
          <small>Your browser may download the model the first time.</small>}
        {status === 'error' && <p role="alert">The AI tip could not be generated. You can retry or use the training plan above.</p>}
        {busy ? <>
          <p role="status">{status === 'generating' ? 'Writing your tip…' :
            progress == null ? 'Preparing the model…' : 'Downloading model · ' + progress + '%'}</p>
          {status === 'preparing' && progress != null && <progress max="100" value={progress} aria-label="Model download" />}
          <button className="secondary" onClick={cancel}>Cancel</button>
        </> : <button className="secondary" onClick={generate}>{tip ? 'Generate another tip' : 'Generate AI tip'}</button>}
      </>}
  </div>
}
