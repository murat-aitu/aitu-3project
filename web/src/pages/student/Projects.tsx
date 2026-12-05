import { useState } from 'react'
import { useAuth } from '../../auth'
import { STAGES, stageKey } from '../../domain/labels'
import type { Stage } from '../../domain/types'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { listMyProjects } from '../../mocks/api'
import { Button, ButtonLink, Card, PillTabs, Skeleton, type PillTab } from '../../ui'
import { ProjectCard } from './ProjectCard'
import styles from './Projects.module.css'

type Filter = 'ALL' | Stage

export default function Projects() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [filter, setFilter] = useState<Filter>('ALL')
  const { data, loading, error, reload } = useLoad(
    () => listMyProjects(user?.id ?? ''),
    user?.id ?? '',
  )

  const projects = data ?? []
  const tabs: PillTab<Filter>[] = [
    { value: 'ALL', label: t('projects.all'), count: projects.length },
    ...STAGES.map((s) => ({
      value: s as Filter,
      label: t(stageKey(s)),
      count: projects.filter((p) => p.stage === s).length,
    })),
  ]
  const shown = filter === 'ALL' ? projects : projects.filter((p) => p.stage === filter)

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1>{t('student.projects.title')}</h1>
        <ButtonLink href="#/student/projects/new">{t('projects.create')}</ButtonLink>
      </div>

      {loading && (
        <div className={styles.list} aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Card key={i} className={styles.card}>
              <div className={styles.skeletons}>
                <Skeleton width={80} height={22} radius={999} />
                <Skeleton height={22} />
                <Skeleton width="60%" height={16} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {error && (
        <Card padding="lg" className={styles.state}>
          <p role="alert">{t('projects.loadError')}</p>
          <Button variant="secondary" onClick={reload}>{t('projects.retry')}</Button>
        </Card>
      )}

      {!loading && !error && projects.length === 0 && (
        <Card padding="lg" className={styles.state}>
          <h2>{t('projects.emptyTitle')}</h2>
          <p className={styles.muted}>{t('projects.emptyText')}</p>
          <ButtonLink href="#/student/projects/new" size="lg">{t('projects.create')}</ButtonLink>
        </Card>
      )}

      {!loading && !error && projects.length > 0 && (
        <>
          <PillTabs tabs={tabs} value={filter} onChange={setFilter} aria-label={t('projects.filter')} />
          {shown.length === 0 ? (
            <p className={styles.muted}>{t('projects.emptyFiltered')}</p>
          ) : (
            <div className={styles.list}>
              {shown.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
