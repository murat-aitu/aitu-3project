import { useViewState } from '../../../hooks/useViewState'
import type { Project } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { Avatar, ButtonLink, Card } from '../../../ui'
import styles from './project.module.css'

const FIELDS: Array<{ key: 'problem' | 'solution' | 'market' | 'businessModel' | 'competitors'; label: TranslationKey }> = [
  { key: 'problem', label: 'field.problem' },
  { key: 'solution', label: 'field.solution' },
  { key: 'market', label: 'field.market' },
  { key: 'businessModel', label: 'field.businessModel' },
  { key: 'competitors', label: 'field.competitors' },
]

const LONG = 240

function Block({ label, text }: { label: string; text: string }) {
  const { t } = useI18n()
  const [openState, setOpenState] = useViewState<'' | '1'>(`info-open:${label}`, '')
  const open = openState === '1'
  const setOpen = (v: boolean) => setOpenState(v ? '1' : '')
  const long = text.length > LONG
  return (
    <section className={styles.infoBlock}>
      <h3 className={styles.infoTitle}>{label}</h3>
      {text ? (
        <>
          <p className={long && !open ? styles.clamp : undefined}>{text}</p>
          {long && (
            <button type="button" className={styles.linkBtn} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? t('project.collapse') : t('project.expand')}
            </button>
          )}
        </>
      ) : (
        <p className={styles.muted}>{t('project.notFilled')}</p>
      )}
    </section>
  )
}

export function ProjectInfo({ project, readOnly = false }: { project: Project; readOnly?: boolean }) {
  const { t } = useI18n()
  return (
    <Card padding="lg" className={styles.block}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('project.info')}</h2>
        {!readOnly && (
          <ButtonLink variant="secondary" href={`#/student/projects/${project.id}/edit`}>
            {t('project.edit')}
          </ButtonLink>
        )}
      </div>
      <div className={styles.infoGrid}>
        {FIELDS.map(({ key, label }) => (
          <Block key={key} label={t(label)} text={project[key].trim()} />
        ))}
      </div>
      <section>
        <h3 className={styles.infoTitle}>{t('team.title')}</h3>
        <ul className={styles.teamCards}>
          {project.team.map((m) => (
            <li key={m.fullName} className={styles.teamCard}>
              <Avatar name={m.fullName} size="md" />
              <span className={styles.teamText}>
                <strong>{m.fullName}</strong>
                <span className={styles.muted}>{m.roleInTeam}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Card>
  )
}
