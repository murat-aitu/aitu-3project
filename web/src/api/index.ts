// Единая точка доступа к данным для экранов. Режим выбирается адресом бэкенда:
// VITE_API_URL задан: реальный API; не задан: моки в памяти (так работает демо на GitHub Pages).
import * as mock from '../mocks/api'
import * as real from './real'
import { USE_REAL_API } from './mode'

export type { Analytics, NewProject, QueueItem } from '../mocks/api'
export { ApiError } from './http'
export { USE_REAL_API } from './mode'

// Проверка типов: реальная реализация обязана иметь те же функции и сигнатуры, что мок.
const impl: Omit<typeof mock, 'mock'> = USE_REAL_API ? real : mock

export const {
  addComment,
  advanceStage,
  assignMentor,
  createProject,
  decideAdvance,
  demoLogin,
  getAnalytics,
  getEvaluation,
  getExpertReview,
  getProject,
  listComments,
  listDemoUsers,
  listEvaluations,
  listExpertReviews,
  listMentors,
  listMyProjects,
  listNotifications,
  markNotificationsRead,
  markPitchBuilt,
  mentorQueue,
  requestAdvance,
  requestReReview,
  saveEvidence,
  showcase,
  startEvaluation,
  submitExpertReview,
  toggleProgram,
  updateProject,
} = impl
