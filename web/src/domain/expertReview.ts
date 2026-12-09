import type { FlowResult } from './trackFlow'
import type { ExpertReview, Project } from './types'

// Правила экспертного заключения ментора. Чистые функции, как в trackFlow.ts: ими пользуются
// моки и локальный слой api/real.ts, а когда появится бэкенд, те же правила проверяет сервер.
//
// Заключения не перезаписываются: каждое новое ложится в историю, действует последнее.
// Первое заключение ментор даёт в любой момент. Новое только по просьбе студента, который
// изменил проект после прошлого заключения, иначе студенту непонятно, почему поменялся балл.

export const CONCLUSION_MIN_CHARS = 20

/**
 * Состояние заключения для проекта:
 * NONE: заключения нет; CURRENT: оно к текущей версии (или проект не менялся);
 * OUTDATED: проект изменён после заключения, студент может попросить повторную экспертизу;
 * REQUESTED: студент попросил, ментор должен дать новое заключение.
 */
export type ReviewState = 'NONE' | 'CURRENT' | 'OUTDATED' | 'REQUESTED'

/** Заключения от старых к новым. */
export const sortReviews = (list: ExpertReview[]): ExpertReview[] =>
  [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt))

/** Действующее заключение: последнее по времени. */
export const latestReview = (list: ExpertReview[]): ExpertReview | undefined => sortReviews(list).at(-1)

export function reviewState(p: Pick<Project, 'version' | 'reReviewRequestedAt'>, review?: ExpertReview): ReviewState {
  if (!review) return 'NONE'
  if (p.reReviewRequestedAt) return 'REQUESTED'
  return p.version > review.projectVersion ? 'OUTDATED' : 'CURRENT'
}

/** Может ли ментор сейчас дать заключение. */
export function canSubmitReview(p: Project, review?: ExpertReview): boolean {
  const s = reviewState(p, review)
  return s === 'NONE' || s === 'REQUESTED'
}

/** Студент просит повторную экспертизу после доработки. */
export function requestReReview(p: Project, review: ExpertReview | undefined, now: string): FlowResult {
  if (reviewState(p, review) !== 'OUTDATED') throw new Error('Повторную экспертизу можно попросить, только если проект изменён после заключения')
  return { patch: { reReviewRequestedAt: now } }
}

export interface ReviewInput {
  mentorId: string
  conclusion: string
  finalScore: number
}

/** Ментор даёт заключение к текущей версии проекта; студенту уходит уведомление. */
export function submitReview(
  p: Project,
  current: ExpertReview | undefined,
  input: ReviewInput,
  now: string,
  id: string,
): FlowResult & { review: ExpertReview } {
  if (!canSubmitReview(p, current)) throw new Error('Заключение уже дано. Новое можно дать, когда студент попросит повторную экспертизу')
  const conclusion = input.conclusion.trim()
  if (conclusion.length < CONCLUSION_MIN_CHARS) throw new Error('Напишите заключение, минимум 20 символов')
  if (!Number.isInteger(input.finalScore) || input.finalScore < 0 || input.finalScore > 100) throw new Error('Оценка от 0 до 100')
  return {
    review: { id, projectId: p.id, projectVersion: p.version, mentorId: input.mentorId, conclusion, finalScore: input.finalScore, createdAt: now },
    patch: { reReviewRequestedAt: undefined },
    notice: { kind: 'REVIEW_DONE', stage: p.stage, comment: conclusion, score: input.finalScore },
  }
}

/** С какого момента проект ждёт ментора (этап на подтверждение или повторная экспертиза); раньше значит выше в очереди. */
export function waitingSince(p: Pick<Project, 'advanceRequestedAt' | 'reReviewRequestedAt'>): string | undefined {
  const dates = [p.advanceRequestedAt, p.reReviewRequestedAt].filter((d): d is string => !!d)
  return dates.sort()[0]
}
