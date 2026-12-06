import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth'
import { DIRECTIONS, directionKey } from '../../domain/labels'
import type { Direction, Project, TeamMember } from '../../domain/types'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { createProject, getProject, updateProject } from '../../api'
import { navigate } from '../../router/hash'
import { Button, ButtonLink, Card, Checkbox, Select, Skeleton, SurfaceProvider, TextArea, TextInput } from '../../ui'
import styles from './ProjectForm.module.css'

const MIN_TEXT = 20
const MAX_NAME = 80

type TextField = 'title' | 'problem' | 'solution' | 'market' | 'businessModel' | 'competitors'
type FieldName = TextField | 'direction'

interface Values {
  title: string
  direction: Direction | ''
  problem: string
  solution: string
  market: string
  businessModel: string
  competitors: string
  team: TeamMember[]
  openForInvestors: boolean
}

const REQUIRED_LONG: TextField[] = ['problem', 'solution', 'market']

function toValues(p: Project): Values {
  return {
    title: p.title,
    direction: p.direction,
    problem: p.problem,
    solution: p.solution,
    market: p.market,
    businessModel: p.businessModel,
    competitors: p.competitors,
    team: p.team,
    openForInvestors: p.openForInvestors,
  }
}

/** Форма создания и редактирования проекта. `projectId` не задан: создание. */
export default function ProjectForm({ projectId }: { projectId?: string }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const existing = useLoad(
    () => (projectId ? getProject(projectId) : Promise.resolve(null)),
    projectId ?? 'new',
  )

  if (!user) return null
  if (projectId && existing.loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <Skeleton width="50%" height={28} />
        <Skeleton height={44} />
        <Skeleton height={120} />
      </div>
    )
  }
  if (projectId && (existing.error || !existing.data || existing.data.ownerId !== user.id)) {
    return (
      <div className={styles.page}>
        <p role="alert">{t('project.notFound')}</p>
        <ButtonLink href="#/student/projects" variant="secondary">{t('project.back')}</ButtonLink>
      </div>
    )
  }

  const initial: Values = existing.data
    ? toValues(existing.data)
    : {
        title: '',
        direction: '',
        problem: '',
        solution: '',
        market: '',
        businessModel: '',
        competitors: '',
        team: [{ userId: user.id, fullName: user.fullName, roleInTeam: t('team.leader') }],
        openForInvestors: false,
      }

  return (
    <FormBody
      key={projectId ?? 'new'}
      initial={initial}
      ownerName={user.fullName}
      ownerId={user.id}
      school={user.school}
      project={existing.data}
    />
  )
}

