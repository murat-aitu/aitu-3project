import { STAGES } from './labels'
import { IDEA_MIN_SCORE } from './thresholds'
import type { AttachedFile, Evidence, Project, RungNo, Stage } from './types'

// Трек инкубации на уровнях готовности. Всё здесь конфигурация: рубрику, способы засчёта,
// пороги и сроки нужно согласовать с подразделением коммерциализации (этап 1 ТЗ).
// В демо уровень считает правило; настоящую оценку готовности делает LLM на бэкенде (docs/track-api.md).

/** Сколько дней отводится на этап. */
export const STAGE_DAYS: Record<Stage, number> = {
  IDEA: 14,
  VALIDATION: 21,
  MVP: 30,
  PITCH: 14,
}

/**
 * Чем подтверждается ступень: платформа сама, описанием, ссылкой или файлом, ментором.
 * `review`: студент прикладывает доказательство (ссылку или файл), а ступень засчитывает ментор.
 */
export type Proof = 'auto' | 'text' | 'attachment' | 'review' | 'mentor'
export type Level = 0 | 1 | 2 | 3
export type Rung = RungNo

/** Рубрика: у каждого этапа одно направление и три ступени (тексты в словаре `track.rung.ЭТАП.N`). */
export const RUNGS: Record<Stage, [Proof, Proof, Proof]> = {
  IDEA: ['auto', 'attachment', 'attachment'],
  VALIDATION: ['text', 'attachment', 'attachment'],
  MVP: ['attachment', 'attachment', 'review'],
  PITCH: ['auto', 'attachment', 'review'],
}

/** Условие выхода с этапа: нужный уровень, иногда балл идеи, и кто пускает дальше. */
export const GATES: Record<Stage, { level: Rung; minScore?: number; by: 'self' | 'mentor' }> = {
  IDEA: { level: 2, minScore: IDEA_MIN_SCORE, by: 'self' },
  VALIDATION: { level: 2, by: 'self' },
  MVP: { level: 3, by: 'mentor' },
  PITCH: { level: 3, by: 'mentor' },
}

/** Сколько символов в описании доказательства и в комментарии ментора. */
export const NOTE_MIN_CHARS = 10
/** Сколько символов в поле «Проблема», чтобы Проблема 1 засчиталась сама. */
export const AUTO_MIN_CHARS = 30
/** Сколько файлов можно приложить и какого размера (МБ). Файлы необязательны, если есть ссылка. */
export const MAX_FILES = 3
export const MAX_FILE_MB = 10

const DAY = 24 * 60 * 60 * 1000
const URL_RE = /https?:\/\/\S+/i

export const stageIndex = (stage: Stage) => STAGES.indexOf(stage)
export const nextStage = (stage: Stage): Stage | undefined => STAGES[stageIndex(stage) + 1]

export const hasAttachment = (e: Pick<Evidence, 'text' | 'files'>) => e.files.length > 0 || URL_RE.test(e.text)
const textOk = (e: Pick<Evidence, 'text'>) => e.text.trim().length >= NOTE_MIN_CHARS

/** Ступень, которую платформа засчитывает сама. */
function autoDone(p: Project, stage: Stage): boolean {
  if (stage === 'IDEA') return p.problem.trim().length >= AUTO_MIN_CHARS
  if (stage === 'PITCH') return !!p.pitchBuiltAt
  return false
}

/** Ступень, к которой студент может приложить доказательство. */
export const takesEvidence = (stage: Stage, rung: Rung) => RUNGS[stage][rung - 1] !== 'auto' && RUNGS[stage][rung - 1] !== 'mentor'

/** Доказательство студента к ступени. */
export const evidenceOf = (p: Project, stage: Stage, rung: Rung): Evidence | undefined => p.evidence?.[stage]?.[rung]

/** Выполнена ли сама ступень (без учёта более высоких): у каждой ступени своё доказательство. */
function ownRungDone(p: Project, stage: Stage, rung: Rung): boolean {
  const proof = RUNGS[stage][rung - 1]
  if (proof === 'auto') return autoDone(p, stage)
  if (proof === 'mentor' || proof === 'review') return !!p.mentorConfirmed?.[stage]
  const e = evidenceOf(p, stage, rung)
  if (!e || !textOk(e)) return false
  return proof === 'text' || hasAttachment(e)
}

/** Ступень засчитана, если выполнена она сама или любая выше (нижние отдельно заполнять не нужно). */
export function rungDone(p: Project, stage: Stage, rung: Rung): boolean {
  return ([1, 2, 3] as Rung[]).some((r) => r >= rung && ownRungDone(p, stage, r))
}

/** Уровень направления: высшая выполненная ступень. */
export function levelOf(p: Project, stage: Stage): Level {
  for (const r of [3, 2, 1] as Rung[]) if (ownRungDone(p, stage, r)) return r
  return 0
}

