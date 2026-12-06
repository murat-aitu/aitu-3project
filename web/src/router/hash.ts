import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { withViewTransition } from './viewTransition'

/** Текущий путь из `location.hash`: `#/student/projects` даёт `/student/projects`. Пустой хэш даёт `/`. */
function currentPath(): string {
  const h = window.location.hash
  return h.startsWith('#/') ? h.slice(1) : '/'
}

/** Прокрутка каждого экрана: при возврате назад список остаётся там, где его оставили. */
const scrolls = new Map<string, number>()

// Прокруткой управляем сами: иначе браузер при «назад» возвращает её по-своему и спорит с нами
if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'

export function usePath(): string {
  const [path, setPath] = useState(currentPath)
  useEffect(() => {
    let last = currentPath()
    const on = () => {
      const next = currentPath()
      // Повторное событие с тем же адресом не анимируем
      if (next === last) return
      scrolls.set(last, window.scrollY)
      last = next
      // navigate(replace) шлёт событие синхронно, иногда из эффекта React:
      // flushSync там запрещён, поэтому переход начинаем в микрозадаче.
      // Прокрутку ставим внутри перехода: новый экран открывается с начала (или с прежнего места при возврате).
      queueMicrotask(() =>
        withViewTransition(
          () => flushSync(() => setPath(next)),
          () => window.scrollTo(0, scrolls.get(next) ?? 0),
        ),
      )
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
