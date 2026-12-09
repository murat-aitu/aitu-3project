// Моковые данные: придуманные проекты и люди. Реальных студентов здесь нет.
// Названия школ условные, их нужно заменить на реальные после ответа заказчика.
import type {
  CriterionKey,
  Comment,
  Evaluation,
  ExpertReview,
  Project,
  User,
} from '../domain/types'

export const users: User[] = [
  { id: 'u-student-1', fullName: 'Алия Нурланова', email: 'aliya@demo.local', role: 'STUDENT', school: 'School of Software Engineering', course: 3 },
  { id: 'u-student-2', fullName: 'Данияр Сейтказин', email: 'daniyar@demo.local', role: 'STUDENT', school: 'School of Digital Public Administration', course: 2 },
  { id: 'u-student-3', fullName: 'Мадина Ержанова', email: 'madina@demo.local', role: 'STUDENT', school: 'School of Intelligent Systems', course: 4 },
  { id: 'u-mentor-1', fullName: 'Ерлан Бекметов', email: 'erlan@demo.local', role: 'MENTOR', expertise: ['FINTECH', 'AI', 'EDUCATION'] },
  { id: 'u-mentor-2', fullName: 'Сауле Жумабаева', email: 'saule@demo.local', role: 'MENTOR', expertise: ['HEALTH', 'ECOLOGY'] },
  { id: 'u-mentor-3', fullName: 'Тимур Абенов', email: 'timur@demo.local', role: 'MENTOR', expertise: ['INDUSTRY', 'AI'] },
  { id: 'u-mentor-4', fullName: 'Айгерим Касымова', email: 'aigerim@demo.local', role: 'MENTOR', expertise: ['EDUCATION', 'FINTECH'] },
  { id: 'u-mgmt-1', fullName: 'Гульнара Ахметова', email: 'gulnara@demo.local', role: 'MANAGEMENT' },
]

