// Реальный API (бэкенд на Spring, /api/v1). Имена и сигнатуры функций совпадают с mocks/api.ts,
// поэтому экраны не знают, что именно под ними. Лишние параметры (ownerId, authorId, mentorId)
// оставлены для совместимости и не отправляются: пользователя сервер берёт из токена.
import { buildAnalytics, type Analytics, type Period } from '../domain/analytics'
import { latestReview, requestReReview as requestReReviewFlow, sortReviews, submitReview, waitingSince } from '../domain/expertReview'
import { withLoads, type MentorLoad } from '../domain/mentors'
import { PROGRAMS } from '../domain/labels'
import {
  advance as advanceFlow,
  decideAdvance as decideAdvanceFlow,
  markPitchBuilt as markPitchBuiltFlow,
  requestAdvance as requestAdvanceFlow,
  saveEvidence as saveEvidenceFlow,
  type EvidenceInput,
  type FlowResult,
} from '../domain/trackFlow'
import type {
  AppNotification,
  Comment,
  DemoRole,
  Evaluation,
  ExpertReview,
  Program,
  Project,
  Stage,
  TrackDecision,
  User,
} from '../domain/types'
import type { NewProject, QueueItem } from '../mocks/api'
import { addNotification, listStoredNotifications, markStoredRead, patchExtras, withExtras } from './extras'
import { api, ApiError, tokenStore } from './http'

export async function demoLogin(role: DemoRole): Promise<User> {
  const { token, user } = await api<{ token: string; user: User }>('/auth/demo-login', {
    method: 'POST',
    body: JSON.stringify({ role }),
  })
  tokenStore.set(token)
  return user
}

export const getMe = () => api<User>('/me')
export const listDemoUsers = () => api<User[]>('/users')

/** Сводка для списка: баллы по версиям и главная рекомендация берутся из истории оценок. */
async function withSummary(p: Project): Promise<Project> {
  const list = await listEvaluations(p.id).catch(() => [] as Evaluation[])
  const done = list.filter((e) => e.status === 'DONE').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const last = done[done.length - 1]
  const first = last?.recommendations?.[0]
  return {
    ...p,
    scoreHistory: done.map((e) => e.totalScore ?? 0),
    nextStep: first ? { text: first, gain: last?.recommendationGains?.[0] } : undefined,
  }
}

export async function listMyProjects(_ownerId?: string): Promise<Project[]> {
  const list = await api<Project[]>('/projects')
  return Promise.all(list.map((p) => withSummary(withExtras(p))))
}

export async function getProject(id: string): Promise<Project> {
  return withExtras(await api<Project>(`/projects/${id}`))
}

const body = (input: Partial<NewProject>) => {
  const { title, direction, stage, problem, solution, market, businessModel, competitors, team, openForInvestors } = input
  return JSON.stringify({ title, direction, stage, problem, solution, market, businessModel, competitors, team, openForInvestors })
}

export async function createProject(input: NewProject): Promise<Project> {
  return withExtras(await api<Project>('/projects', { method: 'POST', body: body(input) }))
}

export async function updateProject(id: string, patch: Partial<NewProject>): Promise<Project> {
  return withExtras(await api<Project>(`/projects/${id}`, { method: 'PUT', body: body(patch) }))
}

export const startEvaluation = (projectId: string) =>
  api<Evaluation>(`/projects/${projectId}/evaluations`, { method: 'POST' })

export const getEvaluation = (id: string) => api<Evaluation>(`/evaluations/${id}`)

export const listEvaluations = (projectId: string) => api<Evaluation[]>(`/projects/${projectId}/evaluations`)

export const listComments = (projectId: string) => api<Comment[]>(`/projects/${projectId}/comments`)

export const addComment = (projectId: string, _authorId: string, text: string) =>
  api<Comment>(`/projects/${projectId}/comments`, { method: 'POST', body: JSON.stringify({ text }) })

/**
 * Новое заключение. Правило «новое только по просьбе студента» проверяем и здесь: прежний бэкенд
 * разрешал перезаписывать заключение в любой момент. Просьба о повторной экспертизе и уведомление
 * студенту пока хранятся в браузере (api/extras.ts), см. docs/review-api.md.
 */
export async function submitExpertReview(
  projectId: string,
  mentorId: string,
  conclusion: string,
  finalScore: number,
): Promise<ExpertReview> {
  const [p, current] = await Promise.all([getProject(projectId), getExpertReview(projectId)])
  const now = new Date().toISOString()
  const { patch, notice } = submitReview(p, current, { mentorId, conclusion, finalScore }, now, '')
  const saved = await api<ExpertReview>(`/projects/${projectId}/expert-review`, {
    method: 'POST',
    body: JSON.stringify({ conclusion, finalScore }),
  })
  patchExtras(projectId, patch)
  if (notice) addNotification(p.ownerId, projectId, notice, now)
  return { ...saved, projectVersion: saved.projectVersion ?? p.version }
}

/**
 * Прежний бэкенд не присылает версию заключения: считаем его заключением к текущей версии,
 * чтобы не показывать студенту ложное «проект изменён после заключения».
 */
async function withReviewVersion(projectId: string, list: ExpertReview[]): Promise<ExpertReview[]> {
  if (list.every((r) => r.projectVersion != null)) return list
  const { version } = await getProject(projectId)
  return list.map((r) => ({ ...r, projectVersion: r.projectVersion ?? version }))
}

