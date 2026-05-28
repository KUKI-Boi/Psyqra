import { createContext, useContext, useEffect, useState } from 'react'
import { subscribeToAuthState } from '../lib/authService'
import { getUser } from '../lib/firestoreService'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      setUser(firebaseUser)
      if (firebaseUser) {
        // Wait briefly for Firestore doc to finish writing
        // before attempting to read it
        await new Promise(resolve => setTimeout(resolve, 1000))
        const data = await getUser(firebaseUser.uid)
        setUserData(data)
      } else {
        setUserData(null)
      }
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  const value = {
    user,
    userData,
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

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export default AuthContext
