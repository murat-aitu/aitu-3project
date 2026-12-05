// Сессия: в режиме моков хранится id пользователя, в режиме реального API JWT-токен.
import type { DemoRole, User } from '../domain/types'
import * as mock from '../mocks/api'
import * as real from './real'
import { tokenStore } from './http'
import { USE_REAL_API } from './mode'

const MOCK_KEY = 'session-user-id'

export const hasStoredSession = () =>
  USE_REAL_API ? tokenStore.get() !== null : sessionStorage.getItem(MOCK_KEY) !== null

export async function login(role: DemoRole): Promise<User> {
  if (USE_REAL_API) return real.demoLogin(role)
  const u = await mock.demoLogin(role)
  sessionStorage.setItem(MOCK_KEY, u.id)
  return u
}

/** Восстанавливает вошедшего пользователя; при недействительном токене возвращает null. */
export async function restore(): Promise<User | null> {
  if (USE_REAL_API) {
    try {
      return await real.getMe()
    } catch {
      tokenStore.clear()
      return null
    }
  }
  const id = sessionStorage.getItem(MOCK_KEY)
  const all = await mock.listDemoUsers()
  return all.find((u) => u.id === id) ?? null
}

export function logout(): void {
  tokenStore.clear()
  sessionStorage.removeItem(MOCK_KEY)
}
