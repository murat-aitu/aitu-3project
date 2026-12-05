import { STAGES } from './labels'
import { PITCH_MIN_SCORE, STAGE_THRESHOLDS } from './thresholds'
import type { Project, Stage } from './types'

// Трек инкубации: конфигурация, а не логика. Задания и сроки нужно согласовать
// с подразделением коммерциализации (этап 1 ТЗ), здесь стоят демонстрационные.

/** Задания чек-листа по этапам. Текст берётся из словаря: \`track.ЭТАП.номер`. */
export const TRACK_ITEMS: Record<Stage, number> = {
  IDEA: 4,
  VALIDATION: 5,
  MVP: 4,
  PITCH: 4,
}

/** Сколько дней отводится на этап. */
export const STAGE_DAYS: Record<Stage, number> = {
  IDEA: 14,
  VALIDATION: 21,
  MVP: 30,
  PITCH: 14,
}

const DAY = 24 * 60 * 60 * 1000

export const itemKey = (stage: Stage, n: number) => `${stage}.${n}`

export const stageItems = (stage: Stage): string[] =>
  Array.from({ length: TRACK_ITEMS[stage] }, (_, i) => itemKey(stage, i + 1))

export const doneCount = (project: Project, stage: Stage) =>
  stageItems(stage).filter((k) => project.checklist?.[k]).length

/** Срок этапа: дата создания проекта плюс суммарная длительность этапов до этого включительно. */
export function stageDeadline(project: Project, stage: Stage): Date {
  const days = STAGES.slice(0, STAGES.indexOf(stage) + 1).reduce((s, x) => s + STAGE_DAYS[x], 0)
  return new Date(Date.parse(project.createdAt) + days * DAY)
}

/** Целых дней до срока (отрицательное число, если срок прошёл). */
export const daysLeft = (deadline: Date, now: number) => Math.ceil((deadline.getTime() - now) / DAY)

export interface Gate {
  /** Чек-лист этапа выполнен целиком. */
  checklistOk: boolean
  /** Нужный балл ИИ, либо null, если порога нет. */
  need: number | null
  scoreOk: boolean
  ok: boolean
}

/** Условия перехода на следующий этап (или завершения трека на последнем). */
export function gateFor(project: Project): Gate {
  const checklistOk = doneCount(project, project.stage) === TRACK_ITEMS[project.stage]
  const need = project.stage === 'PITCH' ? PITCH_MIN_SCORE : (STAGE_THRESHOLDS[project.stage] ?? null)
  const scoreOk = need === null || (project.latestScore ?? 0) >= need
  return { checklistOk, need, scoreOk, ok: checklistOk && scoreOk }
}

/** Демо-чек-лист: прошлые этапы выполнены, на текущем сделана часть заданий. */
export function seedChecklist(project: Pick<Project, 'stage' | 'version'>): Record<string, boolean> {
  const cur = STAGES.indexOf(project.stage)
  const checklist: Record<string, boolean> = {}
  STAGES.forEach((stage, i) => {
    const total = TRACK_ITEMS[stage]
    const n = i < cur ? total : i === cur ? Math.min(total - 1, project.version) : 0
    for (let k = 1; k <= n; k++) checklist[itemKey(stage, k)] = true
  })
  return checklist
}
