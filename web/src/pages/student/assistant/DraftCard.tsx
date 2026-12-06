import { useState, type ReactNode } from 'react'
import { MAX_TITLE, MIN_TEXT, type Draft, type DraftField } from '../../../api/assist'
import { DIRECTIONS, directionKey } from '../../../domain/labels'
import type { Direction } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { Button, Card, Select, TextArea, TextInput } from '../../../ui'
import { cx } from '../../../ui/cx'
import styles from './assistant.module.css'

const LONG: { field: Exclude<DraftField, 'title' | 'direction'>; label: TranslationKey; required: boolean }[] = [
  { field: 'problem', label: 'field.problem', required: true },
  { field: 'solution', label: 'field.solution', required: true },
  { field: 'market', label: 'field.market', required: true },
  { field: 'businessModel', label: 'field.businessModel', required: false },
  { field: 'competitors', label: 'field.competitors', required: false },
]

/** Карточка проекта, собранная помощником: студент проверяет и правит поля перед сохранением. */
export function DraftCard({
  draft,
  aiFields,
  estimated,
  onChange,
  onSave,
  onContinue,
  saving,
  saveFailed,
}: {
  draft: Draft
  aiFields: Set<DraftField>
  /** Поля, куда вставлена оценка ИИ (рынок): подпись просит проверить цифры. */
  estimated: Set<DraftField>
  onChange: (field: DraftField, value: string) => void
  onSave: () => void
  onContinue: () => void
  saving: boolean
  saveFailed: boolean
}) {
  const { t } = useI18n()
  const [submitted, setSubmitted] = useState(false)

  function error(field: DraftField): string | undefined {
    if (!submitted) return undefined
    if (field === 'direction') return draft.direction ? undefined : t('form.directionRequired')
    const text = draft[field].trim()
    if (field === 'title') {
      if (!text) return t('form.required')
      return text.length > MAX_TITLE ? t('form.nameTooLong') : undefined
    }
    if (!LONG.find((l) => l.field === field)?.required) return undefined
    if (!text) return t('form.required')
    return text.length < MIN_TEXT ? t('form.tooShort', { n: MIN_TEXT }) : undefined
  }

  const hint = (field: DraftField) =>
    estimated.has(field) ? t('assist.aiMarket') : aiFields.has(field) ? t('assist.aiFilled') : undefined

  const missing = LONG.filter((l) => !l.required && !draft[l.field].trim()).map((l) => t(l.label))

  function submit() {
    setSubmitted(true)
    const fields: DraftField[] = ['title', 'direction', 'problem', 'solution', 'market']
    const bad = fields.some((f) => {
      if (f === 'direction') return !draft.direction
      const v = draft[f].trim()
      return f === 'title' ? !v || v.length > MAX_TITLE : v.length < MIN_TEXT
    })
    if (bad) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    onSave()
  }

  const wrap = (field: DraftField, node: ReactNode) => (
    <div key={field} className={cx(styles.cardField, aiFields.has(field) && styles.aiField)}>
      {node}
    </div>
  )

  return (
    <Card as="section" surface="card" padding="lg" className={styles.card} aria-labelledby="draft-title">
      <header className={styles.cardHead}>
        <h2 id="draft-title" className={styles.cardTitle}>{t('assist.cardTitle')}</h2>
        <p className={styles.cardLead}>{t('assist.cardLead')}</p>
      </header>

      {wrap(
        'title',
        <TextInput
          label={t('field.name')}
          hint={hint('title')}
          error={error('title')}
          value={draft.title}
          maxLength={MAX_TITLE + 20}
          onChange={(e) => onChange('title', e.target.value)}
        />,
      )}
      {wrap(
        'direction',
        <Select
          label={t('field.direction')}
          hint={hint('direction')}
          error={error('direction')}
          value={draft.direction}
          onChange={(e) => onChange('direction', e.target.value as Direction | '')}
        >
          <option value="">{t('field.directionChoose')}</option>
          {DIRECTIONS.map((d) => (
            <option key={d} value={d}>{t(directionKey(d))}</option>
          ))}
        </Select>,
      )}
      {LONG.map(({ field, label }) =>
        wrap(
          field,
          <TextArea
            label={t(label)}
            hint={hint(field)}
            error={error(field)}
            value={draft[field]}
            onChange={(e) => onChange(field, e.target.value)}
          />,
        ),
      )}

      {missing.length > 0 && (
        <p className={styles.missing}>{t('assist.missing', { fields: missing.join(', ') })}</p>
      )}
      {saveFailed && <p role="alert" className={styles.saveError}>{t('form.saveError')}</p>}

      <div className={styles.cardActions}>
        <Button size="lg" loading={saving} onClick={submit}>
          {t('assist.save')}
        </Button>
        <Button size="lg" variant="secondary" onClick={onContinue}>
          {t('assist.continue')}
        </Button>
      </div>
    </Card>
  )
}
