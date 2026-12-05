/** Знак-заглушка: монограмма AIT. Заменить официальным логотипом университета, когда заказчик его даст. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label="AIT" fill="none">
      <rect width="40" height="40" rx="11" fill="currentColor" fillOpacity="0.16" />
      <path d="M8 29 20 9l12 20" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.5 22h13" stroke="var(--color-accent)" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  )
}
