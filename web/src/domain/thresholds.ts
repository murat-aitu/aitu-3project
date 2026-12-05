import type { Stage } from './types'

// Пороги: конфигурация, а не логика. Значения нужно согласовать с подразделением
// коммерциализации (этап 1 ТЗ), здесь стоят демонстрационные.

/** Балл ИИ, с которого проект готов перейти на следующий этап. */
export const STAGE_THRESHOLDS: Partial<Record<Stage, number>> = {
  IDEA: 60,
  VALIDATION: 80,
  MVP: 85,
}

/** Балл ИИ, с которого открывается скачивание питча. */
export const PITCH_MIN_SCORE = 75
