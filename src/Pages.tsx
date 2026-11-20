import { useMemo, useState } from 'react'
import { useCRM } from './context'
import { CSV_TEMPLATE, previewCSV } from './csv'
import type { PreviewRow } from './csv'
import { Avatar, Badge, Empty, Field, Icon, tabKeys } from './ui'
import {
  belongsToLive,
  businessDate,
  canEdit,
  dateLabel,
  domain,
  isActive,
  isOpen,
  liveCompanies,
  liveOpportunities,
  money,
  pendingTasks,
  SECTORS,
  shiftDay,
  SOURCES,
  STAGES,
  STATUSES,
  today,
  unattended,
  USERS,
  userName,
} from './model'
import type { Opportunity, Stage, Task } from './model'

export function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children?: React.ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  )
}

export function TaskRow({ task, showCompany = true }: { task: Task; showCompany?: boolean }) {
  const { state: s, user, open, send } = useCRM()
  const company = s.companies.find((c) => c.id === task.companyId)!
  const overdue = task.due < today() && task.status === 'pendiente'
  return (
    <div className={`task-row ${overdue ? 'overdue' : ''}`}>
      <div className="task-mark">
        <Icon name={task.status === 'completada' ? 'check' : 'clock'} size={18} />
      </div>
      <div className="task-info">
        <strong>{task.action}</strong>
        {showCompany && <a href={`#/empresas/${company.id}`}>{company.name}</a>}
        <div className="task-meta">
          <span className={overdue ? 'overdue-text' : ''}>
            {overdue ? 'Venció el ' : ''}
            {dateLabel(task.due)}
          </span>
          <span>·</span>
          <span>{userName(task.owner)}</span>
          {task.status !== 'pendiente' && <Badge value={task.status} />}
        </div>
      </div>
      {task.status === 'pendiente' && canEdit(user, task.owner) && (
        <button
          className="icon-button complete-button"
          aria-label={`Completar ${task.action} en ${company.name}`}
          title="Completar tarea"
          onClick={() => open({ type: 'activity', taskId: task.id })}
        >
          <Icon name="check" />
        </button>
      )}
      {canEdit(user, task.owner) && task.status === 'pendiente' && (
        <details className="row-menu">
          <summary aria-label={`Opciones de tarea ${task.action}`}>···</summary>
          <div>
            <button onClick={() => open({ type: 'task', id: task.id })}>Editar seguimiento</button>
            {user === 'analia' && (
              <>
                <button onClick={() => open({ type: 'task-owner', id: task.id })}>
                  Reasignar responsable
                </button>
                <button
                  onClick={() =>
                    open({
                      type: 'confirm',
                      title: 'Archivar tarea',
                      description:
                        'La tarea dejará de figurar como pendiente. Su actividad e historial se conservan.',
                      action: () => {
                        send({ type: 'archive', entity: 'tasks', id: task.id })
                      },
                    })
                  }
                >
                  Archivar tarea
                </button>
              </>
            )}
          </div>
        </details>
      )}
    </div>
  )
}

