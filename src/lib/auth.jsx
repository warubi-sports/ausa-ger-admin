import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let subscription = null
    console.log('[Auth] useEffect starting')

    const initAuth = async () => {
      console.log('[Auth] initAuth called')
      console.log('[Auth] supabase client:', supabase)
      console.log('[Auth] supabase.auth:', supabase?.auth)

      try {
        console.log('[Auth] Calling getSession...')
        const result = await supabase.auth.getSession()
        console.log('[Auth] getSession returned:', result)

        const { data: { session }, error } = result

        if (error) {
          console.error('[Auth] Error getting session:', error)
          setLoading(false)
          return
        }

        console.log('[Auth] Session:', session)
        setUser(session?.user ?? null)
        if (session?.user) {
          console.log('[Auth] User found, fetching profile...')
          await fetchProfile(session.user.id)
        } else {
          console.log('[Auth] No user, setting loading to false')
          setLoading(false)
        }
      } catch (error) {
        console.error('[Auth] Auth initialization error:', error)
        setLoading(false)
      }
    }

    // Initialize auth
    console.log('[Auth] About to call initAuth')
    initAuth()

    // Listen for auth changes
    try {
      const { data } = supabase.auth.onAuthStateChange(
        async (event, session) => {
          setUser(session?.user ?? null)
          if (session?.user) {
            await fetchProfile(session.user.id)
          } else {
            setProfile(null)
            setLoading(false)
          }
        }
      )
      subscription = data?.subscription
    } catch (error) {
      console.error('Error setting up auth listener:', error)
    }

    return () => {
      if (subscription) {
        subscription.unsubscribe()
      }
    }
  }, [])

  async function fetchProfile(userId) {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        console.error('Error fetching profile:', error)
      }
      setProfile(data)
    } catch (err) {
      console.error('Profile fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    return { data, error }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (!error) {
      setUser(null)
      setProfile(null)
    }
    return { error }
  }

  const isAdmin = profile?.role === 'admin'

  const value = {
    user,
    profile,
    loading,
    signIn,
    signOut,
    isAdmin
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
