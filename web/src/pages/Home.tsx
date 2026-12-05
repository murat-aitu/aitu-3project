import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import type { Role } from '../domain/types'
import { Avatar, Button, Card } from '../ui'
import styles from './Home.module.css'

const ROLE_KEY: Partial<Record<Role, TranslationKey>> = {
  STUDENT: 'login.roleStudent',
  MENTOR: 'login.roleMentor',
  MANAGEMENT: 'login.roleManagement',
}

/** Временная заглушка после входа. Шаг 3 заменит её каркасом кабинета с навигацией. */
export default function Home() {
  const { t } = useI18n()
  const { user, logout } = useAuth()
  if (!user) return null
  const roleKey = ROLE_KEY[user.role]

  return (
    <main className={styles.page}>
      <Card padding="lg" className={styles.card}>
        <Avatar name={user.fullName} size="lg" />
        <h1>{t('home.welcome', { name: user.fullName })}</h1>
        {roleKey && <p>{t('home.role', { role: t(roleKey) })}</p>}
        <p className={styles.muted}>{t('home.placeholder')}</p>
        <Button variant="secondary" onClick={logout}>{t('home.logout')}</Button>
      </Card>
    </main>
  )
}
