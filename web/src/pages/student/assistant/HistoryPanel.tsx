import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { Button } from '../../../ui'
import { chatTitle, groupChats, type ChatRecord } from './chatStore'
import styles from './history.module.css'

const GROUP_LABEL = {
  today: 'assist.today',
  yesterday: 'assist.yesterday',
  earlier: 'assist.earlier',
} as const satisfies Record<string, TranslationKey>

const icon = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const PlusIcon = () => (
  <svg {...icon}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)

export const HistoryIcon = () => (
  <svg {...icon}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </svg>
)

const TrashIcon = () => (
  <svg {...icon}>
    <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5" />
  </svg>
)

/** Выдвижная панель истории для узких экранов: затемнение, Escape и клик по фону закрывают её. */
export function HistoryDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div className={open ? styles.open : undefined}>
      <div className={styles.scrim} onClick={onClose} aria-hidden="true" />
      <div className={styles.drawer} role="dialog" aria-modal="true" aria-label={t('assist.history')}>
        <div className={styles.drawerHead}>
          <span>{t('assist.history')}</span>
          <button type="button" ref={closeRef} className={styles.close} aria-label={t('assist.closeHistory')} onClick={onClose}>
            <svg {...icon}>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Список прошлых чатов с кнопкой «Новый чат»: слева постоянная колонка или выдвижная панель. */
export function HistoryPanel({
  chats,
  activeId,
  onSelect,
  onNew,
  onDelete,
  newDisabled,
}: {
  chats: ChatRecord[]
  activeId: string
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  newDisabled: boolean
}) {
  const { t } = useI18n()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const groups = groupChats(chats)

  return (
    <div className={styles.panel}>
      <Button variant="secondary" size="lg" className={styles.newChat} onClick={onNew} disabled={newDisabled}>
        <PlusIcon />
        {t('assist.newChat')}
      </Button>

      {groups.length === 0 ? (
        <p className={styles.empty}>{t('assist.historyEmpty')}</p>
      ) : (
        <nav className={styles.groups} aria-label={t('assist.history')}>
          {groups.map(({ key, items }) => (
            <section key={key} className={styles.group}>
              <h2 className={styles.groupTitle}>{t(GROUP_LABEL[key])}</h2>
              <ul className={styles.list}>
                {items.map((c) => {
                  const active = c.id === activeId
                  if (confirmId === c.id) {
                    return (
                      <li key={c.id} className={styles.confirm}>
                        <span>{t('assist.deleteAsk')}</span>
                        <span className={styles.confirmActions}>
                          <button
                            type="button"
                            className={styles.danger}
                            onClick={() => {
                              setConfirmId(null)
                              onDelete(c.id)
                            }}
                          >
                            {t('btn.delete')}
                          </button>
                          <button type="button" className={styles.plain} onClick={() => setConfirmId(null)}>
                            {t('btn.cancel')}
                          </button>
                        </span>
                      </li>
                    )
                  }
                  return (
                    <li key={c.id} className={styles.row} data-active={active || undefined}>
                      <button
                        type="button"
                        className={styles.item}
                        aria-current={active ? 'true' : undefined}
                        onClick={() => onSelect(c.id)}
                      >
                        <span className={styles.itemTitle}>{chatTitle(c)}</span>
                      </button>
                      <button
                        type="button"
                        className={styles.trash}
                        aria-label={t('assist.deleteChat')}
                        title={t('assist.deleteChat')}
                        onClick={() => setConfirmId(c.id)}
                      >
                        <TrashIcon />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </nav>
      )}
    </div>
  )
}
