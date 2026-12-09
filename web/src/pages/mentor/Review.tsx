import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth'
import { directionKey, stageKey } from '../../domain/labels'
import { CONCLUSION_MIN_CHARS, reviewState } from '../../domain/expertReview'
import { READINESS_TOTAL, readinessOf } from '../../domain/track'
import type { ExpertReview, Project } from '../../domain/types'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useAnchorTabs } from '../../hooks/useAnchorTabs'
import { useEvaluations } from '../../hooks/useEvaluations'
import { useLoad } from '../../hooks/useLoad'
import { useMedia } from '../../hooks/useMedia'
import { useI18n } from '../../i18n'
import type { TranslationKey } from '../../i18n/ru'
import {
  addComment,
  getProject,
  listComments,
  listDemoUsers,
  listExpertReviews,
  submitExpertReview,
} from '../../api'
import { useTransitionReady } from '../../router/viewTransition'
import { Badge, Button, ButtonLink, Card, PillTabs, ScoreRing, SegmentRing, Skeleton, SurfaceProvider, TextArea, TextInput, type PillTab } from '../../ui'
import { CriteriaList } from '../student/project/CriteriaList'
import { RecList } from '../student/project/Hero'
import { CommentsCard, ExpertReviewCard } from '../student/project/Discussion'
import { ProjectInfo } from '../student/project/ProjectInfo'
import project from '../student/project/project.module.css'
import styles from './Mentor.module.css'
import { TrackReview } from './TrackReview'

const isScore = (v: string) => /^\d{1,3}$/.test(v.trim()) && Number(v) <= 100

type Tab = 'overview' | 'track' | 'criteria' | 'conclusion' | 'comments' | 'description'
// От 1100px заключение и комментарии стоят в боковой колонке справа и своих вкладок не имеют
const TABS_WIDE: Tab[] = ['overview', 'track', 'criteria', 'description']
const TABS_NARROW: Tab[] = ['overview', 'track', 'criteria', 'conclusion', 'comments', 'description']
const TAB_LABEL: Record<Tab, TranslationKey> = {
  overview: 'project.tab.overview',
  track: 'project.tab.track',
  criteria: 'project.tab.expertise',
  conclusion: 'mentor.jump.conclusion',
  comments: 'project.tab.comments',
  description: 'project.tab.description',
}

