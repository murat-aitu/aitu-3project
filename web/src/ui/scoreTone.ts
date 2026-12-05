/** Цвет несёт смысл: 0-49 низкий (красный), 50-74 средний (янтарный), 75-100 высокий (зелёный). */
export type ScoreTone = 'low' | 'mid' | 'high'

export const scoreTone = (score: number): ScoreTone => (score < 50 ? 'low' : score < 75 ? 'mid' : 'high')

/** Тон плашки того же семейства, что и кольцо. */
export const badgeToneFor = (tone: ScoreTone) => (tone === 'low' ? 'danger' : tone === 'mid' ? 'warning' : 'success') as 'danger' | 'warning' | 'success'