export const projects: Project[] = [
  {
    id: 'p-1',
    ownerId: 'u-student-1',
    title: 'StudyBuddy: ИИ-помощник для подготовки к экзаменам',
    direction: 'EDUCATION',
    stage: 'VALIDATION',
    problem: 'Студенты тратят много времени на составление планов подготовки и не знают, какие темы повторять в первую очередь.',
    solution: 'Приложение анализирует конспекты и прошлые результаты, строит индивидуальный план и напоминает о повторении.',
    market: 'Студенты вузов Казахстана, около 600 тысяч человек. Платная подписка для части аудитории.',
    businessModel: 'Подписка 1500 тенге в месяц, партнёрские пакеты для университетов.',
    competitors: 'Общие трекеры задач и онлайн-курсы, но без анализа конспектов.',
    team: [
      { userId: 'u-student-1', fullName: 'Алия Нурланова', roleInTeam: 'Продукт' },
      { fullName: 'Арман Касымов', roleInTeam: 'Разработка' },
    ],
    version: 3,
    createdAt: '2026-11-10T09:00:00Z',
    updatedAt: '2026-12-02T14:30:00Z',
    openForInvestors: false,
    latestScore: 78,
    scoreHistory: [58, 69, 78],
    nextStep: { text: 'Добавьте результаты пилота на одной группе студентов', gain: 8 },
    school: 'School of Software Engineering',
  },
  {
    id: 'p-2',
    ownerId: 'u-student-1',
    title: 'EcoBin: умные контейнеры для раздельного сбора',
    direction: 'ECOLOGY',
    stage: 'IDEA',
    problem: 'В кампусах раздельный сбор отходов не работает, потому что люди не понимают, что куда выбрасывать.',
    solution: 'Контейнер с камерой подсказывает категорию отхода и начисляет баллы за правильную сортировку.',
    market: 'Университеты, торговые центры, бизнес-центры.',
    businessModel: 'Продажа оборудования и подписка на аналитику.',
    competitors: '',
    team: [{ userId: 'u-student-1', fullName: 'Алия Нурланова', roleInTeam: 'Идея' }],
    version: 1,
    createdAt: '2026-12-03T10:00:00Z',
    updatedAt: '2026-12-03T10:00:00Z',
    openForInvestors: false,
    school: 'School of Software Engineering',
  },
  {
    id: 'p-3',
    ownerId: 'u-student-2',
    title: 'PayLater KZ: рассрочка для студентов',
    direction: 'FINTECH',
    stage: 'MVP',
    problem: 'Студентам трудно оплатить обучение и технику единовременно, банки не одобряют кредиты без дохода.',
    solution: 'Сервис рассрочки с оценкой по успеваемости и стипендии вместо кредитной истории.',
    market: 'Студенты, оплачивающие обучение и технику сами или семьёй.',
    businessModel: 'Комиссия с партнёров-магазинов 3-5% и процент по рассрочке.',
    competitors: 'Kaspi Рассрочка и банковские кредиты.',
    team: [
      { userId: 'u-student-2', fullName: 'Данияр Сейтказин', roleInTeam: 'Бизнес' },
      { fullName: 'Томирис Алиева', roleInTeam: 'Аналитика' },
    ],
    version: 2,
    createdAt: '2026-11-15T12:00:00Z',
    updatedAt: '2026-11-28T16:00:00Z',
    openForInvestors: true,
    latestScore: 64,
    scoreHistory: [51, 64],
    nextStep: { text: 'Сравните условия с Kaspi Рассрочкой в таблице', gain: 7 },
    school: 'School of Digital Public Administration',
  },
  {
    id: 'p-4',
    ownerId: 'u-student-3',
    title: 'SmartGreenhouse: автоматизация теплиц на датчиках',
    direction: 'INDUSTRY',
    stage: 'PITCH',
    problem: 'Малые фермерские хозяйства теряют урожай из-за неточного контроля полива и температуры.',
    solution: 'Недорогой набор датчиков и контроллер с приложением, подсказывающим режим полива.',
    market: 'Малые фермерские хозяйства и частные теплицы.',
    businessModel: 'Продажа комплектов и подписка на приложение.',
    competitors: 'Импортные системы дороже в 3-4 раза.',
    team: [
      { userId: 'u-student-3', fullName: 'Мадина Ержанова', roleInTeam: 'Инженерия' },
      { fullName: 'Руслан Омаров', roleInTeam: 'Электроника' },
      { fullName: 'Айгерим Жумабаева', roleInTeam: 'Маркетинг' },
    ],
    version: 4,
    createdAt: '2026-10-20T08:00:00Z',
    updatedAt: '2026-12-01T11:00:00Z',
    openForInvestors: true,
    latestScore: 86,
    selectedPrograms: ['ACCELERATOR'],
    scoreHistory: [66, 79, 86],
    nextStep: { text: 'Подготовьте демо-видео работы теплицы', gain: 5 },
    school: 'School of Intelligent Systems',
  },
  {
    id: 'p-5',
    ownerId: 'u-student-2',
    title: 'MedReminder: напоминания о приёме лекарств для пожилых',
    direction: 'HEALTH',
    stage: 'VALIDATION',
    problem: 'Пожилые люди забывают о приёме лекарств, родственникам трудно это контролировать.',
    solution: 'Приложение и голосовые напоминания с уведомлением родственников при пропуске.',
    market: 'Семьи с пожилыми родственниками.',
    businessModel: 'Подписка для семьи.',
    competitors: 'Зарубежные приложения без русского и казахского языков.',
    team: [{ userId: 'u-student-2', fullName: 'Данияр Сейтказин', roleInTeam: 'Продукт' }],
    version: 1,
    createdAt: '2026-11-25T10:00:00Z',
    updatedAt: '2026-11-25T10:00:00Z',
    openForInvestors: false,
    latestScore: 52,
    scoreHistory: [52],
    nextStep: { text: 'Проведите 5 интервью с пожилыми и их семьями', gain: 10 },
    school: 'School of Digital Public Administration',
  },
]

