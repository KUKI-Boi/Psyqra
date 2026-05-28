import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth'
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db, googleProvider } from './firebase'

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider)
    const user = result.user
    await createOrUpdateUser(user)
    return { user, error: null }
  } catch (error) {
    return { user: null, error: error.message }
  }
}

export const signOutUser = async () => {
  try {
    await signOut(auth)
    return { error: null }
  } catch (error) {
    return { error: error.message }
  }
}

export const createOrUpdateUser = async (user) => {
  const userRef = doc(db, 'users', user.uid)
  const userSnap = await getDoc(userRef)

  if (!userSnap.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      createdAt: serverTimestamp(),
      lastSeen: serverTimestamp(),
      stats: {
        totalMatches: 0,
        wins: 0,
        losses: 0,
        totalWPM: 0,
        bestWPM: 0,
        totalAccuracy: 0,
        currentStreak: 0,
        longestStreak: 0
      },
      rank: {
        name: 'INIT',
        elo: 1000,
        accentColor: '#4F8EF7'
      },
      personality: null,
      sessionsCount: 0
    })
  } else {
    await setDoc(userRef, {
      lastSeen: serverTimestamp()
    }, { merge: true })
  }
}

export const subscribeToAuthState = (callback) => {
  return onAuthStateChanged(auth, callback)
}
