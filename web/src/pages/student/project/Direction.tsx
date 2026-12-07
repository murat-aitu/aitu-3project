import { useRef, useState, type FormEvent } from 'react'
import { rememberFiles } from '../../../api/attachments'
import { hasAttachment, levelOf, MAX_FILE_MB, MAX_FILES, NOTE_MIN_CHARS, RUNGS, rungDone, type Rung } from '../../../domain/track'
import type { EvidenceInput } from '../../../domain/trackFlow'
import type { AttachedFile, Project, Stage } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { Button, TextArea } from '../../../ui'
import { cx } from '../../../ui/cx'
import { FileChips } from './Files'
import styles from './project.module.css'
import { fileSize } from './trackText'

const RUNG_LIST: Rung[] = [1, 2, 3]

/** Шкала уровня: три растущие ступени, закрашены пройденные (тот же мотив, что знак и лесенка этапов). */
export function LevelSteps({ level, size = 'md' }: { level: number; size?: 'sm' | 'md' }) {
  return (
    <span className={cx(styles.steps, size === 'sm' && styles.stepsSm)} aria-hidden="true">
      {RUNG_LIST.map((r) => (
        <i key={r} className={cx(styles.step, r <= level && styles.stepOn)} />
      ))}
    </span>
  )
}

interface Props {
  project: Project
  stage: Stage
  /** Только просмотр (ментор, пройденный этап). */
  readOnly?: boolean
  /** Сохранить доказательство; true, если сохранилось. */
  onSave?: (stage: Stage, input: EvidenceInput) => Promise<boolean>
}

/**
 * Направление этапа: уровень готовности, три ступени рубрики и доказательство студента.
 * Студент открывает форму у любой невыполненной ступени, которую подтверждают описанием или вложением.
 */
export function Direction({ project, stage, readOnly, onSave }: Props) {
  const { t } = useI18n()
  const level = levelOf(project, stage)
  const evidence = project.evidence?.[stage]
  const [claim, setClaim] = useState<Rung | null>(null)
  const nextRung = RUNG_LIST.find((r) => !rungDone(project, stage, r))
  // Заявлен уровень выше засчитанного: не хватает ссылки или файла
  const short = evidence && evidence.claim > level && RUNGS[stage][evidence.claim - 1] !== 'mentor' && !hasAttachment(evidence)

  return (
    <div className={styles.dir}>
      <div className={styles.dirHead}>
        <LevelSteps level={level} />
        <span className={styles.dirName}>{t(`track.dir.${stage}` as TranslationKey)}</span>
        <span className={styles.dirLevel}>{t('track.level', { n: level })}</span>
      </div>

      <ol className={styles.rungs}>
        {RUNG_LIST.map((r) => {
          const proof = RUNGS[stage][r - 1]
          const done = rungDone(project, stage, r)
          const isNext = !readOnly && r === nextRung
          const canPick = !readOnly && !done && (proof === 'text' || proof === 'attachment')
          const how =
            proof === 'auto' && !done ? t(`track.autoHint.${stage}` as TranslationKey) : t(`track.how.${proof}` as TranslationKey)
          return (
            <li key={r} className={cx(styles.rung, done && styles.rungDone, isNext && styles.rungNext)}>
              <span className={styles.rungMark} aria-hidden="true">{done ? '✓' : r}</span>
              <span className={styles.rungBody}>
                <span className={styles.rungText}>
                  {t(`track.rung.${stage}.${r}` as TranslationKey)}
                  {isNext && <span className={styles.rungTag}>{t('track.next')}</span>}
                </span>
                <span className={styles.rungHow}>{done ? t('track.counted') : how}</span>
              </span>
              {canPick && claim !== r && (
                <button type="button" className={styles.itemLink} onClick={() => setClaim(r)}>
                  {t('track.pick')}
                </button>
              )}
            </li>
          )
        })}
      </ol>

      {claim !== null && onSave ? (
        <EvidenceForm
          project={project}
          stage={stage}
          claim={claim}
          onSave={onSave}
          onClose={() => setClaim(null)}
        />
      ) : (
        evidence && (
          <div className={styles.proof}>
            <p className={styles.proofTitle}>
              {t('track.evidence.yours')}
              {!readOnly && onSave && (
                <button type="button" className={styles.itemLink} onClick={() => setClaim(evidence.claim)}>
                  {t('track.evidence.edit')}
                </button>
              )}
            </p>
            <p className={styles.proofText}>{evidence.text}</p>
            <FileChips projectId={project.id} itemKey={stage} files={evidence.files} />
            {short && <p className={styles.proofShort}>{t('track.evidence.short', { claim: evidence.claim, n: level })}</p>}
          </div>
        )
      )}
    </div>
  )
}

