import type { ReactNode } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import { useUnreadCount } from '../hooks/useUnreadCount'
import { Avatar, Logo } from '../ui'
import { BellIcon, ProjectsIcon, UserIcon } from './icons'
import styles from './StudentShell.module.css'
import { sectionTarget, tabClick } from '../router/hash'

const ITEMS: Array<{ path: string; label: TranslationKey; icon: ReactNode }> = [
  { path: '/student/projects', label: 'nav.projects', icon: <ProjectsIcon /> },
  { path: '/student/notifications', label: 'nav.notifications', icon: <BellIcon /> },
  { path: '/student/profile', label: 'nav.profile', icon: <UserIcon /> },
]

/** Каркас студента: сверху бренд (телефон), снизу панель навигации; от 768px панель слева. */
export function StudentShell({ path, wide, children }: { path: string; wide?: 'lg' | 'xl'; children: ReactNode }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const unread = useUnreadCount(user?.id, path)

  return (
    <div className={styles.shell}>
      <header className={styles.top} data-noprint>
        <Logo size={32} />
        <span className={styles.brandBlock}>
          <span className={styles.brand}>{t('app.name')}</span>
          <span className={styles.owner}>Astana IT University</span>
        </span>
      </header>

      <nav className={styles.nav} aria-label={t('nav.label')} data-noprint>
        <span className={styles.railLogo} aria-hidden="true">
          <Logo size={40} />
        </span>
        {ITEMS.map(({ path: to, label, icon }) => {
          const active = path === to || path.startsWith(`${to}/`)
          return (
            <a
              key={to}
              href={`#${sectionTarget(to, path)}`}
              onClick={(e) => tabClick(e, sectionTarget(to, path))}
              className={styles.item}
              aria-current={active ? 'page' : undefined}
            >
              <span className={styles.icon}>
                {icon}
                {label === 'nav.notifications' && unread > 0 && (
                  <i className={styles.badge} aria-label={`${t('notif.new')}: ${unread}`}>{unread > 9 ? '9+' : unread}</i>
                )}
              </span>
              <span className={styles.label}>{t(label)}</span>
            </a>
          )
        })}
        {user && (
          <div className={styles.user} aria-hidden="true">
            <Avatar name={user.fullName} size="md" />
            <span className={styles.userName}>{user.fullName.split(' ')[0]}</span>
            <span className={styles.userRole}>{t('login.roleStudent')}</span>
          </div>
        )}
      </nav>

      <main className={wide ? `${styles.main} ${styles[wide]}` : styles.main}>{children}</main>
    </div>
  )
}
