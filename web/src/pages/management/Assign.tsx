import { useState } from 'react'
import { listMentors, showcase } from '../../api'
import { directionKey, stageKey } from '../../domain/labels'
import { beforeMentor, MENTOR_LIMIT, needsMentor, suggestMentor } from '../../domain/mentors'
import { IDEA_MIN_SCORE } from '../../domain/thresholds'
import type { Project } from '../../domain/types'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { Button, DirectionTile, Skeleton } from '../../ui'
import styles from './Management.module.css'
import { MentorPicker } from './MentorPicker'

/**
 * Распределение менторов. Проект попадает сюда, когда прошёл порог идеи; платформа предлагает
 * ментора по направлению и загрузке, руководство назначает его или выбирает другого.
 */
export default function Assign() {
  const { t } = useI18n()
  const [attempt, setAttempt] = useState(0)
  const [done, setDone] = useState<string | null>(null)
  const data = useLoad(() => Promise.all([showcase({}), listMentors()]), `assign#${attempt}`)

  const header = (
    <header className={styles.assignHead}>
      <h1 className={styles.title}>{t('as.title')}</h1>
      <p className={styles.muted}>{t('as.lead')}</p>
    </header>
  )

  if (data.loading) {
    return (
      <div className={styles.page} aria-busy="true">
        {header}
        {[0, 1, 2].map((i) => <Skeleton key={i} height={96} radius={10} />)}
      </div>
    )
  }
  if (data.error || !data.data) {
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.state}>
          <p role="alert">{t('mgmt.error')}</p>
          <Button variant="secondary" onClick={data.reload}>{t('projects.retry')}</Button>
        </div>
      </div>
    )
  }

  const [projects, mentors] = data.data
  const waiting = projects.filter(needsMentor).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
  const later = projects.filter(beforeMentor).length
  const nameOf = (id?: string) => mentors.find((m) => m.user.id === id)?.user.fullName ?? ''

  function assigned(p: Project) {
    setDone(t('as.assigned', { title: p.title, name: nameOf(p.mentorId) }))
    setAttempt((n) => n + 1)
  }

  return (
    <div className={styles.page}>
      {header}

      <p role="status" className={done ? styles.success : 'visually-hidden'}>{done}</p>

      <section className={styles.assignSection} aria-labelledby="as-waiting">
        <h2 id="as-waiting" className={styles.sectionTitle}>
          {t('as.waiting')} <span className="tabular">{waiting.length}</span>
        </h2>
        {waiting.length === 0 ? (
          <p className={styles.muted}>{t('as.empty')}</p>
        ) : (
          <ul className={styles.registry}>
            {waiting.map((p) => {
              const s = suggestMentor(p, mentors)
              const match = s?.expertise.includes(p.direction)
              return (
                <li key={p.id} className={styles.assignRow}>
                  <DirectionTile direction={p.direction} size={40} />
                  <div className={styles.entryMain}>
                    <h3 className={styles.entryTitle}>
                      <a href={`#/management/showcase/${p.id}`} className={styles.plainLink}>{p.title}</a>
                    </h3>
                    <p className={styles.muted}>
                      {t(directionKey(p.direction))}, {t(stageKey(p.stage))}
                      {p.latestScore !== undefined ? `, ${t('as.score', { n: p.latestScore })}` : ''}
                    </p>
                    {s && (
                      <p className={styles.suggest}>
                        <b>{t('as.suggest', { name: s.user.fullName })}</b>
                        <span>
                          {match
                            ? t('as.why', { dirs: s.expertise.map((d) => t(directionKey(d))).join(', '), n: s.load, max: MENTOR_LIMIT })
                            : t('as.whyNoMatch')}
                        </span>
                      </p>
                    )}
                  </div>
                  <MentorPicker project={p} mentors={mentors} initial={s?.user.id} action="assign" onDone={assigned} />
                </li>
              )
            })}
          </ul>
        )}
        {later > 0 && <p className={styles.muted}>{t('as.before', { n: later, score: IDEA_MIN_SCORE })}</p>}
      </section>

      <section className={styles.assignSection} aria-labelledby="as-mentors">
        <h2 id="as-mentors" className={styles.sectionTitle}>{t('as.mentors')}</h2>
        <ul className={styles.registry}>
          {mentors.map((m) => (
            <li key={m.user.id} className={styles.mentorRow}>
              <div className={styles.entryMain}>
                <span className={styles.mentorName}>{m.user.fullName}</span>
                <span className={styles.muted}>{m.expertise.map((d) => t(directionKey(d))).join(', ')}</span>
              </div>
              <div className={styles.loadCell}>
                <span className={styles.loadTrack} aria-hidden="true">
                  <i style={{ width: `${(Math.min(m.load, MENTOR_LIMIT) / MENTOR_LIMIT) * 100}%` }} />
                </span>
                <span className="tabular">
                  {m.load >= MENTOR_LIMIT ? t('as.full') : t('as.load', { n: m.load, max: MENTOR_LIMIT })}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
