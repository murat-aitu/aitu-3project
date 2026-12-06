import { useState, type FormEvent } from 'react'
import { useViewState } from '../../../hooks/useViewState'
import type { Comment, ExpertReview, User } from '../../../domain/types'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { Avatar, Badge, Button, Card, TextArea } from '../../../ui'
import styles from './project.module.css'

/** Заключение ментора: важнее автоматической ИИ-оценки, поэтому стоит выше неё. */
export function ExpertReviewCard({ review, mentor }: { review: ExpertReview; mentor?: User }) {
  const { t } = useI18n()
  const date = useFormatDate()
  return (
    <Card padding="lg" surface="card" className={styles.expert}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('expert.title')}</h2>
        <Badge tone="success">{t('expert.final')}: {review.finalScore}</Badge>
      </div>
      <p>{review.conclusion}</p>
      <p className={styles.caption}>
        {mentor?.fullName ? `${mentor.fullName}, ` : ''}{date(review.createdAt)}
      </p>
      <p className={styles.caption}>{t('expert.priority')}</p>
    </Card>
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
