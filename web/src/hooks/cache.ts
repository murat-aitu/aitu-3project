/** Кэш последних загруженных данных: экран открывается сразу с ними и обновляет их в фоне. */
const store = new Map<string, unknown>()

export const cacheGet = <T>(key: string): T | undefined => store.get(key) as T | undefined
export const cacheSet = (key: string, value: unknown): void => {
  store.set(key, value)
}
