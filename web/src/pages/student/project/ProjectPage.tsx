import { useState } from 'react'
import type { Project } from '../../../domain/types'
import { useAuth } from '../../../auth'
import { directionKey, STAGES, stageKey } from '../../../domain/labels'
import { useEvaluations } from '../../../hooks/useEvaluations'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useLoad } from '../../../hooks/useLoad'
import { useMedia } from '../../../hooks/useMedia'
import { useI18n } from '../../../i18n'
import { addComment, getExpertReview, getProject, listComments, listDemoUsers } from '../../../api'
import { getViewState, setViewState } from '../../../router/hash'
import { useTransitionReady } from '../../../router/viewTransition'
import { ButtonLink, Card, PillTabs, Skeleton, Stepper, SurfaceProvider, type PillTab } from '../../../ui'
import { ActionsPanel, ActionsTop } from './Actions'
import { CriteriaList } from './CriteriaList'
import { CommentsCard, ExpertReviewCard } from './Discussion'
import { Hero } from './Hero'
import { ProjectInfo } from './ProjectInfo'
import { ScoreHistory } from './ScoreHistory'
import { ScoreSummary } from './ScoreSummary'
import { Track } from './Track'
import styles from './project.module.css'

type Tab = 'overview' | 'track' | 'expertise' | 'comments' | 'description'
const TABS: Tab[] = ['overview', 'track', 'expertise', 'comments', 'description']

/** Экран проекта студента: пять вкладок. Десктоп: справа липкая панель действий; телефон: действия под баллом. */
export default function ProjectPage({ projectId }: { projectId: string }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const date = useFormatDate()
  const desktop = useMedia('(min-width: 1000px)')
  const [tab, setTabState] = useState<Tab>(() => {
    // Сохранённая вкладка могла остаться от прежнего набора (например, «История»)
    const saved = getViewState(`tab:${projectId}`) as Tab | undefined
    return saved && TABS.includes(saved) ? saved : 'overview'
  })
  const setTab = (v: Tab) => {
    setTabState(v)
    setViewState(`tab:${projectId}`, v)
  }
  const [patch, setPatch] = useState<Project | null>(null)
  const project = useLoad(() => getProject(projectId), projectId, `project:${projectId}`)
  const ev = useEvaluations(projectId)
  const comments = useLoad(() => listComments(projectId), projectId)
  const review = useLoad(() => getExpertReview(projectId), projectId)
  const users = useLoad(() => listDemoUsers(), 'users')
  // Переход из списка ждёт проект и оценки, чтобы балл и название успели перетечь
  useTransitionReady(!project.loading && !ev.loading)

  if (project.loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <Skeleton width="70%" height={28} />
        <Skeleton height={64} radius={16} />
        <Skeleton height={220} radius={16} />
      </div>
    )
  }
  const base = patch && patch.id === projectId ? patch : project.data
  // Свежий балл ИИ берём из оценок: проект в состоянии мог быть получен раньше
  const p = base ? { ...base, latestScore: ev.latestDone?.totalScore ?? base.latestScore } : base
  if (project.error || !p || p.ownerId !== user?.id) {
    return (
      <div className={styles.page}>
        <p role="alert">{t('project.notFound')}</p>
        <ButtonLink href="#/student/projects" variant="secondary">{t('project.back')}</ButtonLink>
      </div>
    )
  }

  const allUsers = users.data ?? []
  const done = ev.items.filter((e) => e.status === 'DONE')
  const previous = done.length >= 2 ? done[done.length - 2] : null
  const show = (name: Tab) => tab === name

  const tabs: PillTab<Tab>[] = TABS.map((value) => ({ value, label: t(`project.tab.${value}`) }))

  const reply = async (text: string) => {
    await addComment(projectId, user.id, text)
    comments.reload()
  }

  return (
    <div className={desktop ? styles.page : `${styles.page} ${styles.pageMobile}`}>
      <a href="#/student/projects" className={styles.back}>{t('project.back')}</a>

      <header className={styles.header}>
        <h1 className={styles.title} style={{ viewTransitionName: `title-${p.id}` }}>{p.title}</h1>
        <p className={styles.meta}>
          {t(directionKey(p.direction))}, {t('projects.version', { n: p.version })},{' '}
          {t('projects.updated', { date: date(p.updatedAt) })}
        </p>
      </header>

      {!desktop && <ScoreSummary ev={ev} />}
      {!desktop && tab === 'overview' && <ActionsTop project={p} ev={ev} />}

      {/* На телефоне шкала этапов живёт во вкладке «Трек», чтобы вкладки были на первом экране */}
      {(desktop || tab === 'track') && (
        <Stepper
          label={t('stepper.label')}
          current={STAGES.indexOf(p.stage)}
          steps={STAGES.map((s) => ({ key: s, label: t(stageKey(s)) }))}
        />
      )}

      <div className={desktop ? styles.tabsWide : styles.tabs}>
        <PillTabs
          tabs={tabs}
          value={tab}
          onChange={(v) => {
            setTab(v)
            if (!desktop) window.scrollTo({ top: 0 })
          }}
          aria-label={t('project.tabs')}
        />
      </div>

      <div className={styles.layout}>
        <SurfaceProvider value="section">
        <div className={styles.mainCol}>
          {show('overview') && (
            <>
              {review.data && (
                <ExpertReviewCard
                  review={review.data}
                  mentor={allUsers.find((u) => u.id === review.data?.mentorId)}
                />
              )}
              <Hero project={p} ev={ev} />
            </>
          )}
          {show('track') && <Track project={p} onChange={setPatch} />}
          {show('expertise') && (
            <>
              {ev.latestDone ? (
                <CriteriaList evaluation={ev.latestDone} previous={previous} />
              ) : (
                <Card padding="lg"><p className={styles.muted}>{t('ai.emptyText')}</p></Card>
              )}
              <ScoreHistory items={ev.items} />
            </>
          )}
          {show('comments') && <CommentsCard comments={comments.data ?? []} users={allUsers} onReply={reply} draftKey={projectId} />}
          {show('description') && <ProjectInfo project={p} />}
        </div>
        </SurfaceProvider>

        {desktop && (
          <aside className={styles.side}>
            <ActionsPanel project={p} ev={ev} review={review.data ?? null} />
          </aside>
        )}
      </div>

    </div>
  )
}
