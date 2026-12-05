import { useSyncExternalStore } from 'react'

/** Совпадает ли медиазапрос с текущим экраном (обновляется при изменении размера). */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
