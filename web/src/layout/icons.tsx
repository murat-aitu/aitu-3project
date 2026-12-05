// Иконки нарисованы для проекта (24x24, обводка), библиотека иконок не используется.
const base = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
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
