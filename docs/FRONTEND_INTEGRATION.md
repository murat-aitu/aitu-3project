# Подключение web-клиента к бэкенду

Бэкенд (`backend/`) повторяет форму `web/src/mocks/api.ts` и типы `web/src/domain/types.ts`, но есть
отличия: токен, пользователь из токена, новые поля, формат ошибок, порядок списков. Здесь всё, что нужно
поменять во фронте при замене моков на `fetch`. Сам `web/` бэкенд не менял.

- Полный контракт: [`docs/openapi.yaml`](openapi.yaml) (генерируется из кода при `./mvnw verify`).
  `operationId` совпадают с именами функций мока: `listMyProjects`, `startEvaluation`, `getExpertReview` и т.д.
- Запуск бэкенда без ключей: [`backend/README.md`](../backend/README.md) (`cd backend && ./mvnw spring-boot:run`).

## 1. Адрес и CORS

- Базовый адрес: `http://localhost:8080/api/v1`. Удобно задать через `VITE_API_URL=http://localhost:8080`.
- CORS по умолчанию разрешает `http://localhost:5173` (dev-сервер Vite). Для GitHub Pages и других адресов
  бэкенд запускают с `CORS_ORIGINS=http://localhost:5173,https://<аккаунт>.github.io`.
- Cookie не используются (`credentials` не нужен). JS может читать заголовки `Location` и `Content-Disposition`.

## 2. Вход и токен

| | Мок | Бэкенд |
|---|---|---|
| Вход | `demoLogin(role)` → `User` | `POST /auth/demo-login` `{ "role": "STUDENT" }` → `{ token, user }` |
| Что хранить в сессии | `user.id` | `token` (JWT, живёт 12 часов) |
| Восстановление сессии | `listDemoUsers()` и поиск по id | `GET /me` с токеном |
| Каждый запрос | без заголовков | `Authorization: Bearer <token>` |
| Токен истёк или неверен | — | 401: удалить токен и показать экран входа |

`GET /users` и `POST /auth/demo-login` работают без токена и только в профилях dev и demo. При входе
через MyDU (OIDC) их заменит редирект на SSO. Остальной API не изменится: бэкенд по-прежнему получит
`Authorization: Bearer`.

Id стали UUID: `u-student-1` → `00000000-0000-4000-8000-000000000001` (таблица в `backend/README.md`).
Если в `sessionStorage` остался старый `session-user-id`, нужно войти заново.

## 3. Функции мока и отличия

Пользователь определяется только по токену. Параметры `ownerId`, `authorId`, `mentorId` из сигнатур убраны:
если их прислать в теле, сервер их проигнорирует.

| Функция мока | Запрос | Что изменилось |
|---|---|---|
| `listDemoUsers()` | `GET /users` | без изменений |
| `demoLogin(role)` | `POST /auth/demo-login` | ответ `{ token, user }`, см. раздел 2 |
| `listMyProjects(ownerId)` | `GET /projects` | **без `ownerId`**. Сортировка: последние изменённые сверху |
| `getProject(id)` | `GET /projects/{id}` | чужой проект для студента: **403**; нет проекта: 404 |
| `createProject(input)` | `POST /projects` | `ownerId` не передавать. Ответ **201**. `stage` по умолчанию `IDEA`, `school` по умолчанию школа студента. Создавать может только студент |
| `updateProject(id, patch)` | `PUT /projects/{id}` | частичное обновление, как в моке: поля, которых нет в теле, не меняются. `version + 1` при каждом PUT. Только автор |
| `startEvaluation(projectId)` | `POST /projects/{id}/evaluations` | **202** и `PENDING`. **409**, если оценка этого проекта уже идёт. Только автор. Заглушка отвечает через 3 с, реальная модель через 5–30 с |
| `getEvaluation(id)` | `GET /evaluations/{id}` | без изменений. Опрашивать раз в 2 с, пока `PENDING` |
| `listEvaluations(projectId)` | `GET /projects/{id}/evaluations` | **новые сверху** (в моке был порядок добавления, то есть старые сверху) |
| `mentorQueue()` | `GET /mentor/queue` | только проекты, у которых **есть готовая ИИ-оценка** и нет заключения; дольше ждущие сверху. Только ментор и эксперт |
| `listComments(projectId)` | `GET /projects/{id}/comments` | у комментария новое поле **`authorName`**; старые сверху |
| `addComment(projectId, authorId, text)` | `POST /projects/{id}/comments` | тело **`{ text }`**, автор берётся из токена. Ответ 201. Писать могут **только ментор и эксперт**, студент получит 403 |
| `submitExpertReview(projectId, mentorId, conclusion, finalScore)` | `POST /projects/{id}/expert-review` | тело **`{ conclusion, finalScore }`**. Одно заключение на проект: первая отправка возвращает **201**, повторная обновляет и возвращает **200** |
| `getExpertReview(projectId)` | `GET /projects/{id}/expert-review` | если заключения нет, **404** вместо `undefined`. Обработку см. в примере ниже |
| `showcase(filter)` | `GET /showcase?direction=&stage=&minScore=` | `minScore` сравнивается с **`effectiveScore`** (балл ментора важнее ИИ), а не с `latestScore`. Сортировка: лучшие сверху, без оценки в конце. Неизвестная `direction`/`stage` или `minScore` вне 0–100 даёт 400 |
| `mock.failNextEvaluation()` | — | аналога нет. Экран ошибки можно увидеть, запустив бэкенд с `LLM_PROVIDER=anthropic` без ключа: оценка уйдёт в `FAILED` с `errorMessage` |

