import { useI18n } from '../../i18n'
import { Card } from '../../ui'
import styles from './Student.module.css'

/** Заглушка: уведомления по треку появятся вместе с треком инкубации. */
export default function Notifications() {
  const { t } = useI18n()
  return (
    <div className={styles.page}>
      <h1>{t('student.notifications.title')}</h1>
      <Card padding="lg">
        <p className={styles.muted}>{t('student.notifications.empty')}</p>
      </Card>
    </div>
  )
}