type Seed = [id: string, title: string, direction: Project['direction'], stage: Project['stage'], history: number[], next: [string, number], updated: string, team: string[], problem: string, solution: string]
const seeds: Seed[] = [
  ['p-6', 'LinguaKZ: разговорная практика казахского с ИИ', 'EDUCATION', 'VALIDATION', [52, 71], ['Проведите 5 интервью с преподавателями языка', 7], '2026-12-04T09:00:00Z', ['Алия Нурланова', 'Айдос Мусин'], 'Студентам не хватает живой разговорной практики казахского вне занятий.', 'Голосовой собеседник на основе ИИ с разбором ошибок и ежедневными мини-диалогами.'],
  ['p-7', 'FinTrack: учёт расходов для студентов', 'FINTECH', 'MVP', [61, 74, 88], ['Опишите план монетизации через партнёров', 4], '2026-12-04T18:00:00Z', ['Алия Нурланова', 'Ернар Тлеуов', 'Дана Кенжебаева'], 'Студенты не понимают, на что уходит стипендия и деньги от семьи.', 'Приложение сортирует траты по чекам и предлагает лимиты на месяц.'],
  ['p-8', 'AirSense: датчики качества воздуха в аудиториях', 'ECOLOGY', 'VALIDATION', [45], ['Объясните, чем датчики отличаются от готовых', 11], '2026-12-01T09:00:00Z', ['Алия Нурланова', 'Бекзат Оспанов'], 'В переполненных аудиториях повышается уровень CO2, это снижает внимание.', 'Сеть недорогих датчиков и панель, подсказывающая, когда проветрить аудиторию.'],
  ['p-9', 'CampusDoc: запись к врачу в студенческой поликлинике', 'HEALTH', 'IDEA', [33], ['Назовите, кто и как часто сталкивается с проблемой', 12], '2026-11-30T09:00:00Z', ['Алия Нурланова'], 'Запись к врачу в поликлинике вуза идёт через очередь и занимает полдня.', 'Онлайн-запись с напоминанием и выбором времени.'],
  ['p-10', 'RoboLab: удалённый доступ к учебным станкам', 'INDUSTRY', 'MVP', [47, 62], ['Оцените стоимость подключения одного станка', 9], '2026-12-03T15:00:00Z', ['Алия Нурланова', 'Серик Амренов'], 'Практика на станках ограничена расписанием лабораторий.', 'Камеры и безопасный удалённый пульт для записи на практику вне занятий.'],
  ['p-11', 'PitchCoach: тренажёр питча с обратной связью', 'AI', 'PITCH', [72, 86, 95], ['Подготовьте демо-видео на 60 секунд', 2], '2026-12-05T08:00:00Z', ['Алия Нурланова', 'Малика Сатыбалды', 'Ильяс Нургалиев'], 'Студенты боятся выступать и не получают честной обратной связи по питчу.', 'ИИ слушает репетицию, оценивает темп, структуру и даёт советы по каждому слайду.'],
]
const extraProjects: Project[] = seeds.map(([id, title, direction, stage, history, next, updated, team, problem, solution]) => ({
  id,
  ownerId: 'u-student-1',
  title,
  direction,
  stage,
  problem,
  solution,
  market: 'Студенты вузов Казахстана и партнёрские университеты.',
  businessModel: 'Подписка и партнёрские пакеты для университетов.',
  competitors: 'Существующие зарубежные сервисы без поддержки казахского языка.',
  team: team.map((fullName, i) => ({ ...(i === 0 ? { userId: 'u-student-1' } : {}), fullName, roleInTeam: i === 0 ? 'Продукт' : 'Команда' })),
  version: history.length,
  createdAt: '2026-11-05T09:00:00Z',
  updatedAt: updated,
  openForInvestors: false,
  latestScore: history[history.length - 1],
  scoreHistory: history,
  nextStep: { text: next[0], gain: next[1] },
  school: 'School of Software Engineering',
}))
extraProjects.find((p) => p.id === 'p-11')!.selectedPrograms = ['AI_SANA', 'CONTEST']
projects.push(...extraProjects)


