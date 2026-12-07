import { useEffect, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { withViewTransition } from './viewTransition'

/** Текущий путь из `location.hash`: `#/student/projects` даёт `/student/projects`. Пустой хэш даёт `/`. */
function currentPath(): string {
  const h = window.location.hash
  return h.startsWith('#/') ? h.slice(1) : '/'
}

/** Прокрутка каждого экрана: при возврате назад список остаётся там, где его оставили. */
const scrolls = new Map<string, number>()

/** Идёт ли переход по вкладке нижней навигации (только он возвращает прежнюю прокрутку при входе глубже). */
let viaTab = false

/** Сохранённая прокрутка экрана: нужна, чтобы экран знал, что его откроют не с начала. */
export const savedScroll = (path: string): number => scrolls.get(path) ?? 0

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

/** Состояние вида внутри экрана (например, вкладка проекта): живёт, пока вы не вернётесь на корень раздела. */
const viewState = new Map<string, string>()
export const getViewState = (key: string): string | undefined => viewState.get(key)
export const setViewState = (key: string, value: string): void => {
  viewState.set(key, value)
}

/** Забыть пройденное (смена пользователя). */
export function resetNavMemory(): void {
  sectionMemory.clear()
  scrolls.clear()
  viewState.clear()
  pendingSection.clear()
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
      // Прежнее место возвращаем при шаге «наверх» (из проекта в список) и при клике по вкладке навигации;
      // переход по ссылке (например, из уведомления) всегда с начала, даже если экран уже прокручивали
      const restore = depth(next) < depth(last) || viaTab ? scrolls.get(next) ?? 0 : 0
      const from = last
      last = next
      sectionMemory.set(sectionOf(next), next)
      // Шаг из глубины раздела на его корень (проект → список): проекты откроются заново с обзора.
      // Переход через другую вкладку (проект → профиль → проект) состояние сохраняет
      if (next === sectionOf(next) && sectionOf(from) === next && from !== next) viewState.clear()
      // navigate(replace) шлёт событие синхронно, иногда из эффекта React:
      // flushSync там запрещён, поэтому переход начинаем в микрозадаче.
      // Прокрутку ставим внутри перехода: новый экран открывается с начала (или с прежнего места при возврате).
      // Направление для анимации на телефоне: вглубь экран въезжает справа, назад уезжает вправо
      document.documentElement.dataset.nav =
        sectionOf(next) !== sectionOf(from) ? 'swap' : depth(next) > depth(from) ? 'forward' : depth(next) < depth(from) ? 'back' : 'swap'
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

/** Клик по вкладке нижней навигации: заменяет запись истории, а не добавляет. Тогда «назад» выходит из раздела за один шаг. */
export function tabClick(e: MouseEvent<HTMLAnchorElement>, target: string): void {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  // replace шлёт hashchange синхронно, поэтому флаг живёт только на время этого вызова
  viaTab = true
  navigate(target, { replace: true })
  viaTab = false
}

/** Раздел экрана проекта, к которому нужно прокрутить при открытии (ссылка из уведомления). */
const pendingSection = new Map<string, string>()
export const setPendingSection = (projectId: string, section: string): void => {
  pendingSection.set(projectId, section)
}
/** Забирает отложенный раздел: срабатывает один раз. */
export const takePendingSection = (projectId: string): string | undefined => {
  const s = pendingSection.get(projectId)
  pendingSection.delete(projectId)
  return s
}

export function navigate(path: string, { replace = false } = {}): void {
  const url = `#${path}`
  if (replace) window.history.replaceState(null, '', url)
  else window.location.hash = url
  // replaceState не вызывает hashchange, подпишчиков уведомляем сами
  if (replace) window.dispatchEvent(new HashChangeEvent('hashchange'))
}
