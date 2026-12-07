import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { User } from '../types'
import { api, clearUserLocalCache, getAuthToken, setAuthToken } from '../services/api'

interface AuthContextType {
  user: User | null
  session: boolean
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error?: string; devResetToken?: string }>
  confirmResetPassword: (token: string, password: string) => Promise<{ error?: string }>
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ error?: string }>
  updatePassword: (password: string) => Promise<{ error?: string }>
  updateUser: (data: Partial<User>) => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('cic_user')
      const token = getAuthToken()
      return saved && token ? (JSON.parse(saved) as User) : null
    } catch {
      return null
    }
  })
  const [session, setSession] = useState<boolean>(() => Boolean(getAuthToken() && localStorage.getItem('cic_user')))
  const [loading, setLoading] = useState<boolean>(() => Boolean(getAuthToken()))

  const applySession = useCallback((token: string, u: User) => {
    setAuthToken(token)
    localStorage.setItem('cic_user', JSON.stringify(u))
    setUser(u)
    setSession(true)
  }, [])

  const clearSession = useCallback(() => {
    setAuthToken(null)
    clearUserLocalCache()
    setUser(null)
    setSession(false)
    queryClient.clear()
  }, [queryClient])

  const refreshUser = useCallback(async () => {
    const token = getAuthToken()
    if (!token) return
    try {
      const fresh = await api.get<User>('/auth/me')
      localStorage.setItem('cic_user', JSON.stringify(fresh))
      setUser(fresh)
      setSession(true)
    } catch {
      clearSession()
    }
  }, [clearSession])

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      clearSession()
      setLoading(false)
      return
    }
    refreshUser().finally(() => {
      setLoading(false)
    })
  }, [refreshUser, clearSession])

  useEffect(() => {
    const handleUnauthorized = () => clearSession()
    window.addEventListener('cic:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('cic:unauthorized', handleUnauthorized)
  }, [clearSession])

  const signIn = async (email: string, password: string) => {
    try {
      clearUserLocalCache()
      queryClient.clear()
      const res = await api.post<{ token: string; user: User }>('/auth/signin', { email, password })
      applySession(res.token, res.user)
      return {}
    } catch (err: any) {
      return { error: err.message || 'Ongeldige inloggegevens. Gebruik een demo account met wachtwoord demo123.' }
    }
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      clearUserLocalCache()
      queryClient.clear()
      const res = await api.post<{ token: string; user: User }>('/auth/signup', {
        email,
        password,
        full_name: fullName,
      })
      applySession(res.token, res.user)
      return {}
    } catch (err: any) {
      return { error: err.message || 'Registratie mislukt.' }
    }
  }

  const signOut = async () => {
    clearSession()
  }

  const resetPassword = async (email: string) => {
    try {
      const res = await api.post<{ success: boolean; devResetToken?: string }>(
        '/auth/forgot-password',
        { email },
      )
      return { devResetToken: res.devResetToken }
    } catch (err: any) {
      return { error: err.message || 'Reset link versturen mislukt' }
    }
  }

  const confirmResetPassword = async (token: string, password: string) => {
    try {
      await api.post('/auth/reset-password', { token, password })
      return {}
    } catch (err: any) {
      return { error: err.message || 'Ongeldige of verlopen reset-link' }
    }
  }

  const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword })
      return {}
    } catch (err: any) {
      return { error: err.message || 'Wachtwoord wijzigen mislukt' }
    }
  }

  const updatePassword = async (_password: string) => {
    return { error: 'Gebruik de reset-link of voer je huidige wachtwoord in.' }
  }

  const updateUser = async (data: Partial<User>) => {
    if (!user) return
    const updatedOptimistic = { ...user, ...data }
    setUser(updatedOptimistic)
    localStorage.setItem('cic_user', JSON.stringify(updatedOptimistic))
    try {
      const serverUser = await api.patch<User>('/auth/me', data)
      setUser(serverUser)
      localStorage.setItem('cic_user', JSON.stringify(serverUser))
    } catch {
      /* keep optimistic or refresh */
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        confirmResetPassword,
        changePassword,
        updatePassword,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