/** Срок этапа: дата создания проекта плюс суммарная длительность этапов до этого включительно. */
export function stageDeadline(project: Project, stage: Stage): Date {
  const days = STAGES.slice(0, stageIndex(stage) + 1).reduce((s, x) => s + STAGE_DAYS[x], 0)
  return new Date(Date.parse(project.createdAt) + days * DAY)
}

/** Целых дней до срока (отрицательное число, если срок прошёл). */
export const daysLeft = (deadline: Date, now: number) => Math.ceil((deadline.getTime() - now) / DAY)

export interface Gate {
  stage: Stage
  level: Level
  need: Rung
  /** Нужный балл идеи, если он есть у этапа. */
  minScore?: number
  scoreOk: boolean
  levelOk: boolean
  by: 'self' | 'mentor'
  /** Студент может перейти сам (для этапов без ментора). */
  canAdvance: boolean
  /** Студент может отправить этап ментору (для этапов с ментором). */
  canRequest: boolean
}

/** Условия выхода с текущего этапа. Для этапов с ментором уровень 3 ставит сам ментор: на MVP студент прикладывает доказательство ступени 3 и отправляет, на питче заявку открывает уровень 2. */
export function gateFor(p: Project): Gate {
  const { stage } = p
  const g = GATES[stage]
  const level = levelOf(p, stage)
  const scoreOk = g.minScore === undefined || (p.latestScore ?? 0) >= g.minScore
  const levelOk = level >= g.level
  const open = !p.trackCompletedAt && !p.advanceRequestedAt
  // Продукт 3 ментор подтверждает по доказательству студента: оно должно быть заявлено на уровень 3 и с вложением
  const e3 = evidenceOf(p, stage, 3)
  // Ступень 3 студент описывает сам: на MVP нужна ссылка или файл, на питче хватает описания защиты
  const readyForMentor = level >= 2 && !!e3 && textOk(e3) && (stage !== 'MVP' || hasAttachment(e3))
  return {
    stage,
    level,
    need: g.level,
    minScore: g.minScore,
    scoreOk,
    levelOk,
    by: g.by,
    canAdvance: open && g.by === 'self' && levelOk && scoreOk,
    canRequest: open && g.by === 'mentor' && readyForMentor && scoreOk,
  }
}

// ---- Демо-данные ----

const SAMPLE: Record<Stage, Partial<Record<Rung, string>>> = {
  IDEA: { 2: 'We talked to 7 students from the dormitory and they all complain about the same thing. Notes: https://example.com/interviews' },
  VALIDATION: {
    1: 'We think first-year students will use it: they have the hardest time finding a free classroom.',
    2: 'Survey across two cohorts: 64 responses, 41% are ready to use it. Results: https://example.com/survey',
  },
  MVP: {
    2: 'A working Android prototype, built in a month. Demo: https://example.com/prototype',
    3: '23 students use the prototype and 9 of them visit every week. Demo: https://example.com/demo',
  },
  PITCH: { 2: 'We recorded a 3-minute pitch rehearsal: https://example.com/pitch-video' },
}

/** Демо-трек: прошлые этапы пройдены с доказательствами, на текущем часть работы сделана. */
export function seedTrack(p: Pick<Project, 'stage' | 'updatedAt'>): Pick<Project, 'evidence' | 'mentorConfirmed' | 'pitchBuiltAt'> {
  const cur = stageIndex(p.stage)
  const evidence: Partial<Record<Stage, Partial<Record<Rung, Evidence>>>> = {}
  const mentorConfirmed: Partial<Record<Stage, string>> = {}
  const files: AttachedFile[] = []
  const put = (stage: Stage, rungs: Rung[]) => {
    evidence[stage] = {}
    for (const r of rungs) {
      const text = SAMPLE[stage][r]
      if (text) evidence[stage]![r] = { text, files, at: p.updatedAt }
    }
  }
  STAGES.forEach((stage, i) => {
    if (i < cur) {
      // Пройденный этап: все доказательства, у этапов с ментором есть и его подтверждение
      put(stage, [1, 2, 3])
      if (GATES[stage].by === 'mentor') mentorConfirmed[stage] = p.updatedAt
    } else if (i === cur) {
      // Текущий: валидация только с гипотезой, MVP с прототипом, питч с записью репетиции
      if (stage === 'VALIDATION') put(stage, [1])
      else if (stage === 'MVP' || stage === 'PITCH') put(stage, [2])
    }
  })
  return { evidence, mentorConfirmed, pitchBuiltAt: p.stage === 'PITCH' ? p.updatedAt : undefined }
}

/** Всего ступеней в треке: четыре этапа по три. */
export const READINESS_TOTAL = STAGES.length * 3

/** Готовность проекта: сумма уровней по пройденным и текущему этапам (доказательства «заранее» не считаются). */
export function readinessOf(p: Project): number {
  const upTo = p.trackCompletedAt ? STAGES.length : stageIndex(p.stage) + 1
  return STAGES.slice(0, upTo).reduce((sum, s) => sum + levelOf(p, s), 0)
}
