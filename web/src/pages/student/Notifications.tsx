import { useI18n } from '../../i18n'
import { StairMark } from '../../ui'
import styles from './Student.module.css'

/** Заглушка: уведомления по треку появятся вместе с треком инкубации. Пустое состояние со ступенями пути. */
export default function Notifications() {
  const { t } = useI18n()
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('student.notifications.title')}</h1>
      <div className={styles.empty}>
        <StairMark size={48} className={styles.emptyMark} />
        <p className={styles.muted}>{t('student.notifications.empty')}</p>
      </div>
    </div>
  )
}