// Заглушки витрины: проекты других студентов, которые проходят в витрину по её правилу
// (сильная идея ИИ 90+, MVP подтверждён ментором, трек пройден). У демо-студента их нет.
type Stub = [id: string, title: string, direction: Project['direction'], stage: Project['stage'], history: number[], owner: string, school: string, mentor: string | null, team: string[], problem: string, solution: string, updated: string]
const stubs: Stub[] = [
  ['p-12', 'MediScan: распознавание рецептов врача по фото', 'HEALTH', 'IDEA', [84, 92], 'u-student-3', 'School of Artificial Intelligence and Data Science', 'u-mentor-2', ['Мадина Ержанова', 'Нурсултан Ахметов'], 'Пациенты и фармацевты не могут прочитать рукописные рецепты, из-за этого ошибаются с дозировкой.', 'Модель распознаёт рецепт по фото и показывает препарат, дозу и предупреждения о совместимости.', '2026-12-06T10:00:00Z'],
  ['p-13', 'AgroDrone: мониторинг полей дронами для фермеров', 'ECOLOGY', 'VALIDATION', [88, 93], 'u-student-3', 'School of Intelligent Systems', 'u-mentor-2', ['Мадина Ержанова', 'Ерасыл Жунусов', 'Анель Турсынова'], 'Малые фермеры замечают болезни посевов слишком поздно и теряют до трети урожая.', 'Дрон снимает поле, модель находит очаги болезней и строит карту обработки.', '2026-12-05T14:00:00Z'],
  ['p-14', 'SafeLogin: защита студенческих аккаунтов от фишинга', 'AI', 'IDEA', [91], 'u-student-2', 'School of Cybersecurity', null, ['Данияр Сейтказин'], 'Студенты теряют доступ к почте и LMS из-за фишинговых писем от имени университета.', 'Расширение браузера проверяет ссылки и письма и предупреждает до ввода пароля.', '2026-12-07T09:00:00Z'],
  ['p-15', 'QazTour: аудиогид по Астане на трёх языках', 'EDUCATION', 'PITCH', [63, 74, 81], 'u-student-2', 'School of Creative Industries', 'u-mentor-4', ['Данияр Сейтказин', 'Аружан Бекова'], 'Туристы не находят интересных рассказов о городе на казахском и английском.', 'Аудиогид с маршрутами, историями местных жителей и офлайн-режимом.', '2026-12-01T11:00:00Z'],
  ['p-16', 'GovHelp: помощник по заполнению заявлений на госуслуги', 'AI', 'PITCH', [70, 79], 'u-student-2', 'School of Digital Public Administration', 'u-mentor-3', ['Данияр Сейтказин', 'Сабина Мухтарова'], 'Граждане ошибаются в заявлениях на госуслуги и получают отказы.', 'ИИ задаёт простые вопросы и сам заполняет заявление, проверяя ошибки до отправки.', '2026-11-29T16:00:00Z'],
  ['p-17', 'SmartQueue: электронная очередь в ЦОН', 'AI', 'PITCH', [68, 77, 84], 'u-student-3', 'School of Digital Public Administration', 'u-mentor-3', ['Мадина Ержанова', 'Олжас Каримов', 'Дильназ Сеитова'], 'Люди проводят в очередях ЦОН по два часа, не зная, когда их примут.', 'Запись на время, прогноз ожидания и уведомление, когда пора подходить.', '2026-11-28T12:00:00Z'],
  ['p-18', 'EnergyWatch: учёт электроэнергии в общежитиях', 'ECOLOGY', 'PITCH', [72, 80], 'u-student-3', 'School of Software Engineering', 'u-mentor-2', ['Мадина Ержанова', 'Тимур Есенов'], 'Общежития переплачивают за электричество, никто не видит, где оно расходуется.', 'Датчики на этажах и панель с расходом по комнатам, советами и соревнованием этажей.', '2026-11-25T10:00:00Z'],
]
for (const [id, title, direction, stage, history, owner, school, mentor, team, problem, solution, updated] of stubs) {
  projects.push({
    id,
    ownerId: owner,
    title,
    direction,
    stage,
    problem,
    solution,
    market: 'Студенты, жители и организации Казахстана; пилот в Астане.',
    businessModel: 'Подписка для организаций и партнёрства с городскими службами.',
    competitors: 'Зарубежные решения без адаптации к Казахстану и казахскому языку.',
    team: team.map((fullName, i) => ({ ...(i === 0 ? { userId: owner } : {}), fullName, roleInTeam: i === 0 ? 'Продукт' : 'Команда' })),
    version: history.length,
    createdAt: '2026-10-01T09:00:00Z',
    updatedAt: updated,
    openForInvestors: true,
    latestScore: history[history.length - 1],
    scoreHistory: history,
    school,
    ...(mentor ? { mentorId: mentor, mentorAssignedAt: '2026-10-20T09:00:00Z' } : {}),
  })
}
// Прошли трек полностью: сертификат и отбор
Object.assign(projects.find((p) => p.id === 'p-17')!, { trackCompletedAt: '2026-11-28T12:00:00Z', selectedPrograms: ['ACCELERATOR'] })
Object.assign(projects.find((p) => p.id === 'p-18')!, { trackCompletedAt: '2026-11-25T10:00:00Z' })

