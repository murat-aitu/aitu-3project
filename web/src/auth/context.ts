import { createContext, useContext } from 'react'
import type { DemoRole, User } from '../domain/types'

export interface Auth {
  user: User | null
  /** Демо-вход по роли (заглушка вместо SSO MyDU). */
  login: (role: DemoRole) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const v = useContext(AuthContext)
  if (!v) throw new Error('useAuth должен вызываться внутри AuthProvider')
  return v
}
