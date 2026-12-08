// Демо-когорта для аналитики руководства: ~80 проектов за 2026 год, чтобы графики
// не были пустыми. Генерируется детерминированно (одинаково при каждой загрузке).
// В витрину и очередь ментора не попадает; на экране аналитики помечена как демо.
import { SCHOOLS } from '../domain/labels'
import type { Direction, Program, Project, Stage } from '../domain/types'

const DAY = 86_400_000

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(r: () => number, items: readonly T[], weights: readonly number[]): T {
  let x = r() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < items.length; i++) {
    x -= weights[i]
    if (x <= 0) return items[i]
  }
  return items[items.length - 1]
}

const TITLES = [
  'Расписание без накладок', 'Умная парковка кампуса', 'Карта доступной среды', 'Чат-бот приёмной комиссии',
  'Учёт энергии в общежитии', 'Подбор стажировок по навыкам', 'Голосовой помощник для незрячих', 'Мониторинг воздуха в аудиториях',
  'Маркетплейс репетиторов', 'Распознавание брака на линии', 'Цифровой паспорт оборудования', 'Сервис коротких курсов на казахском',
  'Трекер привычек для студентов', 'Аналитика продаж для малого бизнеса', 'Платформа волонтёров города', 'Проверка кода с подсказками',
  'Сортировка отходов по фото', 'Онлайн-запись в спортзал кампуса', 'Кибертренажёр для школьников', 'Прогноз урожая по спутнику',
  'Бронирование переговорных', 'Помощник для госуслуг', 'Детектор фишинговых писем', 'Учёт лекарств в аптечке',
  'Платформа студенческих медиа', 'Оценка качества дорог', 'Симулятор собеседований', 'Финансовая грамотность для подростков',
  'Сервис обмена учебниками', 'Сканер документов для архива', 'Анализ отзывов о кафе', 'Навигатор по кампусу',
]

const DIRECTIONS: Direction[] = ['EDUCATION', 'HEALTH', 'FINTECH', 'ECOLOGY', 'INDUSTRY', 'AI']
const SCHOOL_WEIGHTS = [30, 22, 14, 14, 10, 10]
// Новые проекты по месяцам 2026: весенний триместр, тихое лето, пик осенью
const MONTH_WEIGHTS = [2, 6, 8, 7, 5, 2, 1, 1, 12, 14, 11, 4]
const STAGES: Stage[] = ['IDEA', 'VALIDATION', 'MVP', 'PITCH']

export function demoCohort(now: Date, count = 78): Project[] {
  const r = rng(2026)
  const year = now.getUTCFullYear()
  const out: Project[] = []
  for (let i = 0; i < count; i++) {
    const month = pick(r, MONTH_WEIGHTS.map((_, m) => m), MONTH_WEIGHTS)
    let created = Date.UTC(year, month, 1 + Math.floor(r() * 28), 9)
    if (created > now.getTime() - DAY) created = now.getTime() - (1 + Math.floor(r() * 6)) * DAY
    const ageDays = (now.getTime() - created) / DAY
    // Чем старше проект, тем дальше он мог пройти
    const reach = Math.min(3, Math.floor((ageDays / 45) * r() * 1.6))
    const stage = STAGES[reach]
    const evaluated = reach > 0 || r() < 0.7
    const score = evaluated ? Math.max(18, Math.min(97, Math.round(42 + reach * 9 + (r() - 0.4) * 34))) : undefined
    const expertScore = score !== undefined && reach >= 2 && r() < 0.6 ? Math.max(20, Math.min(98, score + Math.round((r() - 0.5) * 14))) : null
    const completed = reach === 3 && ageDays > 90 && r() < 0.55
    const lastTouch = created + r() * (now.getTime() - created)
    const stale = !completed && r() < 0.14
    const updated = stale ? Math.min(lastTouch, now.getTime() - (31 + r() * 40) * DAY) : lastTouch
    const waiting = !completed && reach >= 1 && r() < 0.09
    const programs: Program[] = []
    const best = expertScore ?? score ?? 0
    if (reach >= 2 && best >= 72) {
      if (r() < 0.45) programs.push('ACCELERATOR')
      if (r() < 0.3) programs.push('AI_SANA')
      if (r() < 0.2) programs.push('CONTEST')
      if (r() < 0.15) programs.push('SCIENCE')
    }
    const teamSize = 1 + Math.floor(r() * 4)
    out.push({
      id: `demo-${i + 1}`,
      ownerId: `demo-s-${i + 1}-0`,
      title: TITLES[i % TITLES.length],
      direction: DIRECTIONS[Math.floor(r() * DIRECTIONS.length)],
      stage,
      problem: '',
      solution: '',
      market: '',
      businessModel: '',
      competitors: '',
      team: Array.from({ length: teamSize }, (_, j) => ({ userId: `demo-s-${i + 1}-${j}`, fullName: '', roleInTeam: '' })),
      version: 1 + reach,
      createdAt: new Date(Math.max(Date.UTC(year, 0, 10), Math.min(created, updated))).toISOString(),
      updatedAt: new Date(Math.max(created, updated)).toISOString(),
      openForInvestors: false,
      latestScore: score,
      expertScore,
      selectedPrograms: programs.length ? programs : undefined,
      trackCompletedAt: completed ? new Date(updated).toISOString() : undefined,
      advanceRequestedAt: waiting ? new Date(now.getTime() - (1 + r() * 9) * DAY).toISOString() : undefined,
      school: pick(r, SCHOOLS, SCHOOL_WEIGHTS),
    })
  }
  return out
}
