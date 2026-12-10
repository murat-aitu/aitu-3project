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
  { id: 'u-student-1', fullName: 'Aliya Nurlanova', email: 'aliya@demo.local', role: 'STUDENT', school: 'School of Software Engineering', course: 3 },
  { id: 'u-student-2', fullName: 'Daniyar Seitkazin', email: 'daniyar@demo.local', role: 'STUDENT', school: 'School of Digital Public Administration', course: 2 },
  { id: 'u-student-3', fullName: 'Madina Yerzhanova', email: 'madina@demo.local', role: 'STUDENT', school: 'School of Intelligent Systems', course: 4 },
  { id: 'u-mentor-1', fullName: 'Yerlan Bekmetov', email: 'erlan@demo.local', role: 'MENTOR', expertise: ['FINTECH', 'AI', 'EDUCATION'] },
  { id: 'u-mentor-2', fullName: 'Saule Zhumabayeva', email: 'saule@demo.local', role: 'MENTOR', expertise: ['HEALTH', 'ECOLOGY'] },
  { id: 'u-mentor-3', fullName: 'Timur Abenov', email: 'timur@demo.local', role: 'MENTOR', expertise: ['INDUSTRY', 'AI'] },
  { id: 'u-mentor-4', fullName: 'Aigerim Kassymova', email: 'aigerim@demo.local', role: 'MENTOR', expertise: ['EDUCATION', 'FINTECH'] },
  { id: 'u-mgmt-1', fullName: 'Gulnara Akhmetova', email: 'gulnara@demo.local', role: 'MANAGEMENT' },
]

