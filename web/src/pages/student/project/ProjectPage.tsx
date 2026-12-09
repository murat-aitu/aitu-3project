import { flushSync } from 'react-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Project } from '../../../domain/types'
import { useAuth } from '../../../auth'
import { directionKey, STAGES, stageKey } from '../../../domain/labels'
import { useEvaluations } from '../../../hooks/useEvaluations'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useLoad } from '../../../hooks/useLoad'
import { useMedia } from '../../../hooks/useMedia'
import { useI18n } from '../../../i18n'
import { addComment, getProject, listComments, listDemoUsers, listExpertReviews } from '../../../api'
import { savedScroll, takePendingSection } from '../../../router/hash'
import { useTransitionReady } from '../../../router/viewTransition'
import { ButtonLink, Card, PillTabs, Skeleton, Stepper, SurfaceProvider, ToTopButton, type PillTab } from '../../../ui'
import { ActionsPanel, ActionsTop } from './Actions'
import { CriteriaList } from './CriteriaList'
import { CommentsCard, ExpertReviewCard, ReReviewAction } from './Discussion'
import { Hero } from './Hero'
import { ProjectInfo } from './ProjectInfo'
import { ScoreHistory } from './ScoreHistory'
import { ScoreSummary } from './ScoreSummary'
import { Track } from './Track'
import styles from './project.module.css'

type Tab = 'overview' | 'track' | 'expertise' | 'comments' | 'description'
const TABS: Tab[] = ['overview', 'track', 'expertise', 'comments', 'description']

/** Линия под липкой полосой вкладок: раздел, верх которого её прошёл, считается текущим. */
const SPY_LINE = { desktop: 96, mobile: 140 }

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Экран проекта студента: все разделы одной страницей, пять вкладок это липкая навигация по якорям.
 * Десктоп: справа липкая панель действий; телефон: действия под баллом.
 */