// Демо-ментор ведёт проекты, которые уже в работе; p-5, p-6, p-8 прошли порог идеи и ждут распределения
for (const p of projects) {
  if (['p-1', 'p-3', 'p-4', 'p-7', 'p-10', 'p-11'].includes(p.id)) {
    p.mentorId = 'u-mentor-1'
    p.mentorAssignedAt = '2026-11-20T09:00:00Z'
  }
}

/** История оценок проекта p-1: балл растёт после доработок. */
export const evaluations: Evaluation[] = [
  {
    id: 'e-1',
    projectId: 'p-1',
    projectVersion: 1,
    status: 'DONE',
    createdAt: '2026-11-12T10:00:00Z',
    totalScore: 58,
    criteria: [
      { key: 'relevance', score: 72, rationale: 'Проблема подготовки к экзаменам актуальна для большинства студентов.' },
      { key: 'novelty', score: 48, rationale: 'Планировщики подготовки уже существуют, отличие пока не показано.' },
      { key: 'market', score: 55, rationale: 'Размер рынка назван, но не подтверждён данными.' },
      { key: 'feasibility', score: 65, rationale: 'Анализ конспектов технически возможен, но трудоёмок.' },
      { key: 'competitors', score: 50, rationale: 'Конкуренты описаны поверхностно.' },
    ],
    recommendations: [
      'Опишите, чем решение отличается от существующих планировщиков.',
      'Добавьте данные об аудитории и способе её привлечения.',
      'Проведите 5-10 интервью со студентами и приложите выводы.',
    ],
    recommendationGains: [9, 6, 4],
    modelVersion: 'claude-sonnet-5-5',
    promptVersion: 'expert-v1',
    automatic: true,
  },
  {
    id: 'e-2',
    projectId: 'p-1',
    projectVersion: 2,
    status: 'DONE',
    createdAt: '2026-11-22T10:00:00Z',
    totalScore: 69,
    criteria: [
      { key: 'relevance', score: 78, rationale: 'Добавлены результаты интервью, проблема подтверждена.' },
      { key: 'novelty', score: 62, rationale: 'Анализ конспектов выделяет продукт, но механизм описан кратко.' },
      { key: 'market', score: 66, rationale: 'Появились оценка аудитории и модель подписки.' },
      { key: 'feasibility', score: 70, rationale: 'Описан прототип, сроки реалистичны.' },
      { key: 'competitors', score: 62, rationale: 'Названы три конкурента, нужны сравнение и цены.' },
    ],
    recommendations: [
      'Опишите подробнее, как именно анализируются конспекты.',
      'Сравните цены и функции с тремя конкурентами в таблице.',
      'Покажите путь привлечения первых 1000 пользователей.',
    ],
    recommendationGains: [8, 6, 5],
    modelVersion: 'claude-sonnet-5-5',
    promptVersion: 'expert-v1',
    automatic: true,
  },
  {
    id: 'e-3',
    projectId: 'p-1',
    projectVersion: 3,
    status: 'DONE',
    createdAt: '2026-12-02T14:40:00Z',
    totalScore: 78,
    criteria: [
      { key: 'relevance', score: 82, rationale: 'Проблема подтверждена интервью и опросом.' },
      { key: 'novelty', score: 74, rationale: 'Подход к анализу конспектов отличает продукт от планировщиков.' },
      { key: 'market', score: 76, rationale: 'Аудитория и модель монетизации обоснованы.' },
      { key: 'feasibility', score: 80, rationale: 'Есть рабочий прототип и план разработки.' },
      { key: 'competitors', score: 76, rationale: 'Сравнение с конкурентами приведено и убедительно.' },
    ],
    recommendations: [
      'Добавьте результаты пилота хотя бы на одной группе студентов.',
      'Уточните юридическую сторону хранения конспектов студентов.',
      'Подготовьте план выхода на университеты как партнёров.',
    ],
    recommendationGains: [8, 5, 4],
    modelVersion: 'claude-sonnet-5-5',
    promptVersion: 'expert-v1',
    automatic: true,
  },
]

/* У проектов с историей баллов, но без записанных оценок (всё, кроме p-1 и p-4), создаём завершённые оценки:
   иначе список показывает балл, а экран проекта пишет «экспертизы не было». Как и у бэкенда, балл берётся из оценок. */