export const projects: Project[] = [
  // Герой сюжета презентации: проект только что подан и ещё не прошёл ИИ-экспертизу (стадия 1)
  {
    id: 'p-hero',
    ownerId: 'u-student-1',
    title: 'FirstStep: real work experience before graduation',
    direction: 'EDUCATION',
    stage: 'IDEA',
    problem:
      'Youth unemployment worldwide reached 12.4% in 2025 — 67 million young people, according to the ILO. Entry-level jobs are shrinking, and employers ask for experience even for junior roles. Students can\'t get experience without a job, and can\'t get a job without experience. A diploma says what you studied, not what you can actually do.',
    solution:
      'A platform where companies post short real tasks of 10–40 hours: market research, a landing page, a data report. Students complete them, AI checks the result against the company\'s criteria, and the company confirms. Every completed task becomes verified experience in the student\'s profile. The best performers get invited to internships.',
    market:
      'Every university student looking for a first job, and companies that need junior specialists and a cheap way to test candidates before hiring. First segment: IT and business students at universities in Central Asia and companies in Astana Hub.',
    businessModel:
      'Free for students. Companies pay per posted task or a monthly subscription for hiring access. Universities pay for career-centre analytics.',
    competitors:
      'There are no direct competitors. Job sites like hh.kz only publish vacancies and don\'t help students get experience.',
    team: [
      { userId: 'u-student-1', fullName: 'Aliya Nurlanova', roleInTeam: 'Product' },
      { fullName: 'Arsen Tokhtarov', roleInTeam: 'Development' },
      { fullName: 'Zarina Sadykova', roleInTeam: 'Business' },
    ],
    version: 1,
    createdAt: '2026-12-09T15:00:00Z',
    updatedAt: '2026-12-09T15:00:00Z',
    openForInvestors: false,
    school: 'School of Software Engineering',
  },
  // Сюжет, стадия 2: тот же проект уже оценён ИИ (76) и ментор дал заключение (74); трек стартует
  {
    id: 'p-hero-2',
    ownerId: 'u-student-1',
    title: 'FirstStep: real work experience before graduation',
    direction: 'EDUCATION',
    stage: 'IDEA',
    problem:
      'Youth unemployment worldwide reached 12.4% in 2025 — 67 million young people, according to the ILO. Entry-level jobs are shrinking, and employers ask for experience even for junior roles. Students can\'t get experience without a job, and can\'t get a job without experience. A diploma says what you studied, not what you can actually do.',
    solution:
      'A platform where companies post short real tasks of 10–40 hours: market research, a landing page, a data report. Students complete them, AI checks the result against the company\'s criteria, and the company confirms. Every completed task becomes verified experience in the student\'s profile. The best performers get invited to internships.',
    market:
      'Every university student looking for a first job, and companies that need junior specialists and a cheap way to test candidates before hiring. First segment: IT and business students at universities in Central Asia and companies in Astana Hub.',
    businessModel:
      'Free for students. Companies pay per posted task or a monthly subscription for hiring access. Universities pay for career-centre analytics.',
    competitors:
      'There are no direct competitors. Job sites like hh.kz only publish vacancies and don\'t help students get experience.',
    team: [
      { userId: 'u-student-1', fullName: 'Aliya Nurlanova', roleInTeam: 'Product' },
      { fullName: 'Arsen Tokhtarov', roleInTeam: 'Development' },
      { fullName: 'Zarina Sadykova', roleInTeam: 'Business' },
    ],
    version: 1,
    createdAt: '2026-12-09T15:00:00Z',
    updatedAt: '2026-12-10T09:00:00Z',
    openForInvestors: false,
    latestScore: 76,
    scoreHistory: [76],
    nextStep: { text: 'Compare yourself with Forage, Parker Dewey and Riipen in one table: who pays, task length, whether the result is checked', gain: 8 },
    mentorId: 'u-mentor-1',
    mentorAssignedAt: '2026-12-09T16:00:00Z',
    school: 'School of Software Engineering',
  },
  {
    id: 'p-1',
    ownerId: 'u-student-1',
    title: 'StudyBuddy: AI assistant for exam preparation',
    direction: 'EDUCATION',
    stage: 'VALIDATION',
    problem: 'Students spend a lot of time building study plans and do not know which topics to review first.',
    solution: 'The app analyses lecture notes and past results, builds a personal study plan and reminds students to review.',
    market: 'University students in Kazakhstan, about 600,000 people. Paid subscription for part of the audience.',
    businessModel: 'Subscription at 1,500 tenge per month, partner packages for universities.',
    competitors: 'General task trackers and online courses, but none analyse lecture notes.',
    team: [
      { userId: 'u-student-1', fullName: 'Aliya Nurlanova', roleInTeam: 'Product' },
      { fullName: 'Arman Kassymov', roleInTeam: 'Development' },
    ],
    version: 3,
    createdAt: '2026-11-10T09:00:00Z',
    updatedAt: '2026-12-02T14:30:00Z',
    openForInvestors: false,
    latestScore: 78,
    scoreHistory: [58, 69, 78],
    nextStep: { text: 'Run a 2-week pilot with 25+ students and report weekly active use', gain: 8 },
    school: 'School of Software Engineering',
  },
  {
    id: 'p-2',
    ownerId: 'u-student-1',
    title: 'EcoBin: smart bins for waste sorting',
    direction: 'ECOLOGY',
    stage: 'IDEA',
    problem: 'Waste sorting does not work on campuses because people do not know what goes where.',
    solution: 'A bin with a camera suggests the waste category and awards points for correct sorting.',
    market: 'Universities, shopping malls, business centres.',
    businessModel: 'Hardware sales and an analytics subscription.',
    competitors: '',
    team: [{ userId: 'u-student-1', fullName: 'Aliya Nurlanova', roleInTeam: 'Idea' }],
    version: 1,
    createdAt: '2026-12-03T10:00:00Z',
    updatedAt: '2026-12-03T10:00:00Z',
    openForInvestors: false,
    school: 'School of Software Engineering',
  },
  {
    id: 'p-3',
    ownerId: 'u-student-2',
    title: 'PayLater KZ: instalments for students',
    direction: 'FINTECH',
    stage: 'MVP',
    problem: 'Students struggle to pay for tuition and gadgets at once, and banks do not approve loans without income.',
    solution: 'An instalment service that scores academic results and scholarship instead of credit history.',
    market: 'Students who pay for tuition and gadgets themselves or with family help.',
    businessModel: 'A 3-5% commission from partner shops and interest on instalments.',
    competitors: 'Kaspi Installments and bank loans.',
    team: [
      { userId: 'u-student-2', fullName: 'Daniyar Seitkazin', roleInTeam: 'Business' },
      { fullName: 'Tomiris Aliyeva', roleInTeam: 'Analytics' },
    ],
    version: 2,
    createdAt: '2026-11-15T12:00:00Z',
    updatedAt: '2026-11-28T16:00:00Z',
    openForInvestors: true,
    latestScore: 64,
    scoreHistory: [51, 64],
    nextStep: { text: 'Compare fee, limit and approval time with Kaspi Installments in one table', gain: 7 },
    school: 'School of Digital Public Administration',
  },
  {
    id: 'p-4',
    ownerId: 'u-student-3',
    title: 'SmartGreenhouse: sensor-based greenhouse automation',
    direction: 'INDUSTRY',
    stage: 'PITCH',
    problem: 'Small farms lose crops because watering and temperature are not controlled accurately.',
    solution: 'An affordable sensor kit and controller with an app that suggests a watering schedule.',
    market: 'Small farms and private greenhouses.',
    businessModel: 'Kit sales and an app subscription.',
    competitors: 'Imported systems cost 3-4 times more.',
    team: [
      { userId: 'u-student-3', fullName: 'Madina Yerzhanova', roleInTeam: 'Engineering' },
      { fullName: 'Ruslan Omarov', roleInTeam: 'Electronics' },
      { fullName: 'Aigerim Zhumabayeva', roleInTeam: 'Marketing' },
    ],
    version: 4,
    createdAt: '2026-10-20T08:00:00Z',
    updatedAt: '2026-12-01T11:00:00Z',
    openForInvestors: true,
    latestScore: 86,
    selectedPrograms: ['ACCELERATOR'],
    scoreHistory: [66, 79, 86],
    nextStep: { text: 'Add a 60-second demo: sensors, app and water saved per week', gain: 5 },
    school: 'School of Intelligent Systems',
  },
  {
    id: 'p-5',
    ownerId: 'u-student-2',
    title: 'MedReminder: medication reminders for older adults',
    direction: 'HEALTH',
    stage: 'VALIDATION',
    problem: 'Older adults forget to take their medication and relatives find it hard to keep track.',
    solution: 'An app with voice reminders that notifies relatives when a dose is missed.',
    market: 'Families with older relatives.',
    businessModel: 'Family subscription.',
    competitors: 'Foreign apps without Russian or Kazakh.',
    team: [{ userId: 'u-student-2', fullName: 'Daniyar Seitkazin', roleInTeam: 'Product' }],
    version: 1,
    createdAt: '2026-11-25T10:00:00Z',
    updatedAt: '2026-11-25T10:00:00Z',
    openForInvestors: false,
    latestScore: 52,
    scoreHistory: [52],
    nextStep: { text: 'Interview 5 older adults and their families: how often are doses missed?', gain: 10 },
    school: 'School of Digital Public Administration',
  },
]

