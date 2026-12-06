import { useCallback, useEffect, useState } from 'react'
import type { Evaluation } from '../domain/types'
import { getEvaluation, listEvaluations, startEvaluation } from '../api'
import { cacheGet, cacheSet } from './cache'

const POLL_MS = 2000

export const evaluationsCacheKey = (projectId: string) => `evals:${projectId}`
export const sortEvaluations = (list: Evaluation[]) => [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt))

export interface Evaluations {
  /** От старых к новым. */
  items: Evaluation[]
  loading: boolean
  loadError: boolean
  starting: boolean
  startError: boolean
  /** Последняя завершённая оценка. */
  latestDone: Evaluation | null
  /** Идущая сейчас или упавшая последней (для показа состояния). */
  current: Evaluation | null
  /** Оценка, завершившаяся на глазах у пользователя (для объявления скринридеру). */
  justFinished: Evaluation | null
  start: () => Promise<void>
  reload: () => void
}

/**
 * Оценки проекта: загрузка, запуск экспертизы и опрос статуса раз в 2 секунды,
 * пока оценка в состоянии PENDING. Опрос останавливается при уходе со страницы.
 */
export function useEvaluations(projectId: string): Evaluations {
  const cached = cacheGet<Evaluation[]>(evaluationsCacheKey(projectId))
  const [items, setItems] = useState<Evaluation[]>(cached ?? [])
  const [loading, setLoading] = useState(cached === undefined)
  const [loadError, setLoadError] = useState(false)
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [justFinished, setJustFinished] = useState<Evaluation | null>(null)

  useEffect(() => {
    let cancelled = false
    listEvaluations(projectId).then(
      (list) => {
        if (cancelled) return
        const sorted = sortEvaluations(list)
        cacheSet(evaluationsCacheKey(projectId), sorted)
        setItems(sorted)
        setLoadError(false)
        setLoading(false)
      },
      () => {
        if (cancelled) return
        setLoadError(true)
        setLoading(false)
      },
    )
    return () => {
      cancelled = true
    }
  }, [projectId, attempt])

  const pendingId = items.find((e) => e.status === 'PENDING')?.id

  useEffect(() => {
    if (!pendingId) return
    const timer = setInterval(() => {
      getEvaluation(pendingId).then(
        (fresh) => {
          if (fresh.status !== 'PENDING') {
            setItems((list) => list.map((e) => (e.id === fresh.id ? fresh : e)))
            setJustFinished(fresh)
          }
        },
        () => {
          // Сетевая ошибка при опросе: пробуем на следующем тике.
        },
      )
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [pendingId])

  const start = useCallback(async () => {
    setStarting(true)
    setStartError(false)
    setJustFinished(null)
    try {
      const ev = await startEvaluation(projectId)
      setItems((list) => [...list, ev])
    } catch {
      setStartError(true)
    } finally {
      setStarting(false)
    }
  }, [projectId])

  const reload = useCallback(() => {
    setLoading(true)
    setAttempt((n) => n + 1)
  }, [])

  const latest = items[items.length - 1] ?? null
  const latestDone = [...items].reverse().find((e) => e.status === 'DONE') ?? null
  const current = latest && latest.status !== 'DONE' ? latest : null

  return { items, loading, loadError, starting, startError, latestDone, current, justFinished, start, reload }
}
