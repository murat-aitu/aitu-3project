// Мок-API. Повторяет форму будущего REST API (/api/v1), чтобы позже заменить
// этот файл реальными запросами без правки экранов.
// Данные живут в памяти и сбрасываются при перезагрузке страницы.
import { buildAnalytics, finalScoreOf, type Analytics, type Period } from '../domain/analytics'
import { demoCohort } from './cohort'
import { withLoads, type MentorLoad } from '../domain/mentors'
import type {
  AppNotification,
  Comment,
  CriterionKey,
  DemoRole,
  Evaluation,
  ExpertReview,
  Program,
  Project,
  Stage,
  TrackDecision,
  User,
} from '../domain/types'
import {
  latestReview,
  requestReReview as requestReReviewFlow,
  sortReviews,
  submitReview,
  waitingSince,
} from '../domain/expertReview'
import { seedTrack } from '../domain/track'
import {
  advance as advanceFlow,
  decideAdvance as decideAdvanceFlow,
  markPitchBuilt as markPitchBuiltFlow,
  requestAdvance as requestAdvanceFlow,
  saveEvidence as saveEvidenceFlow,
  type EvidenceInput,
  type FlowResult,
} from '../domain/trackFlow'
import {
  comments as seedComments,
  evaluations as seedEvaluations,
  expertReviews as seedReviews,
  heroFirstEvaluation,
  projects as seedProjects,
  users,
} from './data'

const projects: Project[] = structuredClone(seedProjects)
/** Заполняет демо-трек: прошлые этапы пройдены, на текущем есть часть доказательств. */
for (const p of projects) {
  Object.assign(p, seedTrack(p))
  if (p.trackCompletedAt) p.mentorConfirmed = { ...p.mentorConfirmed, PITCH: p.trackCompletedAt }
}

/**
 * Заглушки для вкладки «Нужно решение» у ментора: три студента уже отправили этап на подтверждение
 * (у каждого приложено доказательство ступени 3), с разным временем ожидания.
 */
const HOUR = 3_600_000
const waiting: Array<{ id: string; ago: number; stage3: string }> = [
  { id: 'p-11', ago: 2 * HOUR, stage3: 'We defended the pitch at a rehearsal in front of a group of 12 and took their notes on pace into account. Recording: https://example.com/defense' },
  { id: 'p-7', ago: 26 * HOUR, stage3: '23 students use the prototype and 9 of them visit every week. Demo: https://example.com/fintrack-usage' },
  { id: 'p-10', ago: 50 * HOUR, stage3: 'Launched on two machines: 14 students booked practice through the app. Report: https://example.com/robolab-pilot' },
]
for (const w of waiting) {
  const p = projects.find((x) => x.id === w.id)
  if (!p) continue
  const stage = p.stage
  p.evidence = { ...p.evidence, [stage]: { ...p.evidence?.[stage], 3: { text: w.stage3, files: [], at: p.updatedAt } } }
  p.advanceRequestedAt = new Date(Date.now() - w.ago).toISOString()
}

// p-3: студент доработал проект после заключения и уже попросил повторную экспертизу
{
  const p = projects.find((x) => x.id === 'p-3')
  if (p) p.reReviewRequestedAt = new Date(Date.now() - 5 * HOUR).toISOString()
}

const evaluations: Evaluation[] = structuredClone(seedEvaluations)
const comments: Comment[] = structuredClone(seedComments)
const reviews: ExpertReview[] = structuredClone(seedReviews)
/** Уведомления студентам о решениях ментора, новые сверху. */
const notifications: AppNotification[] = []

/** Действующее (последнее) заключение по проекту. */
const reviewOf = (projectId: string) => latestReview(reviews.filter((r) => r.projectId === projectId))
/** Проект с баллом ментора из действующего заключения (итоговый балл берёт его первым). */
const withExpertScore = (p: Project): Project => ({ ...p, expertScore: reviewOf(p.id)?.finalScore ?? null })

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
  if (!user) throw new Error('Demo user not found')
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
  if (simulate === 'error') throw new Error('Network unavailable')
  if (simulate === 'empty') return []
  return projects.filter((p) => p.ownerId === ownerId)
}

