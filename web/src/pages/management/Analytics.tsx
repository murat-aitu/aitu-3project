import { useState, type CSSProperties } from 'react'
import { getAnalytics } from '../../api'
import {
  PERIODS,
  STALE_DAYS,
  WAIT_LIMIT_DAYS,
  type Analytics as Data,
  type AttentionGroup,
  type FunnelStep,
  type Period,
} from '../../domain/analytics'
import { directionKey, programKey, stageKey } from '../../domain/labels'
import { useLoad } from '../../hooks/useLoad'
import { useViewState } from '../../hooks/useViewState'
import { useI18n, type I18n } from '../../i18n'
import type { TranslationKey } from '../../i18n/ru'
import { BarList, Button, PillTabs, Skeleton } from '../../ui'
import { scoreTone } from '../../ui/scoreTone'
import styles from './Analytics.module.css'

const LOCALES = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' } as const
type T = I18n['t']

/** Казахские названия месяцев заданы вручную: не во всех браузерах есть данные локали kk. */
const KK_MONTHS = [
  ['қаң.', 'қаңтар'], ['ақп.', 'ақпан'], ['нау.', 'наурыз'], ['сәу.', 'сәуір'], ['мам.', 'мамыр'], ['мау.', 'маусым'],
  ['шіл.', 'шілде'], ['там.', 'тамыз'], ['қыр.', 'қыркүйек'], ['қаз.', 'қазан'], ['қар.', 'қараша'], ['жел.', 'желтоқсан'],
] as const

const stepLabel = (t: T, s: FunnelStep) => (s === 'DONE' ? t('an.path.DONE') : t(stageKey(s)))
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

/** Ключевой показатель: тонкая крупная цифра, подпись и пояснение одной строкой. */
function Kpi({ label, value, note, max }: { label: string; value: string | number; note: string; max?: number }) {
  return (
    <div className={styles.kpi}>
      <dt>{label}</dt>
      <dd>
        <span className={`${styles.kpiValue} tabular`}>{value}</span>
        {max !== undefined && <span className={styles.kpiMax}>/{max}</span>}
      </dd>
      <dd className={styles.kpiNote}>{note}</dd>
    </div>
  )
}

