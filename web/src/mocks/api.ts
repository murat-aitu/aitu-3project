// Мок-API. Повторяет форму будущего REST API (/api/v1), чтобы позже заменить
// этот файл реальными запросами без правки экранов.
// Данные живут в памяти и сбрасываются при перезагрузке страницы.
import type {
  Comment,
  CriterionKey,
  DemoRole,
  Evaluation,
  ExpertReview,
  Direction,
  Program,
  Project,
  Stage,
  User,
} from '../domain/types'
import { TRACK_ITEMS, gateFor, itemKey } from '../domain/track'
import { STAGES } from '../domain/labels'
import {
  comments as seedComments,
  evaluations as seedEvaluations,
  expertReviews as seedReviews,
  projects as seedProjects,
  users,
} from './data'

const projects: Project[] = structuredClone(seedProjects)
/** Заполняет демо-чек-листы: прошлые этапы выполнены, на текущем сделана часть заданий. */
for (const p of projects) {
  const cur = STAGES.indexOf(p.stage)
  const checklist: Record<string, boolean> = {}
  STAGES.forEach((stage, i) => {
    const total = TRACK_ITEMS[stage]
    const n = i < cur ? total : i === cur ? Math.min(total - 1, p.version) : 0
    for (let k = 1; k <= n; k++) checklist[itemKey(stage, k)] = true
  })
  p.checklist = checklist
}

const evaluations: Evaluation[] = structuredClone(seedEvaluations)
const comments: Comment[] = structuredClone(seedComments)
const reviews: ExpertReview[] = structuredClone(seedReviews)

/** Имитация сетевой задержки. */
const delay = (ms = 300) => new Promise<void>((r) => setTimeout(r, ms))

/** Время «работы ИИ» в демо, мс. В боевом API экспертиза занимает 5-20 с. */
const FAKE_AI_MS = 4000
/** Если true, следующая экспертиза завершится ошибкой (для проверки экрана ошибки). */
let failNextEvaluation = false
let simulate: 'empty' | 'error' | null = null
export const mock = {
  /** Для проверки состояний списка проектов: пусто или ошибка. */
  simulateProjects: (v: 'empty' | 'error' | null) => {
    simulate = v
  },
  failNextEvaluation: (v = true) => {
    failNextEvaluation = v
  },
}

let seq = 100
const nextId = (p: string) => `${p}-${++seq}`

// POST /api/v1/auth/demo-login
export async function demoLogin(role: DemoRole): Promise<User> {
  await delay()
  const user = users.find((u) => u.role === role)
  if (!user) throw new Error('Демо-пользователь не найден')
  return user
}

// GET /api/v1/users (только для демо-выбора)
export async function listDemoUsers(): Promise<User[]> {
  await delay(100)
  return users
}

// GET /api/v1/projects (мои проекты)
export async function listMyProjects(ownerId: string): Promise<Project[]> {
  await delay()
  if (simulate === 'error') throw new Error('Сеть недоступна')
  if (simulate === 'empty') return []
  return projects.filter((p) => p.ownerId === ownerId)
}

// GET /api/v1/projects/{id}
export async function getProject(id: string): Promise<Project> {
  await delay()
  const p = projects.find((x) => x.id === id)
  if (!p) throw new Error('Проект не найден')
  return p
}

// POST /api/v1/projects
export type NewProject = Omit<
  Project,
  'id' | 'version' | 'createdAt' | 'updatedAt' | 'latestScore' | 'scoreHistory' | 'nextStep' | 'sentToMentorAt' | 'selectedPrograms' | 'checklist' | 'trackCompletedAt'
>
export async function createProject(input: NewProject): Promise<Project> {
  await delay()
  const now = new Date().toISOString()
  const p: Project = {
    ...input,
    id: nextId('p'),
    version: 1,
    createdAt: now,
    updatedAt: now,
  }
  projects.push(p)
  return p
}

