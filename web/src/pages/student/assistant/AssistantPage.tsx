import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  EMPTY_DRAFT,
  assistChat,
  assistExtract,
  assistMarket,
  draftComplete,
  firstQuestion,
  type AssistReply,
  type Draft,
  type DraftField,
} from '../../../api/assist'
import { createProject } from '../../../api'
import { useAuth } from '../../../auth'
import { useMedia } from '../../../hooks/useMedia'
import { useViewState } from '../../../hooks/useViewState'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { navigate } from '../../../router/hash'
import { DraftCard } from './DraftCard'
import { HistoryDrawer, HistoryIcon, HistoryPanel, PlusBadge } from './HistoryPanel'
import {
  loadActive,
  loadChats,
  newChatId,
  saveActive,
  saveChats,
  type ChatMessage,
  type ChatRecord,
} from './chatStore'
import styles from './assistant.module.css'
import historyStyles from './history.module.css'

const FIELD_LABEL: Record<DraftField, TranslationKey> = {
  title: 'field.name',
  direction: 'field.direction',
  problem: 'field.problem',
  solution: 'field.solution',
  market: 'field.market',
  businessModel: 'field.businessModel',
  competitors: 'field.competitors',
}

const ACCEPT = '.pdf,.docx,.doc,.pptx,.ppt,.txt,.md'
const SIDEBAR_KEY = 'assist-sidebar-hidden'

/** Создание проекта через чат с ИИ-помощником. Чаты хранятся и видны в истории слева; форма остаётся запасным путём. */
export default function AssistantPage() {
  const { t } = useI18n()
  const { user } = useAuth()
  const uid = user?.id ?? 'anonymous'

  const [chats, setChats] = useState<ChatRecord[]>(() => loadChats(uid))
  // Возврат на экран открывает тот же чат, где вы были. Если его нет (новый чат без сообщений), откроется пустой.
  const [activeId, setActiveId] = useState<string>(() => {
    const saved = loadActive(uid)
    return saved && chats.some((c) => c.id === saved) ? saved : newChatId()
  })
  const [drawer, setDrawer] = useState(false)
  // Широкий экран: колонку истории можно спрятать, выбор запоминается
  const wide = useMedia('(min-width: 1360px)')
  const [hidden, setHidden] = useState(() => localStorage.getItem(SIDEBAR_KEY) === '1')

  useEffect(() => saveChats(uid, chats), [uid, chats])
  useEffect(() => saveActive(uid, activeId), [uid, activeId])

  const closeDrawer = useCallback(() => setDrawer(false), [])
  const setSidebarHidden = useCallback((value: boolean) => {
    setHidden(value)
    localStorage.setItem(SIDEBAR_KEY, value ? '1' : '0')
  }, [])
  const upsert = useCallback(
    (rec: ChatRecord) => setChats((list) => [rec, ...list.filter((c) => c.id !== rec.id)]),
    [],
  )
  /** Проект сохранён: чат больше не нужен в истории, проект живёт в «Мои проекты». */
  const dropSaved = useCallback((id: string) => setChats((list) => list.filter((c) => c.id !== id)), [])

  const canNew = chats.some((c) => c.id === activeId)

  function select(id: string) {
    setActiveId(id)
    setDrawer(false)
  }

  function startNew() {
    if (!canNew) return
    setActiveId(newChatId())
    setDrawer(false)
  }

  function remove(id: string) {
    setChats((list) => list.filter((c) => c.id !== id))
    if (id === activeId) setActiveId(newChatId())
  }

  const panel = (kind: 'close' | 'collapse') => (
    <HistoryPanel
      chats={chats}
      activeId={activeId}
      onSelect={select}
      onNew={startNew}
      onDelete={remove}
      newDisabled={!canNew}
      onClose={kind === 'close' ? closeDrawer : () => setSidebarHidden(true)}
      closeKind={kind}
    />
  )

  return (
    <>
      <aside className={historyStyles.sidebar} data-collapsed={hidden || undefined} aria-label={t('assist.history')}>
        {panel('collapse')}
      </aside>
      <HistoryDrawer open={drawer} onClose={closeDrawer}>
        {panel('close')}
      </HistoryDrawer>
      <ChatView
        key={activeId}
        id={activeId}
        initial={chats.find((c) => c.id === activeId)}
        onChange={upsert}
        onSaved={dropSaved}
        onOpenHistory={() => (wide ? setSidebarHidden(false) : setDrawer(true))}
        onNewChat={startNew}
        canNew={canNew}
        toolbarShown={wide && hidden}
      />
    </>
  )
}