/** Лестница пути: столбцы от общей нулевой линии, концы столбцов складываются в ступени. */
function Path({ data, t }: { data: Data; t: T }) {
  const max = Math.max(1, data.funnel[0].count)
  return (
    <section className={styles.path} aria-labelledby="an-path">
      <header className={styles.head}>
        <h2 id="an-path">{t('an.path.title')}</h2>
        <p className={styles.muted}>{t('an.path.lead')}</p>
      </header>
      <ol className={styles.steps}>
        {data.funnel.map((f, i) => {
          const prev = i > 0 ? data.funnel[i - 1].count : null
          return (
            <li key={f.step} className={styles.step} aria-label={t('an.path.row', { stage: stepLabel(t, f.step), n: f.count })}>
              <span className={styles.stepLabel}>{stepLabel(t, f.step)}</span>
              <span className={styles.stepTrack} aria-hidden="true">
                <span className={styles.stepFill} style={{ width: `${(f.count / max) * 100}%` }} />
              </span>
              <span className={`${styles.stepCount} tabular`}>{f.count}</span>
              <span className={styles.stepConv}>
                {prev !== null && t('an.path.conv', { n: pct(f.count, prev) })}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function AttentionItem({ label, group, oldest, t }: { label: string; group: AttentionGroup; oldest: boolean; t: T }) {
  const quiet = group.count === 0
  return (
    <li className={quiet ? styles.attQuiet : undefined}>
      <span className={`${styles.attCount} tabular`}>{group.count}</span>
      <div className={styles.attBody}>
        <p className={styles.attLabel}>{label}</p>
        {quiet ? (
          <p className={styles.muted}>{t('an.att.none')}</p>
        ) : (
          <p className={styles.muted}>
            {group.titles.join(', ')}
            {group.count > group.titles.length && ` ${t('an.att.more', { n: group.count - group.titles.length })}`}
            </p>
        )}
        {!quiet && oldest && group.oldestDays !== undefined && (
          <p className={styles.muted}>{t('an.att.oldest', { n: group.oldestDays })}</p>
        )}
      </div>
    </li>
  )
}

function Attention({ data, t }: { data: Data; t: T }) {
  const a = data.attention
  return (
    <section className={styles.attention} aria-labelledby="an-att">
      <h2 id="an-att">{t('an.att.title')}</h2>
      <ul>
        <AttentionItem label={t('an.att.waiting', { d: WAIT_LIMIT_DAYS })} group={a.waiting} oldest t={t} />
        <AttentionItem label={t('an.att.stale', { d: STALE_DAYS })} group={a.stale} oldest t={t} />
        <AttentionItem label={t('an.att.unscored')} group={a.unscored} oldest={false} t={t} />
      </ul>
    </section>
  )
}

/** Новые проекты по месяцам: столбцы одного оттенка, текущий неполный месяц светлее. */
function Months({ data, t, locale }: { data: Data; t: T; locale: string }) {
  const months = data.months
  const max = Math.max(1, ...months.map((m) => m.count))
  const label = (key: string, long = false) =>
    locale === 'kk-KZ'
      ? KK_MONTHS[Number(key.slice(5)) - 1][long ? 1 : 0]
      : new Date(`${key}-01T00:00:00Z`).toLocaleDateString(locale, { month: long ? 'long' : 'short', timeZone: 'UTC' })
  const total = months.reduce((a, m) => a + m.count, 0)
  const peak = months.reduce((a, m) => (m.count > a.count ? m : a), months[0])
  const ticks = [max, Math.round(max / 2), 0]
  const current = data.asOf.slice(0, 7)
  return (
    <section className={styles.panel} aria-labelledby="an-months">
      <header className={styles.head}>
        <h2 id="an-months">{t('an.months.title')}</h2>
        {peak && <p className={styles.muted}>{t('an.months.lead', { n: total, m: label(peak.month, true), k: peak.count })}</p>}
      </header>
      <div className={styles.scroller} aria-hidden="true">
      <div className={styles.chart} style={{ "--months": months.length } as CSSProperties}>
        <div className={styles.grid}>
          {ticks.map((v) => (
            <span key={v} className={styles.gridLine}><i className="tabular">{v}</i></span>
          ))}
        </div>
        <div className={styles.columns}>
          {months.map((m) => (
            <div key={m.month} className={styles.col}>
              <span
                className={`${styles.bar} ${m.month === current ? styles.barPartial : ''}`}
                style={{ height: `${(m.count / max) * 100}%` }}
              />
              <span className={styles.value}>{m.count}</span>
              <span className={styles.tip}>{t('an.months.tip', { m: label(m.month, true), n: m.count })}</span>
            </div>
          ))}
        </div>
        <div className={styles.axis}>
          {months.map((m) => (
            <span key={m.month}>{label(m.month)}</span>
          ))}
        </div>
      </div>
      </div>
      <table className="visually-hidden">
        <caption>{t('an.months.title')}</caption>
        <thead><tr><th>{t('an.months.month')}</th><th>{t('an.count')}</th></tr></thead>
        <tbody>
          {months.map((m) => <tr key={m.month}><td>{label(m.month, true)}</td><td>{m.count}</td></tr>)}
        </tbody>
      </table>
      {months.some((m) => m.month === current) && <p className={styles.footnote}>{t('an.months.partial')}</p>}
    </section>
  )
}

/** Гистограмма итоговых баллов по 5: цвет корзины по зоне балла, подписи зон в легенде. */
function Histogram({ data, t }: { data: Data; t: T }) {
  const max = Math.max(1, ...data.histogram)
  const zones = [
    { key: 'low', label: t('mgmt.bands.low'), n: data.histogram.slice(0, 10).reduce((a, b) => a + b, 0) },
    { key: 'mid', label: t('mgmt.bands.mid'), n: data.histogram.slice(10, 15).reduce((a, b) => a + b, 0) },
    { key: 'high', label: t('mgmt.bands.high'), n: data.histogram.slice(15).reduce((a, b) => a + b, 0) },
  ] as const
  return (
    <section className={styles.panel} aria-labelledby="an-hist">
      <header className={styles.head}>
        <h2 id="an-hist">{t('an.hist.title')}</h2>
        <p className={styles.muted}>
          {data.scored ? t('an.hist.lead', { n: data.scored, m: data.median ?? '—' }) : t('an.hist.empty')}
        </p>
      </header>
      <div className={styles.chart} aria-hidden="true">
        <div className={`${styles.columns} ${styles.columnsDense}`}>
          {data.histogram.map((n, i) => (
            <div key={i} className={styles.col}>
              <span className={`${styles.bar} ${styles[scoreTone(i * 5)]}`} style={{ height: `${(n / max) * 100}%` }} />
              <span className={styles.tip}>{t('an.hist.tip', { a: i * 5, b: i === 19 ? 100 : i * 5 + 4, n })}</span>
            </div>
          ))}
        </div>
        <div className={`${styles.axis} ${styles.axisScale}`}>
          {[0, 25, 50, 75, 100].map((v) => <span key={v} className="tabular">{v}</span>)}
        </div>
      </div>
      <ul className={styles.legend}>
        {zones.map((z) => (
          <li key={z.key}>
            <span className={`${styles.swatch} ${styles[z.key]}`} aria-hidden="true" />
            {z.label}
            <b className="tabular">{z.n}</b>
          </li>
        ))}
      </ul>
    </section>
  )
}

type SchoolKey = 'projects' | 'students' | 'avg' | 'mvpPlus' | 'selected'
const SCHOOL_COLS: Array<{ key: SchoolKey; label: TranslationKey }> = [
  { key: 'projects', label: 'an.schools.projects' },
  { key: 'students', label: 'an.schools.students' },
  { key: 'avg', label: 'an.schools.avg' },
  { key: 'mvpPlus', label: 'an.schools.mvp' },
  { key: 'selected', label: 'an.schools.selected' },
]

/** Таблица школ: сортировка по любому столбцу, у числа проектов тонкая полоса для сравнения. */
function Schools({ data, t }: { data: Data; t: T }) {
  const [sort, setSort] = useState<SchoolKey>('projects')
  const rows = [...data.schools].sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1))
  const max = Math.max(1, ...data.schools.map((s) => s.projects))
  return (
    <section className={styles.schools} aria-labelledby="an-schools">
      <h2 id="an-schools">{t('an.schools.title')}</h2>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t('an.schools.school')}</th>
              {SCHOOL_COLS.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort === c.key ? 'descending' : 'none'}>
                  <button type="button" className={sort === c.key ? styles.sorted : undefined} onClick={() => setSort(c.key)}>
                    {t(c.label)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.school} className={s.projects === 0 ? styles.rowEmpty : undefined}>
                <th scope="row">{s.school}</th>
                <td>
                  <span className={styles.cellBar}>
                    <span className="tabular">{s.projects}</span>
                    <i aria-hidden="true" style={{ width: `${(s.projects / max) * 100}%` }} />
                  </span>
                </td>
                <td className="tabular">{s.students}</td>
                <td className="tabular">
                  {s.avg === null ? '—' : (
                    <>
                      <span className={`${styles.dot} ${styles[scoreTone(s.avg)]}`} aria-hidden="true" />
                      {s.avg}
                    </>
                  )}
                </td>
                <td className="tabular">{s.mvpPlus}</td>
                <td className="tabular">{s.selected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** Аналитическая панель руководства: путь проектов, что требует внимания, динамика, качество, школы. */
export default function Analytics() {
  const { t, lang } = useI18n()
  const locale = LOCALES[lang]
  const [saved, setPeriod] = useViewState<Period>('mgmt.period', 'YEAR')
  const period = PERIODS.includes(saved) ? saved : 'YEAR'
  const { data, loading, error, reload } = useLoad(() => getAnalytics(period), period, `analytics:${period}`)

  const header = (
    <header className={styles.top}>
      <div className={styles.titleBlock}>
        <h1 className={styles.title}>{t('an.title')}</h1>
        {data && (
          <p className={styles.muted}>
            {t('an.lead', { date: new Date(data.asOf).toLocaleDateString(locale, { day: 'numeric', month: 'long' }) })}
          </p>
        )}
      </div>
      <PillTabs
        quiet
        aria-label={t('an.period')}
        value={period}
        onChange={setPeriod}
        tabs={PERIODS.map((p) => ({ value: p, label: t(`an.period.${p}` as TranslationKey) }))}
      />
    </header>
  )

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true">
        {header}
        <div className={styles.kpis}>{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={96} radius={10} />)}</div>
        <Skeleton height={280} radius={14} />
      </div>
    )
  }
  if (error || !data) {
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.state}>
          <p role="alert">{t('mgmt.error')}</p>
          <Button variant="secondary" onClick={reload}>{t('projects.retry')}</Button>
        </div>
      </div>
    )
  }

  const teamSize = data.projects ? (data.students / data.projects).toLocaleString(locale, { maximumFractionDigits: 1 }) : '0'
  return (
    <div className={styles.page}>
      {header}

      <dl className={styles.kpis}>
        <Kpi label={t('an.kpi.projects')} value={data.projects} note={t('an.kpi.projectsNote', { n: data.newLast30 })} />
        <Kpi label={t('an.kpi.students')} value={data.students} note={t('an.kpi.studentsNote', { n: teamSize })} />
        <Kpi
          label={t('an.kpi.score')}
          value={data.avgScore ?? '—'}
          max={data.avgScore === null ? undefined : 100}
          note={t('an.kpi.scoreNote', { n: data.scored, total: data.projects, m: data.mentorReviewed })}
        />
        <Kpi label={t('an.kpi.done')} value={data.completed} note={t('an.kpi.doneNote')} />
        <Kpi label={t('an.kpi.selected')} value={data.selected} note={t('an.kpi.selectedNote', { p: pct(data.selected, data.projects) })} />
      </dl>

      <div className={styles.lead}>
        <Path data={data} t={t} />
        <Attention data={data} t={t} />
      </div>

      <div className={styles.pair}>
        <Months data={data} t={t} locale={locale} />
        <Histogram data={data} t={t} />
      </div>

      <Schools data={data} t={t} />

      <div className={styles.pair}>
        <section className={styles.panel} aria-labelledby="an-dirs">
          <h2 id="an-dirs">{t('an.dirs.title')}</h2>
          <BarList
            label={t('an.dirs.title')}
            items={data.directions.map((d) => ({ key: d.direction, label: t(directionKey(d.direction)), value: d.count }))}
          />
        </section>
        <section className={styles.panel} aria-labelledby="an-programs">
          <header className={styles.head}>
            <h2 id="an-programs">{t('an.programs.title')}</h2>
            <p className={styles.muted}>{t('an.programs.lead')}</p>
          </header>
          <ul className={styles.programs}>
            {data.programs.map((p) => (
              <li key={p.program}>
                <span>{t(programKey(p.program))}</span>
                <b className="tabular">{p.count}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {data.demo > 0 && <p className={styles.footnote}>{t('an.demo', { n: data.demo })}</p>}
    </div>
  )
}
