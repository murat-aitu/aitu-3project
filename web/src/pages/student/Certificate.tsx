import { useAuth } from '../../auth'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { getProject } from '../../api'
import { Button, ButtonLink, Logo, Skeleton, StairMark } from '../../ui'
import styles from './Certificate.module.css'

const LOCALES = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' } as const

/** Сертификат о прохождении трека. Образец для демонстрации: подписей и печати университета нет. */
export default function Certificate({ projectId }: { projectId: string }) {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const { data: p, loading, error } = useLoad(() => getProject(projectId), projectId)
  const back = `#/student/projects/${projectId}`

  if (loading) return <Skeleton height={420} radius={20} />
  if (error || !p || p.ownerId !== user?.id) {
    return (
      <div className={styles.wrap}>
        <p role="alert">{t('project.notFound')}</p>
        <ButtonLink href="#/student/projects" variant="secondary">{t('project.back')}</ButtonLink>
      </div>
    )
  }
  if (!p.trackCompletedAt) {
    return (
      <div className={styles.wrap}>
        <p>{t('cert.notReady')}</p>
        <ButtonLink href={back} variant="secondary">{t('cert.back')}</ButtonLink>
      </div>
    )
  }

  const issued = new Date(p.trackCompletedAt).toLocaleDateString(LOCALES[lang], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className={styles.wrap}>
      <div className={styles.actions} data-noprint>
        <ButtonLink href={back} variant="ghost">{t('cert.back')}</ButtonLink>
        <Button onClick={() => window.print()}>{t('cert.print')}</Button>
      </div>

      <article className={styles.cert} aria-label={t('cert.title')}>
        <p className={styles.sample}>{t('cert.sample')}</p>
        <header className={styles.issuer}>
          <Logo size={40} />
          <span>Astana IT University</span>
        </header>

        <StairMark size={72} rise className={styles.mark} />
        <h1 className={styles.heading}>{t('cert.title')}</h1>
        <p className={styles.subtitle}>{t('cert.subtitle')}</p>

        <p className={styles.confirms}>{t('cert.confirms')}</p>
        <p className={styles.project}>«{p.title}»</p>
        <ul className={styles.team}>
          {p.team.map((m) => (
            <li key={m.fullName}>
              <strong>{m.fullName}</strong>
              <span>{m.roleInTeam}</span>
            </li>
          ))}
        </ul>
        <p className={styles.confirms}>{t('cert.passed')}</p>

        <footer className={styles.foot}>
          <span>{t('cert.date', { date: issued })}</span>
          <span>{t('app.name')}</span>
        </footer>
      </article>
    </div>
  )
}
