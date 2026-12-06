// Иконки нарисованы для проекта (24x24, обводка), библиотека иконок не используется.
const base = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const ProjectsIcon = () => (
  <svg {...base}>
    <rect x="3.5" y="4" width="7" height="7" rx="2" />
    <rect x="13.5" y="4" width="7" height="7" rx="2" />
    <rect x="3.5" y="13" width="7" height="7" rx="2" />
    <path d="M14 16.5h6.5M17.25 13.25v6.5" />
  </svg>
)

export const BellIcon = () => (
  <svg {...base}>
    <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15L6 16.5Z" />
    <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
  </svg>
)

export const UserIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="8.5" r="3.7" />
    <path d="M4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5" />
  </svg>
)

export const QueueIcon = () => (
  <svg {...base}>
    <path d="M4 6.5h16M4 12h16M4 17.5h10" />
    <path d="m17 16.5 1.8 1.8 3.2-3.6" />
  </svg>
)

export const SparkIcon = () => (
  <svg {...base} width={18} height={18}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
    <path d="M19 16v4M17 18h4" />
  </svg>
)

export const ArrowRightIcon = () => (
  <svg {...base} width={20} height={20}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

export const ChevronRightIcon = () => (
  <svg {...base} width={18} height={18}>
    <path d="m9 5 7 7-7 7" />
  </svg>
)

export const TrendIcon = () => (
  <svg {...base} width={14} height={14}>
    <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
  </svg>
)

export const ChartIcon = () => (
  <svg {...base}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
)

export const ShowcaseIcon = () => (
  <svg {...base}>
    <rect x="3.5" y="4" width="17" height="11" rx="2" />
    <path d="M8 20h8M12 15v5" />
  </svg>
)

export const ClockIcon = () => (
  <svg {...base} width={20} height={20}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
)

export const CheckCircleIcon = () => (
  <svg {...base} width={20} height={20}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m8.5 12.3 2.5 2.5 4.5-5" />
  </svg>
)

export const ChatIcon = () => (
  <svg {...base} width={20} height={20}>
    <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5V16.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5Z" />
  </svg>
)

export const FlagIcon = () => (
  <svg {...base} width={20} height={20}>
    <path d="M6 20.5V4M6 5h11l-2 4 2 4H6" />
  </svg>
)
