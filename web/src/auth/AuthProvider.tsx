import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { navigate, resetNavMemory } from '../router/hash'
import { hasStoredSession, login as sessionLogin, logout as sessionLogout, restore } from '../api/session'
import type { DemoRole, User } from '../domain/types'
import { AuthContext, type Auth } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // Пока восстанавливаем сессию, экран входа не мигает.
  const [restoring, setRestoring] = useState(hasStoredSession)

  useEffect(() => {
    if (!hasStoredSession()) return
    let cancelled = false
    restore()
      .then((u) => {
        if (!cancelled) setUser(u)
      })
      .catch(() => {
        // сервер недоступен: показываем экран входа
      })
      .finally(() => {
        if (!cancelled) setRestoring(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (role: DemoRole) => {
    setUser(await sessionLogin(role))
  }, [])

  const logout = useCallback(() => {
    resetNavMemory()
    sessionLogout()
    setUser(null)
    // Адрес сбрасываем: иначе следующий вход откроется там, где вы вышли (например, в профиле)
    navigate('/login', { replace: true })
  }, [])

  const value = useMemo<Auth>(() => ({ user, login, logout }), [user, login, logout])
  if (restoring) return null
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
