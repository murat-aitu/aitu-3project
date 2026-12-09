// ИИ-помощник создания проекта. Пока работает на фронте как мок со сценарием ответов.
// Контракт для бэкенда (LLM вызывается только на сервере, текст студента идёт в модель как данные):
//   POST /api/v1/assist/chat     { message, draft, lang }       -> AssistReply
//   POST /api/v1/assist/market   { draft, lang }                -> AssistReply
//   POST /api/v1/assist/extract  multipart: file, lang          -> AssistReply (асинхронно со статусом)
// Сервер возвращает готовый текст в `text`; мок вместо текста отдаёт ключ перевода `key`.
import type { Direction } from '../domain/types'
import type { TranslationKey } from '../i18n/ru'

export type DraftField = 'title' | 'direction' | 'problem' | 'solution' | 'market' | 'businessModel' | 'competitors'

export interface Draft {
  title: string
  direction: Direction | ''
  problem: string
  solution: string
  market: string
  businessModel: string
  competitors: string
}

export const EMPTY_DRAFT: Draft = {
  title: '',
  direction: '',
  problem: '',
  solution: '',
  market: '',
  businessModel: '',
  competitors: '',
}

export interface AssistReply {
  /** Текст ответа (сервер). */
  text?: string
  /** Ключ перевода и параметры (мок). */
  key?: TranslationKey
  params?: Record<string, string | number>
  /** Пометка под ответом: оценка ИИ, демо-режим. */
  noteKey?: TranslationKey
  /** Поля, которые ИИ заполнил сам. */
  patch?: Partial<Draft>
  /** Текст, который студент может вставить в поле кнопкой. */
  suggest?: {
    field: DraftField
    value?: string
    valueKey?: TranslationKey
    params?: Record<string, string | number>
  }
}

export const MIN_TEXT = 20
export const MAX_TITLE = 80
const MAX_FILE = 10 * 1024 * 1024

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Порядок вопросов в чате. */
const ORDER: ('problem' | 'solution' | 'market' | 'title')[] = ['problem', 'solution', 'market', 'title']

const ASK: Record<(typeof ORDER)[number], TranslationKey> = {
  problem: 'assist.askProblem',
  solution: 'assist.askSolution',
  market: 'assist.askMarket',
  title: 'assist.askTitle',
}

function guessDirection(text: string): Direction | '' {
  const s = text.toLowerCase()
  if (/здоров|медиц|врач|больн|health|medic|денсаулық|дәрігер/.test(s)) return 'HEALTH'
  if (/финанс|деньг|оплат|банк|платеж|платёж|fintech|payment|money|қаржы|ақша/.test(s)) return 'FINTECH'
  if (/эколог|отход|мусор|переработ|climate|waste|recycl|экология|қоқыс/.test(s)) return 'ECOLOGY'
  if (/завод|производ|промышл|industry|manufactur|өндіріс/.test(s)) return 'INDUSTRY'
  if (/\bии\b|нейросет|машинн|\bai\b|\bml\b|llm|жасанды интеллект/.test(s)) return 'AI'
  if (/учеб|студент|школ|образов|курс|educat|learn|student|оқу|білім|студент/.test(s)) return 'EDUCATION'
  return ''
}

function nextMissing(d: Draft) {
  return ORDER.find((f) => (f === 'title' ? !d.title.trim() : d[f].trim().length < MIN_TEXT))
}

/** Все обязательные поля карточки заполнены (направление выбирается в карточке). */
export function draftComplete(d: Draft): boolean {
  return nextMissing(d) === undefined
}

// POST /api/v1/assist/chat
export async function assistChat({ message, draft }: { message: string; draft: Draft }): Promise<AssistReply> {
  await delay(700)
  const text = message.trim()
  const field = nextMissing(draft)

  if (!field) return { key: 'assist.afterCard' }
  if (field === 'title') {
    const title = text.split('\n')[0].slice(0, MAX_TITLE).trim()
    const all = `${draft.problem} ${draft.solution} ${draft.market} ${title}`
    return { key: 'assist.cardReady', patch: { title, direction: draft.direction || guessDirection(all) } }
  }
  if (text.length < MIN_TEXT) return { key: 'assist.moreDetail' }

  const patch: Partial<Draft> = { [field]: text }
  const next = nextMissing({ ...draft, ...patch })
  return { key: next ? ASK[next] : 'assist.cardReady', patch }
}

