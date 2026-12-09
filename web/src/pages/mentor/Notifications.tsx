import { useState, type ReactNode } from 'react'
import { useAuth } from '../../auth'
import { stageKey } from '../../domain/labels'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { mentorQueue } from '../../api'
import { ChatIcon, CheckCircleIcon, FlagIcon } from '../../layout/icons'
import { Skeleton, StairMark } from '../../ui'
import { cx } from '../../ui/cx'
import styles from '../student/Notifications.module.css'
import shared from '../student/Student.module.css'

type Tone = 'info' | 'warn' | 'ok'

interface Item {
  id: string
  tone: Tone
  icon: ReactNode
  title: string
  projectId: string
  project: string
  daysAgo: number
  unread: boolean
  detail?: string
}

/**
 * Уведомления ментора. Заглушка для демо: настоящих событий для ментора в бэкенде ещё нет.
 * «Этап ждёт решения» и «просит повторную экспертизу» собраны из реальной очереди, остальное образец на тех же проектах.
 */
export default function MentorNotifications() {
  const { t } = useI18n()
  const date = useFormatDate()
  const { user } = useAuth()
  const { data, loading } = useLoad(() => mentorQueue(user?.id ?? ''), 'queue')
  const [read, setRead] = useState<Set<string>>(new Set())
  const [now] = useState(() => Date.now())

  const projects = (data ?? []).map((i) => i.project)
  const items: Item[] = []
  const days = (iso: string) => Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000))

  for (const p of projects.filter((x) => x.advanceRequestedAt)) {
    items.push({
      id: `req-${p.id}`,
      tone: 'warn',
      icon: <FlagIcon />,
      title: t('mentor.notif.requested', { stage: t(stageKey(p.stage)) }),
      projectId: p.id,
      project: p.title,
      daysAgo: days(p.advanceRequestedAt ?? ''),
      unread: true,
    })
  }
  for (const p of projects.filter((x) => x.reReviewRequestedAt)) {
    items.push({
      id: `rereview-${p.id}`,
      tone: 'warn',
      icon: <ChatIcon />,
      title: t('mentor.notif.reReview', { n: p.version }),
      projectId: p.id,
      project: p.title,
      daysAgo: days(p.reReviewRequestedAt ?? ''),
      unread: true,
    })
  }
  // Образцы на проектах очереди, чтобы экран можно было посмотреть целиком
  const rest = projects.filter((x) => !x.advanceRequestedAt && !x.reReviewRequestedAt)
  const [a, b, c] = rest
  if (a) {
    items.push({
      id: 'reeval',
      tone: 'ok',
      icon: <CheckCircleIcon />,
      title: t('mentor.notif.reeval', { score: a.latestScore ?? 0 }),
      projectId: a.id,
      project: a.title,
      daysAgo: 1,
      unread: true,
    })
  }
  if (b) {
    items.push({
      id: 'reply',
      tone: 'info',
      icon: <ChatIcon />,
      title: t('mentor.notif.reply'),
      projectId: b.id,
      project: b.title,
      daysAgo: 2,
      unread: false,
      detail: t('mentor.notif.replyText'),
    })
  }
  if (c) {
    items.push({
      id: 'assigned',
      tone: 'info',
      icon: <FlagIcon />,
      title: t('mentor.notif.assigned'),
      projectId: c.id,
      project: c.title,
      daysAgo: 4,
      unread: false,
    })
  }

  const isUnread = (n: Item) => n.unread && !read.has(n.id)
  const fresh = items.filter(isUnread)
  const older = items.filter((n) => !isUnread(n))

  const when = (d: number) => {
    if (d === 0) return t('notif.today')
    if (d === 1) return t('notif.yesterday')
    return date(new Date(now - d * 86_400_000).toISOString())
  }

  const group = (title: string, rows: Item[]) =>
    rows.length > 0 && (
      <section className={styles.group}>
        <h2 className={styles.groupTitle}>{title}</h2>
        <ul className={styles.list}>
          {rows.map((n) => (
            <li key={n.id}>
              <a
                className={cx(styles.row, isUnread(n) && styles.unread)}
                href={`#/mentor/review/${n.projectId}`}
                onClick={() => setRead((prev) => new Set([...prev, n.id]))}
              >
                <span className={cx(styles.icon, n.tone === 'warn' && styles.warn, n.tone === 'ok' && styles.ok)}>{n.icon}</span>
                <span className={styles.text}>
                  <span className={styles.name}>{n.title}</span>
                  <span className={styles.project}>{n.project}</span>
                  {n.detail && <span className={styles.detail}>{n.detail}</span>}
                </span>
                <span className={styles.when}>
                  {when(n.daysAgo)}
                  {isUnread(n) && <i className={styles.dot} aria-label={t('notif.new')} />}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    )

  return (
    <div className={shared.page}>
      <header className={styles.head}>
        <div>
          <h1 className={shared.title}>{t('nav.notifications')}</h1>
          {items.length > 0 && <p className={styles.demo}>{t('mentor.notif.demo')}</p>}
        </div>
        {fresh.length > 0 && (
          <button type="button" className={styles.markAll} onClick={() => setRead(new Set(items.map((n) => n.id)))}>
            {t('notif.markAll')}
          </button>
        )}
      </header>

      {loading && <Skeleton height={240} radius={16} />}

      {!loading && items.length === 0 && (
        <div className={shared.empty}>
          <StairMark size={48} className={shared.emptyMark} />
          <p className={shared.muted}>{t('mentor.notif.empty')}</p>
        </div>
      )}

      {group(t('notif.new'), fresh)}
      {group(t('notif.earlier'), older)}
    </div>
  )
}