type Seed = [id: string, title: string, direction: Project['direction'], stage: Project['stage'], history: number[], next: [string, number], updated: string, team: string[], problem: string, solution: string]
const seeds: Seed[] = [
  ['p-6', 'LinguaKZ: Kazakh conversation practice with AI', 'EDUCATION', 'VALIDATION', [52, 71], ['Ask 5 language teachers what stops students from speaking Kazakh', 7], '2026-12-04T09:00:00Z', ['Aliya Nurlanova', 'Aidos Musin'], 'Students lack live Kazakh conversation practice outside of classes.', 'An AI voice partner with error analysis and daily mini-dialogues.'],
  ['p-7', 'FinTrack: expense tracking for students', 'FINTECH', 'MVP', [61, 74, 88], ['Show how partners pay: a commission per receipt or a fixed fee, with a number', 4], '2026-12-04T18:00:00Z', ['Aliya Nurlanova', 'Yernar Tleuov', 'Dana Kenzhebayeva'], 'Students do not understand where their scholarship and family money goes.', 'The app sorts spending from receipts and suggests monthly limits.'],
  ['p-8', 'AirSense: air quality sensors in classrooms', 'ECOLOGY', 'VALIDATION', [45], ['Show why your sensor beats a ready-made one on price, accuracy or setup time', 11], '2026-12-01T09:00:00Z', ['Aliya Nurlanova', 'Bekzat Ospanov'], 'CO2 levels rise in crowded classrooms, which reduces attention.', 'A network of low-cost sensors and a dashboard that tells staff when to ventilate a room.'],
  ['p-9', 'CampusDoc: doctor appointments at the student clinic', 'HEALTH', 'IDEA', [33], ['Name who books appointments, how often, and how long they wait today', 12], '2026-11-30T09:00:00Z', ['Aliya Nurlanova'], 'Booking a doctor at the university clinic means queuing and takes half a day.', 'Online booking with a reminder and a choice of time slot.'],
  ['p-10', 'RoboLab: remote access to teaching machines', 'INDUSTRY', 'MVP', [47, 62], ['Estimate the cost of connecting one machine: camera, controller, safety lock', 9], '2026-12-03T15:00:00Z', ['Aliya Nurlanova', 'Serik Amrenov'], 'Hands-on practice on machines is limited by lab schedules.', 'Cameras and a safe remote console to book practice outside class hours.'],
  ['p-11', 'PitchCoach: pitch trainer with feedback', 'AI', 'PITCH', [72, 86, 95], ['Record a 60-second demo of the feedback on one slide', 2], '2026-12-05T08:00:00Z', ['Aliya Nurlanova', 'Malika Satybaldy', 'Ilyas Nurgaliyev'], 'Students are afraid to present and do not get honest feedback on their pitch.', 'AI listens to a rehearsal, rates pace and structure, and gives advice for each slide.'],
]
const extraProjects: Project[] = seeds.map(([id, title, direction, stage, history, next, updated, team, problem, solution]) => ({
  id,
  ownerId: 'u-student-1',
  title,
  direction,
  stage,
  problem,
  solution,
  market: 'University students in Kazakhstan and partner universities.',
  businessModel: 'Subscription and partner packages for universities.',
  competitors: 'Existing foreign services without Kazakh language support.',
  team: team.map((fullName, i) => ({ ...(i === 0 ? { userId: 'u-student-1' } : {}), fullName, roleInTeam: i === 0 ? 'Product' : 'Team' })),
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
  ['p-12', 'MediScan: reading doctor prescriptions from a photo', 'HEALTH', 'IDEA', [84, 92], 'u-student-3', 'School of Artificial Intelligence and Data Science', 'u-mentor-2', ['Madina Yerzhanova', 'Nursultan Akhmetov'], 'Patients and pharmacists cannot read handwritten prescriptions, which leads to dosage mistakes.', 'A model reads the prescription from a photo and shows the drug, dose and compatibility warnings.', '2026-12-06T10:00:00Z'],
  ['p-13', 'AgroDrone: drone field monitoring for farmers', 'ECOLOGY', 'VALIDATION', [88, 93], 'u-student-3', 'School of Intelligent Systems', 'u-mentor-2', ['Madina Yerzhanova', 'Yerassyl Zhunussov', 'Anel Tursynova'], 'Small farmers notice crop diseases too late and lose up to a third of the harvest.', 'A drone films the field, a model finds disease hotspots and builds a treatment map.', '2026-12-05T14:00:00Z'],
  ['p-14', 'SafeLogin: protecting student accounts from phishing', 'AI', 'IDEA', [91], 'u-student-2', 'School of Cybersecurity', null, ['Daniyar Seitkazin'], 'Students lose access to email and the LMS because of phishing emails sent in the name of the university.', 'A browser extension checks links and emails and warns before a password is entered.', '2026-12-07T09:00:00Z'],
  ['p-15', 'QazTour: audio guide to Astana in three languages', 'EDUCATION', 'PITCH', [63, 74, 81], 'u-student-2', 'School of Creative Industries', 'u-mentor-4', ['Daniyar Seitkazin', 'Aruzhan Bekova'], 'Tourists cannot find engaging stories about the city in Kazakh and English.', 'An audio guide with routes, stories from locals and an offline mode.', '2026-12-01T11:00:00Z'],
  ['p-16', 'GovHelp: assistant for filling in public service applications', 'AI', 'PITCH', [70, 79], 'u-student-2', 'School of Digital Public Administration', 'u-mentor-3', ['Daniyar Seitkazin', 'Sabina Mukhtarova'], 'Citizens make mistakes in public service applications and get rejected.', 'AI asks simple questions and fills in the application itself, checking for errors before it is sent.', '2026-11-29T16:00:00Z'],
  ['p-17', 'SmartQueue: electronic queue at public service centres', 'AI', 'PITCH', [68, 77, 84], 'u-student-3', 'School of Digital Public Administration', 'u-mentor-3', ['Madina Yerzhanova', 'Olzhas Karimov', 'Dilnaz Seitova'], 'People spend two hours in queues at public service centres without knowing when they will be seen.', 'Time-slot booking, a waiting-time forecast and a notification when it is time to come.', '2026-11-28T12:00:00Z'],
  ['p-18', 'EnergyWatch: electricity monitoring in dormitories', 'ECOLOGY', 'PITCH', [72, 80], 'u-student-3', 'School of Software Engineering', 'u-mentor-2', ['Madina Yerzhanova', 'Timur Yessenov'], 'Dormitories overpay for electricity and nobody can see where it is used.', 'Sensors on each floor and a dashboard with usage per room, tips and a competition between floors.', '2026-11-25T10:00:00Z'],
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
    market: 'Students, residents and organisations in Kazakhstan; pilot in Astana.',
    businessModel: 'Subscription for organisations and partnerships with city services.',
    competitors: 'Foreign solutions not adapted to Kazakhstan or the Kazakh language.',
    team: team.map((fullName, i) => ({ ...(i === 0 ? { userId: owner } : {}), fullName, roleInTeam: i === 0 ? 'Product' : 'Team' })),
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

/**
 * Сюжет презентации: первая ИИ-экспертиза проекта-героя p-hero. Не считается по длине текста,
 * а задана заранее, чтобы кадры совпадали с рассказом (итог 76, слабое место: конкуренты).
 */
export const heroFirstEvaluation = {
  totalScore: 76,
  criteria: [
    { key: 'relevance', score: 85, rationale: 'The problem is backed by ILO 2026 data and is clear to every student: no experience without a job, no job without experience.' },
    { key: 'novelty', score: 78, rationale: 'Micro-internships exist, but AI checking of the result and a verified task portfolio are rare. The mechanism of the check is described briefly.' },
    { key: 'market', score: 82, rationale: 'The audience is large and there are two paying sides, companies and universities. The first segment is named, but the price is not.' },
    { key: 'feasibility', score: 70, rationale: 'Two-sided platform: without companies there are no tasks, without students no companies. AI grading of creative work is hard to make reliable.' },
    { key: 'competitors', score: 64, rationale: 'The claim of no direct competitors does not hold: Forage, Parker Dewey, Riipen and LinkedIn already offer short projects or practice tasks. Job sites are not the right comparison.' },
  ],
  recommendations: [
    'Compare yourself with Forage, Parker Dewey and Riipen on who pays, task length and whether the result is checked. Proof: a table of 3 competitors by 5 parameters.',
    'Solve the chicken-and-egg problem: find 3 companies ready to post tasks. Proof: three letters of intent.',
    'Test the AI check on 30 student works against a human specialist. Proof: the share of matching grades.',
  ],
  recommendationGains: [8, 6, 5],
} as const

/** Заключение ментора к первой экспертизе героя (балл ниже ИИ: слово ментора приоритетнее). */
export const heroMentorReview = {
  finalScore: 74,
  conclusion:
    'The problem is real and the data is strong. But the claim that there are no competitors will not survive the first investor question: Forage, Parker Dewey and Riipen do something close. Show a table of how you differ, and bring letters from three companies that will post tasks. Without employers the platform has nobody to grade the students. Start the track from the idea stage.',
} as const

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
      { key: 'relevance', score: 72, rationale: 'Exam preparation is a relevant problem for most students.' },
      { key: 'novelty', score: 48, rationale: 'Study planners already exist and the difference is not yet shown.' },
      { key: 'market', score: 55, rationale: 'The market size is stated but not backed by data.' },
      { key: 'feasibility', score: 65, rationale: 'Analysing lecture notes is technically possible but labour-intensive.' },
      { key: 'competitors', score: 50, rationale: 'Competitors are described superficially.' },
    ],
    recommendations: [
      'Name the closest planner and say what yours does that it cannot: plans built from notes.',
      'Back the 600,000 student figure with a source and state how many you can reach in year one.',
      'Interview 5-10 students and quote the three most common pain points in their own words.',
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
      { key: 'relevance', score: 78, rationale: 'Interview results were added and the problem is confirmed.' },
      { key: 'novelty', score: 62, rationale: 'Note analysis sets the product apart, but the mechanism is described briefly.' },
      { key: 'market', score: 66, rationale: 'An audience estimate and a subscription model have appeared.' },
      { key: 'feasibility', score: 70, rationale: 'A prototype is described and the timeline is realistic.' },
      { key: 'competitors', score: 62, rationale: 'Three competitors are named; a comparison and prices are still needed.' },
    ],
    recommendations: [
      'Show how notes become a plan: what the model extracts and how its accuracy is checked.',
      'Put three competitors in one table: price, features and where you clearly win.',
      'Show a channel to the first 1,000 users, for example student clubs, with its cost.',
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
      { key: 'relevance', score: 82, rationale: 'The problem is confirmed by interviews and a survey.' },
      { key: 'novelty', score: 74, rationale: 'The approach to note analysis sets the product apart from planners.' },
      { key: 'market', score: 76, rationale: 'The audience and monetisation model are well argued.' },
      { key: 'feasibility', score: 80, rationale: 'There is a working prototype and a development plan.' },
      { key: 'competitors', score: 76, rationale: 'The comparison with competitors is provided and convincing.' },
    ],
    recommendations: [
      'Run a 2-week pilot with 25+ students and report weekly active use and exam results.',
      'Explain how notes are stored: consent, retention period and the Kazakhstan data law.',
      'Get a pilot letter from one university department to prove who pays.',
    ],
    recommendationGains: [8, 5, 4],
    modelVersion: 'claude-sonnet-5-5',
    promptVersion: 'expert-v1',
    automatic: true,
  },
]