// PUT /api/v1/projects/{id}  (каждое сохранение повышает версию)
export async function updateProject(
  id: string,
  patch: Partial<NewProject>,
): Promise<Project> {
  await delay()
  const p = projects.find((x) => x.id === id)
  if (!p) throw new Error('Проект не найден')
  Object.assign(p, patch, {
    version: p.version + 1,
    updatedAt: new Date().toISOString(),
  })
  return p
}

type EvalResult = Required<Pick<Evaluation, 'totalScore' | 'criteria' | 'recommendations' | 'recommendationGains'>>

/** Повторная оценка: небольшой рост по всем критериям (демо истории). */
function improve(last: Evaluation): EvalResult {
  return {
    totalScore: Math.min(95, (last.totalScore ?? 50) + 6),
    criteria: (last.criteria ?? []).map((c) => ({ ...c, score: Math.min(98, c.score + 6) })),
    recommendations: last.recommendations ?? [],
    recommendationGains: last.recommendationGains ?? [],
  }
}

const clamp = (n: number) => Math.max(30, Math.min(88, Math.round(n)))
const byLength = (n: number) => clamp(32 + Math.min(n, 360) / 6.5)

const WEAK: Record<CriterionKey, [string, string]> = {
  relevance: ['Проблема описана слишком кратко, не видно, кто и как часто с ней сталкивается.', 'Опишите, кто сталкивается с проблемой, как часто и к чему это приводит. Лучше приложить цифры или цитаты из интервью.'],
  novelty: ['Решение описано общими словами, отличие от существующих подходов не показано.', 'Объясните, чем решение отличается от существующих, и что именно у вас нового.'],
  market: ['Аудитория и рынок описаны кратко, нет оценки размера и способа монетизации.', 'Оцените размер аудитории и опишите, как проект будет зарабатывать и как привлечёт первых клиентов.'],
  feasibility: ['Недостаточно деталей, чтобы судить о технической реализуемости и сроках.', 'Опишите, из чего состоит первая версия, кто её делает и за какое время.'],
  competitors: ['Конкуренты не описаны или описаны поверхностно.', 'Назовите 3-5 конкурентов или альтернатив и сравните цены и возможности в таблице.'],
}
const OK: Record<CriterionKey, string> = {
  relevance: 'Проблема описана понятно и подтверждена примерами.',
  novelty: 'Решение описано конкретно, отличия от аналогов заметны.',
  market: 'Аудитория и способ заработка описаны, есть основания для оценки рынка.',
  feasibility: 'Описание достаточно подробное, прототип выглядит реалистично.',
  competitors: 'Конкуренты названы, есть основа для сравнения.',
}

/** Первая оценка проекта по тексту: чем подробнее описание, тем выше балл. */
function evaluateByText(p: Project): EvalResult {
  const len = (s: string) => s.trim().length
  const scores: Record<CriterionKey, number> = {
    relevance: byLength(len(p.problem)),
    novelty: byLength(len(p.solution)),
    market: byLength(len(p.market) + len(p.businessModel) * 0.5),
    feasibility: byLength(len(p.solution) + p.team.length * 40),
    competitors: len(p.competitors) === 0 ? 28 : byLength(len(p.competitors) * 1.5),
  }
  const keys = Object.keys(scores) as CriterionKey[]
  const criteria = keys.map((key) => ({
    key,
    score: scores[key],
    rationale: scores[key] < 55 ? WEAK[key][0] : OK[key],
  }))
  const weakest = [...criteria].sort((a, b) => a.score - b.score).slice(0, 3)
  return {
    totalScore: Math.round(criteria.reduce((sum, c) => sum + c.score, 0) / criteria.length),
    criteria,
    recommendations: weakest.map((c) => WEAK[c.key][1]),
    recommendationGains: weakest.map((c) => Math.max(2, Math.min(12, Math.round((85 - c.score) / 5)))),
  }
}

