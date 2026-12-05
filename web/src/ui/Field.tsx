import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cx } from './cx'
import styles from './Field.module.css'

interface FieldChrome {
  label: string
  hint?: string
  error?: string
}

/** Общая обёртка: подпись, подсказка и текст ошибки связаны с полем через aria. */
function Wrapper({
  id,
  label,
  hint,
  error,
  children,
}: FieldChrome & { id: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className={styles.error} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

function aria(id: string, p: FieldChrome) {
  return {
    id,
    'aria-invalid': p.error ? true : undefined,
    'aria-describedby': p.error || p.hint ? `${id}-msg` : undefined,
  }
}

export function TextInput({
  label,
  hint,
  error,
  className,
  ...rest
}: FieldChrome & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <input
        className={cx(styles.control, error && styles.invalid, className)}
        {...aria(id, { label, hint, error })}
        {...rest}
      />
    </Wrapper>
  )
}

export function TextArea({
  label,
  hint,
  error,
  className,
  ...rest
}: FieldChrome & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <textarea
        className={cx(styles.control, styles.textarea, error && styles.invalid, className)}
        {...aria(id, { label, hint, error })}
        {...rest}
      />
    </Wrapper>
  )
}

export function Select({
  label,
  hint,
  error,
  className,
  children,
  ...rest
}: FieldChrome & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <select
        className={cx(styles.control, styles.select, error && styles.invalid, className)}
        {...aria(id, { label, hint, error })}
        {...rest}
      >
        {children}
      </select>
    </Wrapper>
  )
}

export function Checkbox({
  label,
  className,
  ...rest
}: { label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return (
    <label className={cx(styles.checkbox, className)}>
      <input type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  )
}
