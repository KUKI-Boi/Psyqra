import { useEffect, useState } from 'react'
import { subscribeToAuthState } from '../lib/authService'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useMatchHistory } from '../lib/useMatchHistory'
import { RANKS } from '../lib/constants'
import { AuthContext } from './useAuth'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [rating, setRating] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unsubscribeProfile
    let unsubscribeRating
    const unsubscribe = subscribeToAuthState(firebaseUser => {
      unsubscribeProfile?.()
      unsubscribeRating?.()
      setRating(null)
      setUser(firebaseUser)
      setUserData(null)
      setLoading(false)
      if (firebaseUser) unsubscribeProfile = onSnapshot(doc(db, 'users', firebaseUser.uid),
        snapshot => setUserData(snapshot.data() ?? null), () => setUserData(null))
      if (firebaseUser) unsubscribeRating = onSnapshot(doc(db, 'rankings', firebaseUser.uid),
        snapshot => setRating(snapshot.data() ?? null), () => setRating(null))
    })
    return () => { unsubscribe(); unsubscribeProfile?.(); unsubscribeRating?.() }
  }, [])

  const progress = useMatchHistory(user?.uid ?? null)
  const value = {
    ...progress,
    user,
    userData:rating ? {...userData,rank:{...RANKS.find(item=>item.name===rating.rank),elo:rating.elo}} : userData,
    setUserData,
    loading,
    isLoggedIn: !!user
  }

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  )
}