/** Начальное состояние чата из хранилища. Если ответ помощника не успел прийти (ушли с экрана), сообщаем об этом. */
function restore(chat: ChatRecord | undefined, interrupted: string) {
  const messages: ChatMessage[] = chat ? [...chat.messages] : []
  const last = messages[messages.length - 1]
  if (last && last.from === 'user') {
    messages.push({ id: Math.max(...messages.map((m) => m.id)) + 1, from: 'bot', text: interrupted })
  }
  return {
    messages,
    draft: chat?.draft ?? EMPTY_DRAFT,
    aiFields: new Set<DraftField>(chat?.aiFields),
    edited: new Set<DraftField>(chat?.edited),
    estimated: new Set<DraftField>(chat?.estimated),
    cardAt: chat?.cardAt ?? null,
  }
}

function ChatView({
  id,
  initial,
  onChange,
  onSaved,
  onOpenHistory,
  onNewChat,
  canNew,
  toolbarShown,
}: {
  id: string
  initial: ChatRecord | undefined
  onChange: (rec: ChatRecord) => void
  onSaved: (id: string) => void
  onOpenHistory: () => void
  onNewChat: () => void
  canNew: boolean
  /** Широкий экран со спрятанной колонкой: кнопки истории переезжают над чат. */
  toolbarShown: boolean
}) {
  const { t } = useI18n()
  const { user } = useAuth()
  const reduceMotion = useMedia('(prefers-reduced-motion: reduce)')

  const [start] = useState(() => restore(initial, t('assist.error')))
  const [messages, setMessages] = useState<ChatMessage[]>(start.messages)
  const [draft, setDraft] = useState<Draft>(start.draft)
  const [aiFields, setAiFields] = useState<Set<DraftField>>(start.aiFields)
  const [edited, setEdited] = useState<Set<DraftField>>(start.edited)
  // Сколько сообщений было, когда появилась карточка: новые сообщения идут уже под ней.
  const [cardAt, setCardAt] = useState<number | null>(start.cardAt)
  const [estimated, setEstimated] = useState<Set<DraftField>>(start.estimated)
  // Набранный, но не отправленный текст переживает уход на другой экран и возврат
  const [input, setInput] = useViewState<string>(`assist-input:${id}`, '')
  const [thinking, setThinking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const idRef = useRef(start.messages.reduce((max, m) => Math.max(max, m.id), 0))
  const fileRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  /** Число сообщений сразу после последнего push (state обновится только к следующему рендеру). */
  const countRef = useRef(start.messages.length)
  const dockRef = useRef<HTMLDivElement>(null)
  /** Где было поле ввода до первого сообщения (для анимации спуска вниз). */
  const flipFrom = useRef<number | null>(null)
  const firstScroll = useRef(true)
  const cardWasShown = useRef(start.cardAt !== null)
  const mounted = useRef(false)
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })

  const started = messages.length > 0
  const cardShown = cardAt !== null

  function showCard() {
    setCardAt((at) => at ?? countRef.current)
  }

  // Любое изменение чата сразу попадает в историю. Первый запуск (восстановление) ничего не пишет.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (messages.length === 0) return
    onChangeRef.current({
      id,
      updatedAt: Date.now(),
      messages,
      draft,
      aiFields: [...aiFields],
      edited: [...edited],
      estimated: [...estimated],
      cardAt,
    })
  }, [id, messages, draft, aiFields, edited, estimated, cardAt])

  useEffect(() => {
    if (!started) return
    const instant = firstScroll.current || reduceMotion
    firstScroll.current = false
    endRef.current?.scrollIntoView({ block: 'end', behavior: instant ? 'auto' : 'smooth' })
  }, [messages.length, thinking, started, reduceMotion])

  // Карточка появилась: показываем её начало, а не кнопки внизу. При восстановлении чата не прокручиваем.
  useEffect(() => {
    if (cardShown && !cardWasShown.current) {
      cardRef.current?.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' })
    }
    cardWasShown.current = cardShown
  }, [cardShown, reduceMotion])

  // Поле ввода растёт вместе с текстом (до шести строк, дальше прокрутка внутри).
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [input])

  // Первое сообщение: поле ввода с кнопками опускается из центра вниз (FLIP через transform).
  useLayoutEffect(() => {
    const el = dockRef.current
    const from = flipFrom.current
    flipFrom.current = null
    if (!started || !el || from === null || reduceMotion) return
    const dy = from - el.getBoundingClientRect().top
    if (Math.abs(dy) < 2) return
    el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], {
      duration: 500,
      easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
    })
  }, [started, reduceMotion])

  const push = (m: Omit<ChatMessage, 'id'>) => {
    if (countRef.current === 0) flipFrom.current = dockRef.current?.getBoundingClientRect().top ?? null
    countRef.current += 1
    setMessages((list) => [...list, { ...m, id: ++idRef.current }])
  }

  /** Применяет ответ помощника: текст, заполненные поля, предложение для поля. */
  function apply(reply: AssistReply) {
    const patch: Partial<Draft> = {}
    for (const [k, v] of Object.entries(reply.patch ?? {}) as [DraftField, string][]) {
      if (v && !edited.has(k)) Object.assign(patch, { [k]: v })
    }
    const nextDraft = { ...draft, ...patch }
    setDraft(nextDraft)
    const patched = Object.keys(patch) as DraftField[]
    setAiFields((s) => new Set([...s, ...patched]))
    setEstimated((s) => new Set([...s].filter((f) => !patched.includes(f))))
    const s = reply.suggest
    push({
      from: 'bot',
      text: reply.text ?? (reply.key ? t(reply.key, reply.params) : ''),
      note: reply.noteKey ? t(reply.noteKey) : undefined,
      suggest: s
        ? { field: s.field, value: s.value ?? (s.valueKey ? t(s.valueKey, s.params) : '') }
        : undefined,
    })
    if (draftComplete(nextDraft)) showCard()
  }

  async function run(task: () => Promise<AssistReply>) {
    setThinking(true)
    try {
      apply(await task())
    } catch {
      push({ from: 'bot', text: t('assist.error') })
    } finally {
      setThinking(false)
    }
  }

  function send(e?: FormEvent) {
    e?.preventDefault()
    const text = input.trim()
    if (!text || thinking) return
    setInput('')
    push({ from: 'user', text })
    void run(() => assistChat({ message: text, draft }))
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e)
  }

  function onFile(file: File | undefined) {
    if (!file || thinking) return
    push({ from: 'user', text: file.name, file: true })
    void run(() => assistExtract(file))
    if (fileRef.current) fileRef.current.value = ''
  }

  function askMarket() {
    if (thinking) return
    push({ from: 'user', text: t('assist.chipMarket') })
    void run(() => assistMarket({ draft }))
  }

  function askHelp() {
    if (thinking) return
    push({ from: 'user', text: t('assist.chipHelp') })
    push({ from: 'bot', text: `${t('assist.help')}\n\n${t(firstQuestion(draft))}` })
    inputRef.current?.focus()
  }

  function applySuggest(msgId: number) {
    const m = messages.find((x) => x.id === msgId)
    if (!m?.suggest) return
    const { field, value } = m.suggest
    const nextDraft = { ...draft, [field]: value }
    setDraft(nextDraft)
    setAiFields((s) => new Set(s).add(field))
    setEstimated((s) => new Set(s).add(field))
    setEdited((s) => {
      const n = new Set(s)
      n.delete(field)
      return n
    })
    setMessages((list) =>
      list.map((x) => (x.id === msgId && x.suggest ? { ...x, suggest: { ...x.suggest, applied: true } } : x)),
    )
    if (draftComplete(nextDraft)) showCard()
  }

  function editField(field: DraftField, value: string) {
    setDraft((d) => ({ ...d, [field]: value }))
    setEdited((s) => new Set(s).add(field))
    setEstimated((s) => {
      const n = new Set(s)
      n.delete(field)
      return n
    })
    setAiFields((s) => {
      const n = new Set(s)
      n.delete(field)
      return n
    })
  }

  async function save() {
    if (!user) return
    setSaving(true)
    setSaveFailed(false)
    try {
      const saved = await createProject({
        title: draft.title.trim(),
        direction: draft.direction as Exclude<Draft['direction'], ''>,
        problem: draft.problem.trim(),
        solution: draft.solution.trim(),
        market: draft.market.trim(),
        businessModel: draft.businessModel.trim(),
        competitors: draft.competitors.trim(),
        team: [{ userId: user.id, fullName: user.fullName, roleInTeam: t('team.leader') }],
        openForInvestors: false,
        ownerId: user.id,
        stage: 'IDEA',
        school: user.school,
      })
      onSaved(id)
      navigate(`/student/projects/${saved.id}`)
    } catch {
      setSaveFailed(true)
      setSaving(false)
    }
  }

  const heading = t('assist.heading')

  function renderMessage(m: ChatMessage) {
    if (m.from === 'user') {
      return (
        <li key={m.id} className={styles.user}>
          {m.file && <FileIcon />}
          <span>{m.text}</span>
        </li>
      )
    }
    return (
      <li key={m.id} className={styles.bot}>
        <p className={styles.botText}>{m.text}</p>
        {m.note && <p className={styles.note}>{m.note}</p>}
        {m.suggest && (
          <div className={styles.suggest}>
            <p className={styles.suggestText}>{m.suggest.value}</p>
            <button
              type="button"
              className={styles.chip}
              disabled={m.suggest.applied}
              onClick={() => applySuggest(m.id)}
            >
              {m.suggest.applied
                ? t('assist.inserted')
                : t('assist.insert', { field: t(FIELD_LABEL[m.suggest.field]) })}
            </button>
          </div>
        )}
      </li>
    )
  }

  const thinkingRow = thinking && (
    <li className={styles.bot} aria-label={t('assist.thinking')}>
      <span className={styles.dots} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </li>
  )

  return (
    <div className={styles.page} data-started={started || undefined}>
      <div className={historyStyles.toolbar} data-show={toolbarShown || undefined}>
        <button
          type="button"
          className={historyStyles.tool}
          onClick={onOpenHistory}
          aria-label={t('assist.history')}
          title={t('assist.history')}
        >
          <HistoryIcon />
        </button>
        <button
          type="button"
          className={historyStyles.toolNew}
          onClick={onNewChat}
          disabled={!canNew}
          aria-label={t('assist.newChat')}
          title={t('assist.newChat')}
        >
          <PlusBadge size={36} />
        </button>
      </div>

      {!started ? (
        <h1 className={styles.heading} aria-label={heading}>
          {heading.split(' ').map((w, i) => (
            <span key={i} className={styles.word} style={{ '--i': i } as CSSProperties} aria-hidden="true">
              {w}
            </span>
          ))}
        </h1>
      ) : (
        <div className={styles.chat}>
          <h1 className={styles.srOnly}>{t('form.titleNew')}</h1>
          <ol className={styles.thread} aria-live="polite">
            {(cardAt === null ? messages : messages.slice(0, cardAt)).map(renderMessage)}
            {cardAt === null && thinkingRow}
          </ol>
          {cardAt !== null && (
            <>
              <div ref={cardRef} className={styles.cardAnchor}>
                <DraftCard
                  draft={draft}
                  aiFields={aiFields}
                  estimated={estimated}
                  onChange={editField}
                  onSave={save}
                  onContinue={() => inputRef.current?.focus()}
                  saving={saving}
                  saveFailed={saveFailed}
                />
              </div>
              <ol className={styles.thread} aria-live="polite">
                {messages.slice(cardAt).map(renderMessage)}
                {thinkingRow}
              </ol>
            </>
          )}
          <div ref={endRef} className={styles.end} />
        </div>
      )}

      <div ref={dockRef} className={styles.dock}>
        <div className={styles.chips}>
          <button type="button" className={styles.chip} onClick={() => fileRef.current?.click()} disabled={thinking}>
            <FileIcon />
            {t('assist.chipFile')}
          </button>
          <button type="button" className={styles.chip} onClick={askMarket} disabled={thinking}>
            {t('assist.chipMarket')}
          </button>
          {!started && (
            <button type="button" className={styles.chip} onClick={askHelp}>
              {t('assist.chipHelp')}
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          className={styles.srOnly}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <form className={styles.composer} onSubmit={send}>
          <label htmlFor="assist-input" className={styles.srOnly}>
            {t('assist.inputLabel')}
          </label>
          <textarea
            id="assist-input"
            ref={inputRef}
            rows={1}
            className={styles.input}
            placeholder={t('assist.placeholder')}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            maxLength={4000}
          />
          <button
            type="submit"
            className={styles.send}
            disabled={!input.trim() || thinking}
            aria-label={t('assist.send')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        </form>
        {!started && (
          <div className={styles.notes}>
            <p>{t('assist.lead')}</p>
            <p>{t('assist.rule1')}</p>
          </div>
        )}
        <a className={styles.manual} href="#/student/projects/new/form">
          {t('assist.manual')}
        </a>
      </div>
    </div>
  )
}

function FileIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8L14 3.5Z" />
      <path d="M14 3.5V8h4.5M9 13h6M9 16.5h4" />
    </svg>
  )
}
