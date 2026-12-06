import { useLayoutEffect } from 'react'

/* Переход между экранами в духе iOS через View Transitions API.
   Экран, которому нужны данные (балл, название), просит переход подождать,
   пока они загрузятся, чтобы общие элементы успели «перетечь».
   Ожидание ограничено, иначе медленный API заморозит интерфейс. */

const MAX_WAIT = 300

let hold: { promise: Promise<void>; resolve: () => void } | null = null

function waitForScreen(): Promise<void> {
  if (!hold) return Promise.resolve()
  const timeout = new Promise<void>((r) => setTimeout(r, MAX_WAIT))
  return Promise.race([hold.promise, timeout])
}

/** Экран сообщает, готов ли он к показу; пока нет, переход ждёт (не дольше MAX_WAIT). */
export function useTransitionReady(ready: boolean): void {
  useLayoutEffect(() => {
    if (ready) return
    let resolve = () => {}
    const promise = new Promise<void>((r) => {
      resolve = r
    })
    const mine = { promise, resolve }
    hold = mine
    // Данные пришли (ready стал true) или экран ушёл: переход больше не ждёт
    return () => {
      mine.resolve()
      if (hold === mine) hold = null
    }
  }, [ready])
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Обновляет экран внутри перехода; без поддержки API или при reduced motion обновляет сразу. */
export function withViewTransition(update: () => void, settle?: () => void): void {
  if (!document.startViewTransition || reducedMotion()) {
    update()
    settle?.()
    return
  }
  document.startViewTransition(async () => {
    update()
    await waitForScreen()
    // Экран мог вырасти, пока грузились данные: прокрутку уточняем перед снимком нового вида
    settle?.()
  })
}
