// Типы предметной области. Повторяют сущности из docs/MVP_PLAN.md.
// Когда появится docs/openapi.yaml, эти типы нужно сверить с контрактом (или сгенерировать из него).

export type Role =
  | 'STUDENT'
  | 'MENTOR'
  | 'EXPERT'
  | 'COMMERCIALIZATION'
  | 'MANAGEMENT'
  | 'ADMIN'

/** В MVP-демо доступны только эти роли (заглушка SSO). */
export type DemoRole = Extract<Role, 'STUDENT' | 'MENTOR' | 'MANAGEMENT'>

export interface User {
  id: string
  fullName: string
  email: string
  role: Role
  school?: string
  course?: number
  /** Ментор: направления, в которых он силён (для подбора). */
  expertise?: Direction[]
}

export type Direction =
  | 'EDUCATION'
  | 'HEALTH'
  | 'FINTECH'
  | 'ECOLOGY'
  | 'INDUSTRY'
  | 'AI'

/** Программы, в которые отбирают проекты (витрина). */
export type Program = 'AI_SANA' | 'ACCELERATOR' | 'SCIENCE' | 'CONTEST'

export type Stage = 'IDEA' | 'VALIDATION' | 'MVP' | 'PITCH'

export interface TeamMember {
  userId?: string
  fullName: string
  roleInTeam: string
}

export interface Project {
  id: string
  ownerId: string
  title: string
  direction: Direction
  stage: Stage
  problem: string
  solution: string
  market: string
  businessModel: string
  competitors: string
  team: TeamMember[]
  /** Растёт при каждом сохранении изменений (история версий). */
  version: number
  createdAt: string
  updatedAt: string
  /** Студент разрешил показывать проект внешним (инвесторам). */
  openForInvestors: boolean
  /** Финальный балл ментора (только бэкенд); null, если заключения нет. */
  expertScore?: number | null
  /** Балл ментора, а если его нет, балл ИИ (только бэкенд). */
  effectiveScore?: number | null
  /** Последний итоговый балл ИИ, если экспертиза была. */
  latestScore?: number
  /** Баллы ИИ по версиям, от старых к новым (сводка для списка). */
  scoreHistory?: number[]
  /** Главная рекомендация ИИ и ожидаемый прирост балла. */
  nextStep?: { text: string; gain?: number }
  /** Программы, в которые проект отобран. */
  selectedPrograms?: Program[]
  /** Доказательства готовности: свои на каждую ступень каждого этапа. */
  evidence?: Partial<Record<Stage, Partial<Record<RungNo, Evidence>>>>
  /** Когда ментор подтвердил свою ступень этапа (Продукт 3, Питч 3). */
  mentorConfirmed?: Partial<Record<Stage, string>>
  /** Когда студент впервые скачал питч (засчитывает Питч 1). */
  pitchBuiltAt?: string
  /** Когда студент отправил этап ментору на подтверждение (пока ждёт решения). */
  advanceRequestedAt?: string
  /** Ментор вернул этап на доработку: комментарий и время. */
  advanceReturn?: { comment: string; at: string }
  /** Студент доработал проект после заключения и попросил повторную экспертизу (пока ментор не ответил). */
  reReviewRequestedAt?: string
  /** Ментор, который ведёт проект. Назначает руководство по предложению платформы. */
  mentorId?: string
  mentorAssignedAt?: string
  /** Когда ментор подтвердил завершение трека (после этого доступен сертификат). */
  trackCompletedAt?: string
  school?: string
}

/** Приложенный файл. Содержимое хранит сервер; во фронтенд-демо сохраняются только имя и размер. */
export interface AttachedFile {
  name: string
  size: number
}

export type TrackDecision = 'ACCEPTED' | 'RETURNED'

/** Номер ступени рубрики внутри этапа. */
export type RungNo = 1 | 2 | 3

/** Доказательство студента к одной ступени: что сделал (текст, ссылки) и файлы. */
export interface Evidence {
  text: string
  files: AttachedFile[]
  at: string
}

/** События, о которых студента уведомляют; текст собирается при показе, чтобы следовать языку интерфейса. */
export type NotificationKind =
  | 'STAGE_APPROVED'
  | 'STAGE_RETURNED'
  | 'TRACK_COMPLETED'
  | 'REVIEW_DONE'

export interface AppNotification {
  id: string
  /** Кому адресовано. */
  userId: string
  projectId: string
  kind: NotificationKind
  /** Этап, к которому относится событие. */
  stage: Stage
  /** Комментарий ментора при возврате или текст нового заключения. */
  comment?: string
  /** Финальная оценка нового заключения. */
  score?: number
  createdAt: string
  read: boolean
}

export type CriterionKey =
  | 'relevance'
  | 'novelty'
  | 'market'
  | 'feasibility'
  | 'competitors'

export interface CriterionScore {
  key: CriterionKey
  score: number // 0-100
  rationale: string
}

export type EvaluationStatus = 'PENDING' | 'DONE' | 'FAILED'

export interface Evaluation {
  id: string
  projectId: string
  /** К какой версии проекта относится оценка. */
  projectVersion: number
  status: EvaluationStatus
  createdAt: string
  totalScore?: number // 0-100
  criteria?: CriterionScore[]
  recommendations?: string[]
  /** Ожидаемый прирост балла по каждой рекомендации (в том же порядке). */
  recommendationGains?: number[]
  /** Для аудита и воспроизводимости. */
  modelVersion?: string
  promptVersion?: string
  /** ИИ-оценку всегда помечаем как автоматическую. */
  automatic: true
  errorMessage?: string
}

export interface Comment {
  /** Имя автора (приходит от бэкенда, чтобы не искать пользователя по id). */
  authorName?: string
  id: string
  projectId: string
  authorId: string
  text: string
  createdAt: string
}

/**
 * Экспертное заключение ментора. Имеет приоритет над ИИ-оценкой.
 * Заключения копятся историей (повторная экспертиза после доработки), действует последнее.
 */
export interface ExpertReview {
  id: string
  projectId: string
  /** К какой версии проекта относится заключение. */
  projectVersion: number
  mentorId: string
  conclusion: string
  finalScore: number // 0-100
  createdAt: string
}
