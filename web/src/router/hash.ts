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

const depth = (p: string) => p.split('/').filter(Boolean).length

/** Раздел нижней навигации: «/student/projects/p-1/pitch» это раздел «/student/projects». */
export function sectionOf(path: string): string {
  if (path.startsWith('/mentor/review/')) return '/mentor/queue'
  return '/' + path.split('/').filter(Boolean).slice(0, 2).join('/')
}

/** Последний открытый экран каждого раздела: возврат во вкладку приводит туда, где вы были. */
const sectionMemory = new Map<string, string>()

/** Адрес для вкладки: из другого раздела ведёт на последний экран этого раздела, с него самого на корень раздела. */
export function sectionTarget(root: string, current: string): string {
  if (sectionOf(current) === root) return root
  return sectionMemory.get(root) ?? root
}

/** Забыть пройденное (смена пользователя). */
export function resetNavMemory(): void {
  sectionMemory.clear()
  scrolls.clear()
}

export function usePath(): string {
  const [path, setPath] = useState(currentPath)
  useEffect(() => {
    let last = currentPath()
    sectionMemory.set(sectionOf(last), last)
    const on = () => {
      const next = currentPath()
      // Повторное событие с тем же адресом не анимируем
      if (next === last) return
      scrolls.set(last, window.scrollY)
      // Прежнее место возвращаем при шаге «наверх» (из проекта в список) и при возврате в раздел через вкладку;
      // вход глубже всегда с начала, даже если экран уже прокручивали
      const restore = depth(next) < depth(last) || sectionOf(next) !== sectionOf(last) ? scrolls.get(next) ?? 0 : 0
      last = next
      sectionMemory.set(sectionOf(next), next)
      // navigate(replace) шлёт событие синхронно, иногда из эффекта React:
      // flushSync там запрещён, поэтому переход начинаем в микрозадаче.
      // Прокрутку ставим внутри перехода: новый экран открывается с начала (или с прежнего места при возврате).
      queueMicrotask(() =>
        withViewTransition(
          () => flushSync(() => setPath(next)),
          () => window.scrollTo(0, restore),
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
