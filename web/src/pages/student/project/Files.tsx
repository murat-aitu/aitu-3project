import { fileUrl } from '../../../api/attachments'
import type { AttachedFile } from '../../../domain/types'
import styles from './project.module.css'
import { fileSize } from './trackText'

/** Приложенные к заданию файлы. Ссылка есть, пока файл доступен в этом сеансе; иначе только имя. */
export function FileChips({ projectId, itemKey, files }: { projectId: string; itemKey: string; files: AttachedFile[] }) {
  if (files.length === 0) return null
  return (
    <ul className={styles.fileList}>
      {files.map((f) => {
        const url = fileUrl(projectId, itemKey, f.name)
        const label = `${f.name} (${fileSize(f.size)})`
        return (
          <li key={f.name} className={styles.fileChip}>
            {url ? <a href={url} target="_blank" rel="noreferrer" download={f.name}>{label}</a> : <span>{label}</span>}
          </li>
        )
      })}
    </ul>
  )
}
