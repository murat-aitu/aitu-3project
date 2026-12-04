import { useState } from 'react'
import { useI18n } from '../i18n'
import type { TranslationKey } from '../i18n/ru'
import {
  Avatar,
  AvatarStack,
  Badge,
  Button,
  Card,
  LangSwitch,
  PillTabs,
  Select,
  Skeleton,
  StatCard,
  TextArea,
  TextInput,
} from '../ui'
import styles from './Kit.module.css'

const SWATCHES: Array<[TranslationKey, string]> = [
  ['color.primary', '--color-primary'],
  ['color.primaryDark', '--color-primary-dark'],
  ['color.primarySoft', '--color-primary-soft'],
  ['color.accent', '--color-accent'],
  ['color.bg', '--color-bg'],
  ['color.border', '--color-border'],
  ['color.text', '--color-text'],
  ['color.textMuted', '--color-text-muted'],
]

type Filter = 'all' | 'review' | 'rework' | 'done'

/** Страница-образец: все компоненты основы в одном месте. Нужна для проверки стиля. */
export default function Kit() {
  const { t } = useI18n()
  const [filter, setFilter] = useState<Filter>('all')
  const [loading, setLoading] = useState(false)

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headRow}>
          <h1>{t('kit.title')}</h1>
          <LangSwitch />
        </div>
        <p className={styles.lead}>{t('kit.lead')}</p>
      </header>

      <section className={styles.section}>
        <h2>{t('kit.colors')}</h2>
        <div className={styles.swatches}>
          {SWATCHES.map(([nameKey, v]) => (
            <div key={v} className={styles.swatch}>
              <span className={styles.chip} style={{ background: `var(${v})` }} />
              <span className={styles.swatchName}>{t(nameKey)}</span>
              <code>{v}</code>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('kit.typography')}</h2>
        <Card className={styles.stack}>
          <div className={styles.scoreDemo}>
            <span className={styles.scoreLabel}>{t('stat.aiScore')}</span>
            <p className={styles.t48}>
              <span className="tabular">78</span>
              <span className={styles.scoreMax}>/100</span>
            </p>
          </div>
          <h1>{t('type.h1')}</h1>
          <h2>{t('type.h2')}</h2>
          <h3>{t('type.h3')}</h3>
          <p>{t('type.body')}</p>
          <p className={styles.muted}>{t('type.caption')}</p>
        </Card>
      </section>

      <section className={styles.section}>
        <h2>{t('kit.buttons')}</h2>
        <div className={styles.row}>
          <Button>{t('btn.create')}</Button>
          <Button variant="secondary">{t('btn.cancel')}</Button>
          <Button variant="ghost">{t('btn.more')}</Button>
          <Button variant="danger">{t('btn.delete')}</Button>
          <Button disabled>{t('btn.unavailable')}</Button>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true)
              setTimeout(() => setLoading(false), 2000)
            }}
          >
            {loading ? t('btn.aiRunning') : t('btn.runAi')}
          </Button>
        </div>
        <div className={styles.row}>
          <Button size="lg">{t('btn.large')}</Button>
          <Button size="lg" variant="secondary">
            {t('btn.largeSecondary')}
          </Button>
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('kit.badges')}</h2>
        <div className={styles.row}>
          <Badge>{t('badge.idea')}</Badge>
          <Badge tone="info">{t('badge.validation')}</Badge>
          <Badge tone="warning">{t('badge.onReview')}</Badge>
          <Badge tone="success">{t('badge.done')}</Badge>
          <Badge tone="danger">{t('badge.needsWork')}</Badge>
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('kit.tabs')}</h2>
        <PillTabs<Filter>
          aria-label={t('tabs.label')}
          value={filter}
          onChange={setFilter}
          tabs={[
            { value: 'all', label: t('tabs.all'), count: 5 },
            { value: 'review', label: t('tabs.onReview'), count: 2 },
            { value: 'rework', label: t('tabs.rework'), count: 1 },
            { value: 'done', label: t('tabs.done'), count: 2 },
          ]}
        />
      </section>

      <section className={styles.section}>
        <h2>{t('kit.stats')}</h2>
        <div className={styles.grid3}>
          <StatCard
            label={t('stat.aiScore')}
            value={78}
            max={100}
            caption={t('stat.vsPrev')}
            delta={{ text: '+9', tone: 'success' }}
          />
          <StatCard
            label={t('stat.version')}
            value={3}
            caption={t('stat.updated')}
          />
          <StatCard
            label={t('stat.feasibility')}
            value={52}
            max={100}
            caption={t('stat.vsPrev')}
            delta={{ text: '−4', tone: 'danger' }}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('kit.fields')}</h2>
        <Card className={styles.form}>
          <TextInput
            label={t('field.name')}
            placeholder={t('field.namePlaceholder')}
            hint={t('field.nameHint')}
          />
          <Select label={t('field.direction')} defaultValue="">
            <option value="" disabled>
              {t('field.directionChoose')}
            </option>
            <option>{t('field.dirEducation')}</option>
            <option>{t('field.dirFintech')}</option>
            <option>{t('field.dirEcology')}</option>
          </Select>
          <TextArea
            label={t('field.problem')}
            placeholder={t('field.problemPlaceholder')}
          />
          <TextInput
            label={t('field.market')}
            defaultValue="ок"
            error={t('field.marketError')}
          />
        </Card>
      </section>

      <section className={styles.section}>
        <h2>{t('kit.avatars')}</h2>
        <div className={styles.row}>
          <Avatar name="Алия Нурланова" size="lg" />
          <Avatar name="Данияр Сейтказин" />
          <Avatar name="Мадина Ержанова" size="sm" />
          <AvatarStack
            max={3}
            names={['Алия Нурланова', 'Арман Касымов', 'Томирис Алиева', 'Руслан Омаров', 'Айгерим Жумабаева']}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('kit.loading')}</h2>
        <Card className={styles.stack}>
          <Skeleton width="40%" height={20} />
          <Skeleton height={14} />
          <Skeleton width="85%" height={14} />
          <Skeleton width="60%" height={14} />
        </Card>
      </section>
    </main>
  )
}
