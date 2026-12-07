import { STAGES } from './labels'
import { IDEA_MIN_SCORE } from './thresholds'
import type { AttachedFile, Evidence, Project, Stage } from './types'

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

/** Чем подтверждается ступень: платформа сама, описанием, ссылкой или файлом, ментором. */
export type Proof = 'auto' | 'text' | 'attachment' | 'mentor'
export type Level = 0 | 1 | 2 | 3
export type Rung = 1 | 2 | 3

/** Рубрика: у каждого этапа одно направление и три ступени (тексты в словаре `track.rung.ЭТАП.N`). */
export const RUNGS: Record<Stage, [Proof, Proof, Proof]> = {
  IDEA: ['auto', 'attachment', 'attachment'],
  VALIDATION: ['text', 'attachment', 'attachment'],
  MVP: ['attachment', 'attachment', 'mentor'],
  PITCH: ['auto', 'attachment', 'mentor'],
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

/** Выполнена ли ступень: для «текста» и «вложения» студент должен заявить её или ступень выше. */
export function rungDone(p: Project, stage: Stage, rung: Rung): boolean {
  const proof = RUNGS[stage][rung - 1]
  if (proof === 'auto') return autoDone(p, stage)
  if (proof === 'mentor') return !!p.mentorConfirmed?.[stage]
  const e = p.evidence?.[stage]
  if (!e || e.claim < rung || !textOk(e)) return false
  return proof === 'text' || hasAttachment(e)
}

/** Уровень направления: высшая выполненная ступень (нижние отдельно заполнять не нужно). */
export function levelOf(p: Project, stage: Stage): Level {
  for (const r of [3, 2, 1] as Rung[]) if (rungDone(p, stage, r)) return r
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

/** Условия выхода с текущего этапа. Для этапов с ментором уровень 3 ставит сам ментор, поэтому заявку открывает уровень 2. */
export function gateFor(p: Project): Gate {
  const { stage } = p
  const g = GATES[stage]
  const level = levelOf(p, stage)
  const scoreOk = g.minScore === undefined || (p.latestScore ?? 0) >= g.minScore
  const levelOk = level >= g.level
  const open = !p.trackCompletedAt && !p.advanceRequestedAt
  // Продукт 3 ментор подтверждает по доказательству студента: оно должно быть заявлено на уровень 3 и с вложением
  const e = p.evidence?.[stage]
  const readyForMentor = stage === 'MVP' ? level >= 2 && !!e && e.claim === 3 && hasAttachment(e) : level >= 2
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

const SAMPLE: Record<Stage, { claim: Rung; text: string }> = {
  IDEA: { claim: 2, text: 'Поговорили с 7 студентами из общежития, все жалуются на одно и то же. Заметки: https://example.com/interviews' },
  VALIDATION: { claim: 2, text: 'Опрос в двух потоках: 64 ответа, 41% готовы пользоваться. Результаты: https://example.com/survey' },
  MVP: { claim: 3, text: 'Прототипом пользуются 23 студента, 9 заходят каждую неделю. Демо: https://example.com/demo' },
  PITCH: { claim: 2, text: 'Записали репетицию питча на 3 минуты: https://example.com/pitch-video' },
}

/** Демо-трек: прошлые этапы пройдены с доказательствами, на текущем часть работы сделана. */
export function seedTrack(p: Pick<Project, 'stage' | 'updatedAt'>): Pick<Project, 'evidence' | 'mentorConfirmed' | 'pitchBuiltAt'> {
  const cur = stageIndex(p.stage)
  const evidence: Partial<Record<Stage, Evidence>> = {}
  const mentorConfirmed: Partial<Record<Stage, string>> = {}
  const files: AttachedFile[] = []
  STAGES.forEach((stage, i) => {
    if (i < cur || (i === cur && (stage === 'MVP' || stage === 'PITCH'))) {
      const s = SAMPLE[stage]
      // На текущем MVP прототип уже есть (уровень 2), на текущем питче записана репетиция
      const claim = i === cur && stage === 'MVP' ? 2 : s.claim
      evidence[stage] = { claim, text: s.text, files, at: p.updatedAt }
    }
    if (i < cur && GATES[stage].by === 'mentor') mentorConfirmed[stage] = p.updatedAt
  })
  // На текущей валидации заявлена только гипотеза
  if (p.stage === 'VALIDATION') {
    evidence.VALIDATION = { claim: 1, text: 'Думаем, что пользоваться будут первокурсники: им сложнее всего найти свободную аудиторию.', files, at: p.updatedAt }
  }
  return { evidence, mentorConfirmed, pitchBuiltAt: p.stage === 'PITCH' ? p.updatedAt : undefined }
}
