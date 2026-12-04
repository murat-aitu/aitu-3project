// Русский: основной язык, по его ключам проверяются остальные (см. index.tsx).
export const ru = {
  'kit.title': 'Основа интерфейса',
  'kit.lead': 'Цвета, шрифты и компоненты. Казахские буквы: Әә Ғғ Ққ Ңң Өө Ұұ Үү Һһ Іі.',

  'kit.colors': 'Цвета',
  'kit.typography': 'Типографика',
  'kit.buttons': 'Кнопки',
  'kit.badges': 'Плашки',
  'kit.tabs': 'Вкладки-пилюли',
  'kit.stats': 'Карточки показателей',
  'kit.fields': 'Поля ввода',
  'kit.avatars': 'Аватары',
  'kit.loading': 'Загрузка (скелетоны)',

  'color.primary': 'Основной синий',
  'color.primaryDark': 'Синий тёмный',
  'color.primarySoft': 'Синий светлый',
  'color.accent': 'Янтарный',
  'color.bg': 'Фон',
  'color.border': 'Граница',
  'color.text': 'Текст',
  'color.textMuted': 'Текст приглушённый',

  'type.h1': 'Заголовок 32: платформа инкубации',
  'type.h2': 'Заголовок 24: ИИ-экспертиза идеи',
  'type.h3': 'Заголовок 20: рекомендации по доработке',
  'type.body':
    'Основной текст 16. Студенты тратят много времени на составление планов подготовки и не знают, какие темы повторять в первую очередь.',
  'type.caption': 'Подпись 14: обновлено 2 декабря, версия 3.',

  'btn.create': 'Создать проект',
  'btn.cancel': 'Отмена',
  'btn.more': 'Подробнее',
  'btn.delete': 'Удалить',
  'btn.unavailable': 'Недоступно',
  'btn.runAi': 'ИИ-экспертиза',
  'btn.aiRunning': 'Экспертиза идёт',
  'btn.large': 'Крупная кнопка (44px)',
  'btn.largeSecondary': 'Крупная вторичная',

  'badge.idea': 'Идея',
  'badge.validation': 'Валидация',
  'badge.onReview': 'На экспертизе',
  'badge.done': 'Завершён',
  'badge.needsWork': 'Требует доработки',

  'tabs.label': 'Фильтр проектов',
  'tabs.all': 'Все',
  'tabs.onReview': 'На экспертизе',
  'tabs.rework': 'Доработка',
  'tabs.done': 'Завершены',

  'stat.aiScore': 'Итоговый балл ИИ',
  'stat.version': 'Версия проекта',
  'stat.feasibility': 'Реализуемость',
  'stat.vsPrev': 'к прошлой оценке',
  'stat.updated': 'обновлено 2 декабря',

  'field.name': 'Название проекта',
  'field.namePlaceholder': 'Например, StudyBuddy',
  'field.nameHint': 'Коротко и понятно, до 80 символов.',
  'field.direction': 'Направление',
  'field.directionChoose': 'Выберите направление',
  'field.dirEducation': 'Образование',
  'field.dirFintech': 'Финтех',
  'field.dirEcology': 'Экология',
  'field.problem': 'Проблема',
  'field.problemPlaceholder': 'Кто сталкивается с проблемой и в чём она состоит',
  'field.market': 'Целевая аудитория и рынок',
  'field.marketError': 'Опишите аудиторию и рынок подробнее, минимум 20 символов.',

  'lang.label': 'Язык интерфейса',
} as const

export type TranslationKey = keyof typeof ru