/** 404 значит «заключения пока нет». */
export async function getExpertReview(projectId: string): Promise<ExpertReview | undefined> {
  try {
    const r = await api<ExpertReview>(`/projects/${projectId}/expert-review`)
    return (await withReviewVersion(projectId, [r]))[0]
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return undefined
    throw e
  }
}

/** История заключений, от старых к новым. Пока бэкенд её не отдаёт (404), это одно действующее заключение. */
export async function listExpertReviews(projectId: string): Promise<ExpertReview[]> {
  try {
    const list = await api<ExpertReview[]>(`/projects/${projectId}/expert-reviews`)
    return withReviewVersion(projectId, sortReviews(list))
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 404)) throw e
    const one = await getExpertReview(projectId)
    return one ? [one] : []
  }
}

/** Студент просит повторную экспертизу. Пока без бэкенда: отметка в браузере. */
export async function requestReReview(projectId: string): Promise<Project> {
  const [p, reviews] = await Promise.all([getProject(projectId), listExpertReviews(projectId)])
  patchExtras(projectId, requestReReviewFlow(p, latestReview(reviews), new Date().toISOString()).patch)
  return getProject(projectId)
}

export async function showcase(filter: { direction?: string; stage?: string; minScore?: number }): Promise<Project[]> {
  const q = new URLSearchParams()
  if (filter.direction) q.set('direction', filter.direction)
  if (filter.stage) q.set('stage', filter.stage)
  if (filter.minScore) q.set('minScore', String(filter.minScore))
  const list = await api<Project[]>(`/showcase${q.size ? `?${q}` : ''}`)
  return list.map(withExtras)
}

/** Очередь: ждущие заключения с сервера, затем проекты с уже данным заключением. */
export async function mentorQueue(mentorId: string): Promise<QueueItem[]> {
  const [waiting, all] = await Promise.all([api<Project[]>('/mentor/queue'), showcase({})])
  // Пока бэкенд не знает о назначениях: скрываем только проекты, отданные другому ментору
  const mine = (p: Project) => !p.mentorId || p.mentorId === mentorId
  const reviewed = all.filter((p) => p.expertScore != null && mine(p))
  const withReview = await Promise.all(
    reviewed.map(async (project) => ({ project, review: await getExpertReview(project.id) })),
  )
  // Сверху те, кто ждёт решения ментора (этап или повторная экспертиза), дольше всех ждущие выше
  return [...waiting.map((p) => ({ project: withExtras(p) })).filter((i) => mine(i.project)), ...withReview].sort(
    (a, b) =>
      Number(!waitingSince(b.project)) - Number(!waitingSince(a.project)) ||
      (waitingSince(a.project) ?? '').localeCompare(waitingSince(b.project) ?? ''),
  )
}

/** Менторы из пользователей; специализация и загрузка считаются на клиенте, пока нет GET /mentors. */
export async function listMentors(): Promise<MentorLoad[]> {
  const [users, all] = await Promise.all([listDemoUsers(), showcase({})])
  const mentors = users.filter((u) => u.role === 'MENTOR').map((user) => ({ user, expertise: user.expertise ?? [] }))
  return withLoads(mentors, all)
}

export async function assignMentor(projectId: string, mentorId: string): Promise<Project> {
  patchExtras(projectId, { mentorId, mentorAssignedAt: new Date().toISOString() })
  return getProject(projectId)
}

/** Сводка руководства считается на клиенте из витрины; позже её отдаст GET /analytics?period=. */
export async function getAnalytics(period: Period): Promise<Analytics> {
  return buildAnalytics(await showcase({}), period, new Date())
}

// ---- Пока без бэкенда: хранится в браузере (api/extras.ts) ----

/** Применяет правило трека к локальным данным и кладёт уведомление владельцу проекта. */
function applyFlow(p: Project, { patch, notice }: FlowResult, now: string) {
  patchExtras(p.id, patch)
  if (notice) addNotification(p.ownerId, p.id, notice, now)
  return getProject(p.id)
}

export async function saveEvidence(projectId: string, stage: Stage, input: EvidenceInput): Promise<Project> {
  const p = await getProject(projectId)
  return applyFlow(p, saveEvidenceFlow(p, stage, input, new Date().toISOString()), '')
}

export async function advanceStage(projectId: string): Promise<Project> {
  const p = await getProject(projectId)
  return applyFlow(p, advanceFlow(p), '')
}

export async function requestAdvance(projectId: string): Promise<Project> {
  const p = await getProject(projectId)
  const now = new Date().toISOString()
  return applyFlow(p, requestAdvanceFlow(p, now), now)
}

export async function decideAdvance(projectId: string, decision: TrackDecision, comment?: string): Promise<Project> {
  const p = await getProject(projectId)
  const now = new Date().toISOString()
  return applyFlow(p, decideAdvanceFlow(p, decision, comment, now), now)
}

export async function markPitchBuilt(projectId: string): Promise<Project> {
  const p = await getProject(projectId)
  return applyFlow(p, markPitchBuiltFlow(p, new Date().toISOString()), '')
}

export async function listNotifications(userId: string): Promise<AppNotification[]> {
  return listStoredNotifications(userId)
}

export async function markNotificationsRead(userId: string, ids?: string[]): Promise<void> {
  markStoredRead(userId, ids)
}

export async function toggleProgram(projectId: string, program: Program): Promise<Project> {
  const p = await getProject(projectId)
  const cur = (p.selectedPrograms ?? []).filter((x) => PROGRAMS.includes(x))
  patchExtras(projectId, { selectedPrograms: cur.includes(program) ? cur.filter((x) => x !== program) : [...cur, program] })
  return getProject(projectId)
}

