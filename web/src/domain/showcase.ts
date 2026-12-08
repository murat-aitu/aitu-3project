import { STRONG_IDEA_SCORE } from './thresholds'
import type { Project } from './types'

/**
 * Почему проект в витрине. Витрина не свалка всех проектов: в неё попадают
 * прошедшие трек, подтверждённые ментором на MVP (защитили минимальные требования)
 * и сильные идеи по оценке ИИ, которым нужна подготовка.
 */
export type ShowcaseReason = 'DONE' | 'CONFIRMED' | 'STRONG'
export const SHOWCASE_REASONS: ShowcaseReason[] = ['DONE', 'CONFIRMED', 'STRONG']

/** Главная причина (от сильной к слабой) или null, если проекту в витрине пока не место. */
export function showcaseReason(p: Project): ShowcaseReason | null {
  if (p.trackCompletedAt) return 'DONE'
  // MVP подтверждает только ментор: этап «Питч» или его отметка на MVP значит, что защита пройдена
  if (p.stage === 'PITCH' || p.mentorConfirmed?.MVP) return 'CONFIRMED'
  if ((p.latestScore ?? 0) >= STRONG_IDEA_SCORE) return 'STRONG'
  return null
}
