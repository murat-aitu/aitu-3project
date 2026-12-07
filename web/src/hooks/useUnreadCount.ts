import { useEffect, useState } from 'react'
import { listNotifications } from '../api'

/** Сообщает панели навигации, что уведомления прочитаны и счётчик нужно пересчитать. */
export const NOTIFICATIONS_CHANGED = 'notifications-changed'

/** Число непрочитанных уведомлений пользователя; пересчитывается при смене экрана (`refreshKey`) и после прочтения. */
export function useUnreadCount(userId: string | undefined, refreshKey: string): number {
  const [count, setCount] = useState(0)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const bump = () => setTick((n) => n + 1)
    window.addEventListener(NOTIFICATIONS_CHANGED, bump)
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, bump)
  }, [])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    listNotifications(userId).then(
      (list) => !cancelled && setCount(list.filter((n) => !n.read).length),
      () => undefined,
    )
    return () => {
      cancelled = true
    }
  }, [userId, refreshKey, tick])

  return userId ? count : 0
}
