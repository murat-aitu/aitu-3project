// Мок-API. Повторяет форму будущего REST API (/api/v1), чтобы позже заменить
// этот файл реальными запросами без правки экранов.
// Данные живут в памяти и сбрасываются при перезагрузке страницы.
import type {
  Comment,
  DemoRole,
  Evaluation,
  ExpertReview,
  Project,
  User,
} from '../domain/types'
import {
  comments as seedComments,
  evaluations as seedEvaluations,
  expertReviews as seedReviews,
  projects as seedProjects,
  users,
} from './data'

const projects: Project[] = structuredClone(seedProjects)
const evaluations: Evaluation[] = structuredClone(seedEvaluations)
const comments: Comment[] = structuredClone(seedComments)
const reviews: ExpertReview[] = structuredClone(seedReviews)

/** Имитация сетевой задержки. */
const delay = (ms = 300) => new Promise<void>((r) => setTimeout(r, ms))

/** Время «работы ИИ» в демо, мс. В боевом API экспертиза занимает 5-20 с. */
const FAKE_AI_MS = 4000
/** Если true, следующая экспертиза завершится ошибкой (для проверки экрана ошибки). */
let failNextEvaluation = false
export const mock = {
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
  'id' | 'version' | 'createdAt' | 'updatedAt' | 'latestScore'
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
    const total = Math.min(95, (last?.totalScore ?? 50) + 6)
    ev.status = 'DONE'
    ev.totalScore = total
    ev.criteria = (last?.criteria ?? []).map((c) => ({
      ...c,
      score: Math.min(98, c.score + 6),
    }))
    ev.recommendations = last?.recommendations ?? [
      'Добавьте больше данных о рынке и конкурентах.',
    ]
    ev.modelVersion = 'claude-sonnet-5-5'
    ev.promptVersion = 'expert-v1'
    project.latestScore = total
  }, FAKE_AI_MS)

  return ev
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
export async function mentorQueue(): Promise<Project[]> {
  await delay()
  const reviewed = new Set(reviews.map((r) => r.projectId))
  return projects.filter((p) => !reviewed.has(p.id))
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

// GET /api/v1/showcase?direction=&stage=&minScore=
export async function showcase(filter: {
  direction?: string
  stage?: string
  minScore?: number
}): Promise<Project[]> {
  await delay()
  return projects.filter(
    (p) =>
      (!filter.direction || p.direction === filter.direction) &&
      (!filter.stage || p.stage === filter.stage) &&
      (filter.minScore === undefined || (p.latestScore ?? 0) >= filter.minScore),
  )
}
