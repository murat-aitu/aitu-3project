// Низкоуровневый HTTP-клиент для реального бэкенда (/api/v1). Описание: docs/FRONTEND_INTEGRATION.md.
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`
const TOKEN_KEY = 'session-token'

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

export interface Problem {
  title?: string
  status: number
  detail?: string
  errors?: { field: string; message: string }[]
}

export class ApiError extends Error {
  readonly status: number
  readonly problem: Problem
  constructor(problem: Problem) {
    super(problem.detail ?? problem.title ?? `Ошибка ${problem.status}`)
    this.status = problem.status
    this.problem = problem
  }
}

/** Запрос с токеном; при ошибке бросает ApiError с русским detail. */
export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const token = tokenStore.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body !== undefined) headers.set('Content-Type', 'application/json')
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers })
  } catch {
    throw new ApiError({ status: 0, detail: 'Сервер недоступен. Проверьте подключение.' })
  }
  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as Partial<Problem>
    if (res.status === 401) tokenStore.clear()
    throw new ApiError({ ...problem, status: res.status })
  }
  return res
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await request(path, init)
  return (await res.json()) as T
}
