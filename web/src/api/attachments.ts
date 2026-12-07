// Временное хранилище файлов-вложений для демо. Бэкенда для загрузки пока нет, поэтому в данных проекта
// сохраняются только имя и размер, а сам файл доступен по ссылке до перезагрузки страницы
// (этого хватает, чтобы ментор в том же сеансе открыл то, что приложил студент).
// С бэкендом файлы грузятся на сервер (docs/track-api.md), и этот файл удаляется.

const urls = new Map<string, string>()
const keyOf = (projectId: string, itemKey: string, name: string) => `${projectId}|${itemKey}|${name}`

export function rememberFiles(projectId: string, itemKey: string, files: File[]): void {
  for (const f of files) {
    const k = keyOf(projectId, itemKey, f.name)
    const old = urls.get(k)
    if (old) URL.revokeObjectURL(old)
    urls.set(k, URL.createObjectURL(f))
  }
}

/** Ссылка на файл, если он ещё доступен в этом сеансе. */
export const fileUrl = (projectId: string, itemKey: string, name: string): string | undefined =>
  urls.get(keyOf(projectId, itemKey, name))
