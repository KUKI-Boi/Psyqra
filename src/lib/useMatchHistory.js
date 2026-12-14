import { useEffect, useState } from 'react'
import { collection, doc, limit, onSnapshot, orderBy, query, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { getGuestMatches, pendingPrefix, subscribeToPersonalBest } from './sessionStorage'

const readLocal = uid => getGuestMatches().filter(round => (round.playerId ?? null) === uid)
const cacheKey = uid => 'typebattle_synced:' + encodeURIComponent(uid)

function cachedRounds(uid) {
  if (!uid) return []
  try {
    const records = JSON.parse(localStorage.getItem(cacheKey(uid)) || '[]')
    return records.filter(round => round?.playerId === uid)
  } catch { return [] }
}

export function useMatchHistory(uid) {
  const [view, setView] = useState(null)
  useEffect(() => {
    let closed = false
    let remote = cachedRounds(uid)
    let current = false
    let readFailed = false
    const writeFailures = new Set()
    let cloudBest = 0
    const uploading = new Set()
    const acknowledged = new Set(remote.map(round => round.id))
    const rounds = uid && collection(db, 'users', uid, 'rounds')
    function refresh() {
      if (closed) return
      const records = new Map([...remote, ...readLocal(uid)].map(round => [round.id, round]))
      const history = [...records.values()].sort((a,b) => b.createdAt - a.createdAt).slice(0, 20)
      const syncStatus = readFailed || writeFailures.size ? 'Cloud sync unavailable. Your local rounds are available.' :
        current && !uploading.size ? 'Recent rounds synced across your devices.' : 'Waiting for cloud sync…'
      setView({ uid, history, syncStatus, cloudBest })
    }
    function upload() {
      if (!uid) return refresh()
      const prefix = pendingPrefix(uid)
      const pending = Object.keys(localStorage).filter(key => key.startsWith(prefix))
      const candidates = new Map(readLocal(uid).map(round => [round.id, round]))
      for (const key of pending) {
        try {
          const round = JSON.parse(localStorage.getItem(key))
          if (round.playerId === uid) candidates.set(round.id, round)
        } catch { /* Ignore damaged local entries. */ }
      }
      for (const round of candidates.values()) {
        if (uploading.has(round.id) || (acknowledged.has(round.id) && !localStorage.getItem(prefix+round.id))) continue
        uploading.add(round.id)
        // Replay events contain tuples. Firestore does not support nested arrays.
        setDoc(doc(rounds, round.id), {
          createdAt: round.createdAt || 0,
          wpm: round.mode === 'reflex' || round.events?.length === 0 ? 0 : round.wpm || 0,
          recording: JSON.stringify(round),
        }).then(() => {
          acknowledged.add(round.id)
          writeFailures.delete(round.id)
          localStorage.removeItem(prefix + round.id)
        }).catch(() => { writeFailures.add(round.id) }).finally(() => { uploading.delete(round.id); refresh() })
      }
      refresh()
    }
    const stopLocal = subscribeToPersonalBest(upload)
    const stopBest = rounds && onSnapshot(query(rounds, orderBy('wpm','desc'), limit(1)), snapshot => {
      cloudBest = Number(snapshot.docs[0]?.data().wpm) || 0
      refresh()
    }, () => { readFailed = true; refresh() })
    const stopRemote = rounds && onSnapshot(query(rounds, orderBy('createdAt','desc'), limit(20)),
      { includeMetadataChanges: true }, snapshot => {
        if (snapshot.empty && snapshot.metadata.fromCache) return refresh()
        remote = snapshot.docs.flatMap(item => {
          try {
            const record = JSON.parse(item.data().recording)
            return record.playerId === uid ? [{ ...record, id: item.id }] : []
          } catch { return [] }
        })
        current = !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites
        if (current) {
          for (const round of remote) acknowledged.add(round.id)
          try { localStorage.setItem(cacheKey(uid), JSON.stringify(remote)) } catch { /* Browser storage can be full. */ }
        }
        refresh()
      }, () => { readFailed = true; refresh() })
    upload()
    window.addEventListener('online', upload)
    return () => {
      closed = true
      stopLocal()
      stopRemote?.()
      stopBest?.()
      window.removeEventListener('online', upload)
    }
  }, [uid])
  return view?.uid === uid ? view : { history: readLocal(uid), syncStatus: 'Waiting for cloud sync…' }
}
