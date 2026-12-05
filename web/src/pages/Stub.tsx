import { useI18n } from '../i18n'
import { Card } from '../ui'
import styles from './Home.module.css'

/** Временная страница для ссылок, которых ещё нет («внешний участник», «На главную»). */
export default function Stub() {
  const { t } = useI18n()
  return (
    <main className={styles.page}>
      <Card padding="lg" className={styles.card}>
        <h1>{t('app.name')}</h1>
        <p className={styles.muted}>{t('stub.soon')}</p>
        <a href="#/">{t('login.back')}</a>
      </Card>
    </main>
  )
}