const CRITERIA_SPREAD: Array<[CriterionKey, number]> = [
  ['relevance', 6],
  ['novelty', -4],
  ['market', 2],
  ['feasibility', -6],
  ['competitors', 2],
]
const DAY = 86_400_000
for (const p of projects) {
  const history = p.scoreHistory ?? []
  if (history.length === 0 || evaluations.some((e) => e.projectId === p.id)) continue
  history.forEach((total, i) => {
    const criteria = CRITERIA_SPREAD.map(([key, d]) => {
      const score = Math.max(0, Math.min(100, total + d))
      return {
        key,
        score,
        rationale: score < 55 ? 'Описание слишком краткое: добавьте факты, цифры и примеры.' : 'Описано конкретно, критерий выполнен.',
      }
    })
    const last = i === history.length - 1
    evaluations.push({
      id: `e-${p.id}-${i + 1}`,
      projectId: p.id,
      projectVersion: i + 1,
      status: 'DONE',
      createdAt: new Date(Date.parse(p.updatedAt) - (history.length - 1 - i) * 7 * DAY).toISOString(),
      totalScore: total,
      criteria,
      recommendations: last && p.nextStep ? [p.nextStep.text] : ['Доработайте описание проблемы и рынка.'],
      recommendationGains: last && p.nextStep?.gain ? [p.nextStep.gain] : [6],
      modelVersion: 'claude-sonnet-5-5',
      promptVersion: 'expert-v1',
      automatic: true,
    })
  })
}

export const comments: Comment[] = [
  {
    id: 'c-1',
    projectId: 'p-1',
    authorId: 'u-mentor-1',
    text: 'Хорошая динамика. Перед питчем обязательно проведите пилот на одной группе.',
    createdAt: '2026-12-03T09:00:00Z',
  },
]

/**
 * Заключения менторов. Копятся историей, действует последнее (повторная экспертиза).
 * p-1: заключение к версии 2, студент с тех пор доработал проект (версия 3) и может попросить новое.
 * p-3: заключение к версии 1, студент доработал и уже попросил повторную экспертизу (см. mocks/api.ts).
 * p-4: два заключения, второе после доработки.
 */
export const expertReviews: ExpertReview[] = [
  {
    id: 'r-5',
    projectId: 'p-1',
    projectVersion: 2,
    mentorId: 'u-mentor-1',
    conclusion: 'Проблема реальная, но спрос пока не подтверждён. Проведите пилот на одной группе и покажите, сколько студентов пользуются планом каждую неделю.',
    finalScore: 70,
    createdAt: '2026-11-24T12:00:00Z',
  },
  {
    id: 'r-6',
    projectId: 'p-3',
    projectVersion: 1,
    mentorId: 'u-mentor-1',
    conclusion: 'Идея понятная, но риски невозврата не оценены. Опишите, как вы будете проверять платёжеспособность и что делать при просрочке.',
    finalScore: 55,
    createdAt: '2026-11-21T10:00:00Z',
  },
  {
    id: 'r-0',
    projectId: 'p-4',
    projectVersion: 3,
    mentorId: 'u-mentor-1',
    conclusion: 'Техническая часть сильная, но экономика не посчитана: нет себестоимости комплекта и цены для фермера.',
    finalScore: 76,
    createdAt: '2026-11-18T12:00:00Z',
  },
  {
    id: 'r-1',
    projectId: 'p-4',
    projectVersion: 4,
    mentorId: 'u-mentor-1',
    conclusion: 'Сильная техническая команда и ясная экономика. Рекомендую к отбору в акселератор.',
    finalScore: 88,
    createdAt: '2026-12-02T12:00:00Z',
  },
  { id: 'r-2', projectId: 'p-15', projectVersion: 3, mentorId: 'u-mentor-4', conclusion: 'MVP работает, маршруты протестированы на 40 туристах. Защита этапа пройдена.', finalScore: 80, createdAt: '2026-11-30T10:00:00Z' },
  { id: 'r-3', projectId: 'p-17', projectVersion: 3, mentorId: 'u-mentor-3', conclusion: 'Пилот в одном ЦОН сократил ожидание вдвое. Трек пройден, рекомендую в акселератор.', finalScore: 86, createdAt: '2026-11-28T12:00:00Z' },
  { id: 'r-4', projectId: 'p-18', projectVersion: 2, mentorId: 'u-mentor-2', conclusion: 'Экономия 12% на пилотном этаже подтверждена данными. Трек пройден.', finalScore: 82, createdAt: '2026-11-25T10:00:00Z' },
]
