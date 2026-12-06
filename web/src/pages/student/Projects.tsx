import { useState } from 'react'
import { useAuth } from '../../auth'
import { STAGES, stageKey } from '../../domain/labels'
import type { Project, Stage } from '../../domain/types'
import { cacheSet } from '../../hooks/cache'
import { evaluationsCacheKey, sortEvaluations } from '../../hooks/useEvaluations'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import type { TranslationKey } from '../../i18n/ru'
import { listEvaluations, listMyProjects } from '../../api'
import { useTransitionReady } from '../../router/viewTransition'
import { Button, ButtonLink, Card, PillTabs, Skeleton, type PillTab } from '../../ui'
import { ProjectCard } from './ProjectCard'
import styles from './Projects.module.css'

type Filter = 'ALL' | Stage

function greetKey(hour: number): TranslationKey {
  if (hour >= 5 && hour < 12) return 'projects.greetMorning'
  if (hour >= 12 && hour < 18) return 'projects.greetDay'
  if (hour >= 18 && hour < 23) return 'projects.greetEvening'
  return 'projects.greetNight'
}

/** Проекту нужен шаг студента: балла ещё нет или он в красной зоне (до 50). */
const needsAttention = (p: Project) => p.latestScore === undefined || p.latestScore < 50

function EmptyArt() {
  return (
    <svg className={styles.art} viewBox="0 0 220 140" aria-hidden="true">
      <rect className={styles.artStep1} x="24" y="96" width="44" height="28" rx="6" />
      <rect className={styles.artStep2} x="76" y="78" width="44" height="46" rx="6" />
      <rect className={styles.artStep3} x="128" y="58" width="44" height="66" rx="6" />
      <circle className={styles.artSun} cx="170" cy="30" r="14" />
      <path className={styles.artLine} d="M46 84c24-4 42-14 60-30s34-20 52-22" />
      <path className={styles.artLine} d="M152 32l6 0M158 32l-4-4M158 32l-4 4" />
      <path className={styles.artGround} d="M12 124h196" />
    </svg>
  )
}

/** Пока студент смотрит список, подгружаем проекты и их оценки: экран проекта откроется сразу с данными. */
function prefetchProjects(list: Project[]): Project[] {
  for (const p of list) {
    cacheSet(`project:${p.id}`, p)
    listEvaluations(p.id).then(
      (ev) => cacheSet(evaluationsCacheKey(p.id), sortEvaluations(ev)),
      () => {},
    )
  }
  return list
}

export default function Projects() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [filter, setFilter] = useState<Filter>('ALL')
  const [hour] = useState(() => new Date().getHours())
  const { data, loading, error, reload } = useLoad(
    () => listMyProjects(user?.id ?? '').then(prefetchProjects),
    user?.id ?? '',
    `projects:${user?.id ?? ''}`,
  )

  // Возврат с экрана проекта ждёт список, чтобы балл и название перетекли обратно
  useTransitionReady(!loading)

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

  const scored = projects.filter((p) => p.latestScore !== undefined)
  const avg = scored.length
    ? Math.round(scored.reduce((sum, p) => sum + (p.latestScore ?? 0), 0) / scored.length)
    : null
  const attention = projects.filter(needsAttention).length
  const firstName = user?.fullName.split(' ')[0] ?? ''

  const context = loading || error
    ? ''
    : projects.length === 0
      ? t('projects.ctxEmpty')
      : attention > 0
        ? t('projects.ctx', { n: projects.length, m: attention })
        : t('projects.ctxAllGood', { n: projects.length })

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div className={styles.greeting}>
          <h1>{t(greetKey(hour), { name: firstName })}</h1>
          <p className={styles.context} aria-live="polite">{context}</p>
        </div>
        <ButtonLink href="#/student/projects/new" size="lg">{t('projects.create')}</ButtonLink>
      </header>

      {loading && (
        <div className={styles.list} aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className={styles.skeletonCard}>
              <Skeleton width={56} height={56} radius={16} />
              <div className={styles.skeletonLines}>
                <Skeleton height={22} width="70%" />
                <Skeleton height={14} width="40%" />
                <Skeleton height={6} />
                <Skeleton height={44} radius={8} />
              </div>
              <Skeleton width={76} height={76} radius={999} />
            </div>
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
        <div className={styles.empty}>
          <EmptyArt />
          <h2>{t('projects.emptyTitle')}</h2>
          <p>{t('projects.emptyText')}</p>
          <ButtonLink href="#/student/projects/new" size="lg">{t('projects.create')}</ButtonLink>
        </div>
      )}

      {!loading && !error && projects.length > 0 && (
        <>
          <dl className={styles.metrics}>
            <div className={styles.metric}>
              <dd className="tabular">{projects.length}</dd>
              <dt>{t('projects.metricCount')}</dt>
            </div>
            <div className={styles.metric}>
              <dd className="tabular">{avg ?? '—'}</dd>
              <dt>{t('projects.metricAvg')}</dt>
            </div>
            <div className={styles.metric}>
              <dd className="tabular">{attention}</dd>
              <dt>{t('projects.metricAttention')}</dt>
            </div>
          </dl>

          <PillTabs tabs={tabs} value={filter} onChange={setFilter} aria-label={t('projects.filter')} quiet />

          {shown.length === 0 ? (
            <p className={styles.muted}>{t('projects.emptyFiltered')}</p>
          ) : (
            <div className={styles.list} key={filter}>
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
