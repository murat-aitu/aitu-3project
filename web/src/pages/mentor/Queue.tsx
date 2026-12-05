import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { mentorQueue } from '../../mocks/api'
import { Card, Skeleton, StatCard } from '../../ui'
import styles from './Mentor.module.css'

/** Заглушка очереди: пока одно число из API. Список и экран оценки будут на шаге 7. */
export default function Queue() {
  const { t } = useI18n()
  const { data, loading, error } = useLoad(mentorQueue, 'queue')

  return (
    <div className={styles.page}>
      <h1>{t('mentor.queue.title')}</h1>
      <div className={styles.stats}>
        {loading ? (
          <Card aria-busy="true"><Skeleton width={120} height={44} /></Card>
        ) : error ? (
          <Card><p role="alert">{t('projects.loadError')}</p></Card>
        ) : (
          <StatCard label={t('mentor.queue.waiting')} value={data?.length ?? 0} />
        )}
      </div>
      <Card padding="lg">
        <p className={styles.muted}>{t('mentor.queue.soon')}</p>
      </Card>
    </div>
  )
}
