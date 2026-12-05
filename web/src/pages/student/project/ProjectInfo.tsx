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
      <dl className={styles.info}>
        {FIELDS.map(({ key, label }) => (
          <div key={key}>
            <dt>{t(label)}</dt>
            <dd>{project[key].trim() || <span className={styles.muted}>{t('project.notFilled')}</span>}</dd>
          </div>
        ))}
        <div>
          <dt>{t('team.title')}</dt>
          <dd>
            <ul className={styles.team}>
              {project.team.map((m) => (
                <li key={m.fullName}>
                  <Avatar name={m.fullName} size="sm" />
                  <span>{m.fullName}</span>
                  <span className={styles.muted}>{m.roleInTeam}</span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </Card>
  )
}
