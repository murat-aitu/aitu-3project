import { useState } from 'react'
import { useAuth } from '../auth'
import type { DemoRole } from '../domain/types'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import { Avatar, Button, Card, LangSwitch, Logo, StairMark } from '../ui'
import styles from './Login.module.css'

const ROLES: Array<{ role: DemoRole; title: TranslationKey; hint: TranslationKey; sample: string }> = [
  { role: 'STUDENT', title: 'login.roleStudent', hint: 'login.roleStudentHint', sample: 'Алия Нурланова' },
  { role: 'MENTOR', title: 'login.roleMentor', hint: 'login.roleMentorHint', sample: 'Ерлан Бекметов' },
  { role: 'MANAGEMENT', title: 'login.roleManagement', hint: 'login.roleManagementHint', sample: 'Гульнара Ахметова' },
]

/** Экран входа. Демо-заглушка вместо SSO MyDU: кнопка MyDU раскрывает выбор роли. */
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
    <main className={styles.page}>
      <section className={styles.brand}>
        <div className={styles.owner}>
          <Logo size={32} />
          <span>Astana IT University</span>
        </div>
        <div className={styles.title}>
          <p className={styles.name}>{t('app.name')}</p>
          <p className={styles.tagline}>{t('login.tagline')}</p>
        </div>
        <StairMark size={320} accent className={styles.stairs} />
      </section>

      <section className={styles.panel} aria-labelledby="login-heading">
        <div className={styles.panelHead}>
          <a className={styles.back} href="#/landing">{t('login.back')}</a>
          <LangSwitch />
        </div>

        <h1 id="login-heading" className={styles.heading}>{t('login.heading')}</h1>

        <Button size="lg" className={styles.mydu} aria-expanded={demoOpen} onClick={() => setDemoOpen((v) => !v)}>
          {t('login.mydu')}
        </Button>

        {demoOpen && (
          <div className={styles.demo}>
            <p className={styles.note}>{t('login.demoNote')}</p>
            <ul className={styles.roles}>
              {ROLES.map(({ role, title, hint, sample }) => (
                <li key={role}>
                  <Card padding="none" className={styles.roleCard}>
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
                    </Button>
                  </Card>
                </li>
              ))}
            </ul>
            {failed && <p role="alert" className={styles.error}>{t('login.error')}</p>}
          </div>
        )}

        <a className={styles.external} href="#/external">{t('login.external')}</a>
        <p className={styles.ownerNote}>{t('app.owner')}</p>
      </section>
    </main>
  )
}
