// Данные, которых пока нет в бэкенде (трек инкубации, уведомления, отбор в программы, «отправить ментору»).
// В режиме реального API хранятся в localStorage браузера и накладываются на ответы сервера.
// Когда друг добавит эндпоинты, этот слой заменяется запросами.
import { seedChecklist } from '../domain/track'
import type { Notice } from '../domain/trackFlow'
import type { AppNotification, AttachedFile, Program, Project, Stage, TrackReview } from '../domain/types'

export interface Extras {
  stage?: Stage
  checklist?: Record<string, boolean>
  trackProof?: Record<string, string>
  trackFiles?: Record<string, AttachedFile[]>
  trackReview?: Record<string, TrackReview>
  advanceRequestedAt?: string
  advanceReturn?: { comment: string; at: string }
  trackCompletedAt?: string
  selectedPrograms?: Program[]
  sentToMentorAt?: string
}

const KEY = 'incubator-extras'
const NOTIFICATIONS_KEY = 'incubator-notifications'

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
    trackProof: e.trackProof,
    trackFiles: e.trackFiles,
    trackReview: e.trackReview,
    advanceRequestedAt: e.advanceRequestedAt,
    advanceReturn: e.advanceReturn,
    trackCompletedAt: e.trackCompletedAt,
    selectedPrograms: e.selectedPrograms,
    sentToMentorAt: e.sentToMentorAt,
  }
}

// ---- Уведомления студенту ----

function readNotifications(): AppNotification[] {
  try {
    return JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) ?? '[]') as AppNotification[]
  } catch {
    return []
  }
}

const writeNotifications = (list: AppNotification[]) =>
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(list.slice(0, 100)))

export function addNotification(userId: string, projectId: string, notice: Notice, createdAt: string): void {
  const item: AppNotification = {
    ...notice,
    id: `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    projectId,
    createdAt,
    read: false,
  }
  writeNotifications([item, ...readNotifications()])
}

export const listStoredNotifications = (userId: string) =>
  readNotifications()
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export function markStoredRead(userId: string, ids?: string[]): void {
  writeNotifications(
    readNotifications().map((n) => (n.userId === userId && (!ids || ids.includes(n.id)) ? { ...n, read: true } : n)),
  )
}