// GET /api/v1/projects/{id}
export async function getProject(id: string): Promise<Project> {
  await delay()
  const p = projects.find((x) => x.id === id)
  if (!p) throw new Error('Project not found')
  return p
}

// POST /api/v1/projects
export type NewProject = Omit<
  Project,
  'id' | 'version' | 'createdAt' | 'updatedAt' | 'latestScore' | 'scoreHistory' | 'nextStep' | 'sentToMentorAt' | 'selectedPrograms' | 'evidence' | 'mentorConfirmed' | 'pitchBuiltAt' | 'trackCompletedAt' | 'reReviewRequestedAt'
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
  if (!p) throw new Error('Project not found')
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
  relevance: ['The problem is described too briefly: it is not clear who faces it and how often.', 'State who faces the problem, how often and what it costs them, with one number or an interview quote.'],
  novelty: ['The solution is described in general terms and the difference from existing approaches is not shown.', 'Name the closest alternative and say in one sentence what your solution does that it cannot.'],
  market: ['The audience and market are described briefly, with no size estimate or monetisation approach.', 'Estimate the audience size with a source, then state the price and how you win the first 100 customers.'],
  feasibility: ['There is not enough detail to judge technical feasibility and timing.', 'List what the first version includes, who builds it and the delivery date, in three lines.'],
  competitors: ['Competitors are missing or described superficially.', 'Compare 3-5 competitors or alternatives on price and key features in one table.'],
}
const OK: Record<CriterionKey, string> = {
  relevance: 'The problem is clearly described and backed by examples.',
  novelty: 'The solution is described specifically and the differences from alternatives are visible.',
  market: 'The audience and revenue approach are described, giving a basis for a market estimate.',
  feasibility: 'The description is detailed enough and the prototype looks realistic.',
  competitors: 'Competitors are named and there is a basis for comparison.',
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

/**
 * Сюжет презентации: после первой экспертиза героя ментор уже закреплён и дал заключение.
 * Студент видит его у себя, ментор в своей очереди: один набор данных, два экрана.
 */
function heroMentorConclusion(project: Project) {
  const now = new Date().toISOString()
  project.mentorId = 'u-mentor-1'
  project.mentorAssignedAt = now
  const result = submitReview(
    project,
    undefined,
    {
      mentorId: 'u-mentor-1',
      finalScore: 74,
      conclusion:
        'The problem is real and the data is strong. But the claim that there are no competitors will not survive the first investor question: Forage, Parker Dewey and Riipen do something close. Show a table of how you differ, and bring letters from three companies that will post tasks. Without employers the platform has nobody to grade the students. Start the track from the idea stage.',
    },
    now,
    nextId('r'),
  )
  reviews.push(result.review)
  applyFlow(project, result, now)
}

// POST /api/v1/projects/{id}/evaluations  -> сразу PENDING
export async function startEvaluation(projectId: string): Promise<Evaluation> {
  await delay(200)
  const project = projects.find((p) => p.id === projectId)
  if (!project) throw new Error('Project not found')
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
      ev.errorMessage = 'The model did not respond in time. Please try again.'
      return
    }
    const last = [...evaluations]
      .reverse()
      .find((e) => e.projectId === projectId && e.status === 'DONE')
    const result: EvalResult = last
      ? improve(last)
      : projectId === 'p-hero'
        ? (structuredClone(heroFirstEvaluation) as unknown as EvalResult)
        : evaluateByText(project)
    Object.assign(ev, result, {
      status: 'DONE' as const,
      modelVersion: 'claude-sonnet-5-5',
      promptVersion: 'expert-v1',
    })
    project.latestScore = result.totalScore
    project.scoreHistory = [...(project.scoreHistory ?? []), result.totalScore]
    if (projectId === 'p-hero' && !last) heroMentorConclusion(project)
    const first = result.recommendations[0]
    project.nextStep = first
      ? { text: first, gain: Math.max(1, Math.min(8, 100 - result.totalScore)) }
      : undefined
  }, FAKE_AI_MS)

  return ev
}