function FormBody({
  initial,
  ownerId,
  ownerName,
  school,
  project,
}: {
  initial: Values
  ownerId: string
  ownerName: string
  school?: string
  project: Project | null
}) {
  const { t } = useI18n()
  const [values, setValues] = useState<Values>(initial)
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((v) => ({ ...v, [key]: value }))
  const touch = (name: FieldName) => setTouched((s) => ({ ...s, [name]: true }))

  function errorFor(name: FieldName): string | undefined {
    if (name === 'direction') return values.direction ? undefined : t('form.directionRequired')
    const text = values[name].trim()
    if (name === 'title') {
      if (!text) return t('form.required')
      if (text.length > MAX_NAME) return t('form.nameTooLong')
      return undefined
    }
    if (REQUIRED_LONG.includes(name)) {
      if (!text) return t('form.required')
      if (text.length < MIN_TEXT) return t('form.tooShort', { n: MIN_TEXT })
    }
    return undefined
  }
  const shown = (name: FieldName) => (submitted || touched[name] ? errorFor(name) : undefined)
  const fieldNames: FieldName[] = ['title', 'direction', 'problem', 'solution', 'market']

  function updateMember(i: number, patch: Partial<TeamMember>) {
    set('team', values.team.map((m, idx) => (idx === i ? { ...m, ...patch } : m)))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setSaveFailed(false)
    if (fieldNames.some((n) => errorFor(n))) {
      // Фокус на первое поле с ошибкой, чтобы с клавиатуры и скринридером было понятно, что не так.
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: values.title.trim(),
        direction: values.direction as Direction,
        problem: values.problem.trim(),
        solution: values.solution.trim(),
        market: values.market.trim(),
        businessModel: values.businessModel.trim(),
        competitors: values.competitors.trim(),
        team: values.team
          .filter((m) => m.userId || m.fullName.trim())
          .map((m) => ({ ...m, fullName: m.fullName.trim(), roleInTeam: m.roleInTeam.trim() })),
        openForInvestors: values.openForInvestors,
      }
      const saved = project
        ? await updateProject(project.id, payload)
        : await createProject({ ...payload, ownerId, stage: 'IDEA', school })
      navigate(`/student/projects/${saved.id}`)
    } catch {
      setSaveFailed(true)
      setSaving(false)
    }
  }

  return (
    <form className={styles.page} onSubmit={onSubmit} noValidate>
      <h1 className={styles.title}>{project ? t('form.titleEdit') : t('form.titleNew')}</h1>

      <SurfaceProvider value="section">

      <Card padding="lg" className={styles.section}>
        <TextInput
          label={t('field.name')}
          hint={t('field.nameHint')}
          placeholder={t('field.namePlaceholder')}
          value={values.title}
          maxLength={MAX_NAME + 20}
          error={shown('title')}
          onChange={(e) => set('title', e.target.value)}
          onBlur={() => touch('title')}
        />
        <Select
          label={t('field.direction')}
          value={values.direction}
          error={shown('direction')}
          onChange={(e) => set('direction', e.target.value as Direction | '')}
          onBlur={() => touch('direction')}
        >
          <option value="">{t('field.directionChoose')}</option>
          {DIRECTIONS.map((d) => (
            <option key={d} value={d}>{t(directionKey(d))}</option>
          ))}
        </Select>
      </Card>

      <Card padding="lg" className={styles.section}>
        <TextArea
          label={t('field.problem')}
          placeholder={t('field.problemPlaceholder')}
          value={values.problem}
          error={shown('problem')}
          onChange={(e) => set('problem', e.target.value)}
          onBlur={() => touch('problem')}
        />
        <TextArea
          label={t('field.solution')}
          placeholder={t('field.solutionPlaceholder')}
          value={values.solution}
          error={shown('solution')}
          onChange={(e) => set('solution', e.target.value)}
          onBlur={() => touch('solution')}
        />
        <TextArea
          label={t('field.market')}
          placeholder={t('field.marketPlaceholder')}
          value={values.market}
          error={shown('market')}
          onChange={(e) => set('market', e.target.value)}
          onBlur={() => touch('market')}
        />
        <TextArea
          label={t('field.businessModel')}
          placeholder={t('field.businessModelPlaceholder')}
          value={values.businessModel}
          onChange={(e) => set('businessModel', e.target.value)}
        />
        <TextArea
          label={t('field.competitors')}
          hint={t('field.competitorsHint')}
          placeholder={t('field.competitorsPlaceholder')}
          value={values.competitors}
          onChange={(e) => set('competitors', e.target.value)}
        />
      </Card>

      <Card padding="lg" className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('team.title')}</h2>
        {values.team.map((m, i) => {
          const isOwner = m.userId === ownerId
          return (
            <div key={i} className={styles.member}>
              <TextInput
                label={t('team.memberName')}
                value={isOwner ? t('team.you', { name: ownerName }) : m.fullName}
                disabled={isOwner}
                onChange={(e) => updateMember(i, { fullName: e.target.value })}
              />
              <TextInput
                label={t('team.memberRole')}
                value={m.roleInTeam}
                onChange={(e) => updateMember(i, { roleInTeam: e.target.value })}
              />
              {!isOwner && (
                <Button
                  variant="ghost"
                  aria-label={t('team.remove', { name: m.fullName || String(i + 1) })}
                  onClick={() => set('team', values.team.filter((_, idx) => idx !== i))}
                >
                  ✕
                </Button>
              )}
            </div>
          )
        })}
        <Button
          variant="secondary"
          className={styles.addMember}
          onClick={() => set('team', [...values.team, { fullName: '', roleInTeam: '' }])}
        >
          + {t('team.add')}
        </Button>
      </Card>
      </SurfaceProvider>

      <Checkbox
        label={t('form.investors')}
        checked={values.openForInvestors}
        onChange={(e) => set('openForInvestors', e.target.checked)}
      />

      {saveFailed && <p role="alert" className={styles.saveError}>{t('form.saveError')}</p>}

      <div className={styles.actions}>
        <Button type="submit" size="lg" loading={saving}>
          {project ? t('form.save') : t('form.create')}
        </Button>
        <ButtonLink
          variant="secondary"
          size="lg"
          href={project ? `#/student/projects/${project.id}` : '#/student/projects'}
        >
          {t('btn.cancel')}
        </ButtonLink>
      </div>
    </form>
  )
}
