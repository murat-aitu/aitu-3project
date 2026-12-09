import { useState } from 'react'
import { useAuth } from '../../auth'
import { waitingSince } from '../../domain/expertReview'
import { directionKey, stageKey } from '../../domain/labels'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { ChevronRightIcon } from '../../layout/icons'
import { listEvaluations, mentorQueue, type QueueItem } from '../../api'
import { cacheSet } from '../../hooks/cache'
import { evaluationsCacheKey, sortEvaluations } from '../../hooks/useEvaluations'
import { useMedia } from '../../hooks/useMedia'
import { useTransitionReady } from '../../router/viewTransition'
import { AvatarStack, Badge, Button, PillTabs, Skeleton, type PillTab } from '../../ui'
import styles from './Mentor.module.css'

type Tab = 'DECIDE' | 'ALL'

const TAB_KEY = 'mentor.queue.tab'

/** Строка реестра очереди: суть слева, балл ИИ крупной тонкой цифрой справа. */
function Row({ item }: { item: QueueItem }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const { project: p, review } = item
  const wide = useMedia('(min-width: 900px)')
  return (
    <li className={styles.row}>
      <a className={styles.rowLink} href={`#/mentor/review/${p.id}`}>
        <span className={styles.rowMain}>
          <span className={styles.rowTitle} style={wide ? { viewTransitionName: `title-${p.id}` } : undefined}>{p.title}</span>
          <span className={styles.rowMeta}>
            {t(directionKey(p.direction))}, {t(stageKey(p.stage))}, {t('projects.version', { n: p.version })},{' '}
            {t('projects.updated', { date: date(p.updatedAt) })}
          </span>
          {p.advanceRequestedAt && (
            <span className={styles.rowReason}>{t('mentor.queue.reason', { stage: t(stageKey(p.stage)) })}</span>
          )}
          {p.reReviewRequestedAt && (
            <span className={styles.rowReason}>{t('mentor.queue.reasonReview', { n: p.version })}</span>
          )}
        </span>
        <AvatarStack names={p.team.map((m) => m.fullName)} />
        <span className={styles.rowScore}>
          <b className="tabular">{p.latestScore ?? '—'}</b>
          <small>{p.latestScore !== undefined ? t('projects.aiScoreSmall') : t('projects.noScoreShort')}</small>
        </span>
        <span className={styles.rowEnd}>
          {review && <Badge tone="success">{t('mentor.queue.reviewedBadge', { n: review.finalScore })}</Badge>}
          <span className={styles.chev} aria-hidden="true"><ChevronRightIcon /></span>
        </span>
      </a>
    </li>
  )
}

/** Пока ментор смотрит очередь, подгружаем проекты и оценки: экран оценки откроется сразу с данными. */
function prefetch(list: QueueItem[]): QueueItem[] {
  for (const { project: p } of list) {
    cacheSet(`project:${p.id}`, p)
    listEvaluations(p.id).then(
      (ev) => cacheSet(evaluationsCacheKey(p.id), sortEvaluations(ev)),
      () => {},
    )
  }
  return list
}

/** Очередь ментора: сначала проекты, которые ждут его решения (этап или повторная экспертиза, причина в строке), затем все. */
export default function Queue() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { data, loading, error, reload } = useLoad(() => mentorQueue(user?.id ?? '').then(prefetch), 'queue', 'queue')
  // Вкладку помним, пока вкладка браузера открыта: после просмотра проекта очередь не сбрасывается на «Нужно решение»
  const [tab, setTabState] = useState<Tab>(() => (sessionStorage.getItem(TAB_KEY) === 'ALL' ? 'ALL' : 'DECIDE'))
  const setTab = (next: Tab) => {
    sessionStorage.setItem(TAB_KEY, next)
    setTabState(next)
  }
  useTransitionReady(!loading)

  const items = data ?? []
  // Решения ментора ждут этапы трека и просьбы о повторной экспертизе
  const decide = items.filter((i) => waitingSince(i.project))
  const tabs: PillTab<Tab>[] = [
    { value: 'DECIDE', label: t('mentor.queue.tabDecide'), count: decide.length },
    { value: 'ALL', label: t('mentor.queue.tabAll'), count: items.length },
  ]
  const shown = tab === 'DECIDE' ? decide : items

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t('mentor.queue.title')}</h1>
        {!loading && !error && (
          <p className={styles.metric}>
            <b className="tabular">{decide.length}</b>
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
            {tab === 'DECIDE' ? t('mentor.queue.emptyDecide') : t('mentor.queue.empty')}
          </p>
          {tab === 'DECIDE' && items.length > 0 && (
            <Button variant="secondary" onClick={() => setTab('ALL')}>
              {t('mentor.queue.tabAll')}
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
