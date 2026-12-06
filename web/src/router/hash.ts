import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { withViewTransition } from './viewTransition'

/** Текущий путь из `location.hash`: `#/student/projects` даёт `/student/projects`. Пустой хэш даёт `/`. */
function currentPath(): string {
  const h = window.location.hash
  return h.startsWith('#/') ? h.slice(1) : '/'
}

export function usePath(): string {
  const [path, setPath] = useState(currentPath)
  useEffect(() => {
    let last = currentPath()
    const on = () => {
      const next = currentPath()
      // Повторное событие с тем же адресом не анимируем
      if (next === last) return
      last = next
      // navigate(replace) шлёт событие синхронно, иногда из эффекта React:
      // flushSync там запрещён, поэтому переход начинаем в микрозадаче
      queueMicrotask(() => withViewTransition(() => flushSync(() => setPath(next))))
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return path
}

export function navigate(path: string, { replace = false } = {}): void {
  const url = `#${path}`
  if (replace) window.history.replaceState(null, '', url)
  else window.location.hash = url
  // replaceState не вызывает hashchange, подпишчиков уведомляем сами
  if (replace) window.dispatchEvent(new HashChangeEvent('hashchange'))
}
