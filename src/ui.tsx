import { Children, cloneElement, isValidElement, useEffect, useId, useRef } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { USERS } from './model'
import type { UserId } from './model'

const paths: Record<string, ReactNode> = {
  home: (
    <>
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
    </>
  ),
  building: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M9 21v-5h6v5M8 7h1m6 0h1M8 11h1m6 0h1" />
    </>
  ),
  pipeline: (
    <>
      <rect x="3" y="4" width="4" height="16" rx="1" />
      <rect x="10" y="4" width="4" height="11" rx="1" />
      <rect x="17" y="4" width="4" height="14" rx="1" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 11h18m-14 4h2m3 0h2m3 0h1" />
    </>
  ),
  chart: (
    <>
      <path d="M4 3v17h17M8 16v-4m5 4V8m5 8V5" />
    </>
  ),
  import: (
    <>
      <path d="M12 3v12m-5-5 5 5 5-5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5" />
    </>
  ),
  settings: (
    <>
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="8" cy="6" r="2" />
      <circle cx="16" cy="12" r="2" />
      <circle cx="10" cy="18" r="2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18" />
    </>
  ),
  alert: (
    <>
      <path d="m12 3 10 18H2z" />
      <path d="M12 9v5m0 3h.01" />
    </>
  ),
  reset: (
    <>
      <path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  archive: (
    <>
      <rect x="3" y="3" width="18" height="5" rx="1" />
      <path d="M5 8v13h14V8m-10 5h6" />
    </>
  ),
  edit: (
    <>
      <path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14z" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z" />
    </>
  ),
}
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name] ?? paths.building}
    </svg>
  )
}
export function Badge({ value }: { value: string }) {
  return <span className={`badge badge-${value.toLowerCase().replaceAll(' ', '-')}`}>{value}</span>
}
export function Avatar({ user, small = false }: { user: UserId; small?: boolean }) {
  const u = USERS.find((u) => u.id === user)!
  return (
    <span
      className={`avatar avatar-${user} ${small ? 'small' : ''}`}
      title={u.name}
      aria-label={u.name}
    >
      {user === 'amelia' ? 'MA' : u.name.slice(0, 1)}
    </span>
  )
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Icon name="spark" size={28} />
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  )
}
export function tabKeys(event: ReactKeyboardEvent<HTMLDivElement>) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  const tabs = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  const index = tabs.indexOf(document.activeElement as HTMLButtonElement)
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? tabs.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
  event.preventDefault()
  tabs[next]?.focus()
  tabs[next]?.click()
}
export function Field({
  label,
  children,
  hint,
  className = '',
}: {
  label: string
  children: ReactNode
  hint?: string
  className?: string
}) {
  const id = useId()
  function connect(nodes: ReactNode): ReactNode {
    return Children.map(nodes, (node) => {
      if (!isValidElement<{ id?: string; children?: ReactNode; 'aria-describedby'?: string }>(node))
        return node
      if (
        (typeof node.type === 'string' && ['input', 'select', 'textarea'].includes(node.type)) ||
        node.type === OwnerSelect
      )
        return cloneElement(node, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })
      return node.props.children ? cloneElement(node, {}, connect(node.props.children)) : node
    })
  }
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {connect(children)}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  )
}
export function OwnerSelect({
  value,
  onChange,
  disabled = false,
  ...attrs
}: {
  value: UserId | ''
  onChange: (value: UserId) => void
  disabled?: boolean
  id?: string
  'aria-describedby'?: string
}) {
  return (
    <select
      {...attrs}
      value={value}
      onChange={(e) => onChange(e.target.value as UserId)}
      disabled={disabled}
    >
      {USERS.map((u) => (
        <option key={u.id} value={u.id}>
          {u.name}
        </option>
      ))}
    </select>
  )
}
export function Dialog({
  title,
  children,
  onClose,
  error,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  error?: string
}) {
  const id = useId(),
    ref = useRef<HTMLDivElement>(null),
    closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const beforeOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const el = ref.current!
    const focusable = () =>
      [
        ...el.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]',
        ),
      ].filter((x) => x.getClientRects().length > 0)
    const initial =
      focusable().find((x) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(x.tagName)) ?? focusable()[0]
    initial?.focus()
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeRef.current()
      }
      if (e.key === 'Tab') {
        const items = focusable(),
          first = items[0],
          last = items.at(-1)
        if (
          e.shiftKey &&
          (document.activeElement === first || !el.contains(document.activeElement))
        ) {
          e.preventDefault()
          last?.focus()
        } else if (
          !e.shiftKey &&
          (document.activeElement === last || !el.contains(document.activeElement))
        ) {
          e.preventDefault()
          first?.focus()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.body.style.overflow = beforeOverflow
      document.removeEventListener('keydown', key)
      if (prev?.isConnected) prev.focus({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    if (error) ref.current?.querySelector<HTMLElement>('[role="alert"]')?.focus()
  }, [error])
  return createPortal(
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={ref}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        aria-describedby={error ? `${id}-error` : undefined}
        tabIndex={-1}
      >
        <div className="dialog-header">
          <div>
            <span className="eyebrow">THEN SALES</span>
            <h2 id={id}>{title}</h2>
          </div>
          <button className="icon-button" aria-label="Cerrar diálogo" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {error && (
          <div className="form-error" id={`${id}-error`} role="alert" tabIndex={-1}>
            <Icon name="alert" />
            {error}
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}
