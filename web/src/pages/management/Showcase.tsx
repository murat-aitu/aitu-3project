import { useState } from 'react'
import { finalScoreOf } from '../../domain/analytics'
import { DIRECTIONS, directionKey, programKey, STAGES, stageKey } from '../../domain/labels'
import type { Direction, Stage } from '../../domain/types'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { showcase } from '../../api'
import { Badge, Button, DirectionTile, PillTabs, Select, Skeleton, type PillTab } from '../../ui'
import { scoreTone } from '../../ui/scoreTone'
import styles from './Management.module.css'

type StageFilter = 'ALL' | Stage

/** Витрина проектов для руководства: фильтры по направлению, этапу, баллу и отбор в программы. */
export default function Showcase() {
  const { t } = useI18n()
  const [direction, setDirection] = useState<'' | Direction>('')
  const [stage, setStage] = useState<StageFilter>('ALL')
  const [minScore, setMinScore] = useState('0')

  const key = `${direction}|${stage}|${minScore}`
  const { data, loading, error, reload } = useLoad(
    () =>
      showcase({
        direction: direction || undefined,
        stage: stage === 'ALL' ? undefined : stage,
        minScore: Number(minScore) || undefined,
      }),
    key,
  )

  const list = data ?? []
  const tabs: PillTab<StageFilter>[] = [
    { value: 'ALL', label: t('projects.all') },
    ...STAGES.map((s) => ({ value: s as StageFilter, label: t(stageKey(s)) })),
  ]

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('showcase.title')}</h1>

      <div className={styles.filters} role="group" aria-label={t('showcase.filters')}>
        <Select
          label={t('showcase.direction')}
          value={direction}
          onChange={(e) => setDirection(e.target.value as '' | Direction)}
        >
          <option value="">{t('showcase.directionAll')}</option>
          {DIRECTIONS.map((d) => <option key={d} value={d}>{t(directionKey(d))}</option>)}
        </Select>
        <Select label={t('showcase.minScore')} value={minScore} onChange={(e) => setMinScore(e.target.value)}>
          <option value="0">{t('showcase.scoreAny')}</option>
          <option value="50">{t('showcase.score50')}</option>
          <option value="75">{t('showcase.score75')}</option>
        </Select>
        <div className={styles.stageFilter}>
          <span className={styles.filterLabel}>{t('showcase.stage')}</span>
          <PillTabs quiet tabs={tabs} value={stage} onChange={setStage} aria-label={t('showcase.stage')} />
        </div>
      </div>

      {loading ? (
        <div className={styles.skeletons} aria-busy="true">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={96} radius={10} />)}
        </div>
      ) : error ? (
        <div className={styles.state}>
          <p role="alert">{t('mgmt.error')}</p>
          <Button variant="secondary" onClick={reload}>{t('projects.retry')}</Button>
        </div>
      ) : list.length === 0 ? (
        <div className={styles.state}><p className={styles.muted}>{t('showcase.empty')}</p></div>
      ) : (
        <>
          <p className={styles.muted} aria-live="polite">{t('showcase.found', { n: list.length })}</p>
          <ul className={styles.registry}>
            {list.map((p) => (
              <li key={p.id} className={styles.entry}>
                <DirectionTile direction={p.direction} size={40} />
                <div className={styles.entryMain}>
                  <h2 className={styles.entryTitle}>
                    <a href={`#/management/showcase/${p.id}`} className={styles.entryLink}>{p.title}</a>
                  </h2>
                  <p className={styles.muted}>
                    {t(directionKey(p.direction))}, {t(stageKey(p.stage))}{p.school ? `, ${p.school}` : ''}
                  </p>
                  <p className={styles.problem}>{p.problem}</p>
                  {(p.trackCompletedAt || (p.selectedPrograms ?? []).length > 0) && (
                    <div className={styles.badges}>
                      {p.trackCompletedAt && <Badge tone="info">{t('showcase.ready')}</Badge>}
                      {(p.selectedPrograms ?? []).map((pr) => (
                        <Badge key={pr} tone="success">{t(programKey(pr))}</Badge>
                      ))}
                    </div>
                  )}
                </div>
                {(() => {
                  const score = finalScoreOf(p)
                  return (
                    <div
                      className={styles.entryScore}
                      role="img"
                      aria-label={score !== undefined ? `${t('projects.score')}: ${score} / 100` : t('showcase.noScore')}
                    >
                      <b className="tabular">{score ?? '—'}</b>
                      {score !== undefined && (
                        <i className={`${styles.tone} ${styles[scoreTone(score)]}`} style={{ width: `${score}%` }} />
                      )}
                      {score !== undefined && (
                        <small>{p.expertScore != null ? t('pv.mentorScore') : t('pv.aiScore')}</small>
                      )}
                    </div>
                  )
                })()}
              </li>
            ))}
          </ul>
          <p className={styles.muted}>{t('showcase.note')}</p>
        </>
      )}

    </div>
  )
}
