import { IDEA_MIN_SCORE } from './thresholds'
import type { Direction, Project, User } from './types'

// Распределение менторов. Правило демо: платформа предлагает, руководство подтверждает.
// Лимит и порог: конфигурация, согласовать с подразделением коммерциализации.

/** Сколько проектов одновременно ведёт один ментор. */
export const MENTOR_LIMIT = 8

export interface MentorLoad {
  user: User
  /** Направления, в которых ментор силён. */
  expertise: Direction[]
  /** Сколько проектов уже ведёт. */
  load: number
}

/**
 * Проекту нужен ментор, когда он прошёл порог идеи: ушёл с этапа «Идея» или набрал балл порога.
 * Сырые идеи ментору не отдаём, иначе менторы утонут.
 */
export const needsMentor = (p: Project): boolean =>
  !p.mentorId && (p.stage !== 'IDEA' || (p.latestScore ?? 0) >= IDEA_MIN_SCORE)

/** Проект ещё на этапе идеи ниже порога: ментор подключится позже. */
export const beforeMentor = (p: Project): boolean => !p.mentorId && !needsMentor(p)

/** Загрузка каждого ментора по уже назначенным проектам. */
export function withLoads(mentors: Array<Omit<MentorLoad, 'load'>>, projects: Project[]): MentorLoad[] {
  return mentors.map((m) => ({
    ...m,
    load: projects.filter((p) => p.mentorId === m.user.id && !p.trackCompletedAt).length,
  }))
}

/**
 * Кого предложить: сначала менторы с нужным направлением, среди них наименее загруженный;
 * если такие все заняты, любой свободный. Полностью загруженных не предлагаем.
 */
export function suggestMentor(p: Project, mentors: MentorLoad[]): MentorLoad | undefined {
  const free = mentors.filter((m) => m.load < MENTOR_LIMIT)
  const byLoad = (a: MentorLoad, b: MentorLoad) => a.load - b.load
  return [...free.filter((m) => m.expertise.includes(p.direction))].sort(byLoad)[0] ?? [...free].sort(byLoad)[0]
}
