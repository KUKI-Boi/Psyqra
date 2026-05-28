import { 
  doc, 
  getDoc, 
  setDoc,
  updateDoc,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp
} from 'firebase/firestore'
import { db } from './firebase'

export const getUser = async (uid) => {
  const userRef = doc(db, 'users', uid)
  const snap = await getDoc(userRef)
  return snap.exists() ? snap.data() : null
}

export const updateUserStats = async (uid, statsUpdate) => {
  const userRef = doc(db, 'users', uid)
  await updateDoc(userRef, statsUpdate)
}

export const saveMatch = async (matchData) => {
  const matchesRef = collection(db, 'matches')
  const docRef = await addDoc(matchesRef, {
    ...matchData,
    createdAt: serverTimestamp()
  })
  return docRef.id
}

export const getUserMatches = async (uid, limitCount = 10) => {
  const matchesRef = collection(db, 'matches')
  const q = query(
    matchesRef,
    where('players', 'array-contains', uid),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export const saveInsight = async (uid, insight) => {
  const insightsRef = collection(db, 'users', uid, 'insights')
  await addDoc(insightsRef, {
    ...insight,
    createdAt: serverTimestamp()
  })
}

export const getLatestInsight = async (uid) => {
  const insightsRef = collection(db, 'users', uid, 'insights')
  const q = query(insightsRef, orderBy('createdAt', 'desc'), limit(1))
  const snap = await getDocs(q)
  return snap.docs.length > 0 
    ? { id: snap.docs[0].id, ...snap.docs[0].data() } 
    : null
}

export const updateUserRank = async (uid, rankData) => {
  const userRef = doc(db, 'users', uid)
  await updateDoc(userRef, { rank: rankData })
}

export const updateUserPersonality = async (uid, personality) => {
  const userRef = doc(db, 'users', uid)
  await updateDoc(userRef, { personality })
}
