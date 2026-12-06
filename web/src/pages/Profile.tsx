import { useAuth } from '../auth'
import type { Role } from '../domain/types'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import { Avatar, LangSwitch } from '../ui'
import styles from './Profile.module.css'

const ROLE_KEY: Partial<Record<Role, TranslationKey>> = {
  STUDENT: 'login.roleStudent',
  MENTOR: 'login.roleMentor',
  MANAGEMENT: 'login.roleManagement',
}

/** Профиль: общий для всех ролей. Как экран настроек iOS: человек сверху, ниже строки настроек. */
export default function Profile() {
  const { t } = useI18n()
  const { user, logout } = useAuth()
  if (!user) return null
  const roleKey = ROLE_KEY[user.role]
  const details = [
    roleKey ? t(roleKey) : null,
    user.school,
    user.course ? t('student.profile.course', { n: user.course }) : null,
  ].filter(Boolean)

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('nav.profile')}</h1>

      <section className={styles.person}>
        <Avatar name={user.fullName} size="lg" />
        <div className={styles.personText}>
          <p className={styles.name}>{user.fullName}</p>
          <p className={styles.muted}>{details.join(', ')}</p>
          <p className={styles.muted}>{user.email}</p>
        </div>
      </section>

      <ul className={styles.settings}>
        <li className={styles.row}>
          <span>{t('lang.label')}</span>
          <LangSwitch />
        </li>
        <li className={styles.row}>
          <button type="button" className={styles.logout} onClick={logout}>{t('home.logout')}</button>
        </li>
      </ul>
    </div>
  )
}
