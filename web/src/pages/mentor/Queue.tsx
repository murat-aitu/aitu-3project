import { useState } from 'react'
import { directionKey, stageKey } from '../../domain/labels'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { ChevronRightIcon } from '../../layout/icons'
import { mentorQueue, type QueueItem } from '../../api'
import { useTransitionReady } from '../../router/viewTransition'
import { AvatarStack, Badge, Button, PillTabs, Skeleton, type PillTab } from '../../ui'
import styles from './Mentor.module.css'

type Tab = 'WAITING' | 'REVIEWED'

/** Строка реестра очереди: суть слева, балл ИИ крупной тонкой цифрой справа. */
function Row({ item }: { item: QueueItem }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const { project: p, review } = item
  return (
    <li className={styles.row}>
      <a className={styles.rowLink} href={`#/mentor/review/${p.id}`}>
        <span className={styles.rowMain}>
          <span className={styles.rowTitle} style={{ viewTransitionName: `title-${p.id}` }}>{p.title}</span>
          <span className={styles.rowMeta}>
            {t(directionKey(p.direction))}, {t(stageKey(p.stage))}, {t('projects.version', { n: p.version })},{' '}
            {t('projects.updated', { date: date(p.updatedAt) })}
          </span>
        </span>
        <AvatarStack names={p.team.map((m) => m.fullName)} />
        <span className={styles.rowScore}>
          <b className="tabular">{p.latestScore ?? '—'}</b>
          <small>{p.latestScore !== undefined ? t('projects.aiScoreSmall') : t('projects.noScoreShort')}</small>
        </span>
        <span className={styles.rowEnd}>
          {p.advanceRequestedAt && <Badge tone="warning">{t('mentor.queue.advanceBadge')}</Badge>}
          {review && <Badge tone="success">{t('mentor.queue.reviewedBadge', { n: review.finalScore })}</Badge>}
          <span className={styles.chev} aria-hidden="true"><ChevronRightIcon /></span>
        </span>
      </a>
    </li>
  )
}

/** Очередь ментора: сначала проекты без заключения, дольше всех ждущие идут выше. */
export default function Queue() {
  const { t } = useI18n()
  const { data, loading, error, reload } = useLoad(mentorQueue, 'queue')
  const [tab, setTab] = useState<Tab>('WAITING')
  useTransitionReady(!loading)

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
      <header className={styles.head}>
        <h1 className={styles.title}>{t('mentor.queue.title')}</h1>
        {!loading && !error && (
          <p className={styles.metric}>
            <b className="tabular">{waiting.length}</b>
            <span>{t('mentor.queue.waiting')}</span>
          </p>
        )}
      </header>

      <PillTabs tabs={tabs} value={tab} onChange={setTab} aria-label={t('mentor.queue.filter')} quiet />

      {loading ? (
        <div aria-busy="true" className={styles.skeletons}>
          {[0, 1, 2].map((i) => <Skeleton key={i} height={56} radius={10} />)}
        </div>
      ) : error ? (
        <div className={styles.state}>
          <p role="alert">{t('projects.loadError')}</p>
          <Button variant="secondary" onClick={reload}>{t('projects.retry')}</Button>
        </div>
      ) : shown.length === 0 ? (
        <div className={styles.state}>
          <p className={styles.muted}>
            {tab === 'WAITING' ? t('mentor.queue.empty') : t('mentor.queue.emptyReviewed')}
          </p>
          {tab === 'REVIEWED' && waiting.length > 0 && (
            <Button variant="secondary" onClick={() => setTab('WAITING')}>
              {t('mentor.queue.tabWaiting')}
            </Button>
          )}
        </div>
      ) : (
        <ul className={styles.rows}>
          {shown.map((i) => <Row key={i.project.id} item={i} />)}
        </ul>
      )}
    </div>
  )
}
