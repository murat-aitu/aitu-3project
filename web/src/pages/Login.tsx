import { useState } from 'react'
import { useAuth } from '../auth'
import type { DemoRole } from '../domain/types'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import { ChevronRightIcon } from '../layout/icons'
import { Avatar, Button, LangSwitch, Logo, StairMark } from '../ui'
import styles from './Login.module.css'

const ROLES: Array<{ role: DemoRole; title: TranslationKey; hint: TranslationKey; sample: string }> = [
  { role: 'STUDENT', title: 'login.roleStudent', hint: 'login.roleStudentHint', sample: 'Aliya Nurlanova' },
  { role: 'MENTOR', title: 'login.roleMentor', hint: 'login.roleMentorHint', sample: 'Yerlan Bekmetov' },
  { role: 'MANAGEMENT', title: 'login.roleManagement', hint: 'login.roleManagementHint', sample: 'Gulnara Akhmetova' },
]

/** Экран входа: белый лист, знак и название по центру, одно действие.
 *  Демо-заглушка вместо SSO MyDU: кнопка MyDU раскрывает выбор роли. */
export default function Login() {
  const { t } = useI18n()
  const { login } = useAuth()
  const [demoOpen, setDemoOpen] = useState(false)
  const [pending, setPending] = useState<DemoRole | null>(null)
  const [failed, setFailed] = useState(false)

  async function choose(role: DemoRole) {
    setPending(role)
    setFailed(false)
    try {
      await login(role)
    } catch {
      setFailed(true)
      setPending(null)
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.owner}>
          <Logo size={32} />
          <span>Astana IT University</span>
        </div>
        <LangSwitch />
      </header>

      <main className={styles.center} aria-labelledby="login-heading">
        <StairMark size={64} rise className={styles.mark} />
        <h1 id="login-heading" className={styles.name}>{t('app.name')}</h1>
        <p className={styles.tagline}>{t('login.tagline')}</p>

        <div className={styles.actions}>
          <Button size="lg" className={styles.mydu} aria-expanded={demoOpen} onClick={() => setDemoOpen((v) => !v)}>
            {t('login.mydu')}
          </Button>

          {/* Раскрытие по высоте через grid-template-rows: 0fr → 1fr */}
          <div className={styles.demo} data-open={demoOpen}>
            <div className={styles.demoInner} inert={!demoOpen}>
              <p className={styles.note}>{t('login.demoNote')}</p>
              <ul className={styles.roles}>
                {ROLES.map(({ role, title, hint, sample }) => (
                  <li key={role}>
                    <Button
                      variant="ghost"
                      size="lg"
                      className={styles.roleBtn}
                      loading={pending === role}
                      disabled={pending !== null}
                      onClick={() => choose(role)}
                    >
                      <Avatar name={sample} />
                      <span className={styles.roleText}>
                        <strong>{t(title)}</strong>
                        <span>{t(hint)}</span>
                      </span>
                      <span className={styles.chev}><ChevronRightIcon /></span>
                    </Button>
                  </li>
                ))}
              </ul>
              {failed && <p role="alert" className={styles.error}>{t('login.error')}</p>}
            </div>
          </div>

          <a className={styles.external} href="#/external">{t('login.external')}</a>
        </div>
      </main>

      <footer className={styles.foot}>
        <a className={styles.back} href="#/landing">{t('login.back')}</a>
        <span>{t('app.owner')}</span>
      </footer>
    </div>
  )
}
