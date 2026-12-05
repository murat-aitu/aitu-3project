import { useAuth } from '../auth'
import type { Role } from '../domain/types'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import { Avatar, Button, Card, LangSwitch } from '../ui'
import styles from './Profile.module.css'

const ROLE_KEY: Partial<Record<Role, TranslationKey>> = {
  STUDENT: 'login.roleStudent',
  MENTOR: 'login.roleMentor',
  MANAGEMENT: 'login.roleManagement',
}

/** Профиль: общий для всех ролей. Имя, роль, школа и курс (если есть), язык, выход. */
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
      <h1>{t('nav.profile')}</h1>
      <Card padding="lg" className={styles.profileCard}>
        <Avatar name={user.fullName} size="lg" />
        <div>
          <p className={styles.name}>{user.fullName}</p>
          <p className={styles.muted}>{details.join(' · ')}</p>
          <p className={styles.muted}>{user.email}</p>
        </div>
      </Card>

      <Card padding="lg" className={styles.row}>
        <span>{t('lang.label')}</span>
        <LangSwitch />
      </Card>

      <Button variant="secondary" onClick={logout}>{t('home.logout')}</Button>
    </div>
  )
}