function EvidenceForm({
  project,
  stage,
  claim,
  onSave,
  onClose,
}: {
  project: Project
  stage: Stage
  claim: Rung
  onSave: (stage: Stage, input: EvidenceInput) => Promise<boolean>
  onClose: () => void
}) {
  const { t } = useI18n()
  const old = project.evidence?.[stage]
  const [text, setText] = useState(old?.text ?? '')
  const [kept, setKept] = useState<AttachedFile[]>(old?.files ?? [])
  const [picked, setPicked] = useState<File[]>([])
  const [fileError, setFileError] = useState<string | null>(null)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const ok = text.trim().length >= NOTE_MIN_CHARS
  const total = kept.length + picked.length

  function pick(list: FileList | null) {
    if (!list) return
    setFileError(null)
    const next = [...picked]
    for (const f of Array.from(list)) {
      if (f.size > MAX_FILE_MB * 1024 * 1024) {
        setFileError(t('track.files.tooBig', { name: f.name, n: MAX_FILE_MB }))
        continue
      }
      if (kept.length + next.length >= MAX_FILES) {
        setFileError(t('track.files.tooMany', { n: MAX_FILES }))
        break
      }
      if (!next.some((x) => x.name === f.name) && !kept.some((x) => x.name === f.name)) next.push(f)
    }
    setPicked(next)
    if (input.current) input.current.value = ''
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (!ok) return
    setBusy(true)
    const files = [...kept, ...picked.map((f) => ({ name: f.name, size: f.size }))]
    const saved = await onSave(stage, { claim, text: text.trim(), files })
    setBusy(false)
    if (saved) {
      rememberFiles(project.id, stage, picked)
      onClose()
    }
  }

  const chip = (name: string, size: number, remove: () => void) => (
    <li key={name} className={styles.fileChip}>
      <span>{name} ({fileSize(size)})</span>
      <button type="button" aria-label={t('track.files.remove', { name })} onClick={remove}>×</button>
    </li>
  )

  return (
    <form className={styles.proofForm} onSubmit={submit} noValidate>
      <p className={styles.formFor}>{t(`track.rung.${stage}.${claim}` as TranslationKey)}</p>
      <TextArea
        label={t('track.evidence.label')}
        hint={t(`track.evidence.hint.${stage}` as TranslationKey)}
        error={tried && !ok ? t('track.evidence.error', { n: NOTE_MIN_CHARS }) : undefined}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={600}
        autoFocus
      />
      <div className={styles.attach}>
        <p className={styles.attachTitle}>{t('track.files.label')}</p>
        <p className={styles.attachHint}>{t('track.files.hint', { max: MAX_FILES, mb: MAX_FILE_MB })}</p>
        {total > 0 && (
          <ul className={styles.fileList}>
            {kept.map((f) => chip(f.name, f.size, () => setKept(kept.filter((x) => x !== f))))}
            {picked.map((f) => chip(f.name, f.size, () => setPicked(picked.filter((x) => x !== f))))}
          </ul>
        )}
        <input ref={input} type="file" multiple hidden onChange={(e) => pick(e.target.files)} />
        {total < MAX_FILES && (
          <button type="button" className={styles.attachBtn} onClick={() => input.current?.click()}>
            {t('track.files.add')}
          </button>
        )}
        {fileError && <p role="alert" className={styles.attachError}>{fileError}</p>}
      </div>
      <div className={styles.proofActions}>
        <Button type="submit" loading={busy}>{t('track.evidence.save')}</Button>
        <Button type="button" variant="secondary" onClick={onClose}>{t('track.evidence.cancel')}</Button>
      </div>
      <p className={styles.caption}>{t('track.evidence.demo')}</p>
    </form>
  )
}
