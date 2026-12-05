// Данные, которых пока нет в бэкенде (трек инкубации, отбор в программы, «отправить ментору»).
// В режиме реального API хранятся в localStorage браузера и накладываются на ответы сервера.
// Когда друг добавит эндпоинты, этот слой заменяется запросами.
import { seedChecklist } from '../domain/track'
import type { Program, Project, Stage } from '../domain/types'

export interface Extras {
  stage?: Stage
  checklist?: Record<string, boolean>
  trackCompletedAt?: string
  selectedPrograms?: Program[]
  sentToMentorAt?: string
}

const KEY = 'incubator-extras'

function read(): Record<string, Extras> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Extras>
  } catch {
    return {}
  }
}

export function patchExtras(projectId: string, patch: Extras): void {
  const all = read()
  all[projectId] = { ...all[projectId], ...patch }
  localStorage.setItem(KEY, JSON.stringify(all))
}

/** Накладывает локальные данные на проект с сервера. Без записи чек-лист заполняется демо-значениями. */
export function withExtras<T extends Project>(p: T): T {
  const e = read()[p.id] ?? {}
  const stage = e.stage ?? p.stage
  return {
    ...p,
    stage,
    checklist: e.checklist ?? seedChecklist({ stage, version: p.version }),
    trackCompletedAt: e.trackCompletedAt,
    selectedPrograms: e.selectedPrograms,
    sentToMentorAt: e.sentToMentorAt,
  }
}
