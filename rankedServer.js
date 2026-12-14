import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { env } from 'node:process'
import { RANKS } from './src/lib/constants.js'

function adminApp() {
  return getApps()[0] || initializeApp({projectId:env.GCLOUD_PROJECT, credential:applicationDefault()})
}

export async function verifiedPlayer(token) {
  if (!env.GCLOUD_PROJECT) throw new Error('Ranked service is not configured')
  const claims = await getAuth(adminApp()).verifyIdToken(token)
  return {uid:claims.uid, name:(claims.name || 'TypeBattle player').slice(0,48)}
}

export function nextRatings(first, second, winner) {
  const expected = 1 / (1 + 10 ** ((second-first)/400))
  const change = Math.round(32 * ((winner+1)/2 - expected))
  return [Math.max(0,first+change), Math.max(0,second-change)]
}

export async function recordRankedMatch(id, players, winner) {
  const db = getFirestore(adminApp())
  const receipt = db.collection('rankedMatches').doc(id)
  const refs = players.map(player => db.collection('rankings').doc(player.uid))
  return db.runTransaction(async transaction => {
    const [previous,...records] = await transaction.getAll(receipt,...refs)
    if (previous.exists) return previous.data().ratings
    const ratings = nextRatings(...records.map(record => record.data()?.elo ?? 1000), winner)
    players.forEach((player,i) => {
      const rank = RANKS.filter(rank => rank.elo <= ratings[i]).at(-1)
      transaction.set(refs[i], {name:player.name, elo:ratings[i], rank:rank.name,
        matches:(records[i].data()?.matches || 0)+1})
    })
    transaction.create(receipt,{ratings, players:players.map(player=>player.uid),winner})
    return ratings
  })
}
