import type { ReactNode } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import { Avatar, Logo } from '../ui'
import { BellIcon, ChartIcon, QueueIcon, ShowcaseIcon, UserIcon } from './icons'
import styles from './MentorShell.module.css'
import { sectionTarget, tabClick } from '../router/hash'

type Item = { path: string; label: TranslationKey; icon: ReactNode }

const ITEMS: Record<'mentor' | 'management', Item[]> = {
  mentor: [
    { path: '/mentor/queue', label: 'nav.queue', icon: <QueueIcon /> },
    { path: '/mentor/notifications', label: 'nav.notifications', icon: <BellIcon /> },
    { path: '/mentor/profile', label: 'nav.profile', icon: <UserIcon /> },
  ],
  management: [
    { path: '/management/analytics', label: 'nav.analytics', icon: <ChartIcon /> },
    { path: '/management/showcase', label: 'nav.showcase', icon: <ShowcaseIcon /> },
    { path: '/management/assign', label: 'nav.assign', icon: <QueueIcon /> },
    { path: '/management/profile', label: 'nav.profile', icon: <UserIcon /> },
  ],
}

/** Каркас ментора и руководства: от 900px широкая боковая панель, ниже шапка и нижняя панель. */
export function MentorShell({
  path,
  role = 'mentor',
  children,
}: {
  path: string
  role?: 'mentor' | 'management'
  children: ReactNode
}) {
  const { t } = useI18n()
  const { user } = useAuth()

  return (
    <div className={styles.shell}>
      <header className={styles.top}>
        <Logo size={32} />
        <span className={styles.brandBlock}>
          <span className={styles.brand}>{t('app.name')}</span>
          <span className={styles.owner}>Astana IT University</span>
        </span>
      </header>

      <nav className={styles.nav} aria-label={t('nav.label')}>
        <div className={styles.sideBrand} aria-hidden="true">
          <Logo size={36} />
          <span className={styles.brandBlock}>
            <span className={styles.brand}>{t('app.name')}</span>
            <span className={styles.owner}>Astana IT University</span>
          </span>
        </div>

        <div className={styles.items} style={{ ['--cols' as string]: ITEMS[role].length }}>
          {ITEMS[role].map(({ path: to, label, icon }) => {
            const active =
              path === to ||
              path.startsWith(`${to}/`) ||
              (to === '/mentor/queue' && path.startsWith('/mentor/review/'))
            return (
              <a key={to} href={`#${sectionTarget(to, path)}`} onClick={(e) => tabClick(e, sectionTarget(to, path))} className={styles.item} aria-current={active ? 'page' : undefined}>
                <span className={styles.icon}>{icon}</span>
                <span>{t(label)}</span>
              </a>
            )
          })}
        </div>

        {user && (
          <a href={`#/${role}/profile`} className={styles.user} tabIndex={-1} aria-hidden="true">
            <Avatar name={user.fullName} size="sm" />
            <span className={styles.userText}>
              <strong>{user.fullName}</strong>
              <span>{t(role === 'mentor' ? 'login.roleMentor' : 'login.roleManagement')}</span>
            </span>
          </a>
        )}
      </nav>

      <main className={styles.main}>{children}</main>
    </div>
  )
}