// GET /api/v1/evaluations/{id}  (клиент опрашивает раз в 2 с, пока PENDING)
export async function getEvaluation(id: string): Promise<Evaluation> {
  await delay(150)
  const ev = evaluations.find((e) => e.id === id)
  if (!ev) throw new Error('Evaluation not found')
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
  /** Действующее заключение, если уже дано. */
  review?: ExpertReview
}
export async function mentorQueue(mentorId: string): Promise<QueueItem[]> {
  await delay()
  return projects
    .filter((project) => project.mentorId === mentorId)
    .map((project) => ({ project, review: reviewOf(project.id) }))
    .sort(
      (a, b) =>
        // сверху ждущие решения ментора (этап или повторная экспертиза), дольше всех ждущие выше
        Number(!waitingSince(b.project)) - Number(!waitingSince(a.project)) ||
        (waitingSince(a.project) ?? '').localeCompare(waitingSince(b.project) ?? '') ||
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

// POST /api/v1/projects/{id}/expert-review  (новое заключение к текущей версии; старые остаются в истории)
export async function submitExpertReview(
  projectId: string,
  mentorId: string,
  conclusion: string,
  finalScore: number,
): Promise<ExpertReview> {
  await delay()
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Project not found')
  const now = new Date().toISOString()
  const result = submitReview(p, reviewOf(projectId), { mentorId, conclusion, finalScore }, now, nextId('r'))
  reviews.push(result.review)
  applyFlow(p, result, now)
  return { ...result.review }
}

// GET /api/v1/projects/{id}/expert-review  (действующее заключение; 404, если нет)
export async function getExpertReview(
  projectId: string,
): Promise<ExpertReview | undefined> {
  await delay(150)
  const r = reviewOf(projectId)
  return r && { ...r }
}

// GET /api/v1/projects/{id}/expert-reviews  (все заключения, от старых к новым)
export async function listExpertReviews(projectId: string): Promise<ExpertReview[]> {
  await delay(150)
  return sortReviews(reviews.filter((r) => r.projectId === projectId)).map((r) => ({ ...r }))
}

// POST /api/v1/projects/{id}/expert-review/request  (студент: повторная экспертиза после доработки)
export async function requestReReview(projectId: string): Promise<Project> {
  await delay()
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Project not found')
  const now = new Date().toISOString()
  return applyFlow(p, requestReReviewFlow(p, reviewOf(projectId), now), now)
}

// GET /api/v1/analytics?period=TRIMESTER|YEAR|ALL
export type { Analytics } from '../domain/analytics'
let cohort: Project[] | null = null
export async function getAnalytics(period: Period): Promise<Analytics> {
  await delay()
  const now = new Date()
  cohort ??= demoCohort(now)
  // Балл ментора хранится в заключениях; итоговый балл берёт его первым
  const own = projects.map(withExpertScore)
  return buildAnalytics([...own, ...cohort], period, now, cohort.length)
}

// GET /api/v1/mentors  (менторы со специализацией и текущей загрузкой)
export async function listMentors(): Promise<MentorLoad[]> {
  await delay(150)
  const mentors = users.filter((u) => u.role === 'MENTOR').map((user) => ({ user, expertise: user.expertise ?? [] }))
  return withLoads(mentors, projects)
}

// PUT /api/v1/projects/{id}/mentor  (руководство назначает или меняет ментора)
export async function assignMentor(projectId: string, mentorId: string): Promise<Project> {
  await delay(250)
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Project not found')
  if (!users.some((u) => u.id === mentorId && u.role === 'MENTOR')) throw new Error('Mentor not found')
  p.mentorId = mentorId
  p.mentorAssignedAt = new Date().toISOString()
  return structuredClone(p)
}

// PUT /api/v1/projects/{id}/programs/{program}  (добавить или убрать отбор)
export async function toggleProgram(projectId: string, program: Program): Promise<Project> {
  await delay(200)
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Project not found')
  const cur = p.selectedPrograms ?? []
  p.selectedPrograms = cur.includes(program) ? cur.filter((x) => x !== program) : [...cur, program]
  return { ...p }
}

const trackProject = (projectId: string) => {
  const p = projects.find((x) => x.id === projectId)
  if (!p) throw new Error('Project not found')
  return p
}

/** Применяет результат правила трека к проекту и, если нужно, кладёт уведомление владельцу. */
function applyFlow(p: Project, { patch, notice }: FlowResult, now: string): Project {
  Object.assign(p, patch)
  if (notice) {
    notifications.unshift({
      ...notice,
      id: nextId('n'),
      userId: p.ownerId,
      projectId: p.id,
      createdAt: now,
      read: false,
    })
  }
  return structuredClone(p)
}

// PUT /api/v1/projects/{id}/evidence/{stage}  (студент: доказательство для текущего или будущего этапа)
export async function saveEvidence(projectId: string, stage: Stage, input: EvidenceInput): Promise<Project> {
  await delay(200)
  const p = trackProject(projectId)
  const now = new Date().toISOString()
  return applyFlow(p, saveEvidenceFlow(p, stage, input, now), now)
}

// POST /api/v1/projects/{id}/advance  (студент: переход там, где ментор не нужен)
export async function advanceStage(projectId: string): Promise<Project> {
  await delay()
  const p = trackProject(projectId)
  const now = new Date().toISOString()
  p.updatedAt = now
  return applyFlow(p, advanceFlow(p), now)
}

// POST /api/v1/projects/{id}/advance-request  (студент: отправить этап ментору)
export async function requestAdvance(projectId: string): Promise<Project> {
  await delay()
  const p = trackProject(projectId)
  const now = new Date().toISOString()
  return applyFlow(p, requestAdvanceFlow(p, now), now)
}

// POST /api/v1/projects/{id}/advance-decision  (ментор: подтвердить этап или вернуть)
export async function decideAdvance(projectId: string, decision: TrackDecision, comment?: string): Promise<Project> {
  await delay()
  const p = trackProject(projectId)
  const now = new Date().toISOString()
  const result = decideAdvanceFlow(p, decision, comment, now)
  if (result.patch.stage) p.updatedAt = now
  return applyFlow(p, result, now)
}

// POST /api/v1/projects/{id}/pitch-built  (платформа: питч скачан, засчитывает Питч 1)
export async function markPitchBuilt(projectId: string): Promise<Project> {
  await delay(50)
  const p = trackProject(projectId)
  return applyFlow(p, markPitchBuiltFlow(p, new Date().toISOString()), '')
}

// GET /api/v1/notifications  (уведомления текущего пользователя, новые сверху)
export async function listNotifications(userId: string): Promise<AppNotification[]> {
  await delay(100)
  return notifications.filter((n) => n.userId === userId).map((n) => ({ ...n }))
}

// POST /api/v1/notifications/read  (без ids: прочитать все)
export async function markNotificationsRead(userId: string, ids?: string[]): Promise<void> {
  await delay(50)
  for (const n of notifications) if (n.userId === userId && (!ids || ids.includes(n.id))) n.read = true
}

// GET /api/v1/showcase?direction=&stage=&minScore=
export async function showcase(filter: {
  direction?: string
  stage?: string
  minScore?: number
}): Promise<Project[]> {
  await delay()
  return projects
    .map(withExpertScore)
    .filter(
    (p) =>
      (!filter.direction || p.direction === filter.direction) &&
      (!filter.stage || p.stage === filter.stage) &&
      (filter.minScore === undefined || (finalScoreOf(p) ?? 0) >= filter.minScore),
    )
    .map((p) => ({ ...p }))
}

// Для ручной проверки состояний в консоли браузера (только режим разработки).
if (import.meta.env.DEV) Object.assign(window, { __mock: mock })
