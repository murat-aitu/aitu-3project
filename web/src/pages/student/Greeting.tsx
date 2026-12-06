import { useEffect, useState } from 'react'
import styles from './Projects.module.css'

const SCRIPT_FONT = "400 40px 'Bad Script'"
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const storeKey = (userId: string) => `greeting-written:${userId}`

function alreadyWritten(userId: string): boolean {
  try {
    return sessionStorage.getItem(storeKey(userId)) === '1'
  } catch {
    return false
  }
}

function markWritten(userId: string): void {
  try {
    sessionStorage.setItem(storeKey(userId), '1')
  } catch {
    // Хранилище закрыто: фраза просто напишется ещё раз
  }
}

/** Длительность письма: примерно 70 мс на букву, от 1,1 до 2,2 секунды. */
const writeMs = (text: string) => Math.min(2200, Math.max(1100, text.length * 70))

type Phase = 'still' | 'wait' | 'write'

/**
 * Приветствие рукописным шрифтом. При первом входе за сессию фраза «пишется» слева направо,
 * как «hello» на iPhone; затем проявляется строка контекста. Повторно не играет.
 */
export function Greeting({ userId, text, context }: { userId: string; text: string; context: string }) {
  const [phase, setPhase] = useState<Phase>(() =>
    userId && !reducedMotion() && !alreadyWritten(userId) ? 'wait' : 'still',
  )

  useEffect(() => {
    if (phase !== 'wait') return
    let cancelled = false
    const start = () => {
      if (cancelled) return
      markWritten(userId)
      setPhase('write')
    }
    // Ждём шрифт, чтобы буквы не сменились посреди письма; медленная сеть не держит дольше 800 мс
    Promise.race([document.fonts.load(SCRIPT_FONT, text), new Promise((r) => setTimeout(r, 800))]).then(start, start)
    return () => {
      cancelled = true
    }
  }, [phase, userId, text])

  return (
    <div
      className={styles.greeting}
      data-phase={phase}
      style={{ ['--write-ms' as string]: `${writeMs(text)}ms` }}
    >
      <h1 className={styles.script}>{text}</h1>
      <p className={styles.context} aria-live="polite">{context}</p>
    </div>
  )
}
