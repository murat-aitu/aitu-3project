import { useEffect, useState } from 'react'

/** Текущий путь из `location.hash`: `#/student/projects` даёт `/student/projects`. Пустой хэш даёт `/`. */
function currentPath(): string {
  const h = window.location.hash
  return h.startsWith('#/') ? h.slice(1) : '/'
}

export function usePath(): string {
  const [path, setPath] = useState(currentPath)
  useEffect(() => {
    const on = () => setPath(currentPath())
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
