import { useState } from 'react'
import {
  Avatar,
  AvatarStack,
  Badge,
  Button,
  Card,
  PillTabs,
  Select,
  Skeleton,
  StatCard,
  TextArea,
  TextInput,
} from '../ui'
import styles from './Kit.module.css'

const SWATCHES = [
  ['Основной синий', '--color-primary'],
  ['Синий тёмный', '--color-primary-dark'],
  ['Синий светлый', '--color-primary-soft'],
  ['Янтарный', '--color-accent'],
  ['Фон', '--color-bg'],
  ['Граница', '--color-border'],
  ['Текст', '--color-text'],
  ['Текст приглушённый', '--color-text-muted'],
]

type Filter = 'all' | 'review' | 'rework' | 'done'

/** Страница-образец: все компоненты основы в одном месте. Нужна для проверки стиля. */
export default function Kit() {
  const [filter, setFilter] = useState<Filter>('all')
  const [loading, setLoading] = useState(false)

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Основа интерфейса</h1>
        <p className={styles.lead}>
          Цвета, шрифты и компоненты шага 1. Проверка казахских букв: Әәғ Ққ
          Ңң Өө Ұұ Үү Һһ Іі.
        </p>
      </header>

      <section className={styles.section}>
        <h2>Цвета</h2>
        <div className={styles.swatches}>
          {SWATCHES.map(([name, v]) => (
            <div key={v} className={styles.swatch}>
              <span className={styles.chip} style={{ background: `var(${v})` }} />
              <span className={styles.swatchName}>{name}</span>
              <code>{v}</code>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>Типографика</h2>
        <Card className={styles.stack}>
          <p className={styles.t48}>Балл 78</p>
          <h1>Заголовок 32: платформа инкубации</h1>
          <h2>Заголовок 24: ИИ-экспертиза идеи</h2>
          <h3>Заголовок 20: рекомендации по доработке</h3>
          <p>
            Основной текст 16. Студенты тратят много времени на составление
            планов подготовки и не знают, какие темы повторять в первую очередь.
          </p>
          <p className={styles.muted}>Подпись 14: обновлено 2 декабря, версия 3.</p>
        </Card>
      </section>

      <section className={styles.section}>
        <h2>Кнопки</h2>
        <div className={styles.row}>
          <Button>Создать проект</Button>
          <Button variant="secondary">Отмена</Button>
          <Button variant="ghost">Подробнее</Button>
          <Button variant="danger">Удалить</Button>
          <Button disabled>Недоступно</Button>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true)
              setTimeout(() => setLoading(false), 2000)
            }}
          >
            {loading ? 'Экспертиза идёт' : 'ИИ-экспертиза'}
          </Button>
        </div>
        <div className={styles.row}>
          <Button size="lg">Крупная кнопка (44px)</Button>
          <Button size="lg" variant="secondary">
            Крупная вторичная
          </Button>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Плашки</h2>
        <div className={styles.row}>
          <Badge>Идея</Badge>
          <Badge tone="info">Валидация</Badge>
          <Badge tone="warning">На экспертизе</Badge>
          <Badge tone="success">Завершён</Badge>
          <Badge tone="danger">Требует доработки</Badge>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Вкладки-пилюли</h2>
        <PillTabs<Filter>
          aria-label="Фильтр проектов"
          value={filter}
          onChange={setFilter}
          tabs={[
            { value: 'all', label: 'Все', count: 5 },
            { value: 'review', label: 'На экспертизе', count: 2 },
            { value: 'rework', label: 'Доработка', count: 1 },
            { value: 'done', label: 'Завершены', count: 2 },
          ]}
        />
      </section>

      <section className={styles.section}>
        <h2>Карточки показателей</h2>
        <div className={styles.grid3}>
          <StatCard
            label="Итоговый балл ИИ"
            value={78}
            max={100}
            caption="к прошлой оценке"
            delta={{ text: '+9', tone: 'success' }}
          />
          <StatCard
            label="Версия проекта"
            value={3}
            caption="обновлено 2 декабря"
          />
          <StatCard
            label="Реализуемость"
            value={52}
            max={100}
            caption="к прошлой оценке"
            delta={{ text: '−4', tone: 'danger' }}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2>Поля ввода</h2>
        <Card className={styles.form}>
          <TextInput
            label="Название проекта"
            placeholder="Например, StudyBuddy"
            hint="Коротко и понятно, до 80 символов."
          />
          <Select label="Направление" defaultValue="">
            <option value="" disabled>
              Выберите направление
            </option>
            <option>Образование</option>
            <option>Финтех</option>
            <option>Экология</option>
          </Select>
          <TextArea
            label="Проблема"
            placeholder="Кто сталкивается с проблемой и в чём она состоит"
          />
          <TextInput
            label="Рынок"
            defaultValue="ок"
            error="Опишите рынок подробнее, минимум 20 символов."
          />
        </Card>
      </section>

      <section className={styles.section}>
        <h2>Аватары</h2>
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
        <h2>Загрузка (скелетоны)</h2>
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
