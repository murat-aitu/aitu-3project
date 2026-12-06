import { useState } from 'react'
import { getViewState, setViewState } from '../router/hash'

/** Как useState для строки, но значение переживает уход в другую вкладку навигации и возврат
 *  (сбрасывается, когда вы выходите из проекта в список). */
export function useViewState<T extends string>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => (getViewState(key) as T | undefined) ?? initial)
  return [
    value,
    (next) => {
      setValue(next)
      setViewState(key, next)
    },
  ]
}