export default function ProjectPage({ projectId }: { projectId: string }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const date = useFormatDate()
  const desktop = useMedia('(min-width: 1000px)')
  const [tab, setTab] = useState<Tab>('overview')
  // Первым кадром рисуем только «Обзор»: вся длинная страница разом подвешивает телефон при открытии.
  // Остальные разделы достраиваем по одному после перехода; при возврате из питча (прокрутка не с начала) строим всё сразу.
  // Раздел, к которому просили прокрутить (ссылка из уведомления): забираем один раз при открытии
  const [target] = useState(() => takePendingSection(projectId) as Tab | undefined)
  const [built, setBuilt] = useState(() =>
    target && target !== 'overview' || savedScroll(`/student/projects/${projectId}`) > 0 ? TABS.length : 1,
  )
  useEffect(() => {
    if (built >= TABS.length) return
    const id = window.setTimeout(() => setBuilt(built + 1), built === 1 ? 800 : 120)
    return () => clearTimeout(id)
  }, [built])
  const has = (name: Tab) => TABS.indexOf(name) < built
  const sections = useRef<Partial<Record<Tab, HTMLElement | null>>>({})
  const strip = useRef<HTMLDivElement>(null)
  // До этого момента подсветку ведёт нажатая вкладка, а не прокрутка (плавный переход не должен её перебивать)
  const lockUntil = useRef(0)
  const [patch, setPatch] = useState<Project | null>(null)
  const project = useLoad(() => getProject(projectId), projectId, `project:${projectId}`)
  const ev = useEvaluations(projectId)
  const comments = useLoad(() => listComments(projectId), projectId)
  // Все заключения ментора, от старых к новым: действует последнее, прошлые показываем историей
  const reviews = useLoad(() => listExpertReviews(projectId), projectId)
  const users = useLoad(() => listDemoUsers(), 'users')
  // Переход из списка ждёт проект и оценки, чтобы балл и название успели перетечь
  useTransitionReady(!project.loading && !ev.loading)

  const ready = !project.loading
  useEffect(() => {
    if (!ready) return
    let frame = 0
    const update = () => {
      frame = 0
      if (Date.now() < lockUntil.current) return
      const line = desktop ? SPY_LINE.desktop : SPY_LINE.mobile
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      let current: Tab = TABS[0]
      for (const name of TABS) {
        const el = sections.current[name]
        if (el && el.getBoundingClientRect().top <= line) current = name
      }
      setTab(atBottom ? TABS[TABS.length - 1] : current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    // Измерения разделов заставляют браузер пересчитать раскладку: не на первом кадре, а на следующем
    frame = requestAnimationFrame(update)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ready, desktop])

  // На телефоне пять вкладок шире экрана: активная должна оставаться в видимой части полосы
  useEffect(() => {
    const list = strip.current?.querySelector<HTMLElement>('[role=tablist]')
    const active = list?.querySelector<HTMLElement>('[aria-selected=true]')
    if (!list || !active) return
    const left = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2
    list.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [tab])

  const goTo = useCallback((name: Tab) => {
    const smooth = !prefersReducedMotion()
    // Раздел ниже может быть ещё не построен: строим сразу, до прокрутки
    flushSync(() => setBuilt(TABS.length))
    setTab(name)
    lockUntil.current = Date.now() + (smooth ? 900 : 100)
    if (name === 'overview') {
      window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
    } else {
      sections.current[name]?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    }
  }, [])
  const anchor = (name: Tab) => (el: HTMLElement | null) => {
    sections.current[name] = el
  }

  // Открыли из уведомления: после перехода между экранами прокручиваем к нужному разделу.
  // Ждём окончания перехода и данных, иначе роутер поставит прокрутку в начало поверх нашей
  const loaded = !project.loading
  useEffect(() => {
    if (!target || target === 'overview' || !loaded) return
    const id = window.setTimeout(() => goTo(target), 450)
    return () => clearTimeout(id)
  }, [target, loaded, goTo])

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
  const reviewList = reviews.data ?? []
  const review = reviewList.at(-1) ?? null
  const tabs: PillTab<Tab>[] = TABS.map((value) => ({ value, label: t(`project.tab.${value}`) }))

  const reply = async (text: string) => {
    await addComment(projectId, user.id, text)
    comments.reload()
  }

  return (
    <div className={desktop ? styles.page : `${styles.page} ${styles.pageMobile}`}>
      <a href="#/student/projects" className={styles.back}>{t('project.back')}</a>

      <header className={styles.header}>
        <h1 className={styles.title} style={desktop ? { viewTransitionName: `title-${p.id}` } : undefined}>{p.title}</h1>
        <p className={styles.meta}>
          {t(directionKey(p.direction))}, {t('projects.version', { n: p.version })},{' '}
          {t('projects.updated', { date: date(p.updatedAt) })}
        </p>
      </header>

      {!desktop && <ScoreSummary ev={ev} project={p} />}
      {!desktop && <ActionsTop project={p} ev={ev} />}

      {/* На телефоне шкала этапов стоит в разделе «Трек», чтобы вкладки были на первом экране */}
      {desktop && (
        <Stepper
          label={t('stepper.label')}
          current={STAGES.indexOf(p.stage)}
          steps={STAGES.map((s) => ({ key: s, label: t(stageKey(s)) }))}
        />
      )}

      <div className={styles.tabs} ref={strip}>
        <PillTabs tabs={tabs} value={tab} onChange={goTo} aria-label={t('project.tabs')} />
      </div>

      <div className={styles.layout}>
        <SurfaceProvider value="section">
        <div className={styles.mainCol}>
          <section id="overview" ref={anchor('overview')} className={styles.anchor}>
            {review && (
              <ExpertReviewCard
                review={review}
                mentor={allUsers.find((u) => u.id === review.mentorId)}
                history={reviewList.slice(0, -1)}
                users={allUsers}
              >
                <ReReviewAction
                  project={p}
                  review={review}
                  aiCurrent={ev.latestDone?.projectVersion === p.version}
                  onDone={setPatch}
                />
              </ExpertReviewCard>
            )}
            <Hero project={p} ev={ev} />
          </section>
          {has('track') && (
          <section id="track" ref={anchor('track')} className={styles.anchor}>
            {!desktop && (
              <Stepper
                label={t('stepper.label')}
                current={STAGES.indexOf(p.stage)}
                steps={STAGES.map((s) => ({ key: s, label: t(stageKey(s)) }))}
              />
            )}
            <Track project={p} onChange={setPatch} />
          </section>
          )}
          {has('expertise') && (
          <section id="expertise" ref={anchor('expertise')} className={styles.anchor}>
            {ev.latestDone ? (
              <CriteriaList evaluation={ev.latestDone} previous={previous} />
            ) : (
              <Card padding="lg"><p className={styles.muted}>{t('ai.emptyText')}</p></Card>
            )}
            <ScoreHistory items={ev.items} />
          </section>
          )}
          {has('comments') && (
          <section id="comments" ref={anchor('comments')} className={styles.anchor}>
            <CommentsCard comments={comments.data ?? []} users={allUsers} onReply={reply} draftKey={projectId} />
          </section>
          )}
          {has('description') && (
          <section id="description" ref={anchor('description')} className={styles.anchor}>
            <ProjectInfo project={p} />
          </section>
          )}
        </div>
        </SurfaceProvider>

        {desktop && (
          <aside className={styles.side}>
            <ActionsPanel project={p} ev={ev} review={review} />
          </aside>
        )}
      </div>

      <ToTopButton />
    </div>
  )
}
