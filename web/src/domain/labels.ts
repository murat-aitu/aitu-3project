import type { Direction, Stage, Program } from './types'
import type { TranslationKey } from '../i18n/ru'

/** Школы университета: в аналитике показываются все, даже без проектов. */
export const SCHOOLS = [
  'School of Software Engineering',
  'School of Artificial Intelligence and Data Science',
  'School of Cybersecurity',
  'School of Intelligent Systems',
  'School of Creative Industries',
  'School of Digital Public Administration',
] as const

export const DIRECTIONS: Direction[] = ['EDUCATION', 'HEALTH', 'FINTECH', 'ECOLOGY', 'INDUSTRY', 'AI']
export const STAGES: Stage[] = ['IDEA', 'VALIDATION', 'MVP', 'PITCH']

export const directionKey = (d: Direction): TranslationKey => `dir.${d}`
export const stageKey = (s: Stage): TranslationKey => `stage.${s}`

export const PROGRAMS: Program[] = ['AI_SANA', 'ACCELERATOR', 'SCIENCE', 'CONTEST']
export const programKey = (p: Program): TranslationKey => `program.${p}`
