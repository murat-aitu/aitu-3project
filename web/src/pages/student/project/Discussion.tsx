import { useState, type FormEvent, type ReactNode } from 'react'
import { useViewState } from '../../../hooks/useViewState'
import { reviewState } from '../../../domain/expertReview'
import type { Comment, ExpertReview, Project, User } from '../../../domain/types'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { requestReReview } from '../../../api'
import { Avatar, Badge, Button, Card, TextArea } from '../../../ui'
import styles from './project.module.css'

/** Кто и когда дал заключение и к какой версии проекта. */
function ReviewMeta({ review, mentor }: { review: ExpertReview; mentor?: User }) {
  const { t } = useI18n()
  const date = useFormatDate()
  return (
    <p className={styles.caption}>
      {mentor?.fullName ? `${mentor.fullName}, ` : ''}{date(review.createdAt)}, {t('expert.version', { n: review.projectVersion })}
    </p>
  )
}

/**
 * Заключение ментора: важнее автоматической ИИ-оценки, поэтому стоит выше неё.
 * `history`: прошлые заключения (повторная экспертиза), свёрнуты под текущим.
 * `children`: действие под заключением, например просьба о повторной экспертизе.
 */
export function ExpertReviewCard({
  review,
  mentor,
  history = [],
  users = [],
  children,
}: {
  review: ExpertReview
  mentor?: User
  history?: ExpertReview[]
  users?: User[]
  children?: ReactNode
}) {
  const { t } = useI18n()
  return (
    <Card padding="lg" surface="card" className={styles.expert}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('expert.title')}</h2>
        <Badge tone="success">{t('expert.final')}: {review.finalScore}</Badge>
      </div>
      <p>{review.conclusion}</p>
      <ReviewMeta review={review} mentor={mentor} />
      <p className={styles.caption}>{t('expert.priority')}</p>
      {children}
      {history.length > 0 && (
        <details className={styles.reviewHistory}>
          <summary>{t('expert.history', { n: history.length })}</summary>
          <ol>
            {/* Новые сверху: ближайшее к текущему заключение читается первым */}
            {[...history].reverse().map((r) => (
              <li key={r.id}>
                <p className={styles.reviewHistoryHead}>{t('expert.historyItem', { n: r.projectVersion, score: r.finalScore })}</p>
                <p>{r.conclusion}</p>
                <ReviewMeta review={r} mentor={users.find((u) => u.id === r.mentorId)} />
              </li>
            ))}
          </ol>
        </details>
      )}
    </Card>
  )
}

/**
 * Повторная экспертиза у студента: если проект изменён после заключения, можно отправить его ментору снова.
 * После отправки вместо кнопки строка о том, что ждём новое заключение.
 */
export function ReReviewAction({
  project: p,
  review,
  aiCurrent,
  onDone,
}: {
  project: Project
  review: ExpertReview
  /** ИИ-оценка уже есть для текущей версии проекта. */
  aiCurrent: boolean
  onDone: (updated: Project) => void
}) {
  const { t } = useI18n()
  const date = useFormatDate()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const state = reviewState(p, review)

  if (state === 'REQUESTED' && p.reReviewRequestedAt) {
    return <p className={styles.notice} role="status">{t('re.requested', { date: date(p.reReviewRequestedAt) })}</p>
  }
  if (state !== 'OUTDATED') return null

  async function send() {
    setBusy(true)
    setFailed(false)
    try {
      onDone(await requestReReview(p.id))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.reReview}>
      <p>{t('re.outdated', { old: review.projectVersion, n: p.version })}</p>
      {!aiCurrent && <p className={styles.caption}>{t('re.aiHint')}</p>}
      {failed && <p role="alert" className={styles.noticeError}>{t('re.error')}</p>}
      <Button variant="secondary" loading={busy} onClick={send}>{t('re.request')}</Button>
    </div>
  )
}

/** Комментарии: ответы ментора выделены. Поле ответа показывается, если передан `onReply`. */
export function CommentsCard({
  comments,
  users,
  onReply,
  draftKey,
}: {
  comments: Comment[]
  users: User[]
  onReply?: (text: string) => Promise<void>
  /** Ключ черновика: набранный текст переживает уход в другую вкладку навигации. */
  draftKey: string
}) {
  const { t } = useI18n()
  const date = useFormatDate()
  const [text, setText] = useViewState<string>(`comment-draft:${draftKey}`, '')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim() || !onReply) return
    setBusy(true)
    setFailed(false)
    try {
      await onReply(text.trim())
      setText('')
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card padding="lg" className={styles.block}>
      <h2 className={styles.h2}>{t('comments.title')}</h2>
      {comments.length === 0 ? (
        <p className={styles.muted}>{t('comments.empty')}</p>
      ) : (
        <ul className={styles.comments}>
          {comments.map((c) => {
            const author = users.find((u) => u.id === c.authorId)
            const mentor = author?.role === 'MENTOR' || author?.role === 'EXPERT'
            return (
              <li key={c.id} className={mentor ? `${styles.comment} ${styles.commentMentor}` : styles.comment}>
                <Avatar name={author?.fullName ?? c.authorName ?? '?'} size={mentor ? 'md' : 'sm'} />
                <div className={styles.commentBody}>
                  <p className={styles.commentMeta}>
                    <strong>{author?.fullName ?? c.authorName ?? ''}</strong>
                    {mentor && <Badge tone="info">{t('comments.mentor')}</Badge>}
                    <span>{date(c.createdAt)}</span>
                  </p>
                  <p>{c.text}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {onReply && (
        <form className={styles.reply} onSubmit={submit}>
          <TextArea
            label={comments.length > 0 ? t('comments.reply') : t('comments.write')}
            placeholder={t('comments.replyPlaceholder')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
          />
          {failed && <p role="alert" className={styles.noticeError}>{t('comments.sendError')}</p>}
          <Button type="submit" variant="secondary" loading={busy} disabled={!text.trim()}>
            {t('comments.send')}
          </Button>
        </form>
      )}
    </Card>
  )
}