// POST /api/v1/projects/{id}/evaluations  -> сразу PENDING
export async function startEvaluation(projectId: string): Promise<Evaluation> {
  await delay(200)
  const project = projects.find((p) => p.id === projectId)
  if (!project) throw new Error('Проект не найден')
  const ev: Evaluation = {
    id: nextId('e'),
    projectId,
    projectVersion: project.version,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    automatic: true,
  }
  evaluations.push(ev)
  const shouldFail = failNextEvaluation
  failNextEvaluation = false

  setTimeout(() => {
    if (shouldFail) {
      ev.status = 'FAILED'
      ev.errorMessage = 'Модель не ответила вовремя. Попробуйте ещё раз.'
      return
    }
    const last = [...evaluations]
      .reverse()
      .find((e) => e.projectId === projectId && e.status === 'DONE')
    const result = last ? improve(last) : evaluateByText(project)
    Object.assign(ev, result, {
      status: 'DONE' as const,
      modelVersion: 'claude-sonnet-5-5',
      promptVersion: 'expert-v1',
    })
    project.latestScore = result.totalScore
    project.scoreHistory = [...(project.scoreHistory ?? []), result.totalScore]
    const first = result.recommendations[0]
    project.nextStep = first
      ? { text: first, gain: Math.max(1, Math.min(8, 100 - result.totalScore)) }
      : undefined
  }, FAKE_AI_MS)

  return ev
}

// POST /api/v1/projects/{id}/send-to-mentor
export async function sendToMentor(projectId: string): Promise<Project> {
  await delay()
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Проект не найден')
  p.sentToMentorAt = new Date().toISOString()
  return { ...p }
}

// GET /api/v1/evaluations/{id}  (клиент опрашивает раз в 2 с, пока PENDING)
export async function getEvaluation(id: string): Promise<Evaluation> {
  await delay(150)
  const ev = evaluations.find((e) => e.id === id)
  if (!ev) throw new Error('Оценка не найдена')
  return { ...ev }
}

// GET /api/v1/projects/{id}/evaluations
export async function listEvaluations(projectId: string): Promise<Evaluation[]> {
  await delay()
  return evaluations
    .filter((e) => e.projectId === projectId)
    .map((e) => ({ ...e }))
}

// GET /api/v1/mentor/queue
export interface QueueItem {
  project: Project
  /** Есть, если заключение уже дано. */
  review?: ExpertReview
}
export async function mentorQueue(): Promise<QueueItem[]> {
  await delay()
  return projects
    .map((project) => ({ project, review: reviews.find((r) => r.projectId === project.id) }))
    .sort(
      (a, b) =>
        Number(!!a.review) - Number(!!b.review) ||
        a.project.updatedAt.localeCompare(b.project.updatedAt),
    )
}

// GET /api/v1/projects/{id}/comments, POST ...
export async function listComments(projectId: string): Promise<Comment[]> {
  await delay(150)
  return comments.filter((c) => c.projectId === projectId)
}
export async function addComment(
  projectId: string,
  authorId: string,
  text: string,
): Promise<Comment> {
  await delay(150)
  const c: Comment = {
    id: nextId('c'),
    projectId,
    authorId,
    text,
    createdAt: new Date().toISOString(),
  }
  comments.push(c)
  return c
}

// POST /api/v1/projects/{id}/expert-review
export async function submitExpertReview(
  projectId: string,
  mentorId: string,
  conclusion: string,
  finalScore: number,
): Promise<ExpertReview> {
  await delay()
  if (reviews.some((r) => r.projectId === projectId)) throw new Error('Заключение уже дано')
  const r: ExpertReview = {
    id: nextId('r'),
    projectId,
    mentorId,
    conclusion,
    finalScore,
    createdAt: new Date().toISOString(),
  }
  reviews.push(r)
  return r
}
export async function getExpertReview(
  projectId: string,
): Promise<ExpertReview | undefined> {
  await delay(150)
  return reviews.find((r) => r.projectId === projectId)
}