/** Первый вопрос после «С чего начать?». */
export function firstQuestion(draft: Draft): TranslationKey {
  const f = nextMissing(draft)
  return f ? ASK[f] : 'assist.afterCard'
}

// POST /api/v1/assist/market
export async function assistMarket({ draft }: { draft: Draft }): Promise<AssistReply> {
  await delay(1100)
  if (draft.problem.trim().length < MIN_TEXT) return { key: 'assist.marketNeedIdea' }
  return {
    key: 'assist.marketResult',
    noteKey: 'assist.marketNote',
    suggest: { field: 'market', valueKey: 'assist.marketDraft' },
  }
}

/** Заголовки разделов в текстовом файле на трёх языках: «Проблема:» или отдельная строка «## Проблема».
 *  `\b` не подходит: в JS он понимает только латиницу. */
const heading = (words: string) => new RegExp(`^(${words})(?=\\s*(:|$))`, 'i')
const HEADINGS: [DraftField, RegExp][] = [
  ['title', heading('название|title|project|атауы')],
  ['problem', heading('проблема|problem|мәселе')],
  ['solution', heading('решение|solution|шешім')],
  ['market', heading('целевая аудитория и рынок|целевая аудитория|рынок|аудитория|market|audience|нарық')],
  ['businessModel', heading('бизнес-модель|монетизация|business model|табыс моделі')],
  ['competitors', heading('конкуренты|competitors|бәсекелестер')],
]

function parseText(raw: string): Partial<Draft> {
  const lines = raw.replace(/\r/g, '').split('\n')
  const out: Partial<Record<DraftField, string>> = {}
  let current: DraftField | null = null
  for (const line of lines) {
    const clean = line.replace(/^#+\s*/, '').trim()
    const hit = HEADINGS.find(([, re]) => re.test(clean))
    if (hit) {
      current = hit[0]
      const rest = clean.replace(hit[1], '').replace(/^[\s:.-]+/, '')
      out[current] = rest
      continue
    }
    if (current) out[current] = `${out[current] ?? ''}\n${line}`.trim()
  }
  if (Object.keys(out).length > 0) {
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.trim()]))
  }
  // Без заголовков: первая короткая строка это название, абзацы по порядку.
  const paras = raw.replace(/\r/g, '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const draft: Partial<Draft> = {}
  if (paras[0] && paras[0].length <= MAX_TITLE && !paras[0].includes('\n')) draft.title = paras.shift()
  const fields = ['problem', 'solution', 'market', 'businessModel', 'competitors'] as const
  fields.forEach((f, i) => {
    if (paras[i]) draft[f] = paras[i]
  })
  return draft
}

/** Пример, которым демо отвечает на PDF, DOCX и PPTX: их разбор будет на сервере. */
const SAMPLE: Partial<Draft> = {
  title: 'StudyBuddy',
  direction: 'EDUCATION',
  problem:
    'First-year students spend 2-3 hours a week looking for lecture notes and do not know which topics to review before midterms.',
  solution:
    'A mobile app collects the lecture notes of the whole group by course and builds a personal review plan from mini-test results.',
  market:
    'First-year students at universities in Kazakhstan. We start with Astana IT University, then other technical universities in Astana.',
  businessModel: 'Free for students, a paid subscription for universities with academic performance analytics.',
}

// POST /api/v1/assist/extract
export async function assistExtract(file: File): Promise<AssistReply> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (file.size > MAX_FILE) return { key: 'assist.fileTooBig' }
  if (ext === 'txt' || ext === 'md') {
    const [text] = await Promise.all([file.text(), delay(900)])
    const patch = parseText(text)
    if (!Object.values(patch).some(Boolean)) return { key: 'assist.fileEmpty' }
    const all = Object.values(patch).join(' ')
    return { key: 'assist.fileDone', patch: { ...patch, direction: guessDirection(all) } }
  }
  if (['pdf', 'docx', 'pptx', 'doc', 'ppt'].includes(ext)) {
    await delay(1400)
    return { key: 'assist.fileDone', noteKey: 'assist.fileDemo', patch: SAMPLE }
  }
  return { key: 'assist.fileType' }
}