Ограничения полей проекта на бэкенде совпадают с формой: `title` от 1 до 80 символов; `problem`, `solution`,
`market` от 20 до 5000; остальные тексты до 5000; в команде до 20 человек, у каждого обязателен `fullName`.

## 4. Изменения в типах (`web/src/domain/types.ts`)

```ts
export interface Project {
  // ...все прежние поля без изменений
  /** Финальный балл ментора, если есть экспертное заключение. Всегда приходит, может быть null. */
  expertScore: number | null
  /** expertScore ?? latestScore; null, если оценок нет. Его показывать как итоговый балл проекта. */
  effectiveScore: number | null
}

export interface Comment {
  // ...все прежние поля
  /** Имя автора, чтобы не искать пользователя по authorId. */
  authorName: string
}

/** Тело POST /projects: без серверных полей и без ownerId. */
export type NewProject = Omit<
  Project,
  'id' | 'ownerId' | 'version' | 'createdAt' | 'updatedAt' | 'latestScore' | 'expertScore' | 'effectiveScore'
>
```

Необязательные поля (`latestScore`, `school`, `totalScore`, `errorMessage` и т.п.) приходят только если
есть значение, как в типах сейчас. `expertScore` и `effectiveScore` приходят всегда, иногда со значением `null`.

## 5. Новые эндпоинты

### Текущий пользователь

`GET /me` → `User`: восстановление сессии по токену.

### Питч-презентация

```ts
export interface Slide {
  title: string
  bullets: string[]
  /** Текст для выступающего; может быть пустой строкой. */
  notes: string
}

export interface Pitch {
  id: string
  projectId: string
  /** Версия проекта, по которой сделан питч. */
  projectVersion: number
  status: EvaluationStatus // 'PENDING' | 'DONE' | 'FAILED'
  createdAt: string
  updatedAt: string
  /** Только в DONE. */
  slides?: Slide[]
  /** fallback-template: собран по шаблону без модели. */
  modelVersion?: string
  promptVersion?: string
  automatic: true
  /** Только в FAILED. */
  errorMessage?: string
}
```

| Запрос | Ответ |
|---|---|
| `POST /projects/{id}/pitch` | **202** `Pitch` в `PENDING`. **200** готовый `Pitch`, если питч текущей версии проекта уже есть (модель не вызывается). 409, если генерация уже идёт. Только автор |
| `POST /projects/{id}/pitch?regenerate=true` | сгенерировать заново даже для той же версии |
| `GET /projects/{id}/pitch` | `Pitch`; **404**, если питча ещё не было. Опрашивать, пока `PENDING` |
| `GET /projects/{id}/pitch/file` | файл `.pptx` (16:9). 409, если питч в `PENDING` или `FAILED` |

У проекта один текущий питч. Новый запуск заменяет предыдущий, и `id` при этом сохраняется.
Ссылка `<a href>` на файл не сработает: нужен заголовок `Authorization`. Пример скачивания приведён ниже.

### Аналитика (руководство, коммерциализация, администратор)

```ts
export interface AnalyticsSummary {
  totalProjects: number
  /** Авторы и участники команд с учётной записью студента. */
  uniqueStudents: number
  /** Средний effectiveScore, 1 знак после запятой; null, если оценок нет. */
  averageScore: number | null
  /** Все 4 стадии, в том числе нулевые. */
  byStage: Record<Stage, number>
  /** Школа → число проектов, по убыванию; проекты без школы под ключом «Не указана». */
  bySchool: Record<string, number>
}
```

`GET /analytics/summary` → `AnalyticsSummary`. Остальные роли получат 403.

## 6. Ошибки

Мок бросал `new Error('Проект не найден')`. Бэкенд отвечает статусом и телом `application/problem+json`:

```json
{
  "type": "about:blank",
  "title": "Ошибка валидации",
  "status": 400,
  "detail": "Проверьте поля: problem.",
  "instance": "/api/v1/projects",
  "errors": [{ "field": "problem", "message": "Проблема: от 20 до 5000 символов" }]
}
```

- `detail` написан по-русски для пользователя, его можно показывать как есть.
- `errors` приходит только при 400 из-за полей, его удобно разложить по полям формы.
- Коды: 400 неверные данные, 401 нет токена или он истёк, 403 нет прав (чужой проект, не та роль),
  404 не найдено, 409 конфликт (оценка или питч уже выполняются, питч не готов к скачиванию),
  5xx ошибка сервера.
- Ошибка модели — это не HTTP-ошибка: оценка или питч переходят в `FAILED` с текстом в `errorMessage`.