export function Dashboard() {
  const { state: s, user, open } = useCRM()
  const [tab, setTab] = useState('Hoy')
  const tasks = pendingTasks(s)
    .filter((t) => t.owner === user)
    .sort((a, b) => a.due.localeCompare(b.due))
  const groups = {
    Hoy: tasks.filter((t) => t.due === today()),
    Vencidas: tasks.filter((t) => t.due < today()),
    Próximas: tasks.filter((t) => t.due > today()),
  }
  const opportunities = liveOpportunities(s)
    .filter((o) => isOpen(o) && o.owner === user)
    .sort((a, b) => a.estimated.localeCompare(b.estimated))
  const neglected = unattended(s)
  return (
    <>
      <PageHeading
        eyebrow="TU ESPACIO COMERCIAL"
        title={`Buen día, ${userName(user)}.`}
        description="Cada conversación, un próximo paso."
      >
        <button className="button primary" onClick={() => open({ type: 'activity' })}>
          <Icon name="plus" />
          Registrar actividad
        </button>
      </PageHeading>
      <div className="welcome-strip">
        <div className="welcome-symbol">
          <Icon name="spark" size={25} />
        </div>
        <p>
          <strong>Lo que hacés hoy abre oportunidades.</strong>
          <span>Encontrá tus prioridades y seguí construyendo vínculos.</span>
        </p>
        <span className="demo-pill">DEMO · DATOS FICTICIOS</span>
      </div>
      <div className="stats-grid">
        <Stat
          icon="calendar"
          label="Tareas para hoy"
          value={groups.Hoy.length}
          detail="En tu agenda"
        />
        <Stat
          icon="clock"
          label="Tareas vencidas"
          value={groups.Vencidas.length}
          detail="Un contacto puede reactivar el vínculo"
          accent
        />
        <Stat
          icon="pipeline"
          label="Oportunidades activas"
          value={opportunities.length}
          detail="A tu cargo"
        />
        <Stat
          icon="building"
          label="Sin próximo paso"
          value={neglected.length}
          detail="Empresas activas de todo el equipo"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel agenda-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PASO A PASO</span>
              <h2>Tu agenda comercial</h2>
            </div>
            <a className="text-link" href="#/actividades">
              Ver agenda <Icon name="chevron" size={16} />
            </a>
          </div>
          <div
            className="tabs"
            role="tablist"
            onKeyDown={tabKeys}
            aria-label="Vencimiento de tareas"
          >
            {Object.entries(groups).map(([label, rows]) => (
              <button
                key={label}
                id={`tab-${label}`}
                role="tab"
                tabIndex={tab === label ? 0 : -1}
                aria-selected={tab === label}
                aria-controls="home-tasks"
                className={tab === label ? 'selected' : ''}
                onClick={() => setTab(label)}
              >
                {label}
                <span>{rows.length}</span>
              </button>
            ))}
          </div>
          <div id="home-tasks" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {groups[tab as keyof typeof groups].length ? (
              groups[tab as keyof typeof groups].map((task) => (
                <TaskRow key={task.id} task={task} />
              ))
            ) : (
              <Empty
                title={
                  tab === 'Hoy' ? 'Tu agenda de hoy está al día' : 'No hay tareas en esta sección'
                }
              >
                Podés revisar otros seguimientos o registrar una nueva actividad.
              </Empty>
            )}
          </div>
        </section>
        <section className="panel opportunities-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EN MOVIMIENTO</span>
              <h2>Tus oportunidades</h2>
            </div>
            <Icon name="pipeline" />
          </div>
          <div className="opportunity-list">
            {opportunities.slice(0, 4).map((o) => (
              <MiniOpportunity key={o.id} opportunity={o} />
            ))}
            {!opportunities.length && (
              <Empty title="Todavía no tenés oportunidades abiertas">
                Calificá una empresa para dar el siguiente paso.
              </Empty>
            )}
          </div>
          <a href="#/pipeline" className="panel-footer-link">
            Explorá el pipeline <Icon name="chevron" size={16} />
          </a>
        </section>
      </div>
      <section className="panel unattended-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">QUE NINGÚN VÍNCULO QUEDE EN PAUSA</span>
            <h2>
              Empresas sin próximo paso <span className="count">{neglected.length}</span>
            </h2>
          </div>
          <span className="muted">Todo el equipo</span>
        </div>
        {neglected.length ? (
          <div className="unattended-grid">
            {neglected.map((c) => (
              <article key={c.id}>
                <div className="company-monogram">{c.name.slice(0, 1)}</div>
                <div>
                  <a href={`#/empresas/${c.id}`}>
                    <strong>{c.name}</strong>
                  </a>
                  <span>
                    {userName(c.owner)} · {c.status}
                  </span>
                </div>
                <button
                  className="icon-button"
                  aria-label={`Registrar actividad en ${c.name}`}
                  onClick={() => open({ type: 'activity', companyId: c.id })}
                >
                  <Icon name="plus" />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <p className="panel-note">Todas las empresas activas tienen seguimiento agendado.</p>
        )}
      </section>
    </>
  )
}

function Stat({
  icon,
  label,
  value,
  detail,
  accent = false,
}: {
  icon: string
  label: string
  value: number
  detail: string
  accent?: boolean
}) {
  return (
    <article className={`stat-card ${accent ? 'stat-accent' : ''}`}>
      <div className="stat-top">
        <span>{label}</span>
        <Icon name={icon} />
      </div>
      <strong className="stat-number">{value.toString().padStart(2, '0')}</strong>
      <small>{detail}</small>
    </article>
  )
}
function MiniOpportunity({ opportunity: o }: { opportunity: Opportunity }) {
  return (
    <a className="mini-opportunity" href={`#/empresas/${o.companyId}`}>
      <div>
        <Badge value={o.stage} />
        <span>{dateLabel(o.estimated)}</span>
      </div>
      <strong>{o.title}</strong>
      <div>
        <span>{money(o.amount, o.currency)}</span>
        <Icon name="chevron" size={16} />
      </div>
    </a>
  )
}

export function Companies() {
  const { state: s, open } = useCRM()
  const [search, setSearch] = useState(''),
    [status, setStatus] = useState(''),
    [owner, setOwner] = useState(''),
    [source, setSource] = useState(''),
    [sector, setSector] = useState('')
  const all = liveCompanies(s)
  const q = search.toLocaleLowerCase()
  const rows = all.filter(
    (c) =>
      (!status || c.status === status) &&
      (!owner || c.owner === owner) &&
      (!source || c.source === source) &&
      (!sector || c.sector === sector) &&
      (!q ||
        `${c.name} ${c.web} ${s.contacts
          .filter((x) => x.companyId === c.id && !x.archivedAt)
          .map((x) => x.name + ' ' + x.email)
          .join(' ')}`
          .toLocaleLowerCase()
          .includes(q)),
  )
  return (
    <>
      <PageHeading
        eyebrow="RELACIONES QUE CRECEN"
        title="Empresas"
        description="Conocé a tus prospectos. Construí el vínculo, paso a paso."
      >
        <button className="button primary" onClick={() => open({ type: 'company' })}>
          <Icon name="plus" />
          Nueva empresa
        </button>
      </PageHeading>
      <section className="panel">
        <div className="filters company-filters">
          <Field label="Buscar empresas">
            <div className="search-input">
              <Icon name="search" />
              <input
                type="search"
                placeholder="Empresa, web o contacto…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </Field>
          <Field label="Estado">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Todos los estados</option>
              {STATUSES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Responsable">
            <select value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value="">Todo el equipo</option>
              {USERS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Origen">
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="">Todos los orígenes</option>
              {SOURCES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Sector">
            <select value={sector} onChange={(e) => setSector(e.target.value)}>
              <option value="">Todos los sectores</option>
              {SECTORS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="list-caption">
          <span>
            <strong>{rows.length}</strong> de {all.length} empresas
          </span>
          <button
            className="text-link"
            onClick={() => {
              setSearch('')
              setStatus('')
              setOwner('')
              setSource('')
              setSector('')
            }}
          >
            Limpiar filtros
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Estado</th>
                <th>Sector / origen</th>
                <th>Responsable</th>
                <th>Próxima acción</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const task = pendingTasks(s)
                  .filter((t) => t.companyId === c.id)
                  .sort((a, b) => a.due.localeCompare(b.due))[0]
                return (
                  <tr key={c.id}>
                    <td>
                      <a className="company-cell" href={`#/empresas/${c.id}`}>
                        <span className="company-monogram">{c.name.slice(0, 1)}</span>
                        <span>
                          <strong>{c.name}</strong>
                          <small>{domain(c.web) || 'Sin web'}</small>
                        </span>
                      </a>
                    </td>
                    <td>
                      <Badge value={c.status} />
                    </td>
                    <td>
                      <span>{c.sector}</span>
                      <small>{c.source}</small>
                    </td>
                    <td>
                      <div className="owner-cell">
                        <Avatar user={c.owner} small />
                        {userName(c.owner)}
                      </div>
                    </td>
                    <td>
                      {task ? (
                        <>
                          <span>{task.action}</span>
                          <small className={task.due < today() ? 'overdue-text' : ''}>
                            {dateLabel(task.due)}
                          </small>
                        </>
                      ) : (
                        <span className="muted">{isActive(c) ? 'Sin próximo paso' : '—'}</span>
                      )}
                    </td>
                    <td>
                      {isActive(c) && (
                        <button
                          className="icon-button"
                          aria-label={`Registrar actividad en ${c.name}`}
                          title="Registrar actividad"
                          onClick={() => open({ type: 'activity', companyId: c.id })}
                        >
                          <Icon name="plus" />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <Empty title="No encontramos empresas">
            Probá con otra búsqueda o limpiá los filtros.
          </Empty>
        )}
      </section>
    </>
  )
}

export function CompanyDetail({ id }: { id: string }) {
  const { state: s, user, open, send, navigate } = useCRM()
  const c = s.companies.find((c) => c.id === id && !c.archivedAt)
  const [tab, setTab] = useState('Historial')
  if (!c)
    return (
      <>
        <PageHeading
          eyebrow="EMPRESAS"
          title="Empresa no disponible"
          description="Puede haber sido archivada o pertenecer a una sesión anterior."
        />
        <a href="#/empresas" className="button secondary">
          Volver a empresas
        </a>
      </>
    )
  const editable = canEdit(user, c.owner)
  const contacts = s.contacts.filter((x) => x.companyId === id && !x.archivedAt),
    opportunities = liveOpportunities(s).filter((x) => x.companyId === id),
    tasks = pendingTasks(s).filter((t) => t.companyId === id)
  const timeline = [
    ...s.history
      .filter((x) => x.companyId === id)
      .map((x) => ({
        id: x.id,
        at: x.at,
        actor: x.actor,
        title: x.kind,
        detail: x.detail,
        kind: 'event' as const,
      })),
    ...s.activities
      .filter((x) => x.companyId === id && !x.archivedAt)
      .map((x) => ({
        id: x.id,
        at: x.at,
        actor: x.owner,
        title: x.kind,
        detail: x.result,
        nextAction: x.nextAction,
        nextDate: x.nextDate,
        kind: 'activity' as const,
        contact: s.contacts.find((c) => c.id === x.contactId)?.name,
        opportunity: s.opportunities.find((o) => o.id === x.opportunityId)?.title,
      })),
  ].sort((a, b) => b.at.localeCompare(a.at))
  const archive = (
    entity: 'companies' | 'contacts' | 'opportunities' | 'activities',
    entityId: string,
    label: string,
  ) =>
    open({
      type: 'confirm',
      title: `Archivar ${label}`,
      description:
        'El registro se ocultará de las vistas operativas. Se conserva su información en memoria y se registra la baja en el historial.',
      action: () => {
        if (send({ type: 'archive', entity, id: entityId }) && entity === 'companies')
          navigate('/empresas')
      },
    })
  return (
    <>
      <a className="back-link" href="#/empresas">
        Empresas / Ficha de empresa
      </a>
      <PageHeading
        eyebrow={`${c.sector.toUpperCase()} · ${c.source.toUpperCase()}`}
        title={c.name}
        description={domain(c.web) || 'Sin sitio web registrado'}
      >
        <Badge value={c.status} />
        {isActive(c) && (
          <button
            className="button primary"
            onClick={() => open({ type: 'activity', companyId: id })}
          >
            <Icon name="plus" />
            Registrar actividad
          </button>
        )}
      </PageHeading>
      <div className="company-detail-grid">
        <aside className="panel company-summary">
          <div className="company-detail-avatar">{c.name.slice(0, 1)}</div>
          <h2>El vínculo, en contexto</h2>
          <dl>
            <div>
              <dt>Responsable</dt>
              <dd>
                <Avatar user={c.owner} small />
                {userName(c.owner)}
              </dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <Badge value={c.status} />
              </dd>
            </div>
            <div>
              <dt>Servicio de interés</dt>
              <dd>{s.services.find((x) => x.id === c.interest)?.name || 'Por identificar'}</dd>
            </div>
            <div>
              <dt>Necesidad</dt>
              <dd>{c.need || 'Todavía sin identificar'}</dd>
            </div>
            <div>
              <dt>Decisor</dt>
              <dd>{c.decisionMaker ? 'Identificado' : 'Por identificar'}</dd>
            </div>
            {c.discardReason && (
              <div>
                <dt>Motivo de descarte</dt>
                <dd>{c.discardReason}</dd>
              </div>
            )}
          </dl>
          <div className="summary-actions">
            {editable && (
              <button className="button secondary" onClick={() => open({ type: 'company', id })}>
                <Icon name="edit" size={16} />
                Editar empresa
              </button>
            )}
            {editable && isActive(c) && c.status !== 'cliente' && (
              <button
                className="button burgundy"
                onClick={() => open({ type: 'qualify', companyId: id })}
              >
                Calificar empresa
              </button>
            )}
            {editable && c.status === 'descartado' && (
              <button
                className="button burgundy"
                onClick={() => send({ type: 'reactivate', companyId: id })}
              >
                Reactivar empresa
              </button>
            )}
            {editable && isActive(c) && (
              <button
                className="text-link danger-text"
                onClick={() => open({ type: 'discard', companyId: id })}
              >
                Descartar empresa
              </button>
            )}
            {user === 'analia' && (
              <button className="text-link" onClick={() => archive('companies', id, 'empresa')}>
                <Icon name="archive" size={16} />
                Archivar empresa
              </button>
            )}
            {!editable && (
              <p className="muted">
                Podés ver esta empresa y registrar actividades. La edición corresponde a su
                responsable.
              </p>
            )}
          </div>
        </aside>
        <div className="detail-main">
          <section className="panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EL PRÓXIMO PASO</span>
                <h2>
                  Seguimientos pendientes <span className="count">{tasks.length}</span>
                </h2>
              </div>
            </div>
            {tasks.length ? (
              tasks.map((t) => <TaskRow key={t.id} task={t} showCompany={false} />)
            ) : (
              <p className="panel-note">
                {isActive(c)
                  ? 'Esta empresa necesita una próxima acción.'
                  : 'Empresa descartada; seguimientos cancelados.'}
              </p>
            )}
          </section>
          <section className="panel detail-content">
            <div
              className="tabs detail-tabs"
              role="tablist"
              onKeyDown={tabKeys}
              aria-label="Información de empresa"
            >
              {['Historial', 'Contactos', 'Oportunidades'].map((x) => (
                <button
                  key={x}
                  role="tab"
                  tabIndex={tab === x ? 0 : -1}
                  aria-selected={tab === x}
                  id={`detail-tab-${x}`}
                  aria-controls="detail-tabpanel"
                  onClick={() => setTab(x)}
                  className={tab === x ? 'selected' : ''}
                >
                  {x}
                  {x !== 'Historial' && (
                    <span>{x === 'Contactos' ? contacts.length : opportunities.length}</span>
                  )}
                </button>
              ))}
            </div>
            <div id="detail-tabpanel" role="tabpanel" aria-labelledby={`detail-tab-${tab}`}>
              {tab === 'Historial' && (
                <div className="timeline">
                  {timeline.length ? (
                    timeline.map((event) => (
                      <article key={event.id} className={`timeline-event ${event.kind}`}>
                        <div className="timeline-dot">
                          <Icon name={event.kind === 'activity' ? 'mail' : 'check'} size={14} />
                        </div>
                        <div>
                          <div className="timeline-title">
                            <strong>{event.title}</strong>
                            <time dateTime={event.at}>
                              {dateLabel(event.at)} ·{' '}
                              {new Intl.DateTimeFormat('es-AR', {
                                hour: '2-digit',
                                minute: '2-digit',
                                timeZone: 'America/Argentina/Buenos_Aires',
                              }).format(new Date(event.at))}
                            </time>
                          </div>
                          <p>{event.detail}</p>
                          {'nextAction' in event && (
                            <small>
                              Próximo paso registrado: {event.nextAction} ·{' '}
                              {dateLabel(event.nextDate)}
                            </small>
                          )}
                          {'contact' in event && (event.contact || event.opportunity) && (
                            <small>
                              {[event.contact, event.opportunity].filter(Boolean).join(' · ')}
                            </small>
                          )}
                          <span className="timeline-actor">{userName(event.actor)}</span>
                          {event.kind === 'activity' && canEdit(user, event.actor) && (
                            <button
                              className="text-link"
                              onClick={() => open({ type: 'activity-edit', id: event.id })}
                            >
                              Editar actividad
                            </button>
                          )}
                          {user === 'analia' && event.kind === 'activity' && (
                            <button
                              className="text-link"
                              onClick={() => archive('activities', event.id, 'actividad')}
                            >
                              Archivar actividad
                            </button>
                          )}
                        </div>
                      </article>
                    ))
                  ) : (
                    <Empty title="El historial comienza acá" />
                  )}
                </div>
              )}
              {tab === 'Contactos' && (
                <div className="tab-content">
                  <div className="section-heading">
                    <h2>Contactos de la empresa</h2>
                    {editable && (
                      <button
                        className="button secondary"
                        onClick={() => open({ type: 'contact', companyId: id })}
                      >
                        <Icon name="plus" size={16} />
                        Agregar contacto
                      </button>
                    )}
                  </div>
                  {contacts.map((contact) => (
                    <article className="contact-card" key={contact.id}>
                      <div className="contact-icon">
                        <Icon name="user" />
                      </div>
                      <div>
                        <h3>{contact.name}</h3>
                        <p>{contact.position || 'Sin cargo informado'}</p>
                        {contact.email && <span>{contact.email}</span>}
                        {contact.linkedin && (
                          <a href={contact.linkedin} target="_blank" rel="noreferrer">
                            Perfil de LinkedIn
                          </a>
                        )}
                      </div>
                      <div className="contact-actions">
                        {editable && (
                          <button
                            className="icon-button"
                            aria-label={`Editar contacto ${contact.name}`}
                            onClick={() => open({ type: 'contact', companyId: id, id: contact.id })}
                          >
                            <Icon name="edit" size={17} />
                          </button>
                        )}
                        {user === 'analia' && (
                          <button
                            className="icon-button"
                            aria-label={`Archivar contacto ${contact.name}`}
                            onClick={() => archive('contacts', contact.id, 'contacto')}
                          >
                            <Icon name="archive" size={17} />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                  {!contacts.length && (
                    <Empty title="Conocé a las personas detrás de la empresa">
                      Agregá un contacto para poder calificarla.
                    </Empty>
                  )}
                </div>
              )}
              {tab === 'Oportunidades' && (
                <div className="tab-content">
                  <div className="section-heading">
                    <h2>Oportunidades comerciales</h2>
                    {editable && ['calificado', 'cliente'].includes(c.status) && (
                      <button
                        className="button secondary"
                        onClick={() => open({ type: 'opportunity', companyId: id })}
                      >
                        <Icon name="plus" size={16} />
                        Nueva oportunidad
                      </button>
                    )}
                  </div>
                  {!['calificado', 'cliente'].includes(c.status) && (
                    <p className="notice">Calificá la empresa para generar oportunidades.</p>
                  )}
                  {opportunities.map((o) => (
                    <article key={o.id} className="opportunity-detail-card">
                      <div>
                        <Badge value={o.stage} />
                        <h3>{o.title}</h3>
                        <p>
                          {money(o.amount, o.currency)} · {userName(o.owner)} · Cierre estimado{' '}
                          {dateLabel(o.estimated)}
                        </p>
                        {o.stage === 'Perdida' && (
                          <p>
                            Motivo: {o.loss}
                            {o.lossNote ? ` · ${o.lossNote}` : ''}
                          </p>
                        )}
                        {o.closed && <small>Cierre real: {dateLabel(o.closed)}</small>}
                      </div>
                      <div className="contact-actions">
                        {canEdit(user, o.owner) && (
                          <button
                            className="button secondary"
                            onClick={() => open({ type: 'opportunity', companyId: id, id: o.id })}
                          >
                            Editar oportunidad
                          </button>
                        )}
                        {user === 'analia' && (
                          <button
                            className="icon-button"
                            aria-label={`Archivar oportunidad ${o.title}`}
                            onClick={() => archive('opportunities', o.id, 'oportunidad')}
                          >
                            <Icon name="archive" size={17} />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                  {!opportunities.length && (
                    <Empty title="La próxima oportunidad empieza con una necesidad" />
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

export function Pipeline() {
  const { state: s, user, send, open } = useCRM()
  const [owner, setOwner] = useState(''),
    [currency, setCurrency] = useState(''),
    [query, setQuery] = useState(''),
    [dragStage, setDragStage] = useState<Stage | null>(null)
  const opportunities = liveOpportunities(s).filter(
    (o) =>
      (!owner || o.owner === owner) &&
      (!currency || o.currency === currency) &&
      `${o.title} ${s.companies.find((c) => c.id === o.companyId)?.name}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
  )
  function move(o: Opportunity, stage: Stage) {
    setDragStage(null)
    if (!canEdit(user, o.owner) || stage === o.stage) return
    if (['Ganada', 'Perdida'].includes(stage) || (stage !== 'Diagnóstico' && !o.amount))
      open({ type: 'opportunity', id: o.id, companyId: o.companyId, stage })
    else send({ type: 'opportunity', id: o.id, companyId: o.companyId, data: { ...o, stage } })
  }
  return (
    <>
      <PageHeading
        eyebrow="DEL INTERÉS AL ACUERDO"
        title="Pipeline"
        description="Cada oportunidad en su momento. Arrastrá una tarjeta o usá su selector de etapa."
      />
      <div className="pipeline-toolbar">
        <Field label="Buscar oportunidad">
          <div className="search-input">
            <Icon name="search" />
            <input
              type="search"
              placeholder="Título o empresa…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </Field>
        <Field label="Responsable">
          <select value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">Todo el equipo</option>
            {USERS.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Moneda">
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="">ARS y USD</option>
            <option>ARS</option>
            <option>USD</option>
          </select>
        </Field>
        <span className="muted pipeline-total">{opportunities.length} oportunidades</span>
      </div>
      <div className="kanban" aria-label="Pipeline de oportunidades">
        {STAGES.map((stage) => {
          const rows = opportunities.filter((o) => o.stage === stage)
          return (
            <section
              key={stage}
              data-testid={`column-${stage}`}
              className={`kanban-column column-${stage.toLowerCase()} ${dragStage === stage ? 'drag-over' : ''}`}
              aria-label={`Etapa ${stage}`}
              onDragOver={(e) => {
                e.preventDefault()
                setDragStage(stage)
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragStage(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                const o = opportunities.find((x) => x.id === e.dataTransfer.getData('text/plain'))
                if (o) move(o, stage)
                setDragStage(null)
              }}
            >
              <div className="kanban-heading">
                <h2>{stage}</h2>
                <span>{rows.length}</span>
              </div>
              <div className="kanban-values">
                <span>
                  {money(
                    rows
                      .filter((o) => o.currency === 'USD')
                      .reduce((a, o) => a + (o.amount ?? 0), 0),
                    'USD',
                  )}
                </span>
                <span>
                  {money(
                    rows
                      .filter((o) => o.currency === 'ARS')
                      .reduce((a, o) => a + (o.amount ?? 0), 0),
                    'ARS',
                  )}
                </span>
              </div>
              <div className="kanban-cards">
                {rows.map((o) => (
                  <article
                    key={o.id}
                    className="opportunity-card"
                    data-testid={`opportunity-${o.id}`}
                    draggable={canEdit(user, o.owner)}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', o.id)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragEnd={() => setDragStage(null)}
                  >
                    <a className="card-company" href={`#/empresas/${o.companyId}`}>
                      {s.companies.find((c) => c.id === o.companyId)?.name}
                    </a>
                    <h3>{o.title}</h3>
                    <span className="service-label">
                      {s.services.find((x) => x.id === o.service)?.name}
                    </span>
                    <strong className="card-amount">{money(o.amount, o.currency)}</strong>
                    <div className="card-meta">
                      <span>
                        <Icon name="calendar" size={14} />
                        {dateLabel(o.estimated)}
                      </span>
                      <Avatar user={o.owner} small />
                    </div>
                    {o.stage === 'Perdida' && <p className="loss-label">Motivo: {o.loss}</p>}
                    {canEdit(user, o.owner) ? (
                      <div className="card-actions">
                        <label className="sr-only" htmlFor={`move-${o.id}`}>
                          Mover {o.title} a
                        </label>
                        <select
                          id={`move-${o.id}`}
                          aria-label={`Mover ${o.title} a`}
                          value={o.stage}
                          onChange={(e) => move(o, e.target.value as Stage)}
                        >
                          {STAGES.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                        <button
                          className="icon-button"
                          aria-label={`Editar ${o.title}`}
                          onClick={() =>
                            open({ type: 'opportunity', companyId: o.companyId, id: o.id })
                          }
                        >
                          <Icon name="edit" size={16} />
                        </button>
                      </div>
                    ) : (
                      <span className="card-readonly">Edición: {userName(o.owner)}</span>
                    )}
                  </article>
                ))}
                {!rows.length && (
                  <div className="kanban-empty">Sin oportunidades en esta etapa</div>
                )}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

export function Activities() {
  const { state: s, user, open } = useCRM()
  const [owner, setOwner] = useState<string>(user),
    [status, setStatus] = useState('pendiente'),
    [range, setRange] = useState('todas')
  const tasks = s.tasks
    .filter(
      (t) =>
        !t.archivedAt &&
        belongsToLive(s, t.companyId) &&
        (!owner || t.owner === owner) &&
        (status === 'todas' || t.status === status) &&
        (range === 'todas' ||
          (range === 'hoy'
            ? t.due === today()
            : range === 'vencidas'
              ? t.due < today()
              : t.due > today())),
    )
    .sort((a, b) => a.due.localeCompare(b.due))
  const activities = s.activities
    .filter((a) => !a.archivedAt && belongsToLive(s, a.companyId) && (!owner || a.owner === owner))
    .sort((a, b) => b.at.localeCompare(a.at))
  return (
    <>
      <PageHeading
        eyebrow="CONTINUIDAD EN CADA VÍNCULO"
        title="Actividades"
        description="Una agenda compartida para que cada conversación tenga su siguiente paso."
      >
        <button className="button primary" onClick={() => open({ type: 'activity' })}>
          <Icon name="plus" />
          Registrar actividad
        </button>
      </PageHeading>
      <section className="panel">
        <div className="filters agenda-filters">
          <Field label="Responsable">
            <select value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value="">Todo el equipo</option>
              {USERS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Estado de tarea">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="pendiente">Pendientes</option>
              <option value="completada">Completadas</option>
              <option value="cancelada">Canceladas</option>
              <option value="todas">Todas</option>
            </select>
          </Field>
          <Field label="Vencimiento">
            <select value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="todas">Todas las fechas</option>
              <option value="hoy">Hoy</option>
              <option value="vencidas">Anteriores a hoy</option>
              <option value="proximas">Próximas</option>
            </select>
          </Field>
        </div>
        <div className="section-heading">
          <h2>
            Agenda de seguimientos <span className="count">{tasks.length}</span>
          </h2>
        </div>
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} />
        ))}
        {!tasks.length && <Empty title="No hay tareas con estos filtros" />}
      </section>
      <section className="panel recent-activities">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CONVERSACIONES REGISTRADAS</span>
            <h2>Actividades realizadas</h2>
          </div>
          <span className="muted">{activities.length} registros</span>
        </div>
        {activities.slice(0, 50).map((a) => (
          <article key={a.id} className="activity-list-row">
            <div className="task-mark">
              <Icon name="mail" size={18} />
            </div>
            <div>
              <a href={`#/empresas/${a.companyId}`}>
                <strong>{s.companies.find((c) => c.id === a.companyId)?.name}</strong>
              </a>
              <p>{a.result}</p>
              <small>
                {a.kind} · {userName(a.owner)} · {dateLabel(a.at)}
              </small>
              <small className="block">
                Próximo paso registrado: {a.nextAction} · {dateLabel(a.nextDate)}
              </small>
            </div>
            {canEdit(user, a.owner) && (
              <button
                className="icon-button"
                aria-label={`Editar actividad de ${userName(a.owner)} en ${s.companies.find((c) => c.id === a.companyId)?.name}`}
                onClick={() => open({ type: 'activity-edit', id: a.id })}
              >
                <Icon name="edit" size={18} />
              </button>
            )}
          </article>
        ))}
        {!activities.length && <Empty title="Las próximas conversaciones van a aparecer acá" />}
      </section>
    </>
  )
}

export function Indicators() {
  const { state: s } = useCRM()
  const [start, setStart] = useState(shiftDay(today(), -30)),
    [end, setEnd] = useState(today())
  const invalid = start && end && start > end
  const within = (date: string) => (!start || date >= start) && (!end || date <= end)
  const opportunities = liveOpportunities(s)
  const closed = opportunities.filter((o) => !isOpen(o) && o.closed && within(o.closed))
  const won = closed.filter((o) => o.stage === 'Ganada').length
  const activities = s.activities.filter(
    (a) =>
      !a.archivedAt &&
      belongsToLive(s, a.companyId) &&
      within(
        new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(
          new Date(a.at),
        ),
      ),
  )
  const activitiesByUser = USERS.map((u) => ({
    ...u,
    count: activities.filter((a) => a.owner === u.id).length,
    overdue: pendingTasks(s).filter((t) => t.owner === u.id && t.due < today()).length,
  }))
  const maximum = Math.max(1, ...activitiesByUser.map((u) => u.count))
  return (
    <>
      <PageHeading
        eyebrow="DATOS PARA DECIDIR"
        title="Indicadores"
        description="El pulso comercial del equipo, con contexto y sin mezclar monedas."
      />
      <div className="panel indicator-period">
        <Field label="Desde">
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="Hasta">
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </Field>
        <button
          className="button secondary"
          onClick={() => {
            setStart('')
            setEnd('')
          }}
        >
          Todo el historial
        </button>
        <p>
          El período filtra actividades y cierres. Pipeline y seguimientos muestran el estado
          actual.
        </p>
      </div>
      {invalid ? (
        <p className="form-error" role="alert">
          La fecha «desde» debe ser anterior o igual a «hasta».
        </p>
      ) : (
        <>
          <div className="stats-grid">
            <Stat
              icon="mail"
              label="Actividades realizadas"
              value={activities.length}
              detail="En el período seleccionado"
            />
            <article className="stat-card conversion-card">
              <div className="stat-top">
                <span>Tasa de conversión</span>
                <Icon name="chart" />
              </div>
              <strong className="stat-number">
                {closed.length ? Math.round((won / closed.length) * 100) + '%' : '—'}
              </strong>
              <small>
                {won} ganadas / {closed.length} cerradas{' '}
                {closed.length === 0 ? '· Sin cierres en el período' : '(ganadas + perdidas)'}
              </small>
            </article>
            <Stat
              icon="clock"
              label="Tareas vencidas"
              value={pendingTasks(s).filter((t) => t.due < today()).length}
              detail="Pendientes al día de hoy"
              accent
            />
            <Stat
              icon="building"
              label="Sin próxima acción"
              value={unattended(s).length}
              detail="Empresas activas · estado actual"
            />
          </div>
          <div className="indicator-grid">
            <section className="panel">
              <div className="section-heading">
                <h2>Actividades por usuario</h2>
                <span className="muted">Período seleccionado</span>
              </div>
              <div className="user-bars">
                {activitiesByUser.map((u) => (
                  <div key={u.id}>
                    <div>
                      <span>
                        <Avatar user={u.id} small />
                        {u.name}
                      </span>
                      <strong>{u.count}</strong>
                    </div>
                    <div className="bar-track">
                      <span style={{ width: `${(u.count / maximum) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel">
              <div className="section-heading">
                <h2>Vencidas por usuario</h2>
                <span className="muted">Estado actual</span>
              </div>
              <div className="overdue-users">
                {activitiesByUser.map((u) => (
                  <div key={u.id}>
                    <span>
                      <Avatar user={u.id} small />
                      {u.name}
                    </span>
                    <strong className={u.overdue ? 'overdue-text' : ''}>{u.overdue} tareas</strong>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <section className="panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">FOTO ACTUAL</span>
                <h2>Oportunidades y valor por etapa</h2>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Etapa</th>
                    <th>Oportunidades</th>
                    <th>Valor en USD</th>
                    <th>Valor en ARS</th>
                    <th>Sin estimar</th>
                  </tr>
                </thead>
                <tbody>
                  {STAGES.map((stage) => {
                    const rows = opportunities.filter((o) => o.stage === stage)
                    return (
                      <tr key={stage}>
                        <td>
                          <Badge value={stage} />
                        </td>
                        <td>{rows.length}</td>
                        <td>
                          {money(
                            rows
                              .filter((o) => o.currency === 'USD')
                              .reduce((n, o) => n + (o.amount ?? 0), 0),
                            'USD',
                          )}
                        </td>
                        <td>
                          {money(
                            rows
                              .filter((o) => o.currency === 'ARS')
                              .reduce((n, o) => n + (o.amount ?? 0), 0),
                            'ARS',
                          )}
                        </td>
                        <td>{rows.filter((o) => o.amount === null).length}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="panel-note">
              Diagnóstico, Propuesta y Negociación integran el pipeline activo. Ganada y Perdida se
              muestran como referencia; no se suman al valor activo.
            </p>
          </section>
          <section className="panel">
            <div className="section-heading">
              <h2>Empresas activas sin próxima acción</h2>
            </div>
            <div className="unattended-grid">
              {unattended(s).map((c) => (
                <article key={c.id}>
                  <Avatar user={c.owner} small />
                  <div>
                    <a href={`#/empresas/${c.id}`}>
                      <strong>{c.name}</strong>
                    </a>
                    <span>{userName(c.owner)}</span>
                  </div>
                </article>
              ))}
            </div>
            {!unattended(s).length && (
              <p className="panel-note">Todas las empresas activas tienen seguimiento pendiente.</p>
            )}
          </section>
        </>
      )}
    </>
  )
}

function downloadTemplate() {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'then-sales-empresas.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function ImportPage() {
  const { state: s, user, send } = useCRM()
  const [rows, setRows] = useState<PreviewRow[]>([]),
    [error, setError] = useState(''),
    [due, setDue] = useState(businessDate()),
    [filename, setFilename] = useState(''),
    [summary, setSummary] = useState<{
      imported: number
      duplicates: number
      errors: number
      omitted: number
    } | null>(null)
  const counts = useMemo(
    () => ({
      selected: rows.filter((r) => r.selected).length,
      duplicates: rows.filter((r) => r.matches.length && !r.errors.length).length,
      errors: rows.filter((r) => r.errors.length).length,
    }),
    [rows],
  )
  async function read(file: File | undefined) {
    if (!file) return
    setError('')
    setRows([])
    setSummary(null)
    setFilename(file.name)
    try {
      if (file.size > 1024 * 1024)
        throw new Error('El archivo supera 1 MB. Dividilo en archivos más pequeños.')
      setRows(previewCSV(await file.text(), s, user))
    } catch (e) {
      setError((e as Error).message)
    }
  }
  function importRows() {
    setError('')
    const result = send({
      type: 'import',
      rows: rows.filter((r) => r.selected).map((r) => r.data),
      due,
    })
    if (result) {
      setSummary({
        imported: counts.selected,
        duplicates: rows.filter((r) => r.matches.length && !r.errors.length && !r.selected).length,
        errors: counts.errors,
        omitted: rows.filter((r) => !r.selected && !r.matches.length && !r.errors.length).length,
      })
      setRows([])
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="DE LA PLANILLA AL VÍNCULO"
        title="Importación"
        description="Traé tus empresas con su primer seguimiento. Revisá los datos antes de incorporarlos."
      >
        <button className="button secondary" onClick={downloadTemplate}>
          <Icon name="import" />
          Descargar plantilla CSV
        </button>
      </PageHeading>
      <div className="import-steps">
        <span className={!rows.length && !summary ? 'current' : ''}>
          1 <strong>Elegí el archivo</strong>
        </span>
        <span className={rows.length ? 'current' : ''}>
          2 <strong>Revisá los datos</strong>
        </span>
        <span className={summary ? 'current' : ''}>
          3 <strong>Importá con seguimiento</strong>
        </span>
      </div>
      <section className="panel import-panel">
        <div className="upload-zone">
          <div className="upload-icon">
            <Icon name="import" size={30} />
          </div>
          <h2>Todo empieza con una buena base</h2>
          <p>CSV de hasta 1 MB y 500 filas. Usá las columnas de la plantilla.</p>
          <label className="button primary upload-label">
            Elegir archivo CSV
            <input
              aria-label="Elegir archivo CSV"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                void read(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          <button
            className="text-link"
            onClick={() => {
              setRows(previewCSV(CSV_TEMPLATE, s, user))
              setFilename('ejemplo.csv')
              setSummary(null)
              setError('')
            }}
          >
            Probar con un ejemplo ficticio
          </button>
          {filename && <small>Archivo: {filename}</small>}
        </div>
        <div className="import-help">
          <h3>Antes de importar</h3>
          <p>
            Empresa, sector y origen son obligatorios. Responsable vacío = {userName(user)}. Podés
            agregar un contacto principal en cada fila.
          </p>
          <p>
            Los dominios normalizados y los nombres similares generan una advertencia. Gmail,
            Hotmail, Outlook y Yahoo se excluyen de la comparación de dominios.
          </p>
          <p>
            Una empresa nueva entra con una tarea «Primer contacto». Tres días hábiles excluyen
            fines de semana; no contemplan feriados.
          </p>
          <small>
            Sectores: {SECTORS.join(', ')}.<br />
            Orígenes: {SOURCES.join(', ')}.
          </small>
        </div>
      </section>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {summary && (
        <section className="panel import-result" role="status">
          <span className="result-check">
            <Icon name="check" size={30} />
          </span>
          <h2>Importación completada</h2>
          <p>
            <strong>{summary.imported} filas importadas</strong> · {summary.duplicates} excluidas
            por duplicado · {summary.errors} con errores · {summary.omitted} omitidas manualmente.
          </p>
          <p>Las empresas ya tienen su tarea «Primer contacto» para el {dateLabel(due)}.</p>
          <a href="#/empresas" className="button secondary">
            Ver empresas
          </a>
        </section>
      )}
      {rows.length > 0 && (
        <section className="panel preview-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">REVISIÓN ANTES DE INCORPORAR</span>
              <h2>Vista previa</h2>
            </div>
            <span>
              {counts.selected} seleccionadas · {counts.duplicates} posibles duplicados ·{' '}
              {counts.errors} con errores
            </span>
          </div>
          <div className="notice preview-notice">
            Los duplicados están excluidos inicialmente. Podés incluirlos marcando la fila de forma
            explícita. No se fusionan registros.
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Incluir</th>
                  <th>Fila / empresa</th>
                  <th>Responsable</th>
                  <th>Contacto principal</th>
                  <th>Validación</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.line}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Incluir fila ${r.line}`}
                        checked={r.selected}
                        disabled={r.errors.length > 0}
                        onChange={(e) =>
                          setRows(
                            rows.map((x, j) =>
                              j === i ? { ...x, selected: e.target.checked } : x,
                            ),
                          )
                        }
                      />
                    </td>
                    <td>
                      <strong>
                        {r.line} · {r.data.name || '(sin nombre)'}
                      </strong>
                      <small>{r.data.web || 'Sin web'}</small>
                    </td>
                    <td>{userName(r.data.owner)}</td>
                    <td>
                      {r.data.contact?.name || '—'}
                      <small>{r.data.contact?.email}</small>
                    </td>
                    <td>
                      {r.errors.length ? (
                        <span className="overdue-text">{r.errors.join(' ')}</span>
                      ) : r.matches.length ? (
                        <span className="duplicate-label">
                          Posible duplicado: {r.matches.join(', ')}
                        </span>
                      ) : (
                        <Badge value="válida" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="import-footer">
            <Field label="Fecha de Primer contacto *">
              <input type="date" required value={due} onChange={(e) => setDue(e.target.value)} />
            </Field>
            <button
              className="button primary"
              disabled={!counts.selected || !due}
              onClick={importRows}
            >
              Importar {counts.selected} empresas
            </button>
          </div>
        </section>
      )}
    </>
  )
}

export function Administration() {
  const { state: s, user, open } = useCRM()
  if (user !== 'analia')
    return (
      <>
        <PageHeading
          eyebrow="ADMINISTRACIÓN"
          title="Acceso de administradora"
          description="Solo Analía puede editar el catálogo de servicios."
        />
        <a href="#/inicio" className="button secondary">
          Volver a inicio
        </a>
      </>
    )
  return (
    <>
      <PageHeading
        eyebrow="A TU MEDIDA"
        title="Administración"
        description="Mantené el catálogo alineado con los servicios de Then Consulting."
      >
        <button className="button primary" onClick={() => open({ type: 'service' })}>
          <Icon name="plus" />
          Nuevo servicio
        </button>
      </PageHeading>
      <section className="panel">
        <div className="section-heading">
          <h2>Catálogo de servicios</h2>
          <span className="muted">{s.services.filter((x) => x.active).length} activos</span>
        </div>
        <div className="service-list">
          {s.services.map((x) => (
            <article key={x.id}>
              <div className="service-icon">
                <Icon name="spark" />
              </div>
              <div>
                <h3>{x.name}</h3>
                <span className="muted">
                  {x.active
                    ? 'Disponible para nuevas oportunidades'
                    : 'Inactivo · conserva referencias históricas'}
                </span>
              </div>
              <button
                className="button secondary"
                aria-label={`Editar servicio ${x.name}`}
                onClick={() => open({ type: 'service', id: x.id })}
              >
                Editar
              </button>
            </article>
          ))}
        </div>
        <p className="panel-note">
          Al desactivar un servicio, las oportunidades existentes conservan su referencia. Los
          nombres se actualizan sin cambiar su identificador.
        </p>
      </section>
    </>
  )
}
