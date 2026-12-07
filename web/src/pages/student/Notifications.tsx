import { useState, type ReactNode } from 'react'
import { useAuth } from '../../auth'
import { stageKey } from '../../domain/labels'
import { daysLeft, stageDeadline } from '../../domain/track'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useLoad } from '../../hooks/useLoad'
import { NOTIFICATIONS_CHANGED } from '../../hooks/useUnreadCount'
import { useI18n } from '../../i18n'
import type { TranslationKey } from '../../i18n/ru'
import { listMyProjects, listNotifications, markNotificationsRead } from '../../api'
import { ChatIcon, CheckCircleIcon, ClockIcon, FlagIcon } from '../../layout/icons'
import { setPendingSection } from '../../router/hash'
import { Skeleton, StairMark } from '../../ui'
import { cx } from '../../ui/cx'
import shared from './Student.module.css'
import styles from './Notifications.module.css'

type Tone = 'info' | 'warn' | 'ok'

interface Item {
  id: string
  tone: Tone
  icon: ReactNode
  title: string
  projectId: string
  project: string
  /** Сколько дней назад пришло. */
  daysAgo: number
  unread: boolean
  /** Пояснение под названием проекта (комментарий ментора при возврате). */
  detail?: string
  /** Есть у настоящих уведомлений: по нему отмечаем прочитанным на сервере. */
  noteId?: string
  /** Раздел экрана проекта, к которому ведёт уведомление. */
  section: Section
}

type Section = 'overview' | 'track' | 'expertise' | 'comments' | 'description'

/**
 * Уведомления студента. Решения ментора по треку настоящие (приходят из API); остальные пока образец:
 * собраны на месте из проектов студента, чтобы показать экран, пока нет бэкенда.
 */
export default function Notifications() {
  const { t } = useI18n()
  const { user } = useAuth()
  const date = useFormatDate()
  const projects = useLoad(() => listMyProjects(user?.id ?? ''), user?.id ?? '', `projects:${user?.id ?? ''}`)
  const notes = useLoad(() => listNotifications(user?.id ?? ''), user?.id ?? '')
  const [read, setRead] = useState<Set<string>>(new Set())
  const [now] = useState(() => Date.now())

  const list = projects.data ?? []
  const items: Item[] = []

  // Настоящие уведомления о решениях ментора идут первыми
  for (const n of notes.data ?? []) {
    const item = n.itemKey ? t(`track.${n.itemKey}` as TranslationKey) : ''
    const stage = t(stageKey(n.stage))
    const returned = n.kind === 'ITEM_RETURNED' || n.kind === 'STAGE_RETURNED'
    const title =
      n.kind === 'ITEM_ACCEPTED' ? t('notif.itemAccepted', { item })
      : n.kind === 'ITEM_RETURNED' ? t('notif.itemReturned', { item })
      : n.kind === 'STAGE_APPROVED' ? t('notif.stageApproved', { stage })
      : n.kind === 'STAGE_RETURNED' ? t('notif.stageReturned', { stage })
      : t('notif.trackCompleted')
    items.push({
      id: n.id,
      noteId: n.id,
      tone: returned ? 'warn' : 'ok',
      icon: returned ? <ChatIcon /> : n.kind === 'TRACK_COMPLETED' ? <FlagIcon /> : <CheckCircleIcon />,
      title,
      projectId: n.projectId,
      project: list.find((p) => p.id === n.projectId)?.title ?? '',
      daysAgo: Math.max(0, Math.floor((now - Date.parse(n.createdAt)) / 86_400_000)),
      unread: !n.read,
      detail: n.comment,
      section: 'track',
    })
  }
  // Срок этапа и балл берём настоящие из проектов; выдуманы только сами события и «когда они пришли»
  const nearest = list
    .filter((p) => !p.trackCompletedAt)
    .map((p) => ({ p, left: daysLeft(stageDeadline(p, p.stage), now) }))
    .sort((x, y) => x.left - y.left)[0]
  const scored = list.find((p) => p.latestScore !== undefined)
  const unscored = list.find((p) => p.latestScore === undefined)
  if (nearest) {
    const { p, left } = nearest
    const title = left >= 0
      ? t('notif.deadline', { stage: t(stageKey(p.stage)), n: left })
      : t('notif.deadlineLate', { stage: t(stageKey(p.stage)), n: -left })
    items.push({ id: 'deadline', tone: 'warn', icon: <ClockIcon />, title, projectId: p.id, project: p.title, daysAgo: 0, unread: true, section: 'track' })
  }
  if (scored) {
    items.push(
      { id: 'ai', tone: 'ok', icon: <CheckCircleIcon />, title: t('notif.aiDone', { score: scored.latestScore ?? 0 }), projectId: scored.id, project: scored.title, daysAgo: 1, unread: true, section: 'expertise' },
      { id: 'mentor', tone: 'info', icon: <ChatIcon />, title: t('notif.mentorComment'), projectId: scored.id, project: scored.title, daysAgo: 3, unread: false, section: 'comments' },
    )
  }
  if (unscored) {
    items.push({ id: 'first', tone: 'info', icon: <FlagIcon />, title: t('notif.firstReview'), projectId: unscored.id, project: unscored.title, daysAgo: 5, unread: false, section: 'overview' })
  }

  const isUnread = (n: Item) => n.unread && !read.has(n.id)

  // Прочитанное запоминаем и на месте, и в API; панель навигации пересчитывает счётчик по событию
  const markRead = (ids: string[], all = false) => {
    setRead((prev) => new Set([...prev, ...ids]))
    const real = items.filter((n) => n.noteId && ids.includes(n.id)).map((n) => n.noteId as string)
    if (!all && real.length === 0) return
    markNotificationsRead(user?.id ?? '', all ? undefined : real).then(() =>
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED)),
    )
  }
  const fresh = items.filter(isUnread)
  const older = items.filter((n) => !isUnread(n))

  const when = (days: number) => {
    if (days === 0) return t('notif.today')
    if (days === 1) return t('notif.yesterday')
    return date(new Date(now - days * 86_400_000).toISOString())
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
                href={`#/student/projects/${n.projectId}`}
                onClick={() => {
                  setPendingSection(n.projectId, n.section)
                  markRead([n.id])
                }}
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
          <h1 className={shared.title}>{t('student.notifications.title')}</h1>
          {items.length > 0 && <p className={styles.demo}>{t('notif.demo')}</p>}
        </div>
        {fresh.length > 0 && (
          <button type="button" className={styles.markAll} onClick={() => markRead(items.map((n) => n.id), true)}>
            {t('notif.markAll')}
          </button>
        )}
      </header>

      {(projects.loading || notes.loading) && <Skeleton height={240} radius={16} />}

      {!projects.loading && !notes.loading && items.length === 0 && (
        <div className={shared.empty}>
          <StairMark size={48} className={shared.emptyMark} />
          <p className={shared.muted}>{t('student.notifications.empty')}</p>
        </div>
      )}

      {group(t('notif.new'), fresh)}
      {group(t('notif.earlier'), older)}
    </div>
  )
}
