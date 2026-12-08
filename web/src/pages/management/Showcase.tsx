import { useState } from 'react'
import { finalScoreOf } from '../../domain/analytics'
import { DIRECTIONS, directionKey, programKey, STAGES, stageKey } from '../../domain/labels'
import { SHOWCASE_REASONS, showcaseReason, type ShowcaseReason } from '../../domain/showcase'
import { STRONG_IDEA_SCORE } from '../../domain/thresholds'
import type { TranslationKey } from '../../i18n/ru'
import type { Direction, Stage } from '../../domain/types'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { showcase } from '../../api'
import { Badge, type BadgeTone, Button, DirectionTile, PillTabs, Select, Skeleton, type PillTab } from '../../ui'
import { scoreTone } from '../../ui/scoreTone'
import styles from './Management.module.css'

type StageFilter = 'ALL' | Stage
type ReasonFilter = 'ALL' | ShowcaseReason

const REASON_TONE: Record<ShowcaseReason, BadgeTone> = { DONE: 'success', CONFIRMED: 'info', STRONG: 'neutral' }

/**
 * Витрина для руководства: только проекты, готовые к отбору (прошли трек, MVP подтверждён ментором,
 * сильная идея по ИИ). Фильтры по причине, направлению, этапу и баллу; строка открывает проект.
 */
export default function Showcase() {
  const { t } = useI18n()
  const [direction, setDirection] = useState<'' | Direction>('')
  const [stage, setStage] = useState<StageFilter>('ALL')
  const [minScore, setMinScore] = useState('0')
  const [reason, setReason] = useState<ReasonFilter>('ALL')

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

  // Правило витрины пока применяется на клиенте; на бэкенде это фильтр GET /showcase
  const eligible = (data ?? []).map((p) => ({ p, why: showcaseReason(p) })).filter((x): x is { p: typeof x.p; why: ShowcaseReason } => x.why !== null)
    .sort((x, y) => SHOWCASE_REASONS.indexOf(x.why) - SHOWCASE_REASONS.indexOf(y.why))
  const list = reason === 'ALL' ? eligible : eligible.filter((x) => x.why === reason)
  const tabs: PillTab<ReasonFilter>[] = [
    { value: 'ALL', label: t('projects.all'), count: eligible.length },
    ...SHOWCASE_REASONS.map((r) => ({ value: r as ReasonFilter, label: t(`sc.reason.${r}` as TranslationKey), count: eligible.filter((x) => x.why === r).length })),
  ]

  return (
    <div className={styles.page}>
      <header className={styles.assignHead}>
        <h1 className={styles.title}>{t('showcase.title')}</h1>
        <p className={styles.muted}>{t('sc.lead', { n: STRONG_IDEA_SCORE })}</p>
      </header>

      <PillTabs tabs={tabs} value={reason} onChange={setReason} aria-label={t('sc.reasonLabel')} />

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
        <Select label={t('showcase.stage')} value={stage} onChange={(e) => setStage(e.target.value as StageFilter)}>
          <option value="ALL">{t('sc.stageAll')}</option>
          {STAGES.map((st) => <option key={st} value={st}>{t(stageKey(st))}</option>)}
        </Select>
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
            {list.map(({ p, why }) => (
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
                  {(
                    <div className={styles.badges}>
                      <Badge tone={REASON_TONE[why]}>{t(`sc.badge.${why}` as TranslationKey)}</Badge>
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
