// Реальный API (бэкенд на Spring, /api/v1). Имена и сигнатуры функций совпадают с mocks/api.ts,
// поэтому экраны не знают, что именно под ними. Лишние параметры (ownerId, authorId, mentorId)
// оставлены для совместимости и не отправляются: пользователя сервер берёт из токена.
import { PROGRAMS, SCHOOLS } from '../domain/labels'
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
import type { Analytics, NewProject, QueueItem } from '../mocks/api'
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

export const submitExpertReview = (projectId: string, _mentorId: string, conclusion: string, finalScore: number) =>
  api<ExpertReview>(`/projects/${projectId}/expert-review`, {
    method: 'POST',
    body: JSON.stringify({ conclusion, finalScore }),
  })

/** 404 значит «заключения пока нет». */
export async function getExpertReview(projectId: string): Promise<ExpertReview | undefined> {
  try {
    return await api<ExpertReview>(`/projects/${projectId}/expert-review`)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return undefined
    throw e
  }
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
export async function mentorQueue(): Promise<QueueItem[]> {
  const [waiting, all] = await Promise.all([api<Project[]>('/mentor/queue'), showcase({})])
  const reviewed = all.filter((p) => p.expertScore != null)
  const withReview = await Promise.all(
    reviewed.map(async (project) => ({ project, review: await getExpertReview(project.id) })),
  )
  // Сверху те, кто ждёт решения ментора по этапу
  return [...waiting.map((p) => ({ project: withExtras(p) })), ...withReview].sort(
    (a, b) =>
      Number(!b.project.advanceRequestedAt) - Number(!a.project.advanceRequestedAt) ||
      (a.project.advanceRequestedAt ?? '').localeCompare(b.project.advanceRequestedAt ?? ''),
  )
}

export async function getAnalytics(): Promise<Analytics> {
  const [summary, all] = await Promise.all([
    api<{
      totalProjects: number
      uniqueStudents: number
      averageScore: number | null
      byStage: Record<Stage, number>
    }>('/analytics/summary'),
    showcase({}),
  ])
  const scored = all.filter((p) => p.latestScore !== undefined)
  const avg = (list: Project[]) => {
    const s = list.filter((p) => p.latestScore !== undefined)
    return s.length ? Math.round(s.reduce((a, p) => a + (p.latestScore ?? 0), 0) / s.length) : null
  }
  const schools = [...new Set<string>([...SCHOOLS, ...all.map((p) => p.school ?? '—')])]
  const dirs = [...new Set(all.map((p) => p.direction))]
  const score = (p: Project) => p.latestScore ?? 0
  return {
    projects: summary.totalProjects,
    students: summary.uniqueStudents,
    evaluated: scored.length,
    avgScore: summary.averageScore === null ? null : Math.round(summary.averageScore),
    selected: all.filter((p) => (p.selectedPrograms?.length ?? 0) > 0).length,
    byStage: summary.byStage,
    bySchool: schools
      .map((school) => {
        const list = all.filter((p) => (p.school ?? '—') === school)
        return { school, count: list.length, avg: avg(list) }
      })
      .sort((a, b) => b.count - a.count),
    byDirection: dirs
      .map((direction) => ({ direction, count: all.filter((p) => p.direction === direction).length }))
      .sort((a, b) => b.count - a.count),
    bands: {
      low: scored.filter((p) => score(p) < 50).length,
      mid: scored.filter((p) => score(p) >= 50 && score(p) < 75).length,
      high: scored.filter((p) => score(p) >= 75).length,
    },
  }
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