## 7. Пример: `fetch` с Bearer вместо мока

`web/src/api/http.ts`:

```ts
const BASE = `${import.meta.env.VITE_API_URL ?? 'http://localhost:8080'}/api/v1`
const TOKEN_KEY = 'session-token'

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

export interface Problem {
  title?: string
  status: number
  detail?: string
  errors?: { field: string; message: string }[]
}

export class ApiError extends Error {
  readonly status: number
  readonly problem: Problem
  constructor(problem: Problem) {
    super(problem.detail ?? problem.title ?? `Ошибка ${problem.status}`)
    this.status = problem.status
    this.problem = problem
  }
}

/** Запрос с токеном; при ошибке бросает ApiError с русским detail. */
export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const token = tokenStore.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body !== undefined) headers.set('Content-Type', 'application/json')
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers })
  } catch {
    throw new ApiError({ status: 0, detail: 'Сервер недоступен. Проверьте подключение.' })
  }
  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as Partial<Problem>
    if (res.status === 401) tokenStore.clear()
    throw new ApiError({ ...problem, status: res.status })
  }
  return res
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await request(path, init)
  return (await res.json()) as T
}
```

`web/src/api/index.ts` с теми же именами, что в моке. Экраны меняют только импорт:

```ts
import type { DemoRole, Evaluation, ExpertReview, NewProject, Project, User } from '../domain/types'
import { api, ApiError, request, tokenStore } from './http'

export async function demoLogin(role: DemoRole): Promise<User> {
  const { token, user } = await api<{ token: string; user: User }>('/auth/demo-login', {
    method: 'POST',
    body: JSON.stringify({ role }),
  })
  tokenStore.set(token)
  return user
}

export const getMe = () => api<User>('/me')
export const listMyProjects = () => api<Project[]>('/projects')
export const getProject = (id: string) => api<Project>(`/projects/${id}`)

export const createProject = (input: NewProject) =>
  api<Project>('/projects', { method: 'POST', body: JSON.stringify(input) })

export const updateProject = (id: string, patch: Partial<NewProject>) =>
  api<Project>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(patch) })

export const startEvaluation = (projectId: string) =>
  api<Evaluation>(`/projects/${projectId}/evaluations`, { method: 'POST' })

export const getEvaluation = (id: string) => api<Evaluation>(`/evaluations/${id}`)

/** 404 означает «заключения пока нет», как undefined в моке. */
export async function getExpertReview(projectId: string): Promise<ExpertReview | undefined> {
  try {
    return await api<ExpertReview>(`/projects/${projectId}/expert-review`)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return undefined
    throw e
  }
}

/** Скачать PPTX: ссылка не подойдёт, нужен заголовок Authorization. */
export async function downloadPitch(projectId: string): Promise<void> {
  const res = await request(`/projects/${projectId}/pitch/file`)
  const url = URL.createObjectURL(await res.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = fileName(res.headers.get('Content-Disposition')) ?? 'pitch.pptx'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

function fileName(header: string | null): string | undefined {
  if (!header) return undefined
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header)
  if (utf8) return decodeURIComponent(utf8[1])
  return /filename="([^"]+)"/i.exec(header)?.[1]
}
```

Восстановление сессии в `AuthProvider` по токену вместо `listDemoUsers()`:

```ts
const [restoring, setRestoring] = useState(() => tokenStore.get() !== null)

useEffect(() => {
  if (!tokenStore.get()) return
  let cancelled = false
  getMe()
    .then((u) => !cancelled && setUser(u))
    .catch(() => tokenStore.clear())
    .finally(() => !cancelled && setRestoring(false))
  return () => {
    cancelled = true
  }
}, [])

const logout = useCallback(() => {
  tokenStore.clear()
  setUser(null)
}, [])
```

## 8. Что поменять в текущем `web/` при переключении

| Файл | Сейчас | Нужно |
|---|---|---|
| `src/auth/AuthProvider.tsx` | хранит `user.id` в `sessionStorage`, восстанавливает через `listDemoUsers()` | хранить токен, восстанавливать через `GET /me`, при 401 выходить (пример выше) |
| `src/pages/student/Projects.tsx` | `listMyProjects(user?.id ?? '')` | `listMyProjects()` без аргумента |
| `src/pages/student/ProjectForm.tsx` | `createProject({ ...payload, ownerId, stage: 'IDEA', school })` | `ownerId` и `school` можно не передавать, сервер возьмёт их из токена. Проверка `existing.data.ownerId !== user.id` продолжит работать: `ownerId` в ответе есть, это UUID. В `catch` стоит показать `e.message` и разложить `e.problem.errors` по полям |
| `src/pages/student/ProjectDetail.tsx` | мок отдавал любой проект | чужой проект теперь даёт 403, `useLoad` покажет ошибку, это ожидаемо |
| `src/domain/types.ts` | — | добавить `expertScore`, `effectiveScore`, `authorName` и новые типы из разделов 4–5 |

Если переключать постепенно, держите оба модуля с одинаковыми именами функций и выбирайте модуль
одной строкой импорта или флагом `VITE_USE_MOCKS`.
