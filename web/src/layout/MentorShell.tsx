import type { ReactNode } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import { Avatar, Logo } from '../ui'
import { QueueIcon, UserIcon } from './icons'
import styles from './MentorShell.module.css'

const ITEMS: Array<{ path: string; label: TranslationKey; icon: ReactNode }> = [
  { path: '/mentor/queue', label: 'nav.queue', icon: <QueueIcon /> },
  { path: '/mentor/profile', label: 'nav.profile', icon: <UserIcon /> },
]

/** Каркас ментора: от 900px широкая боковая панель, ниже шапка и нижняя панель. */
export function MentorShell({ path, children }: { path: string; children: ReactNode }) {
  const { t } = useI18n()
  const { user } = useAuth()

  return (
    <div className={styles.shell}>
      <header className={styles.top}>
        <Logo size={32} />
        <span className={styles.brand}>{t('app.name')}</span>
      </header>

      <nav className={styles.nav} aria-label={t('nav.label')}>
        <div className={styles.sideBrand} aria-hidden="true">
          <Logo size={36} />
          <span className={styles.brand}>{t('app.name')}</span>
        </div>

        <div className={styles.items}>
          {ITEMS.map(({ path: to, label, icon }) => {
            const active =
              path === to ||
              path.startsWith(`${to}/`) ||
              (to === '/mentor/queue' && path.startsWith('/mentor/review/'))
            return (
              <a key={to} href={`#${to}`} className={styles.item} aria-current={active ? 'page' : undefined}>
                <span className={styles.icon}>{icon}</span>
                <span>{t(label)}</span>
              </a>
            )
          })}
        </div>

        {user && (
          <a href="#/mentor/profile" className={styles.user} tabIndex={-1} aria-hidden="true">
            <Avatar name={user.fullName} size="sm" />
            <span className={styles.userText}>
              <strong>{user.fullName}</strong>
              <span>{t('login.roleMentor')}</span>
            </span>
          </a>
        )}
      </nav>

      <main className={styles.main}>{children}</main>
    </div>
  )
}
