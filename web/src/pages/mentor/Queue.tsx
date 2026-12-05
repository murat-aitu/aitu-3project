import { useState } from 'react'
import { directionKey, stageKey } from '../../domain/labels'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { mentorQueue, type QueueItem } from '../../mocks/api'
import { AvatarStack, Badge, Button, ButtonLink, Card, PillTabs, Skeleton, StatCard, type PillTab } from '../../ui'
import styles from './Mentor.module.css'

type Tab = 'WAITING' | 'REVIEWED'

function Row({ item }: { item: QueueItem }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const { project: p, review } = item
  return (
    <li className={styles.row}>
      <a className={styles.rowLink} href={`#/mentor/review/${p.id}`}>
        <span className={styles.rowMain}>
          <span className={styles.rowTitle}>{p.title}</span>
          <span className={styles.rowMeta}>
            {t(directionKey(p.direction))} · {t('projects.version', { n: p.version })} ·{' '}
            {t('projects.updated', { date: date(p.updatedAt) })}
          </span>
        </span>
        <Badge tone="info">{t(stageKey(p.stage))}</Badge>
        <AvatarStack names={p.team.map((m) => m.fullName)} />
        <span className={`${styles.rowScore} tabular`}>
          {p.latestScore !== undefined ? `${t('mentor.queue.aiScore')} ${p.latestScore}` : t('mentor.queue.noAi')}
        </span>
        {review ? (
          <Badge tone="success">{t('mentor.queue.reviewedBadge', { n: review.finalScore })}</Badge>
        ) : (
          <span className={styles.rowOpen}>{t('mentor.queue.open')}</span>
        )}
      </a>
    </li>
  )
}

/** Очередь ментора: сначала проекты без заключения, дольше всех ждущие идут выше. */
export default function Queue() {
  const { t } = useI18n()
  const { data, loading, error, reload } = useLoad(mentorQueue, 'queue')
  const [tab, setTab] = useState<Tab>('WAITING')

  const items = data ?? []
  const waiting = items.filter((i) => !i.review)
  const reviewed = items.filter((i) => i.review)
  const tabs: PillTab<Tab>[] = [
    { value: 'WAITING', label: t('mentor.queue.tabWaiting'), count: waiting.length },
    { value: 'REVIEWED', label: t('mentor.queue.tabReviewed'), count: reviewed.length },
  ]
  const shown = tab === 'WAITING' ? waiting : reviewed

  return (
    <div className={styles.page}>
      <h1>{t('mentor.queue.title')}</h1>

      {!loading && !error && (
        <div className={styles.stats}>
          <StatCard label={t('mentor.queue.waiting')} value={waiting.length} />
        </div>
      )}

      <PillTabs tabs={tabs} value={tab} onChange={setTab} aria-label={t('mentor.queue.filter')} />

      {loading ? (
        <Card aria-busy="true" className={styles.skeletons}>
          {[0, 1, 2].map((i) => <Skeleton key={i} height={44} radius={12} />)}
        </Card>
      ) : error ? (
        <Card padding="lg" className={styles.state}>
          <p role="alert">{t('projects.loadError')}</p>
          <Button variant="secondary" onClick={reload}>{t('projects.retry')}</Button>
        </Card>
      ) : shown.length === 0 ? (
        <Card padding="lg" className={styles.state}>
          <p className={styles.muted}>
            {tab === 'WAITING' ? t('mentor.queue.empty') : t('mentor.queue.emptyReviewed')}
          </p>
          {tab === 'REVIEWED' && waiting.length > 0 && (
            <ButtonLink href="#/mentor/queue" variant="secondary" onClick={() => setTab('WAITING')}>
              {t('mentor.queue.tabWaiting')}
            </ButtonLink>
          )}
        </Card>
      ) : (
        <Card padding="none">
          <ul className={styles.rows}>
            {shown.map((i) => <Row key={i.project.id} item={i} />)}
          </ul>
        </Card>
      )}
    </div>
  )
}
