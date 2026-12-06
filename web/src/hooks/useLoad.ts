import { useCallback, useEffect, useState } from 'react'
import { cacheGet, cacheSet } from './cache'

export interface Loaded<T> {
  data: T | null
  loading: boolean
  error: boolean
  reload: () => void
}

interface Result<T> {
  /** Для какого запроса (key и номер попытки) получен результат. */
  tag: string
  data: T | null
  error: boolean
}

/** Загружает данные при монтировании и при смене `key`; `reload` повторяет запрос.
 *  С `cacheKey` экран сразу показывает прошлые данные и обновляет их в фоне. */
export function useLoad<T>(load: () => Promise<T>, key: string, cacheKey?: string): Loaded<T> {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)
  const tag = `${key}#${attempt}`

  useEffect(() => {
    let cancelled = false
    load().then(
      (data) => {
        if (cacheKey) cacheSet(cacheKey, data)
        if (!cancelled) setResult({ tag, data, error: false })
      },
      () => !cancelled && setResult({ tag, data: null, error: true }),
    )
    return () => {
      cancelled = true
    }
    // load намеренно не в зависимостях: перезапуск управляется tag
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tag])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  // Результат чужого запроса (прошлый key или попытка) считается «ещё грузится».
  const current = result?.tag === tag ? result : null
  const cached = current === null && cacheKey ? cacheGet<T>(cacheKey) : undefined
  return {
    data: current?.data ?? cached ?? null,
    loading: current === null && cached === undefined,
    error: current?.error ?? false,
    reload,
  }
}
