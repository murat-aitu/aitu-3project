import { PROGRAMS, SCHOOLS, STAGES } from './labels'
import type { Direction, Program, Project, Stage } from './types'

/** Период аналитики: берутся проекты, созданные в нём. */
export type Period = 'SEMESTER' | 'YEAR' | 'ALL'
export const PERIODS: Period[] = ['SEMESTER', 'YEAR', 'ALL']

/** Ступень лестницы пути: четыре этапа трека и завершение с сертификатом. */
export type FunnelStep = Stage | 'DONE'

const DAY = 86_400_000
/** Сколько дней ожидания решения ментора считается задержкой. */
export const WAIT_LIMIT_DAYS = 3
/** Сколько дней без изменений считается остановкой проекта. */
export const STALE_DAYS = 30

export interface AttentionGroup {
  count: number
  /** До трёх названий проектов, самые давние первыми. */
  titles: string[]
  /** Дней у самого давнего (для ожидания и остановки). */
  oldestDays?: number
}

export interface Analytics {
  asOf: string
  /** Сколько сгенерированных демо-проектов добавлено к проектам платформы (0 вне демо). */
  demo: number
  projects: number
  newLast30: number
  students: number
  /** Итоговый балл: оценка ментора, если есть, иначе ИИ. */
  avgScore: number | null
  scored: number
  mentorReviewed: number
  completed: number
  selected: number
  funnel: Array<{ step: FunnelStep; count: number }>
  months: Array<{ month: string; count: number }>
  /** Двадцать корзин итогового балла по 5: 0-4, 5-9, ... 95-100 (границы совпадают с порогами 50 и 75). */
  histogram: number[]
  median: number | null
  schools: Array<{
    school: string
    projects: number
    students: number
    avg: number | null
    mvpPlus: number
    selected: number
  }>
  directions: Array<{ direction: Direction; count: number }>
  programs: Array<{ program: Program; count: number }>
  attention: { waiting: AttentionGroup; unscored: AttentionGroup; stale: AttentionGroup }
}

/** Итоговый балл для руководства: заключение ментора важнее автоматической ИИ-оценки. */
export const finalScoreOf = (p: Project): number | undefined => p.expertScore ?? p.latestScore ?? undefined

const stageIndex = (s: Stage) => STAGES.indexOf(s)
const avgOf = (list: number[]) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null)
const studentsOf = (list: Project[]) => new Set(list.flatMap((p) => p.team.map((m) => m.userId ?? m.fullName))).size
const monthKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`

/** Начало периода. Семестры: с 1 сентября и с 15 января. */
export function periodStart(period: Period, now: Date): Date | null {
  if (period === 'ALL') return null
  if (period === 'YEAR') return new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth() + 1, 1))
  const y = now.getUTCFullYear()
  const autumn = new Date(Date.UTC(y, 8, 1))
  const spring = new Date(Date.UTC(y, 0, 15))
  if (now >= autumn) return autumn
  if (now >= spring) return spring
  return new Date(Date.UTC(y - 1, 8, 1))
}

function group(list: Project[], at: (p: Project) => number, now: number): AttentionGroup {
  const sorted = [...list].sort((a, b) => at(a) - at(b))
  return {
    count: list.length,
    titles: sorted.slice(0, 3).map((p) => p.title),
    oldestDays: sorted.length ? Math.floor((now - at(sorted[0])) / DAY) : undefined,
  }
}

/** Сводка для руководства по проектам, созданным в периоде. Чистая функция: её же вызовет бэкенд-режим. */
export function buildAnalytics(all: Project[], period: Period, now: Date, demo = 0): Analytics {
  const start = periodStart(period, now)
  const list = start ? all.filter((p) => Date.parse(p.createdAt) >= start.getTime()) : all
  const t = now.getTime()
  const scores = list.map(finalScoreOf).filter((s): s is number => s !== undefined)

  const reached = (i: number) => list.filter((p) => stageIndex(p.stage) >= i).length
  const funnel: Analytics['funnel'] = [
    ...STAGES.map((s, i) => ({ step: s as FunnelStep, count: reached(i) })),
    { step: 'DONE', count: list.filter((p) => p.trackCompletedAt).length },
  ]

  // Месяцы от начала периода (или первого проекта) до текущего, без пропусков
  const first = start ?? (list.length ? new Date(Math.min(...list.map((p) => Date.parse(p.createdAt)))) : now)
  const months: Analytics['months'] = []
  for (let d = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1)); d <= now; d.setUTCMonth(d.getUTCMonth() + 1)) {
    const key = monthKey(d)
    months.push({ month: key, count: list.filter((p) => p.createdAt.startsWith(key)).length })
  }

  const histogram = Array.from({ length: 20 }, () => 0)
  for (const s of scores) histogram[Math.min(19, Math.floor(s / 5))]++
  const sorted = [...scores].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  const median = sorted.length ? (sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2)) : null

  const schoolNames = [...new Set<string>([...SCHOOLS, ...list.map((p) => p.school ?? '—')])]
  const schools = schoolNames
    .map((school) => {
      const ps = list.filter((p) => (p.school ?? '—') === school)
      return {
        school,
        projects: ps.length,
        students: studentsOf(ps),
        avg: avgOf(ps.map(finalScoreOf).filter((s): s is number => s !== undefined)),
        mvpPlus: ps.filter((p) => stageIndex(p.stage) >= stageIndex('MVP')).length,
        selected: ps.filter((p) => (p.selectedPrograms?.length ?? 0) > 0).length,
      }
    })
    .sort((a, b) => b.projects - a.projects)

  const dirs = [...new Set(list.map((p) => p.direction))]
  const open = list.filter((p) => !p.trackCompletedAt)

  return {
    asOf: now.toISOString(),
    demo,
    projects: list.length,
    newLast30: all.filter((p) => t - Date.parse(p.createdAt) <= 30 * DAY).length,
    students: studentsOf(list),
    avgScore: avgOf(scores),
    scored: scores.length,
    mentorReviewed: list.filter((p) => p.expertScore != null).length,
    completed: funnel[funnel.length - 1].count,
    selected: list.filter((p) => (p.selectedPrograms?.length ?? 0) > 0).length,
    funnel,
    months,
    histogram,
    median,
    schools,
    directions: dirs
      .map((direction) => ({ direction, count: list.filter((p) => p.direction === direction).length }))
      .sort((a, b) => b.count - a.count),
    programs: PROGRAMS.map((program) => ({
      program,
      count: list.filter((p) => p.selectedPrograms?.includes(program)).length,
    })),
    attention: {
      waiting: group(
        list.filter((p) => p.advanceRequestedAt && t - Date.parse(p.advanceRequestedAt) > WAIT_LIMIT_DAYS * DAY),
        (p) => Date.parse(p.advanceRequestedAt!),
        t,
      ),
      unscored: group(list.filter((p) => finalScoreOf(p) === undefined), (p) => Date.parse(p.createdAt), t),
      stale: group(
        open.filter((p) => !p.advanceRequestedAt && t - Date.parse(p.updatedAt) > STALE_DAYS * DAY),
        (p) => Date.parse(p.updatedAt),
        t,
      ),
    },
  }
}
