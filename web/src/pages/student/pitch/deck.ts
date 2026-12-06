import { directionKey, programKey, stageKey } from '../../../domain/labels'
import type { Evaluation, ExpertReview, Project } from '../../../domain/types'
import type { I18n } from '../../../i18n'

/** Слайды по структуре венчурного питча: от проблемы до запроса. */
export const SLIDE_IDS = [
  'title',
  'problem',
  'solution',
  'market',
  'model',
  'competitors',
  'traction',
  'team',
  'steps',
  'ask',
] as const
export type SlideId = (typeof SLIDE_IDS)[number]

export interface Slide {
  id: SlideId
  title: string
  lines: string[]
  /** Тёмный фон: титульный слайд. */
  dark: boolean
  /** Слайд правили вручную. */
  edited: boolean
}

/** Правка слайда хранится как отличие от черновика, поэтому неправленые слайды следуют за проектом. */
export interface SlideEdit {
  title?: string
  body?: string
}
export type Edits = Partial<Record<SlideId, SlideEdit>>

export type Fit = 'l' | 'm' | 's'

/** Размер текста по объёму. Один расчёт для предпросмотра, PDF и PPTX. */
export function fitOf(lines: string[]): Fit {
  const total = lines.join('').length
  if (lines.length <= 4 && total <= 220) return 'l'
  if (lines.length <= 6 && total <= 420) return 'm'
  return 's'
}

export function isTooLong(lines: string[]): boolean {
  return lines.length > 9 || lines.join('').length > 640
}

export const linesOf = (body: string): string[] =>
  body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

/** Свободный текст проекта в пункты: абзацы и предложения длинных абзацев. */
function points(text: string, max = 6): string[] {
  const out: string[] = []
  for (const para of text.split(/\n+/)) {
    const p = para.trim().replace(/^[-•*]\s*/, '')
    if (!p) continue
    if (p.length > 150) out.push(...p.split(/(?<=[.!?])\s+/).filter(Boolean))
    else out.push(p)
  }
  return out.slice(0, max)
}

interface Input {
  project: Project
  evaluation: Evaluation | null
  review: ExpertReview | null
  t: I18n['t']
  edits: Edits
}

function draftLines(id: SlideId, { project: p, evaluation, review, t }: Input): string[] {
  switch (id) {
    case 'title': {
      const lead = points(p.solution, 1)[0] ?? ''
      return [lead.length > 140 ? `${lead.slice(0, 137)}...` : lead, t(directionKey(p.direction)), 'Astana IT University'].filter(Boolean)
    }
    case 'problem':
      return points(p.problem)
    case 'solution':
      return points(p.solution)
    case 'market':
      return points(p.market)
    case 'model':
      return points(p.businessModel)
    case 'competitors':
      return points(p.competitors)
    case 'traction': {
      const out = [t('pitch.line.stage', { v: t(stageKey(p.stage)) }), t('pitch.line.version', { n: p.version })]
      // Заключение ментора важнее ИИ-оценки; ИИ-оценку подписываем как автоматическую
      if (review) out.push(t('pitch.line.mentor', { s: review.finalScore }))
      if (evaluation?.totalScore !== undefined) out.push(t('pitch.line.ai', { s: evaluation.totalScore }))
      return out
    }
    case 'team':
      return p.team.map((m) => (m.roleInTeam ? `${m.fullName}, ${m.roleInTeam}` : m.fullName))
    case 'steps': {
      const recs = (evaluation?.recommendations ?? []).slice(0, 4)
      return recs.length ? recs : p.nextStep ? [p.nextStep.text] : []
    }
    case 'ask': {
      const programs = (p.selectedPrograms ?? []).map((x) => t(programKey(x)))
      return [
        ...(programs.length ? [t('pitch.ask.programs', { p: programs.join(', ') })] : []),
        t('pitch.ask.mentor'),
        t('pitch.ask.pilot'),
        t('pitch.ask.program'),
      ]
    }
  }
}

function draftTitle(id: SlideId, { project, t }: Input): string {
  return id === 'title' ? project.title : t(`pitch.s.${id}`)
}

export function buildDeck(input: Input): Slide[] {
  return SLIDE_IDS.map((id) => {
    const edit = input.edits[id]
    const lines = edit?.body !== undefined ? linesOf(edit.body) : draftLines(id, input)
    return {
      id,
      title: edit?.title !== undefined ? edit.title : draftTitle(id, input),
      lines,
      dark: id === 'title',
      edited: edit !== undefined,
    }
  })
}

const storeKey = (projectId: string) => `bastau.pitch.${projectId}`

export function loadEdits(projectId: string): Edits {
  try {
    const raw = window.localStorage.getItem(storeKey(projectId))
    return raw ? (JSON.parse(raw) as Edits) : {}
  } catch {
    return {}
  }
}

export function saveEdits(projectId: string, edits: Edits): void {
  try {
    window.localStorage.setItem(storeKey(projectId), JSON.stringify(edits))
  } catch {
    // Хранилище закрыто: правки живут до перезагрузки страницы
  }
}