/** Экран оценки: проект, ИИ-оценка (только чтение), заключение ментора и комментарии. Разделы как у студента: липкие вкладки-якоря. */
export default function Review({ projectId }: { projectId: string }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const date = useFormatDate()
  const sideWide = useMedia('(min-width: 1100px)')
  const desktop = useMedia('(min-width: 900px)')
  const proj = useLoad(() => getProject(projectId), projectId, `project:${projectId}`)
  // Решения по треку возвращают свежий проект: подменяем им загруженный, не перезагружая экран
  const [patch, setPatch] = useState<Project | null>(null)
  const ev = useEvaluations(projectId)
  // Все заключения по проекту: действует последнее, прошлые видны историей
  const reviews = useLoad(() => listExpertReviews(projectId), projectId)
  const comments = useLoad(() => listComments(projectId), projectId)
  const users = useLoad(() => listDemoUsers(), 'users')
  const tabsList = sideWide ? TABS_WIDE : TABS_NARROW
  const nav = useAnchorTabs(tabsList, !proj.loading, desktop ? 96 : 140)
  // Переход из очереди ждёт проект и оценки, чтобы название успело перетечь
  useTransitionReady(!proj.loading && !ev.loading)

  if (proj.loading) {
    return (
      <div className={project.page} aria-busy="true">
        <Skeleton width="60%" height={28} />
        <Skeleton height={220} radius={16} />
      </div>
    )
  }
  const p = patch && patch.id === projectId ? patch : proj.data
  if (proj.error || !p) {
    return (
      <div className={project.page}>
        <p role="alert">{t('mentor.review.notFound')}</p>
        <ButtonLink href="#/mentor/queue" variant="secondary">{t('mentor.review.back')}</ButtonLink>
      </div>
    )
  }

  const latest = ev.latestDone
  const allUsers = users.data ?? []
  const ready = readinessOf(p)
  const tabs: PillTab<Tab>[] = tabsList.map((value) => ({ value, label: t(TAB_LABEL[value]) }))

  const reviewList = reviews.data ?? []
  const current = reviewList.at(-1)
  const state = reviewState(p, current)
  // Новое заключение снимает просьбу о повторной экспертизе: убираем её сразу, без перезагрузки проекта
  const onReviewed = () => {
    setPatch({ ...p, reReviewRequestedAt: undefined })
    reviews.reload()
  }
  const currentCard = current && (
    <ExpertReviewCard
      review={current}
      mentor={allUsers.find((u) => u.id === current.mentorId)}
      history={reviewList.slice(0, -1)}
      users={allUsers}
    />
  )

  const conclusion = reviews.loading ? (
    <Skeleton height={200} radius={16} />
  ) : state === 'NONE' || state === 'REQUESTED' ? (
    <>
      <ReviewForm
        projectId={projectId}
        mentorId={user?.id ?? ''}
        aiScore={latest?.totalScore}
        previous={current}
        onDone={onReviewed}
      />
      {/* Повторная экспертиза: прошлое заключение под формой, чтобы видеть, что просили доработать */}
      {currentCard}
    </>
  ) : (
    <>
      {state === 'OUTDATED' ? (
        <p className={project.notice}>{t('mentor.re.outdated')}</p>
      ) : (
        <p className={styles.success} role="status">{t('mentor.review.done')}</p>
      )}
      {currentCard}
    </>
  )

  const discussion = (
    <>
      <CommentsCard comments={comments.data ?? []} users={allUsers} draftKey={projectId} />
      <CommentForm projectId={projectId} authorId={user?.id ?? ''} onDone={comments.reload} />
    </>
  )

  return (
    <div className={project.page}>
      <a href="#/mentor/queue" className={project.back}>{t('mentor.review.back')}</a>
      <header className={project.header}>
        <h1 className={project.title} style={desktop ? { viewTransitionName: `title-${p.id}` } : undefined}>{p.title}</h1>
        <p className={project.meta}>
          {t(directionKey(p.direction))}, {t(stageKey(p.stage))}, {t('projects.version', { n: p.version })},{' '}
          {t('projects.updated', { date: date(p.updatedAt) })}
        </p>
      </header>

      <div className={styles.tabs} ref={nav.strip}>
        <PillTabs tabs={tabs} value={nav.tab} onChange={nav.goTo} aria-label={t('mentor.jump.label')} />
      </div>

      <div className={styles.review}>
        <SurfaceProvider value="section">
        <div className={styles.main}>
          <section ref={nav.anchor('overview')} className={project.anchor}>
            {/* Ждёт решения: коротко и сразу к нему, ИИ-оценка остаётся первой, как у студента */}
            {p.advanceRequestedAt && (
              <div className={styles.decideBar} role="status">
                <span>{t('mentor.decide.banner', { stage: t(stageKey(p.stage)) })}</span>
                <button type="button" className={styles.decideGo} onClick={() => nav.goTo('track')}>
                  {t('mentor.decide.go')}
                </button>
              </div>
            )}
            {state === 'REQUESTED' && current && (
              <div className={styles.decideBar} role="status">
                <span>{t('mentor.re.banner', { old: current.projectVersion, n: p.version })}</span>
                {/* На широком экране заключение и так видно справа */}
                {!sideWide && (
                  <button type="button" className={styles.decideGo} onClick={() => nav.goTo('conclusion')}>
                    {t('mentor.re.go')}
                  </button>
                )}
              </div>
            )}
            <Card padding="lg" className={project.hero}>
              <div className={project.heroHead}>
                <h2 className={project.h2}>{t('ai.title')}</h2>
                <Badge tone="neutral">{t('ai.auto')}</Badge>
              </div>
              {ev.loading ? (
                <Skeleton height={120} radius={16} />
              ) : latest ? (
                <div className={project.result}>
                  <div className={project.rings}>
                    <div className={project.ringItem}>
                      <ScoreRing score={latest.totalScore ?? 0} size={144} label={t('stat.aiScore')} />
                      <p className={project.ringLabel}>{t('ai.ringLabel')}</p>
                    </div>
                    <div className={project.ringItem}>
                      <SegmentRing
                        value={ready}
                        total={READINESS_TOTAL}
                        size={144}
                        label={t('ready.aria', { n: ready, total: READINESS_TOTAL })}
                      />
                      <p className={project.ringLabel}>{t('ready.title')}</p>
                    </div>
                  </div>
                  <div className={project.resultInfo}>
                    <p className={project.resultLabel}>{t('stat.aiScore')}</p>
                    <p className={project.caption}>
                      {t('ai.forVersion', { n: latest.projectVersion, date: date(latest.createdAt) })}
                    </p>
                    {latest.modelVersion && (
                      <p className={project.caption}>
                        {t('ai.audit', { model: latest.modelVersion, prompt: latest.promptVersion ?? '—' })}
                      </p>
                    )}
                    {latest.projectVersion !== p.version && (
                      <p className={project.noticeWarn}>{t('ai.stale', { n: p.version })}</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className={project.muted}>{ev.loadError ? t('ai.loadError') : t('mentor.review.noAi')}</p>
              )}
            </Card>
          </section>

          {nav.has('track') && (
            <section ref={nav.anchor('track')} className={project.anchor}>
              <TrackReview project={p} onChange={setPatch} />
            </section>
          )}

          {nav.has('criteria') && (
            <section ref={nav.anchor('criteria')} className={project.anchor}>
              {latest && (
                <Card padding="lg" className={project.block}>
                  <h2 className={project.h2}>{t('ai.recommendations')}</h2>
                  <RecList evaluation={latest} />
                </Card>
              )}
              {latest && <CriteriaList evaluation={latest} />}
            </section>
          )}

          {!sideWide && nav.has('conclusion') && (
            <section ref={nav.anchor('conclusion')} className={project.anchor}>
              {conclusion}
            </section>
          )}

          {!sideWide && nav.has('comments') && (
            <section ref={nav.anchor('comments')} className={project.anchor}>
              {discussion}
            </section>
          )}

          {nav.has('description') && (
            <section ref={nav.anchor('description')} className={project.anchor}>
              <ProjectInfo project={p} readOnly />
            </section>
          )}
        </div>
        </SurfaceProvider>

        {sideWide && (
          <SurfaceProvider value="section">
            <div className={styles.side}>
              {conclusion}
              {discussion}
            </div>
          </SurfaceProvider>
        )}
      </div>
    </div>
  )
}

function ReviewForm({
  projectId,
  mentorId,
  aiScore,
  previous,
  onDone,
}: {
  projectId: string
  mentorId: string
  aiScore?: number
  /** Прошлое заключение, если это повторная экспертиза. */
  previous?: ExpertReview
  onDone: () => void
}) {
  const { t } = useI18n()
  const [text, setText] = useState('')
  // Повторная экспертиза начинается с прошлой оценки ментора, первая с балла ИИ
  const start = previous?.finalScore ?? aiScore
  const [score, setScore] = useState(start !== undefined ? String(start) : '')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const textOk = text.trim().length >= CONCLUSION_MIN_CHARS
  const scoreOk = isScore(score)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (!textOk || !scoreOk) return
    setBusy(true)
    setFailed(false)
    try {
      await submitExpertReview(projectId, mentorId, text.trim(), Number(score))
      onDone()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <Card padding="lg" surface="card">
      <form className={styles.form} onSubmit={submit} noValidate>
        <h2>{previous ? t('mentor.re.formTitle') : t('mentor.review.formTitle')}</h2>
        <TextArea
          label={t('mentor.review.conclusion')}
          hint={t('mentor.review.conclusionHint')}
          error={tried && !textOk ? t('mentor.review.conclusionError') : undefined}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
        />
        <TextInput
          label={t('mentor.review.score')}
          hint={
            previous
              ? aiScore !== undefined
                ? t('mentor.re.scoreHintAi', { prev: previous.finalScore, ai: aiScore })
                : t('mentor.re.scoreHint', { prev: previous.finalScore })
              : aiScore !== undefined
                ? t('mentor.review.scoreHintAi', { n: aiScore })
                : t('mentor.review.scoreHint')
          }
          error={tried && !scoreOk ? t('mentor.review.scoreError') : undefined}
          value={score}
          onChange={(e) => setScore(e.target.value)}
          inputMode="numeric"
        />
        {failed && <p role="alert" className={project.noticeError}>{t('mentor.review.submitError')}</p>}
        <Button type="submit" size="lg" loading={busy}>{t('mentor.review.submit')}</Button>
      </form>
    </Card>
  )
}

function CommentForm({
  projectId,
  authorId,
  onDone,
}: {
  projectId: string
  authorId: string
  onDone: () => void
}) {
  const { t } = useI18n()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    setBusy(true)
    setFailed(false)
    try {
      await addComment(projectId, authorId, text.trim())
      setText('')
      onDone()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={styles.commentForm} onSubmit={submit}>
        <TextArea
          label={t('comments.label')}
          placeholder={t('comments.placeholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
        />
        {failed && <p role="alert" className={project.noticeError}>{t('comments.sendError')}</p>}
        <Button type="submit" variant="secondary" loading={busy} disabled={!text.trim()}>
          {t('comments.send')}
        </Button>
    </form>
  )
}
