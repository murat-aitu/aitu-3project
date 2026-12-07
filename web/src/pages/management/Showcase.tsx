import { useEffect, useRef, useState } from 'react'
import { DIRECTIONS, directionKey, programKey, PROGRAMS, STAGES, stageKey } from '../../domain/labels'
import type { Direction, Program, Project, Stage } from '../../domain/types'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { showcase, toggleProgram } from '../../api'
import { Badge, Button, DirectionTile, PillTabs, Select, Skeleton, type PillTab } from '../../ui'
import { scoreTone } from '../../ui/scoreTone'
import styles from './Management.module.css'

type StageFilter = 'ALL' | Stage

function SelectDialog({
  project,
  onChange,
  onClose,
}: {
  project: Project
  onChange: (p: Project) => void
  onClose: () => void
}) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState<Program | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  async function toggle(program: Program) {
    setBusy(program)
    setFailed(false)
    try {
      onChange(await toggleProgram(project.id, program))
    } catch {
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }

  const chosen = project.selectedPrograms ?? []
  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} aria-labelledby="sel-title">
      <h2 id="sel-title">{t('showcase.selectTitle', { title: project.title })}</h2>
      <p className={styles.muted}>{t('showcase.selectHint')}</p>
      <ul className={styles.programs}>
        {PROGRAMS.map((p) => {
          const on = chosen.includes(p)
          return (
            <li key={p}>
              <span>{t(programKey(p))}</span>
              <Button
                variant={on ? 'secondary' : 'primary'}
                loading={busy === p}
                aria-pressed={on}
                onClick={() => toggle(p)}
              >
                {on ? t('showcase.remove') : t('showcase.add')}
              </Button>
            </li>
          )
        })}
      </ul>
      {failed && <p role="alert" className={styles.error}>{t('showcase.error')}</p>}
      <Button variant="secondary" onClick={() => ref.current?.close()}>{t('showcase.done')}</Button>
    </dialog>
  )
}

/** Витрина проектов для руководства: фильтры по направлению, этапу, баллу и отбор в программы. */
export default function Showcase() {
  const { t } = useI18n()
  const [direction, setDirection] = useState<'' | Direction>('')
  const [stage, setStage] = useState<StageFilter>('ALL')
  const [minScore, setMinScore] = useState('0')
  const [editing, setEditing] = useState<string | null>(null)
  const [overrides, setOverrides] = useState<Record<string, Project>>({})

  const key = `${direction}|${stage}|${minScore}`
  const { data, loading, error, reload } = useLoad(
    () =>
      showcase({
        direction: direction || undefined,
        stage: stage === 'ALL' ? undefined : stage,
        minScore: Number(minScore) || undefined,
      }),
    key,
  )

  const list = (data ?? []).map((p) => overrides[p.id] ?? p)
  const tabs: PillTab<StageFilter>[] = [
    { value: 'ALL', label: t('projects.all') },
    ...STAGES.map((s) => ({ value: s as StageFilter, label: t(stageKey(s)) })),
  ]
  const editingProject = list.find((p) => p.id === editing) ?? null

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('showcase.title')}</h1>

      <div className={styles.filters} role="group" aria-label={t('showcase.filters')}>
        <Select
          label={t('showcase.direction')}
          value={direction}
          onChange={(e) => setDirection(e.target.value as '' | Direction)}
        >
          <option value="">{t('showcase.directionAll')}</option>
          {DIRECTIONS.map((d) => <option key={d} value={d}>{t(directionKey(d))}</option>)}
        </Select>
        <Select label={t('showcase.minScore')} value={minScore} onChange={(e) => setMinScore(e.target.value)}>
          <option value="0">{t('showcase.scoreAny')}</option>
          <option value="50">{t('showcase.score50')}</option>
          <option value="75">{t('showcase.score75')}</option>
        </Select>
        <div className={styles.stageFilter}>
          <span className={styles.filterLabel}>{t('showcase.stage')}</span>
          <PillTabs quiet tabs={tabs} value={stage} onChange={setStage} aria-label={t('showcase.stage')} />
        </div>
      </div>

      {loading ? (
        <div className={styles.skeletons} aria-busy="true">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={96} radius={10} />)}
        </div>
      ) : error ? (
        <div className={styles.state}>
          <p role="alert">{t('mgmt.error')}</p>
          <Button variant="secondary" onClick={reload}>{t('projects.retry')}</Button>
        </div>
      ) : list.length === 0 ? (
        <div className={styles.state}><p className={styles.muted}>{t('showcase.empty')}</p></div>
      ) : (
        <>
          <p className={styles.muted} aria-live="polite">{t('showcase.found', { n: list.length })}</p>
          <ul className={styles.registry}>
            {list.map((p) => (
              <li key={p.id} className={styles.entry}>
                <DirectionTile direction={p.direction} size={40} />
                <div className={styles.entryMain}>
                  <h2 className={styles.entryTitle}>{p.title}</h2>
                  <p className={styles.muted}>
                    {t(directionKey(p.direction))}, {t(stageKey(p.stage))}{p.school ? `, ${p.school}` : ''}
                  </p>
                  <p className={styles.problem}>{p.problem}</p>
                  {(p.trackCompletedAt || (p.selectedPrograms ?? []).length > 0) && (
                    <div className={styles.badges}>
                      {p.trackCompletedAt && <Badge tone="info">{t('showcase.ready')}</Badge>}
                      {(p.selectedPrograms ?? []).map((pr) => (
                        <Badge key={pr} tone="success">{t(programKey(pr))}</Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div
                  className={styles.entryScore}
                  role="img"
                  aria-label={p.latestScore !== undefined ? `${t('projects.score')}: ${p.latestScore} / 100` : t('showcase.noScore')}
                >
                  <b className="tabular">{p.latestScore ?? '—'}</b>
                  {p.latestScore !== undefined && (
                    <i className={`${styles.tone} ${styles[scoreTone(p.latestScore)]}`} style={{ width: `${p.latestScore}%` }} />
                  )}
                </div>
                <Button variant="secondary" className={styles.entryAction} onClick={() => setEditing(p.id)}>
                  {t('showcase.select')}
                </Button>
              </li>
            ))}
          </ul>
          <p className={styles.muted}>{t('showcase.note')}</p>
        </>
      )}

      {editingProject && (
        <SelectDialog
          project={editingProject}
          onChange={(p) => setOverrides((o) => ({ ...o, [p.id]: p }))}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
