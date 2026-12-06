import type { Project } from '../../domain/types'
import { useMedia } from '../../hooks/useMedia'
import { directionKey, STAGES, stageKey } from '../../domain/labels'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useI18n } from '../../i18n'
import { ArrowRightIcon, TrendIcon } from '../../layout/icons'
import { AvatarStack, Ladder } from '../../ui'
import styles from './ProjectCard.module.css'

const tone = (s: number) => (s >= 75 ? styles.high : s >= 50 ? styles.mid : styles.low)

/** Строка реестра проектов: балл слева, название и следующий шаг, ступень пути справа. */
export function ProjectCard({ project }: { project: Project; index?: number }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const history = project.scoreHistory ?? []
  const score = project.latestScore
  // Общие элементы (балл, название) только на ПК. На телефоне название из 2 строк растягивалось в 4,
  // размер блока анимировался в основном потоке и переход дёргался; там экран просто въезжает сбоку
  const shared = useMedia('(min-width: 1000px)')

  return (
    <a className={styles.row} href={`#/student/projects/${project.id}`}>
      <div
        className={styles.score}
        style={shared ? { viewTransitionName: `score-${project.id}` } : undefined}
        role="img"
        aria-label={score !== undefined ? `${t('projects.score')}: ${score} / 100` : t('projects.noScore')}
      >
        <span className={`${styles.num} tabular`}>{score ?? '—'}</span>
        <span className={styles.cap}>{score !== undefined ? t('projects.aiScoreSmall') : t('projects.noScoreShort')}</span>
        {score !== undefined && <i className={`${styles.tone} ${tone(score)}`} style={{ width: `${score}%` }} />}
      </div>

      <div className={styles.main}>
        <h2 className={styles.title} style={shared ? { viewTransitionName: `title-${project.id}` } : undefined}>{project.title}</h2>
        <p className={styles.meta}>
          {t(directionKey(project.direction))}, {t('projects.version', { n: project.version })},{' '}
          {t('projects.updated', { date: date(project.updatedAt) })}
        </p>
        <p className={styles.next}>
          <span className={styles.nextLabel}>{t('projects.nextStep')}:</span>{' '}
          {project.nextStep ? project.nextStep.text : t('projects.nextStepFirst')}
          {project.nextStep?.gain !== undefined && <b className={`${styles.gain} tabular`}> +{project.nextStep.gain}</b>}
        </p>
      </div>

      <div className={styles.side}>
        <Ladder label={t('projects.stages')} steps={STAGES.map((s) => t(stageKey(s)))} current={STAGES.indexOf(project.stage)} />
        <div className={styles.foot}>
          <AvatarStack names={project.team.map((m) => m.fullName)} />
          {history.length > 1 && (
            <span className={`${styles.trend} tabular`} aria-label={t('projects.history', { list: history.join(', ') })}>
              <TrendIcon />
              {history.join(' → ')}
            </span>
          )}
        </div>
      </div>

      <span className={styles.open} aria-label={t('projects.open')}>
        <ArrowRightIcon />
      </span>
    </a>
  )
}
