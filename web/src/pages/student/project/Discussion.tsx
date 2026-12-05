import type { Comment, ExpertReview, User } from '../../../domain/types'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { Avatar, Badge, Card } from '../../../ui'
import styles from './project.module.css'

/** Заключение ментора: важнее автоматической ИИ-оценки, поэтому стоит выше неё. */
export function ExpertReviewCard({ review, mentor }: { review: ExpertReview; mentor?: User }) {
  const { t } = useI18n()
  const date = useFormatDate()
  return (
    <Card padding="lg" className={styles.expert}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('expert.title')}</h2>
        <Badge tone="success">{t('expert.final')}: {review.finalScore}</Badge>
      </div>
      <p>{review.conclusion}</p>
      <p className={styles.caption}>
        {mentor?.fullName ?? ''} · {date(review.createdAt)}
      </p>
      <p className={styles.caption}>{t('expert.priority')}</p>
    </Card>
  )
}

export function CommentsCard({ comments, users }: { comments: Comment[]; users: User[] }) {
  const { t } = useI18n()
  const date = useFormatDate()
  return (
    <Card padding="lg" className={styles.block}>
      <h2 className={styles.h2}>{t('comments.title')}</h2>
      {comments.length === 0 ? (
        <p className={styles.muted}>{t('comments.empty')}</p>
      ) : (
        <ul className={styles.comments}>
          {comments.map((c) => {
            const author = users.find((u) => u.id === c.authorId)
            return (
              <li key={c.id} className={styles.comment}>
                <Avatar name={author?.fullName ?? '?'} size="sm" />
                <div>
                  <p className={styles.commentMeta}>
                    <strong>{author?.fullName ?? ''}</strong> · {date(c.createdAt)}
                  </p>
                  <p>{c.text}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