// Стадия 2 сюжета: готовая первая экспертиза p-hero-2
evaluations.push({
  id: 'e-hero-1',
  projectId: 'p-hero-2',
  projectVersion: 1,
  status: 'DONE',
  createdAt: '2026-12-09T15:10:00Z',
  ...(structuredClone(heroFirstEvaluation) as unknown as Pick<Evaluation, 'totalScore' | 'criteria' | 'recommendations' | 'recommendationGains'>),
  modelVersion: 'claude-sonnet-5-5',
  promptVersion: 'expert-v1',
  automatic: true,
})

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
        rationale: score < 55 ? 'The description is too brief: add facts, figures and examples.' : 'Described specifically, the criterion is met.',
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
      recommendations: last && p.nextStep ? [p.nextStep.text] : ['Add one hard fact each for the problem and the market: a number, a source or a quote.'],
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
    text: 'Good progress. Be sure to run a pilot with one group before the pitch.',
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
  { id: 'r-hero-1', projectId: 'p-hero-2', projectVersion: 1, mentorId: 'u-mentor-1', ...heroMentorReview, createdAt: '2026-12-09T17:00:00Z' },
  {
    id: 'r-5',
    projectId: 'p-1',
    projectVersion: 2,
    mentorId: 'u-mentor-1',
    conclusion: 'The problem is real, but demand is not yet confirmed. Run a pilot with one group and show how many students use the plan every week.',
    finalScore: 70,
    createdAt: '2026-11-24T12:00:00Z',
  },
  {
    id: 'r-6',
    projectId: 'p-3',
    projectVersion: 1,
    mentorId: 'u-mentor-1',
    conclusion: 'The idea is clear, but the risk of non-repayment has not been assessed. Describe how you will check solvency and what you will do about late payments.',
    finalScore: 55,
    createdAt: '2026-11-21T10:00:00Z',
  },
  {
    id: 'r-0',
    projectId: 'p-4',
    projectVersion: 3,
    mentorId: 'u-mentor-1',
    conclusion: 'The technical side is strong, but the economics are not worked out: there is no cost per kit and no price for the farmer.',
    finalScore: 76,
    createdAt: '2026-11-18T12:00:00Z',
  },
  {
    id: 'r-1',
    projectId: 'p-4',
    projectVersion: 4,
    mentorId: 'u-mentor-1',
    conclusion: 'A strong technical team and clear economics. I recommend selecting it for the accelerator.',
    finalScore: 88,
    createdAt: '2026-12-02T12:00:00Z',
  },
  { id: 'r-2', projectId: 'p-15', projectVersion: 3, mentorId: 'u-mentor-4', conclusion: 'The MVP works and the routes were tested with 40 tourists. The stage defence is passed.', finalScore: 80, createdAt: '2026-11-30T10:00:00Z' },
  { id: 'r-3', projectId: 'p-17', projectVersion: 3, mentorId: 'u-mentor-3', conclusion: 'A pilot at one service centre cut waiting time in half. Track completed, I recommend the accelerator.', finalScore: 86, createdAt: '2026-11-28T12:00:00Z' },
  { id: 'r-4', projectId: 'p-18', projectVersion: 2, mentorId: 'u-mentor-2', conclusion: 'A 12% saving on the pilot floor is confirmed by data. Track completed.', finalScore: 82, createdAt: '2026-11-25T10:00:00Z' },
]
