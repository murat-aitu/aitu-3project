import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { useI18n } from '../../i18n'
import type { TranslationKey } from '../../i18n/ru'
import { Button, ButtonLink, Ladder, LangSwitch, Logo, StairMark } from '../../ui'
import { cx } from '../../ui/cx'
import { IdeaFrame, PitchFrame, ReviewFrame, TrackFrame } from './Frames'
import styles from './Landing.module.css'

const FRAMES = [IdeaFrame, ReviewFrame, TrackFrame, PitchFrame]
const STAGES = ['IDEA', 'VALIDATION', 'MVP', 'PITCH'] as const
const STEPS: Array<[TranslationKey, TranslationKey]> = [
  ['landing.step1Title', 'landing.step1Text'],
  ['landing.step2Title', 'landing.step2Text'],
  ['landing.step3Title', 'landing.step3Text'],
  ['landing.step4Title', 'landing.step4Text'],
]
const ROLES: Array<[TranslationKey, TranslationKey]> = [
  ['login.roleStudent', 'landing.roleStudent'],
  ['login.roleMentor', 'landing.roleMentor'],
  ['login.roleManagement', 'landing.roleManagement'],
]
const INSIDE: Array<[TranslationKey, TranslationKey]> = [
  ['landing.inside1', 'landing.inside1Text'],
  ['landing.inside2', 'landing.inside2Text'],
  ['landing.inside3', 'landing.inside3Text'],
]
const SIGN_IN = '#/login'

/** Фрагмент на телефоне оживает, когда до него доехали прокруткой, а не при загрузке страницы.
 *  Место под него занято сразу (страница не прыгает), но содержимое пересоздаётся в момент появления:
 *  так кольца заполняются, полосы растут, число считается именно на глазах. Только `transform` и `opacity`. */
function Reveal({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setSeen(true)
        io.disconnect()
      },
      { threshold: 0.45 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen])

  return (
    <div ref={ref} className={className} data-seen={seen} aria-hidden="true">
      <Fragment key={String(seen)}>{children}</Fragment>
    </div>
  )
}

/** Рекламная страница платформы. Одно событие загрузки: ступени первого экрана вырастают.
 *  Ниже путь из четырёх шагов: рамка с фрагментом продукта стоит, шаги прокручиваются. */
export default function Landing() {
  const { t } = useI18n()
  const stageNames = STAGES.map((s) => t(`stage.${s}`))
  const [active, setActive] = useState(0)
  /** Рамки монтируются при первом показе: кольца и полосы заполняются, когда их видно. */
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]))
  const [scrolled, setScrolled] = useState(false)
  const stepRefs = useRef<Array<HTMLElement | null>>([])
  const pathRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const i = Number((e.target as HTMLElement).dataset.step)
          setActive(i)
          setSeen((s) => (s.has(i) ? s : new Set(s).add(i)))
        }
      },
      // Активен шаг, который пересекает середину экрана
      { rootMargin: '-50% 0px -50% 0px' },
    )
    stepRefs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <div className={styles.page}>
      <header className={cx(styles.header, scrolled && styles.scrolled)}>
        <div className={styles.headerInner}>
          <div className={styles.brand}>
            <span className={styles.owner}>
              <Logo size={30} />
              <span className={styles.ownerName}>Astana IT University</span>
            </span>
            <span className={styles.sep} aria-hidden="true" />
            <span className={styles.product}>
              <StairMark size={22} />
              {t('app.name')}
            </span>
          </div>
          <div className={styles.headerActions}>
            <LangSwitch />
            <ButtonLink variant="secondary" href={SIGN_IN}>{t('landing.signIn')}</ButtonLink>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="landing-title">
          <div className={styles.heroText}>
            <p className={styles.word} lang="kk">{t('app.name')}</p>
            <h1 id="landing-title" className={styles.title}>{t('landing.heroTitle')}</h1>
            <p className={styles.lead}>{t('landing.heroLead')}</p>
            <div className={styles.actions}>
              <ButtonLink size="lg" href={SIGN_IN}>{t('login.mydu')}</ButtonLink>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => pathRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >
                {t('landing.how')}
              </Button>
            </div>
          </div>

          <div className={styles.stairs} role="img" aria-label={t('landing.stairsAlt')}>
            {stageNames.map((name, i) => (
              <div key={name} className={styles.stair} style={{ ['--i' as string]: i }}>
                <span className={styles.block}>
                  <span className={styles.stairName} aria-hidden="true">{name}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section ref={pathRef} className={styles.path} aria-labelledby="landing-path">
          <div className={styles.sectionHead}>
            <h2 id="landing-path" className={styles.h2}>{t('landing.pathTitle')}</h2>
            <p className={styles.sectionLead}>{t('landing.pathLead')}</p>
          </div>

          <div className={styles.pathGrid}>
            <div className={styles.frameCol}>
              <div className={styles.frame}>
                {FRAMES.map((Frame, i) => (
                  <div key={i} className={cx(styles.slot, i === active && styles.slotOn)} aria-hidden={i !== active} inert={i !== active}>
                    {seen.has(i) && <Frame />}
                  </div>
                ))}
              </div>
            </div>

            <ol className={styles.steps}>
              {STEPS.map(([title, text], i) => {
                const Frame = FRAMES[i]
                return (
                  <li
                    key={title}
                    ref={(el) => {
                      stepRefs.current[i] = el
                    }}
                    data-step={i}
                    className={cx(styles.step, i === active && styles.stepOn)}
                  >
                    <Ladder steps={stageNames} current={i} label={t('landing.pathTitle')} />
                    <h3 className={styles.stepTitle}>{t(title)}</h3>
                    <p className={styles.stepText}>{t(text)}</p>
                    <Reveal className={styles.inlineFrame}>
                      <Frame />
                    </Reveal>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>

        <section className={styles.roles} aria-labelledby="landing-roles">
          <h2 id="landing-roles" className={styles.h2}>{t('landing.rolesTitle')}</h2>
          <ul className={styles.columns}>
            {ROLES.map(([name, text]) => (
              <li key={name}>
                <h3 className={styles.colTitle}>{t(name)}</h3>
                <p className={styles.colText}>{t(text)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.inside} aria-labelledby="landing-inside">
          <div className={styles.insideInner}>
            <h2 id="landing-inside" className={styles.h2}>{t('landing.insideTitle')}</h2>
            <ul className={styles.columns}>
              {INSIDE.map(([name, text]) => (
                <li key={name}>
                  <h3 className={styles.colTitle}>{t(name)}</h3>
                  <p className={styles.colText}>{t(text)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.final} aria-labelledby="landing-final">
          <StairMark size={64} className={styles.finalMark} />
          <h2 id="landing-final" className={styles.finalTitle}>{t('landing.finalTitle')}</h2>
          <p className={styles.sectionLead}>{t('landing.finalText')}</p>
          <ButtonLink size="lg" href={SIGN_IN}>{t('landing.start')}</ButtonLink>
        </section>
      </main>

      <footer className={styles.footer}>
        <span className={styles.owner}>
          <Logo size={24} />
          {t('app.owner')}
        </span>
        <span>© 2026 Astana IT University</span>
      </footer>
    </div>
  )
}
