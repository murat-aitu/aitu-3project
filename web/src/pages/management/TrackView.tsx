import { useState } from 'react'
import { STAGES, stageKey } from '../../domain/labels'
import { levelOf, stageIndex } from '../../domain/track'
import type { Project } from '../../domain/types'
import { useI18n } from '../../i18n'
import { Badge, Card } from '../../ui'
import { Direction, LevelSteps } from '../student/project/Direction'
import project from '../student/project/project.module.css'
import styles from './Management.module.css'

/**
 * Трек проекта для руководства, только чтение. Закрыт по умолчанию: в шапке видно, на каком этапе
 * команда и какой уровень на каждом; по нажатию раскрываются доказательства по пройденным этапам.
 */
export function TrackView({ project: p }: { project: Project }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const current = stageIndex(p.stage)
  const upTo = p.trackCompletedAt ? STAGES : STAGES.slice(0, current + 1)

  return (
    <Card padding="lg" className={project.block}>
      <button
        type="button"
        className={styles.trackToggle}
        aria-expanded={open}
        aria-controls="pv-track"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={styles.trackHead}>
          <span className={project.h2}>{t('mentor.track.title')}</span>
          <Badge tone={p.trackCompletedAt ? 'success' : 'neutral'}>
            {p.trackCompletedAt ? t('pv.track.done') : t('mentor.track.stage', { stage: t(stageKey(p.stage)) })}
          </Badge>
          <span className={styles.chevron} aria-hidden="true" />
        </span>
        <span className={styles.trackSummary}>
          {STAGES.map((stage, i) => {
            const reached = p.trackCompletedAt || i <= current
            return (
              <span key={stage} className={`${styles.trackStage} ${reached ? '' : styles.trackFuture}`}>
                <span>{t(stageKey(stage))}</span>
                <LevelSteps level={reached ? levelOf(p, stage) : 0} size="sm" />
              </span>
            )
          })}
        </span>
        <span className={styles.trackHint}>{open ? t('pv.track.close') : t('pv.track.open')}</span>
      </button>

      {open && (
        <ul id="pv-track" className={styles.trackList}>
          {[...upTo].reverse().map((stage) => (
            <li key={stage}>
              <Direction project={p} stage={stage} readOnly />
              {!Object.keys(p.evidence?.[stage] ?? {}).length && <p className={styles.muted}>{t('mentor.track.none')}</p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
