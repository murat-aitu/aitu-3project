import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { DemoRole, User } from '../domain/types'
import { demoLogin, listDemoUsers } from '../mocks/api'
import { AuthContext, type Auth } from './context'

const STORAGE_KEY = 'session-user-id'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // Пока восстанавливаем сессию из sessionStorage, экран входа не мигает.
  const [restoring, setRestoring] = useState(() => sessionStorage.getItem(STORAGE_KEY) !== null)

  useEffect(() => {
    const id = sessionStorage.getItem(STORAGE_KEY)
    if (!id) return
    let cancelled = false
    listDemoUsers()
      .then((all) => {
        if (!cancelled) setUser(all.find((u) => u.id === id) ?? null)
      })
      .finally(() => {
        if (!cancelled) setRestoring(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (role: DemoRole) => {
    const u = await demoLogin(role)
    sessionStorage.setItem(STORAGE_KEY, u.id)
    setUser(u)
  }, [])

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    setUser(null)
  }, [])

  const value = useMemo<Auth>(() => ({ user, login, logout }), [user, login, logout])
  if (restoring) return null
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
