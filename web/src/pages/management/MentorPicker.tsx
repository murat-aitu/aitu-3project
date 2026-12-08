import { useState } from 'react'
import { assignMentor } from '../../api'
import { MENTOR_LIMIT, type MentorLoad } from '../../domain/mentors'
import type { Project } from '../../domain/types'
import { useI18n } from '../../i18n'
import { Button, Select } from '../../ui'
import styles from './Management.module.css'

/**
 * Выбор ментора и кнопка назначения. По умолчанию выбран предложенный (или текущий) ментор,
 * полностью загруженные недоступны. После назначения отдаёт обновлённый проект.
 */
export function MentorPicker({
  project,
  mentors,
  initial,
  action,
  onDone,
}: {
  project: Project
  mentors: MentorLoad[]
  initial?: string
  action: 'assign' | 'change'
  onDone: (p: Project) => void
}) {
  const { t } = useI18n()
  const [chosen, setChosen] = useState(initial ?? project.mentorId ?? '')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const same = chosen === project.mentorId

  async function save() {
    if (!chosen || same) return
    setBusy(true)
    setFailed(false)
    try {
      onDone(await assignMentor(project.id, chosen))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.picker}>
      <Select label={t('as.mentor')} value={chosen} onChange={(e) => setChosen(e.target.value)}>
        {!chosen && <option value="">{t('as.choose')}</option>}
        {mentors.map((m) => (
          <option key={m.user.id} value={m.user.id} disabled={m.load >= MENTOR_LIMIT && m.user.id !== project.mentorId}>
            {t('as.option', { name: m.user.fullName, n: m.load, max: MENTOR_LIMIT })}
          </option>
        ))}
      </Select>
      <Button loading={busy} disabled={!chosen || same} onClick={save}>
        {action === 'assign' ? t('as.assign') : t('as.change')}
      </Button>
      {failed && <p role="alert" className={styles.error}>{t('as.error')}</p>}
    </div>
  )
}
