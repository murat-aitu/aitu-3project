import { useEffect, useRef } from 'react'
import type { Evaluation } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { Button } from '../../../ui'
import styles from './project.module.css'

const fmt = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0')

/** Сравнение двух оценок: итог и каждый критерий (баллы ИИ). */
export function CompareDialog({
  current,
  previous,
  onClose,
}: {
  current: Evaluation
  previous: Evaluation | null
  onClose: () => void
}) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  const rows = (current.criteria ?? []).map((c) => ({
    key: c.key,
    now: c.score,
    was: previous?.criteria?.find((p) => p.key === c.key)?.score,
  }))

  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} aria-labelledby="cmp-title">
      <h2 id="cmp-title" className={styles.h2}>
        {previous
          ? t('cmp.title', { a: previous.projectVersion, b: current.projectVersion })
          : t('projects.version', { n: current.projectVersion })}
      </h2>
      {!previous && <p className={styles.muted}>{t('cmp.first')}</p>}
      <table className={styles.cmpTable}>
        <tbody>
          <tr className={styles.cmpTotal}>
            <th scope="row">{t('cmp.total')}</th>
            <td className="tabular">{previous?.totalScore ?? '—'}</td>
            <td className="tabular">{current.totalScore}</td>
            <td className="tabular">{previous ? fmt((current.totalScore ?? 0) - (previous.totalScore ?? 0)) : ''}</td>
          </tr>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">{t(`crit.${r.key}` as TranslationKey)}</th>
              <td className="tabular">{r.was ?? '—'}</td>
              <td className="tabular">{r.now}</td>
              <td className="tabular">{r.was === undefined ? '' : fmt(r.now - r.was)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.caption}>{t('cmp.note')}</p>
      <Button variant="secondary" onClick={() => ref.current?.close()}>{t('cmp.close')}</Button>
    </dialog>
  )
}
