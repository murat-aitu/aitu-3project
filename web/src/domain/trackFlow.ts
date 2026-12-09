import { gateFor, MAX_FILES, nextStage, NOTE_MIN_CHARS, stageIndex, takesEvidence } from './track'
import type { AppNotification, AttachedFile, Project, RungNo, Stage, TrackDecision } from './types'

// Правила трека. Чистые функции: берут проект и действие, возвращают изменения проекта
// и, если нужно, событие для уведомления студенту. Ими пользуются и моки, и локальный слой api/extras.ts;
// когда появится бэкенд, те же правила проверяет сервер (и роль тоже: здесь её нет).

export type Notice = Pick<AppNotification, 'kind' | 'stage' | 'comment' | 'score'>

export interface FlowResult {
  patch: Partial<Project>
  /** Что сообщить студенту; нет, если уведомление не нужно. */
  notice?: Notice
}

export interface EvidenceInput {
  /** К какой ступени этапа относится доказательство. */
  rung: RungNo
  text: string
  files: AttachedFile[]
}

function mustBeOpen(p: Project) {
  if (p.trackCompletedAt) throw new Error('Трек уже завершён')
}

const noteOk = (text?: string) => (text ?? '').trim().length >= NOTE_MIN_CHARS

/** Студент сохраняет доказательство к ступени текущего или будущего этапа (пройденные не меняются). */
export function saveEvidence(p: Project, stage: Stage, input: EvidenceInput, now: string): FlowResult {
  mustBeOpen(p)
  if (stageIndex(stage) < stageIndex(p.stage)) throw new Error('Этап уже пройден')
  if (!takesEvidence(stage, input.rung)) throw new Error('К этой ступени доказательство не прикладывается')
  if (!noteOk(input.text)) throw new Error('Опишите, что сделано')
  if (input.files.length > MAX_FILES) throw new Error('Слишком много файлов')
  const current = stage === p.stage
  return {
    patch: {
      evidence: {
        ...p.evidence,
        [stage]: { ...p.evidence?.[stage], [input.rung]: { text: input.text.trim(), files: input.files, at: now } },
      },
      // Ментор должен смотреть актуальное: правка текущего этапа отзывает отправленную заявку
      ...(current ? { advanceRequestedAt: undefined } : {}),
    },
  }
}

/** Студент сам переходит дальше там, где ментор не нужен (Идея, Валидация). */
export function advance(p: Project): FlowResult {
  mustBeOpen(p)
  const g = gateFor(p)
  const next = nextStage(p.stage)
  if (!g.canAdvance || !next) throw new Error('Условия перехода не выполнены')
  return { patch: { stage: next, advanceReturn: undefined } }
}

/** Студент отправляет этап ментору (MVP, Питч). */
export function requestAdvance(p: Project, now: string): FlowResult {
  mustBeOpen(p)
  if (!gateFor(p).canRequest) throw new Error('Условия отправки не выполнены')
  return { patch: { advanceRequestedAt: now, advanceReturn: undefined } }
}

/** Ментор подтверждает этап (это и есть его ступень 3) или возвращает с комментарием. */
export function decideAdvance(p: Project, decision: TrackDecision, comment: string | undefined, now: string): FlowResult {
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

  const confirmed = { ...p.mentorConfirmed, [p.stage]: now }
  const next = nextStage(p.stage)
  const base = { mentorConfirmed: confirmed, advanceRequestedAt: undefined, advanceReturn: undefined }
  if (next) {
    return { patch: { ...base, stage: next }, notice: { kind: 'STAGE_APPROVED', stage: p.stage } }
  }
  return { patch: { ...base, trackCompletedAt: now }, notice: { kind: 'TRACK_COMPLETED', stage: p.stage } }
}

/** Платформа отмечает, что питч собран (засчитывает Питч 1). */
export function markPitchBuilt(p: Project, now: string): FlowResult {
  return { patch: p.pitchBuiltAt ? {} : { pitchBuiltAt: now } }
}
