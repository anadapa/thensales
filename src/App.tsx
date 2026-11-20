import { useEffect, useRef, useState } from 'react'
import { CRMContext } from './context'
import type { Modal } from './context'
import { execute } from './domain'
import type { Command } from './domain'
import { FormDialog } from './Forms'
import {
  Activities,
  Administration,
  Companies,
  CompanyDetail,
  Dashboard,
  ImportPage,
  Indicators,
  PageHeading,
  Pipeline,
} from './Pages'
import { seed } from './seed'
import { Avatar, Icon } from './ui'
import { today, USERS, userName } from './model'
import type { UserId } from './model'

const NAV = [
  { path: 'inicio', label: 'Inicio', icon: 'home' },
  { path: 'empresas', label: 'Empresas', icon: 'building' },
  { path: 'pipeline', label: 'Pipeline', icon: 'pipeline' },
  { path: 'actividades', label: 'Actividades', icon: 'calendar' },
  { path: 'indicadores', label: 'Indicadores', icon: 'chart' },
  { path: 'importacion', label: 'Importación', icon: 'import' },
  { path: 'administracion', label: 'Administración', icon: 'settings' },
]

export default function App() {
  const [state, setState] = useState(seed),
    stateRef = useRef(state)
  const [user, setUser] = useState<UserId>('analia')
  const [path, setPath] = useState(location.hash.slice(1) || '/inicio')
  const [modal, setModal] = useState<Modal | null>(null),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('')
  const [menu, setMenu] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  function navigate(to: string) {
    location.hash = to
  }
  const close = () => {
    setModal(null)
    setError('')
  }
  const open = (next: Modal) => {
    setError('')
    setModal(next)
  }
  function send(command: Command) {
    try {
      const updated = execute(stateRef.current, user, command)
      stateRef.current = updated
      setState(updated)
      setError('')
      setNotice(
        command.type === 'import'
          ? 'Empresas y primeros contactos importados.'
          : 'Listo. Los cambios quedaron registrados en esta demo.',
      )
      if (modal?.type === 'confirm') setModal(null)
      return updated
    } catch (e) {
      const message = e instanceof Error ? e.message : 'No pudimos guardar los cambios.'
      setError(message)
      return undefined
    }
  }
  useEffect(() => {
    function changed() {
      setPath(location.hash.slice(1) || '/inicio')
      setMenu(false)
      setModal(null)
      setError('')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true })
  }, [path])
  useEffect(() => {
    if (!menu) return
    const previous = document.activeElement as HTMLElement | null
    const sidebar = document.querySelector<HTMLElement>('.sidebar')!
    const items = () => [...sidebar.querySelectorAll<HTMLElement>('a[href], button')]
    sidebar.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true })
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setMenu(false)
      }
      if (e.key === 'Tab') {
        const first = items()[0],
          last = items().at(-1)
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      previous?.focus({ preventScroll: true })
    }
  }, [menu])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 5000)
    return () => clearTimeout(timer)
  }, [notice])
  const [section, id] = path.split('/').filter(Boolean)
  const current = NAV.find((n) => n.path === section)
  useEffect(() => {
    document.title = `${current?.label ?? 'Página no encontrada'} · THEN SALES`
  }, [current?.label])
  function reset() {
    const fresh = seed()
    stateRef.current = fresh
    setState(fresh)
    setUser('analia')
    setModal(null)
    setError('')
    setNotice('Demo restablecida. Estás en la sesión de Analía.')
    navigate('/inicio')
  }
  const page =
    section === 'inicio' ? (
      <Dashboard />
    ) : section === 'empresas' ? (
      id ? (
        <CompanyDetail id={id} />
      ) : (
        <Companies />
      )
    ) : section === 'pipeline' ? (
      <Pipeline />
    ) : section === 'actividades' ? (
      <Activities />
    ) : section === 'indicadores' ? (
      <Indicators />
    ) : section === 'importacion' ? (
      <ImportPage />
    ) : section === 'administracion' ? (
      <Administration />
    ) : (
      <>
        <PageHeading
          eyebrow="THEN SALES"
          title="Esta página no existe"
          description="Volvé a tu espacio comercial para continuar."
        />
        <a href="#/inicio" className="button primary">
          Ir al inicio
        </a>
      </>
    )
  return (
    <CRMContext.Provider value={{ state, user, send, open, navigate }}>
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Saltar al contenido
      </a>
      <div className="app-shell">
        <aside className={`sidebar ${menu ? 'is-open' : ''}`}>
          <a className="brand" href="#/inicio" aria-label="THEN SALES · Inicio">
            <div className="brand-mark">
              <span />
              <span />
            </div>
            <div>
              <strong>
                THEN<span>SALES</span>
              </strong>
              <small>by then consulting</small>
            </div>
          </a>
          <span className="nav-caption">ESPACIO DE TRABAJO</span>
          <nav aria-label="Navegación principal">
            {NAV.filter((n) => n.path !== 'administracion' || user === 'analia').map((n) => (
              <a
                href={`#/${n.path}`}
                key={n.path}
                aria-current={section === n.path ? 'page' : undefined}
                className={section === n.path ? 'active' : ''}
                onClick={() => setMenu(false)}
              >
                <Icon name={n.icon} />
                <span>{n.label}</span>
                {section === n.path && <span className="nav-active-dot" />}
              </a>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="sidebar-note">
              <span className="eyebrow">CONEXIONES QUE IMPORTAN</span>
              <p>
                El próximo paso
                <br />
                lo construimos juntos.
              </p>
              <div className="sidebar-decoration" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
            <button
              className="reset-button"
              onClick={() =>
                open({
                  type: 'confirm',
                  title: 'Restablecer la demo',
                  description:
                    'Se perderán los cambios en memoria y volverán los 30 registros ficticios originales. La sesión volverá a Analía.',
                  action: reset,
                })
              }
            >
              <Icon name="reset" size={16} />
              Restablecer demo
            </button>
            <div className="sidebar-version">
              <span>PROTOTIPO</span>
              <span>v0.1</span>
            </div>
          </div>
        </aside>
        {menu && (
          <button
            className="mobile-scrim"
            aria-label="Cerrar navegación"
            onClick={() => setMenu(false)}
          />
        )}
        <div className="workspace">
          <header className="topbar">
            <div className="topbar-left">
              <button
                className="icon-button mobile-menu"
                aria-label="Abrir navegación"
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
              >
                <Icon name="menu" />
              </button>
              <span className="workspace-label">Then Consulting</span>
              <span className="topbar-divider">/</span>
              <span>{current?.label ?? 'Página'}</span>
            </div>
            <div className="topbar-right">
              <span className="today-label">
                <Icon name="calendar" size={16} />
                {new Intl.DateTimeFormat('es-AR', {
                  day: 'numeric',
                  month: 'long',
                  timeZone: 'America/Argentina/Buenos_Aires',
                }).format(new Date(`${today()}T12:00:00Z`))}
              </span>
              <div className="session-control">
                <Avatar user={user} />
                <div>
                  <label htmlFor="session">Sesión simulada: {userName(user)}</label>
                  <select
                    id="session"
                    value={user}
                    onChange={(e) => {
                      setUser(e.target.value as UserId)
                      close()
                      setNotice('')
                      setMenu(false)
                    }}
                  >
                    {USERS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} · {u.role}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </header>
          <main
            id="main"
            tabIndex={-1}
            ref={mainRef}
            className={`main-content page-${section}`}
            key={`${path}-${user}`}
          >
            {error && !modal && (
              <div className="form-error" role="alert">
                <Icon name="alert" />
                {error}
                <button
                  className="icon-button"
                  aria-label="Cerrar aviso"
                  onClick={() => setError('')}
                >
                  <Icon name="close" />
                </button>
              </div>
            )}
            {page}
            <footer className="workspace-footer">
              <span>
                THEN SALES <span>·</span> Hecho para el próximo paso.
              </span>
              <span>Demo local · Los cambios se reinician al recargar</span>
            </footer>
          </main>
        </div>
      </div>
      {notice && (
        <div className="toast" role="status">
          <Icon name="check" size={18} />
          <span>{notice}</span>
          <button
            className="icon-button"
            aria-label="Cerrar notificación"
            onClick={() => setNotice('')}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {modal && (
        <FormDialog
          key={JSON.stringify({ ...modal, action: undefined, user })}
          modal={modal}
          close={close}
          error={error}
        />
      )}
    </CRMContext.Provider>
  )
}
