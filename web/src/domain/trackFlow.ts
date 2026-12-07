import { STAGES } from './labels'
import { gateFor, itemKind, MAX_FILES, NOTE_MIN_CHARS, stageItems } from './track'
import type { AppNotification, AttachedFile, Project, TrackDecision } from './types'

// Правила переходов трека. Чистые функции: берут проект и действие, возвращают изменения проекта
// и событие для уведомления студенту. Ими пользуются и моки, и локальный слой api/extras.ts;
// когда появится бэкенд, те же правила проверяет сервер (и роль тоже: здесь её нет).

export type Notice = Pick<AppNotification, 'kind' | 'stage' | 'itemKey' | 'comment'>

export interface FlowResult {
  patch: Partial<Project>
  /** Что сообщить студенту; нет, если уведомление не нужно. */
  notice?: Notice
}

function mustBeOpen(p: Project) {
  if (p.trackCompletedAt) throw new Error('Трек уже завершён')
}

function mustBeCurrent(p: Project, key: string) {
  if (!stageItems(p.stage).includes(key)) throw new Error('Задание не относится к текущему этапу')
}

const noteOk = (text?: string) => (text ?? '').trim().length >= NOTE_MIN_CHARS

/** Студент отмечает своё задание (с доказательством) или снимает отметку. */
export function markItem(p: Project, key: string, done: boolean, proof = '', files: AttachedFile[] = []): FlowResult {
  mustBeOpen(p)
  mustBeCurrent(p, key)
  if (itemKind(key) !== 'student') throw new Error('Это задание отмечает ментор или платформа')
  if (done && !noteOk(proof)) throw new Error('Опишите, что сделано')
  if (files.length > MAX_FILES) throw new Error('Слишком много файлов')
  // Новая отметка снимает прежнее решение ментора (в том числе «возвращено»)
  const review = { ...p.trackReview }
  delete review[key]
  return {
    patch: {
      checklist: { ...p.checklist, [key]: done },
      trackProof: done ? { ...p.trackProof, [key]: proof.trim() } : p.trackProof,
      trackFiles: done ? { ...p.trackFiles, [key]: files } : p.trackFiles,
      trackReview: review,
      // Любое изменение чек-листа отзывает отправленный этап: ментор должен смотреть актуальное
      advanceRequestedAt: undefined,
    },
  }
}

/** Студент отправляет этап ментору на подтверждение. */
export function requestAdvance(p: Project, now: string): FlowResult {
  mustBeOpen(p)
  if (!gateFor(p).ok) throw new Error('Условия перехода не выполнены')
  return { patch: { advanceRequestedAt: now, advanceReturn: undefined } }
}

/** Ментор принимает или возвращает отдельное задание. Задания «для ментора» он только подтверждает. */
export function reviewItem(
  p: Project,
  key: string,
  decision: TrackDecision,
  comment: string | undefined,
  now: string,
): FlowResult {
  mustBeOpen(p)
  mustBeCurrent(p, key)
  const kind = itemKind(key)
  if (kind === 'auto') throw new Error('Автоматическое задание не проверяется')

  if (kind === 'mentor') {
    if (decision !== 'ACCEPTED') throw new Error('Задание ментора можно только подтвердить')
    return {
      patch: {
        checklist: { ...p.checklist, [key]: true },
        trackReview: { ...p.trackReview, [key]: { status: 'ACCEPTED', at: now } },
      },
      notice: { kind: 'ITEM_ACCEPTED', stage: p.stage, itemKey: key },
    }
  }

  if (!p.checklist?.[key]) throw new Error('Студент ещё не отметил задание')
  if (decision === 'ACCEPTED') {
    return {
      patch: { trackReview: { ...p.trackReview, [key]: { status: 'ACCEPTED', at: now } } },
      notice: { kind: 'ITEM_ACCEPTED', stage: p.stage, itemKey: key },
    }
  }
  if (!noteOk(comment)) throw new Error('Напишите, что нужно доработать')
  const text = (comment ?? '').trim()
  return {
    patch: {
      checklist: { ...p.checklist, [key]: false },
      trackReview: { ...p.trackReview, [key]: { status: 'RETURNED', comment: text, at: now } },
      advanceRequestedAt: undefined,
    },
    notice: { kind: 'ITEM_RETURNED', stage: p.stage, itemKey: key, comment: text },
  }
}

/** Ментор подтверждает переход на следующий этап (или завершение трека) либо возвращает этап. */
export function decideAdvance(
  p: Project,
  decision: TrackDecision,
  comment: string | undefined,
  now: string,
): FlowResult {
  mustBeOpen(p)
  if (!p.advanceRequestedAt) throw new Error('Студент не отправлял этап на подтверждение')

  if (decision === 'RETURNED') {
    if (!noteOk(comment)) throw new Error('Напишите, что нужно доработать')
    const text = (comment ?? '').trim()
    return {
      patch: { advanceRequestedAt: undefined, advanceReturn: { comment: text, at: now } },
      notice: { kind: 'STAGE_RETURNED', stage: p.stage, comment: text },
    }
  }

  if (!gateFor(p).ok) throw new Error('Условия перехода не выполнены')
  const next = STAGES[STAGES.indexOf(p.stage) + 1]
  if (next) {
    return {
      patch: { stage: next, advanceRequestedAt: undefined, advanceReturn: undefined },
      notice: { kind: 'STAGE_APPROVED', stage: p.stage },
    }
  }
  return {
    patch: { trackCompletedAt: now, advanceRequestedAt: undefined, advanceReturn: undefined },
    notice: { kind: 'TRACK_COMPLETED', stage: p.stage },
  }
}
