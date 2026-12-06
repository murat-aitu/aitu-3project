import { directionKey, STAGES, stageKey } from '../../domain/labels'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { getAnalytics } from '../../api'
import { BarList, Button, Skeleton, StatCard } from '../../ui'
import styles from './Management.module.css'

/** Аналитическая панель руководства: охват, этапы, школы, направления, распределение баллов. */
export default function Analytics() {
  const { t } = useI18n()
  const { data, loading, error, reload } = useLoad(getAnalytics, 'analytics')

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <h1 className={styles.title}>{t('mgmt.analytics.title')}</h1>
        <div className={styles.kpis}>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={120} radius={16} />)}
        </div>
        <div className={styles.grid}>
          <Skeleton height={260} radius={16} />
          <Skeleton height={260} radius={16} />
        </div>
      </div>
    )
  }
  if (error || !data) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>{t('mgmt.analytics.title')}</h1>
        <div className={styles.state}>
          <p role="alert">{t('mgmt.error')}</p>
          <Button variant="secondary" onClick={reload}>{t('projects.retry')}</Button>
        </div>
      </div>
    )
  }

  const { bands } = data
  const bandTotal = Math.max(1, bands.low + bands.mid + bands.high)
  const segments = [
    { key: 'low', label: t('mgmt.bands.low'), n: bands.low },
    { key: 'mid', label: t('mgmt.bands.mid'), n: bands.mid },
    { key: 'high', label: t('mgmt.bands.high'), n: bands.high },
  ] as const

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('mgmt.analytics.title')}</h1>

      <div className={styles.kpis}>
        <StatCard label={t('mgmt.kpi.projects')} value={data.projects} caption={t('mgmt.kpi.evaluated', { n: data.evaluated })} />
        <StatCard label={t('mgmt.kpi.students')} value={data.students} caption={t('mgmt.kpi.teams')} />
        <StatCard label={t('mgmt.kpi.avg')} value={data.avgScore ?? '—'} max={data.avgScore === null ? undefined : 100} />
        <StatCard label={t('mgmt.kpi.selected')} value={data.selected} />
      </div>

      <div className={styles.grid}>
        <section className={styles.panel}>
          <h2>{t('mgmt.stages.title')}</h2>
          <BarList
            label={t('mgmt.stages.title')}
            items={STAGES.map((s) => ({ key: s, label: t(stageKey(s)), value: data.byStage[s] }))}
          />
        </section>

        <section className={styles.panel}>
          <h2>{t('mgmt.schools.title')}</h2>
          <BarList
            label={t('mgmt.schools.title')}
            items={data.bySchool.map((s) => ({
              key: s.school,
              label: s.school,
              value: s.count,
              note: s.avg === null ? t('mgmt.schools.noAvg') : t('mgmt.schools.avg', { n: s.avg }),
            }))}
          />
        </section>

        <section className={styles.panel}>
          <h2>{t('mgmt.directions.title')}</h2>
          <BarList
            label={t('mgmt.directions.title')}
            items={data.byDirection.map((d) => ({ key: d.direction, label: t(directionKey(d.direction)), value: d.count }))}
          />
        </section>

        <section className={styles.panel}>
          <h2>{t('mgmt.bands.title')}</h2>
          <div className={styles.segments} role="img" aria-label={segments.map((s) => `${s.label}: ${s.n}`).join(', ')}>
            {segments.map((s) =>
              s.n > 0 ? (
                <span key={s.key} className={`${styles.segment} ${styles[s.key]}`} style={{ flexGrow: s.n / bandTotal }} />
              ) : null,
            )}
          </div>
          <ul className={styles.legend}>
            {segments.map((s) => (
              <li key={s.key}>
                <span className={`${styles.swatch} ${styles[s.key]}`} aria-hidden="true" />
                <span>{s.label}</span>
                <strong className="tabular">{t('mgmt.bands.projects', { n: s.n })}</strong>
              </li>
            ))}
          </ul>
          <p className={styles.muted}>{t('mgmt.bands.note')}</p>
        </section>
      </div>
    </div>
  )
}
