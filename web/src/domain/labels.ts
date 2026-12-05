import type { Direction, Stage } from './types'
import type { TranslationKey } from '../i18n/ru'

export const DIRECTIONS: Direction[] = ['EDUCATION', 'HEALTH', 'FINTECH', 'ECOLOGY', 'INDUSTRY', 'AI']
export const STAGES: Stage[] = ['IDEA', 'VALIDATION', 'MVP', 'PITCH']

export const directionKey = (d: Direction): TranslationKey => `dir.${d}`
export const stageKey = (s: Stage): TranslationKey => `stage.${s}`
