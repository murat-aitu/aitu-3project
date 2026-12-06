// Хранилище чатов ИИ-помощника. Пока в браузере (localStorage, отдельно для каждого пользователя);
// когда у бэкенда появятся эндпоинты чата, заменяется запросами, интерфейс функций останется.
import type { Draft, DraftField } from '../../../api/assist'

export interface ChatMessage {
  id: number
  from: 'user' | 'bot'
  text: string
  note?: string
  file?: boolean
  suggest?: { field: DraftField; value: string; applied?: boolean }
}

export interface ChatRecord {
  id: string
  updatedAt: number
  messages: ChatMessage[]
  draft: Draft
  aiFields: DraftField[]
  edited: DraftField[]
  estimated: DraftField[]
  /** Сколько сообщений было, когда появилась карточка проекта (null: карточки ещё нет). */
  cardAt: number | null
}

const MAX_CHATS = 30
const chatsKey = (uid: string) => `assist-chats-v1:${uid}`
const activeKey = (uid: string) => `assist-active-v1:${uid}`

function isRecord(x: unknown): x is ChatRecord {
  const r = x as ChatRecord
  return (
    typeof r === 'object' &&
    r !== null &&
    typeof r.id === 'string' &&
    typeof r.updatedAt === 'number' &&
    Array.isArray(r.messages) &&
    r.messages.length > 0 &&
    typeof r.draft === 'object' &&
    r.draft !== null &&
    Array.isArray(r.aiFields) &&
    Array.isArray(r.edited) &&
    Array.isArray(r.estimated)
  )
}

/** Чаты пользователя, свежие сверху. Пустые и повреждённые записи отбрасываются. */
export function loadChats(uid: string): ChatRecord[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(chatsKey(uid)) ?? '[]')
    return Array.isArray(raw) ? raw.filter(isRecord).sort((a, b) => b.updatedAt - a.updatedAt) : []
  } catch {
    return []
  }
}

export function saveChats(uid: string, chats: ChatRecord[]): void {
  try {
    localStorage.setItem(chatsKey(uid), JSON.stringify(chats.slice(0, MAX_CHATS)))
  } catch {
    // хранилище переполнено или закрыто: чат останется только до перезагрузки страницы
  }
}

export const loadActive = (uid: string): string | null => localStorage.getItem(activeKey(uid))
export const saveActive = (uid: string, id: string): void => localStorage.setItem(activeKey(uid), id)

export function newChatId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

/** Название чата в истории: первое сообщение студента (для файла его имя). */
export function chatTitle(chat: ChatRecord): string {
  const first = chat.messages.find((m) => m.from === 'user')?.text ?? ''
  return first.replace(/\s+/g, ' ').trim().slice(0, 80)
}

export type ChatGroupKey = 'today' | 'yesterday' | 'earlier'

/** Чаты по дням: сегодня, вчера, ранее. Порядок внутри группы сохраняется. */
export function groupChats(chats: ChatRecord[], now = new Date()): { key: ChatGroupKey; items: ChatRecord[] }[] {
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startYesterday = startToday - 86_400_000
  const groups: Record<ChatGroupKey, ChatRecord[]> = { today: [], yesterday: [], earlier: [] }
  for (const c of chats) {
    groups[c.updatedAt >= startToday ? 'today' : c.updatedAt >= startYesterday ? 'yesterday' : 'earlier'].push(c)
  }
  return (['today', 'yesterday', 'earlier'] as const)
    .filter((key) => groups[key].length > 0)
    .map((key) => ({ key, items: groups[key] }))
}