// GET /api/v1/analytics
export interface Analytics {
  projects: number
  students: number
  evaluated: number
  avgScore: number | null
  selected: number
  byStage: Record<Stage, number>
  bySchool: Array<{ school: string; count: number; avg: number | null }>
  byDirection: Array<{ direction: Direction; count: number }>
  bands: { low: number; mid: number; high: number }
}
export async function getAnalytics(): Promise<Analytics> {
  await delay()
  const scored = projects.filter((p) => p.latestScore !== undefined)
  const avg = (list: Project[]) => {
    const s = list.filter((p) => p.latestScore !== undefined)
    return s.length ? Math.round(s.reduce((a, p) => a + (p.latestScore ?? 0), 0) / s.length) : null
  }
  const byStage = { IDEA: 0, VALIDATION: 0, MVP: 0, PITCH: 0 } as Record<Stage, number>
  for (const p of projects) byStage[p.stage]++
  const schools = [...new Set(projects.map((p) => p.school ?? '—'))]
  const dirs = [...new Set(projects.map((p) => p.direction))]
  return {
    projects: projects.length,
    students: new Set(projects.flatMap((p) => p.team.map((m) => m.fullName))).size,
    evaluated: scored.length,
    avgScore: avg(projects),
    selected: projects.filter((p) => (p.selectedPrograms?.length ?? 0) > 0).length,
    byStage,
    bySchool: schools
      .map((school) => {
        const list = projects.filter((p) => (p.school ?? '—') === school)
        return { school, count: list.length, avg: avg(list) }
      })
      .sort((a, b) => b.count - a.count),
    byDirection: dirs
      .map((direction) => ({ direction, count: projects.filter((p) => p.direction === direction).length }))
      .sort((a, b) => b.count - a.count),
    bands: {
      low: scored.filter((p) => (p.latestScore ?? 0) < 50).length,
      mid: scored.filter((p) => (p.latestScore ?? 0) >= 50 && (p.latestScore ?? 0) < 75).length,
      high: scored.filter((p) => (p.latestScore ?? 0) >= 75).length,
    },
  }
}

// PUT /api/v1/projects/{id}/programs/{program}  (добавить или убрать отбор)
export async function toggleProgram(projectId: string, program: Program): Promise<Project> {
  await delay(200)
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Проект не найден')
  const cur = p.selectedPrograms ?? []
  p.selectedPrograms = cur.includes(program) ? cur.filter((x) => x !== program) : [...cur, program]
  return { ...p }
}

// PUT /api/v1/projects/{id}/checklist/{key}
export async function setChecklistItem(projectId: string, key: string, done: boolean): Promise<Project> {
  await delay(150)
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Проект не найден')
  p.checklist = { ...p.checklist, [key]: done }
  return structuredClone(p)
}

// POST /api/v1/projects/{id}/advance-stage  (чек-лист этапа выполнен и балл ИИ не ниже порога)
export async function advanceStage(projectId: string): Promise<Project> {
  await delay()
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Проект не найден')
  if (!gateFor(p).ok) throw new Error('Условия перехода не выполнены')
  const next = STAGES[STAGES.indexOf(p.stage) + 1]
  if (next) {
    p.stage = next
    p.updatedAt = new Date().toISOString()
  } else {
    p.trackCompletedAt = new Date().toISOString()
  }
  return structuredClone(p)
}

// GET /api/v1/showcase?direction=&stage=&minScore=
export async function showcase(filter: {
  direction?: string
  stage?: string
  minScore?: number
}): Promise<Project[]> {
  await delay()
  return projects
    .filter(
    (p) =>
      (!filter.direction || p.direction === filter.direction) &&
      (!filter.stage || p.stage === filter.stage) &&
      (filter.minScore === undefined || (p.latestScore ?? 0) >= filter.minScore),
    )
    .map((p) => ({ ...p }))
}

// Для ручной проверки состояний в консоли браузера (только режим разработки).
if (import.meta.env.DEV) Object.assign(window, { __mock: mock })
