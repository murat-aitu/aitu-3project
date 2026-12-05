import { useAuth } from '../../auth'
import { useI18n } from '../../i18n'
import { Avatar, Button, Card, LangSwitch } from '../../ui'
import styles from './Student.module.css'

export default function Profile() {
  const { t } = useI18n()
  const { user, logout } = useAuth()
  if (!user) return null

  return (
    <div className={styles.page}>
      <h1>{t('student.profile.title')}</h1>
      <Card padding="lg" className={styles.profileCard}>
        <Avatar name={user.fullName} size="lg" />
        <div>
          <p className={styles.name}>{user.fullName}</p>
          <p className={styles.muted}>
            {[user.school, user.course ? t('student.profile.course', { n: user.course }) : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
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
