import { flushSync } from 'react-dom'
import { useCallback, useEffect, useRef, useState } from 'react'

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Вкладки-якоря длинной страницы: клик плавно прокручивает к разделу, при прокрутке подсвечивается раздел,
 * чей верх прошёл линию `line` (расстояние от верха окна до низа липкой полосы). Как на экране проекта студента.
 * Первым кадром строится только первый раздел, остальные достраиваются по одному (тяжёлая страница не подвешивает телефон).
 */
export function useAnchorTabs<T extends string>(tabs: readonly T[], ready: boolean, line: number) {
  const [tab, setTab] = useState<T>(tabs[0])
  const [built, setBuilt] = useState(1)
  const sections = useRef<Partial<Record<T, HTMLElement | null>>>({})
  const strip = useRef<HTMLDivElement>(null)
  // До этого момента подсветку ведёт нажатая вкладка, а не прокрутка
  const lockUntil = useRef(0)

  useEffect(() => {
    if (!ready || built >= tabs.length) return
    const id = window.setTimeout(() => setBuilt(built + 1), built === 1 ? 600 : 100)
    return () => clearTimeout(id)
  }, [built, ready, tabs.length])
  const has = (name: T) => tabs.indexOf(name) < built

  useEffect(() => {
    if (!ready) return
    let frame = 0
    const update = () => {
      frame = 0
      if (Date.now() < lockUntil.current) return
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      let current: T = tabs[0]
      for (const name of tabs) {
        const el = sections.current[name]
        if (el && el.getBoundingClientRect().top <= line) current = name
      }
      setTab(atBottom ? tabs[tabs.length - 1] : current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ready, tabs, line])

  // Активная вкладка остаётся в видимой части полосы, если вкладки шире экрана
  useEffect(() => {
    const list = strip.current?.querySelector<HTMLElement>('[role=tablist]')
    const active = list?.querySelector<HTMLElement>('[aria-selected=true]')
    if (!list || !active) return
    const left = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2
    list.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [tab])

  const goTo = useCallback(
    (name: T) => {
      const smooth = !prefersReducedMotion()
      // Раздел ниже может быть ещё не построен: строим сразу, до прокрутки
      flushSync(() => setBuilt(tabs.length))
      setTab(name)
      lockUntil.current = Date.now() + (smooth ? 900 : 100)
      if (name === tabs[0]) window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
      else sections.current[name]?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    },
    [tabs],
  )
  const anchor = (name: T) => (el: HTMLElement | null) => {
    sections.current[name] = el
  }

  return { tab, goTo, anchor, strip, has }
}
