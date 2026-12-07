import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { getExpertReview, getProject, markPitchBuilt } from '../../../api'
import { useAuth } from '../../../auth'
import { PITCH_ADVISED_SCORE } from '../../../domain/thresholds'
import { useEvaluations } from '../../../hooks/useEvaluations'
import { useLoad } from '../../../hooks/useLoad'
import { useI18n } from '../../../i18n'
import { Button, ButtonLink, Skeleton, TextArea, TextInput } from '../../../ui'
import { buildDeck, isTooLong, loadEdits, saveEdits, type Edits, type SlideEdit } from './deck'
import { buildPptx } from './pptx'
import { SlideView } from './SlideView'
import styles from './pitch.module.css'

/** Для печати слайды должны идти по одному на страницу 16:9. Правило живёт, пока открыт этот экран. */
function usePrintPage() {
  useEffect(() => {
    const el = document.createElement('style')
    el.textContent = '@page { size: 297mm 167mm; margin: 0; }'
    document.head.appendChild(el)
    return () => el.remove()
  }, [])
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Редактор питч-презентации: список слайдов, предпросмотр, правка текста, выгрузка в PPTX и PDF. */
export default function PitchPage({ projectId }: { projectId: string }) {
  const { t } = useI18n()
  const { user } = useAuth()
  usePrintPage()
  const project = useLoad(() => getProject(projectId), projectId)
  const review = useLoad(() => getExpertReview(projectId), projectId)
  const ev = useEvaluations(projectId)
  const [edits, setEdits] = useState<Edits>(() => loadEdits(projectId))
  const [current, setCurrent] = useState(0)
  const [exportError, setExportError] = useState(false)

  const p = project.data
  const evaluation = ev.latestDone
  const brand = t('app.name') + ', Astana IT University'
  const slides = useMemo(
    () => (p ? buildDeck({ project: p, evaluation, review: review.data ?? null, t, edits }) : []),
    [p, evaluation, review.data, t, edits],
  )
  const back = `#/student/projects/${projectId}`

  if (project.loading || ev.loading || review.loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <Skeleton width="50%" height={28} />
        <Skeleton height={360} radius={14} />
      </div>
    )
  }
  if (project.error || !p || p.ownerId !== user?.id) {
    return (
      <div className={styles.page}>
        <p role="alert">{t('project.notFound')}</p>
        <ButtonLink href="#/student/projects" variant="secondary">{t('project.back')}</ButtonLink>
      </div>
    )
  }
  const score = evaluation?.totalScore
  // Питч собирается после первой экспертизы; ниже рекомендуемого балла только совет
  if (score === undefined) {
    return (
      <div className={styles.page}>
        <p role="status">{t('pitch.lockedNone', { n: PITCH_ADVISED_SCORE })}</p>
        <ButtonLink href={back} variant="secondary">{t('pitch.back')}</ButtonLink>
      </div>
    )
  }

  const idx = Math.min(current, slides.length - 1)
  const slide = slides[idx]
  const edit = edits[slide.id]
  const update = (patch: SlideEdit) => {
    const next = { ...edits, [slide.id]: { ...edit, ...patch } }
    setEdits(next)
    saveEdits(projectId, next)
  }
  const reset = () => {
    const next = { ...edits }
    delete next[slide.id]
    setEdits(next)
    saveEdits(projectId, next)
  }
  const fileName = `bastau-pitch-${p.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'project'}`
  // Скачанный питч засчитывает ступень «Питч собран» в треке
  const built = () => {
    if (!p.pitchBuiltAt) markPitchBuilt(projectId).catch(() => undefined)
  }
  const exportPptx = () => {
    setExportError(false)
    try {
      download(buildPptx(slides, brand), `${fileName}.pptx`)
      built()
    } catch {
      setExportError(true)
    }
  }
  const go = (i: number) => setCurrent(Math.max(0, Math.min(slides.length - 1, i)))

  return (
    <div className={styles.page} data-noprint>
      <a href={back} className={styles.back}>{t('pitch.back')}</a>

      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{t('pitch.title')}</h1>
          <p className={styles.lead}>{t('pitch.lead', { title: p.title, n: slides.length })}</p>
        </div>
        <div className={styles.exports}>
          <Button onClick={exportPptx}>{t('pitch.pptx')}</Button>
          <Button variant="secondary" onClick={() => { built(); window.print() }}>{t('pitch.pdf')}</Button>
        </div>
      </header>
      <p className={styles.hint}>{t('pitch.pdfHint')}</p>
      {score < PITCH_ADVISED_SCORE && <p className={styles.warn} role="status">{t('pitch.warn', { n: PITCH_ADVISED_SCORE, s: score })}</p>}
      {exportError && <p role="alert" className={styles.error}>{t('pitch.exportError')}</p>}

      <div className={styles.workspace}>
        <nav className={styles.list} aria-label={t('pitch.list')}>
          <ol>
            {slides.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={styles.item}
                  aria-current={i === idx ? 'true' : undefined}
                  onClick={() => go(i)}
                >
                  <span className={`${styles.itemNo} tabular`}>{i + 1}</span>
                  <span className={styles.itemName}>{s.title || '—'}</span>
                  {s.edited && <span className={styles.itemDot} role="img" aria-label={t('pitch.edited')} />}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className={styles.stage}>
          <div className={styles.frame} key={slide.id}>
            <SlideView slide={slide} index={idx} total={slides.length} brand={brand} />
          </div>
          <div className={styles.pager}>
            <Button variant="ghost" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label={t('pitch.prev')}>‹</Button>
            <span className="tabular" role="status">{t('pitch.slideOf', { i: idx + 1, n: slides.length })}</span>
            <Button variant="ghost" onClick={() => go(idx + 1)} disabled={idx === slides.length - 1} aria-label={t('pitch.next')}>›</Button>
          </div>
        </div>

        <div className={styles.editor}>
          <TextInput
            label={t('pitch.fieldTitle')}
            value={slide.title}
            onChange={(e) => update({ title: e.target.value })}
          />
          <TextArea
            label={t('pitch.fieldBody')}
            rows={9}
            value={edit?.body ?? slide.lines.join('\n')}
            hint={slide.lines.length === 0 ? t('pitch.fill') : t('pitch.bodyHint')}
            error={isTooLong(slide.lines) ? t('pitch.tooLong') : undefined}
            onChange={(e) => update({ body: e.target.value })}
          />
          <Button variant="ghost" onClick={reset} disabled={!slide.edited}>{t('pitch.reset')}</Button>
        </div>
      </div>

      {createPortal(
        <div className={styles.printDeck} aria-hidden="true">
          {slides.map((s, i) => (
            <SlideView key={s.id} slide={s} index={i} total={slides.length} brand={brand} />
          ))}
        </div>,
        document.body,
      )}
    </div>
  )
}
