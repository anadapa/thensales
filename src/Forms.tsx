import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useCRM } from './context'
import type { Modal } from './context'
import type { Command, CompanyInput, ContactInput, OpportunityInput } from './domain'
import {
  businessDate,
  duplicates,
  isActive,
  LOSSES,
  SECTORS,
  SOURCES,
  STAGES,
  today,
  userName,
} from './model'
import type { UserId } from './model'
import { Dialog, Field, OwnerSelect } from './ui'

export function FormDialog({
  modal,
  close,
  error,
}: {
  modal: Modal
  close: () => void
  error: string
}) {
  const { state: s, user, send, navigate } = useCRM()
  const companyId = 'companyId' in modal ? modal.companyId : undefined
  const company = s.companies.find((c) => c.id === companyId)
  const existingCompany =
    modal.type === 'company' ? s.companies.find((c) => c.id === modal.id) : undefined
  const contact = modal.type === 'contact' ? s.contacts.find((c) => c.id === modal.id) : undefined
  const opportunity =
    modal.type === 'opportunity' ? s.opportunities.find((o) => o.id === modal.id) : undefined
  const task =
    modal.type === 'activity'
      ? s.tasks.find((t) => t.id === modal.taskId)
      : modal.type === 'task-owner' || modal.type === 'task'
        ? s.tasks.find((t) => t.id === modal.id)
        : undefined
  const activity =
    modal.type === 'activity-edit' ? s.activities.find((a) => a.id === modal.id) : undefined
  const service = modal.type === 'service' ? s.services.find((x) => x.id === modal.id) : undefined
  const [companyData, setCompanyData] = useState<CompanyInput>(
    existingCompany ?? {
      name: '',
      web: '',
      sector: 'Tecnología',
      source: 'Prospección',
      owner: user,
    },
  )
  const [contactData, setContactData] = useState<ContactInput>(
    contact ?? { name: '', position: '', email: '', linkedin: '' },
  )
  const [need, setNeed] = useState(company?.need ?? '')
  const [interest, setInterest] = useState(
    company?.interest ?? s.services.find((x) => x.active)?.id ?? '',
  )
  const [decisionMaker, setDecisionMaker] = useState(company?.decisionMaker ?? false)
  const [reason, setReason] = useState('')
  const [activityCompany, setActivityCompany] = useState(task?.companyId ?? companyId ?? '')
  const [activityContact, setActivityContact] = useState(task?.contactId ?? '')
  const [activityOpportunity, setActivityOpportunity] = useState(task?.opportunityId ?? '')
  const [kind, setKind] = useState(activity?.kind ?? 'Llamada'),
    [result, setResult] = useState(activity?.result ?? ''),
    [next, setNext] = useState(modal.type === 'task' ? (task?.action ?? '') : ''),
    [due, setDue] = useState(modal.type === 'task' ? (task?.due ?? businessDate()) : businessDate())
  const [owner, setOwner] = useState<UserId>(task?.owner ?? user)
  const [oppData, setOppData] = useState<OpportunityInput>({
    title: opportunity?.title ?? '',
    service:
      opportunity?.service ?? company?.interest ?? s.services.find((x) => x.active)?.id ?? '',
    amount: opportunity?.amount ?? null,
    currency: opportunity?.currency ?? 'USD',
    estimated: opportunity?.estimated ?? businessDate(),
    stage:
      modal.type === 'opportunity'
        ? (modal.stage ?? opportunity?.stage ?? 'Diagnóstico')
        : 'Diagnóstico',
    owner: opportunity?.owner ?? user,
    closed: opportunity?.closed ?? today(),
    loss: opportunity?.loss ?? '',
    lossNote: opportunity?.lossNote ?? '',
  })
  const [serviceName, setServiceName] = useState(service?.name ?? ''),
    [active, setActive] = useState(service?.active ?? true)
  const [confirmed, setConfirmed] = useState(false)
  const companyMatches = duplicates(
    companyData.name,
    companyData.web,
    s.companies.filter((c) => !c.archivedAt && c.id !== existingCompany?.id),
  )
  const reassigning =
    (modal.type === 'company' && existingCompany && companyData.owner !== existingCompany.owner) ||
    (modal.type === 'opportunity' && opportunity && oppData.owner !== opportunity.owner) ||
    (modal.type === 'task-owner' && owner !== task?.owner)
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (reassigning && !confirmed) return
    let cmd: Command
    switch (modal.type) {
      case 'company':
        cmd = { type: 'company', id: modal.id, data: companyData }
        break
      case 'contact':
        cmd = { type: 'contact', companyId: modal.companyId, id: modal.id, data: contactData }
        break
      case 'qualify':
        cmd = { type: 'qualify', companyId: modal.companyId, need, interest, decisionMaker }
        break
      case 'discard':
        cmd = { type: 'discard', companyId: modal.companyId, reason }
        break
      case 'activity':
        cmd = {
          type: 'activity',
          companyId: activityCompany,
          taskId: modal.taskId,
          contactId: activityContact || undefined,
          opportunityId: activityOpportunity || undefined,
          kind,
          result,
          next,
          due,
          owner,
        }
        break
      case 'opportunity':
        cmd = { type: 'opportunity', companyId: modal.companyId, id: modal.id, data: oppData }
        break
      case 'service':
        cmd = { type: 'service', id: modal.id, name: serviceName, active }
        break
      case 'task-owner':
        cmd = { type: 'task-owner', id: modal.id, owner }
        break
      case 'task':
        cmd = { type: 'task', id: modal.id, action: next, due }
        break
      case 'activity-edit':
        cmd = { type: 'activity-edit', id: modal.id, kind, result }
        break
      case 'confirm':
        modal.action()
        return
    }
    const updated = send(cmd)
    if (updated) {
      close()
      if (modal.type === 'company' && !modal.id)
        navigate(`/empresas/${updated.companies.at(-1)!.id}`)
    }
  }
  const services = s.services.filter((x) => x.active || x.id === opportunity?.service)
  const serviceSelect = (value: string, onChange: (value: string) => void) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} required>
      <option value="">Elegí un servicio</option>
      {services.map((x) => (
        <option key={x.id} value={x.id}>
          {x.name}
          {!x.active ? ' (inactivo)' : ''}
        </option>
      ))}
    </select>
  )
  const changeCompany = (value: string) => {
    setActivityCompany(value)
    setActivityContact('')
    setActivityOpportunity('')
  }
  const names: Record<Modal['type'], string> = {
    company: existingCompany ? 'Editar empresa' : 'Nueva empresa',
    contact: contact ? 'Editar contacto' : 'Nuevo contacto',
    activity: task ? 'Completar tarea' : 'Registrar actividad',
    qualify: 'Calificar empresa',
    discard: 'Descartar empresa',
    opportunity: opportunity
      ? modal.type === 'opportunity' && modal.stage
        ? `Mover a ${modal.stage}`
        : 'Editar oportunidad'
      : 'Nueva oportunidad',
    service: service ? 'Editar servicio' : 'Nuevo servicio',
    'task-owner': 'Reasignar tarea',
    task: 'Editar seguimiento',
    'activity-edit': 'Editar actividad',
    confirm: modal.type === 'confirm' ? modal.title : '',
  }
  let content: ReactNode
  switch (modal.type) {
    case 'company':
      content = (
        <>
          <Field label="Nombre de la empresa *" className="full">
            <input
              required
              maxLength={120}
              value={companyData.name}
              onChange={(e) => setCompanyData({ ...companyData, name: e.target.value })}
            />
          </Field>
          <Field label="Sitio web" className="full">
            <input
              value={companyData.web}
              placeholder="https://empresa.example"
              onChange={(e) => setCompanyData({ ...companyData, web: e.target.value.trim() })}
            />
          </Field>
          {companyMatches.length > 0 && (
            <div className="notice full">
              Posible duplicado: {companyMatches.map((c) => c.name).join(', ')}. Revisá antes de
              guardar; no se fusionarán datos.
            </div>
          )}
          <Field label="Sector *">
            <select
              value={companyData.sector}
              onChange={(e) => setCompanyData({ ...companyData, sector: e.target.value })}
            >
              {SECTORS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Origen *">
            <select
              value={companyData.source}
              onChange={(e) => setCompanyData({ ...companyData, source: e.target.value })}
            >
              {SOURCES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Responsable *" className="full">
            <OwnerSelect
              value={companyData.owner}
              disabled={user !== 'analia'}
              onChange={(owner) => setCompanyData({ ...companyData, owner })}
            />
          </Field>
        </>
      )
      break
    case 'contact':
      content = (
        <>
          <p className="form-intro full">
            Contacto de {company?.name}. Responsable: {company && userName(company.owner)}.
          </p>
          <Field label="Nombre del contacto *" className="full">
            <input
              required
              value={contactData.name}
              onChange={(e) => setContactData({ ...contactData, name: e.target.value })}
            />
          </Field>
          <Field label="Cargo" className="full">
            <input
              value={contactData.position}
              onChange={(e) => setContactData({ ...contactData, position: e.target.value })}
            />
          </Field>
          <Field label="Correo">
            <input
              type="email"
              value={contactData.email}
              onChange={(e) => setContactData({ ...contactData, email: e.target.value })}
            />
          </Field>
          <Field label="LinkedIn">
            <input
              type="url"
              placeholder="https://linkedin.com/in/…"
              value={contactData.linkedin}
              onChange={(e) => setContactData({ ...contactData, linkedin: e.target.value })}
            />
          </Field>
        </>
      )
      break
    case 'qualify':
      content = (
        <>
          <p className="form-intro full">
            {company?.name} puede pasar directamente a calificado. Necesitás al menos un contacto
            registrado.
          </p>
          <Field label="Necesidad identificada *" className="full">
            <textarea required rows={3} value={need} onChange={(e) => setNeed(e.target.value)} />
          </Field>
          <Field label="Servicio de interés *" className="full">
            {serviceSelect(interest, setInterest)}
          </Field>
          <label className="check-field full">
            <input
              type="checkbox"
              checked={decisionMaker}
              onChange={(e) => setDecisionMaker(e.target.checked)}
            />{' '}
            Decisor identificado (opcional)
          </label>
        </>
      )
      break
    case 'discard':
      content = (
        <>
          <p className="form-intro full">
            Se cancelarán los seguimientos pendientes. Podés reactivar la empresa después. Primero
            deben cerrarse sus oportunidades abiertas.
          </p>
          <Field label="Motivo de descarte *" className="full">
            <textarea
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
          </Field>
        </>
      )
      break
    case 'activity':
      content = (
        <>
          <Field label="Empresa *" className="full">
            <select
              required
              value={activityCompany}
              disabled={!!task}
              onChange={(e) => changeCompany(e.target.value)}
            >
              <option value="">Elegí una empresa</option>
              {s.companies.filter(isActive).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          {task && (
            <p className="notice full">
              Estás completando: <strong>{task.action}</strong>. Registrá el resultado y el
              siguiente paso.
            </p>
          )}
          <Field label="Tipo de actividad">
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {['Llamada', 'Correo', 'Reunión', 'WhatsApp', 'Nota'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Contacto (opcional)">
            <select value={activityContact} onChange={(e) => setActivityContact(e.target.value)}>
              <option value="">Sin contacto asociado</option>
              {s.contacts
                .filter((c) => c.companyId === activityCompany && !c.archivedAt)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Oportunidad (opcional)" className="full">
            <select
              value={activityOpportunity}
              onChange={(e) => setActivityOpportunity(e.target.value)}
            >
              <option value="">Sin oportunidad asociada</option>
              {s.opportunities
                .filter((o) => o.companyId === activityCompany && !o.archivedAt)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Resultado de la actividad *" className="full">
            <textarea
              required
              value={result}
              onChange={(e) => setResult(e.target.value)}
              rows={3}
              placeholder="¿Qué conversaron? ¿Qué acordaron?"
            />
          </Field>
          <div className="form-section full">
            <span className="eyebrow">EL PRÓXIMO PASO</span>
            <p>Una conversación siempre tiene continuidad.</p>
          </div>
          <Field label="Próxima acción *" className="full">
            <input
              required
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="Ej.: enviar el alcance del diagnóstico"
            />
          </Field>
          <Field label="Fecha del seguimiento *">
            <input type="date" required value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
          <Field label="Responsable del seguimiento *">
            <OwnerSelect
              value={user === 'analia' ? owner : user}
              disabled={user !== 'analia'}
              onChange={setOwner}
            />
          </Field>
        </>
      )
      break
    case 'opportunity':
      content = (
        <>
          <p className="form-intro full">
            {company?.name} · Los cierres y cambios de etapa quedan en el historial.
          </p>
          <Field label="Título de la oportunidad *" className="full">
            <input
              required
              value={oppData.title}
              onChange={(e) => setOppData({ ...oppData, title: e.target.value })}
            />
          </Field>
          <Field label="Servicio *" className="full">
            {serviceSelect(oppData.service, (service) => setOppData({ ...oppData, service }))}
          </Field>
          <Field label="Etapa *">
            <select
              value={oppData.stage}
              onChange={(e) =>
                setOppData({ ...oppData, stage: e.target.value as OpportunityInput['stage'] })
              }
            >
              {STAGES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Moneda *">
            <select
              value={oppData.currency}
              onChange={(e) =>
                setOppData({ ...oppData, currency: e.target.value as 'ARS' | 'USD' })
              }
            >
              <option>USD</option>
              <option>ARS</option>
            </select>
          </Field>
          <Field
            label={
              oppData.stage === 'Ganada'
                ? 'Importe final *'
                : oppData.stage === 'Diagnóstico'
                  ? 'Importe estimado (opcional)'
                  : 'Importe *'
            }
            hint="Positivo. Puede quedar vacío solo en Diagnóstico."
          >
            <input
              type="number"
              min="0.01"
              step="0.01"
              required={oppData.stage !== 'Diagnóstico'}
              value={oppData.amount ?? ''}
              onChange={(e) =>
                setOppData({
                  ...oppData,
                  amount: e.target.value === '' ? null : Number(e.target.value),
                })
              }
            />
          </Field>
          <Field label="Fecha estimada de cierre *">
            <input
              type="date"
              required
              value={oppData.estimated}
              onChange={(e) => setOppData({ ...oppData, estimated: e.target.value })}
            />
          </Field>
          <Field label="Responsable *" className="full">
            <OwnerSelect
              value={oppData.owner}
              disabled={user !== 'analia'}
              onChange={(owner) => setOppData({ ...oppData, owner })}
            />
          </Field>
          {['Ganada', 'Perdida'].includes(oppData.stage) && (
            <Field label="Fecha de cierre real *" className="full">
              <input
                type="date"
                required
                value={oppData.closed ?? ''}
                onChange={(e) => setOppData({ ...oppData, closed: e.target.value })}
              />
            </Field>
          )}
          {oppData.stage === 'Perdida' && (
            <>
              <Field label="Motivo de pérdida *" className="full">
                <select
                  required
                  value={oppData.loss ?? ''}
                  onChange={(e) => setOppData({ ...oppData, loss: e.target.value })}
                >
                  <option value="">Elegí un motivo</option>
                  {LOSSES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field
                label={
                  oppData.loss === 'otro'
                    ? 'Explicación del motivo *'
                    : 'Nota de pérdida (opcional)'
                }
                className="full"
              >
                <textarea
                  required={oppData.loss === 'otro'}
                  value={oppData.lossNote ?? ''}
                  onChange={(e) => setOppData({ ...oppData, lossNote: e.target.value })}
                  rows={2}
                />
              </Field>
            </>
          )}
        </>
      )
      break
    case 'service':
      content = (
        <>
          <Field label="Nombre del servicio *" className="full">
            <input required value={serviceName} onChange={(e) => setServiceName(e.target.value)} />
          </Field>
          <label className="check-field full">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />{' '}
            Disponible para nuevas oportunidades
          </label>
          <p className="form-intro full">Desactivar conserva las referencias en el historial.</p>
        </>
      )
      break
    case 'task-owner':
      content = (
        <>
          <p className="form-intro full">
            {task?.action}. La reasignación quedará registrada en el historial.
          </p>
          <Field label="Nuevo responsable *" className="full">
            <OwnerSelect value={owner} onChange={setOwner} />
          </Field>
        </>
      )
      break
    case 'task':
      content = (
        <>
          <p className="form-intro full">
            Actualizá el seguimiento pendiente. El cambio quedará en el historial.
          </p>
          <Field label="Próxima acción *" className="full">
            <input required value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          <Field label="Fecha del seguimiento *" className="full">
            <input type="date" required value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
        </>
      )
      break
    case 'activity-edit':
      content = (
        <>
          <p className="form-intro full">
            La corrección se registra con el texto anterior en el historial. Se conservan el autor,
            la fecha y el seguimiento original.
          </p>
          <Field label="Tipo de actividad" className="full">
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {['Llamada', 'Correo', 'Reunión', 'WhatsApp', 'Nota'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Resultado de la actividad *" className="full">
            <textarea
              required
              rows={3}
              value={result}
              onChange={(e) => setResult(e.target.value)}
            />
          </Field>
          <div className="notice full">
            Seguimiento original: {activity?.nextAction} · {activity?.nextDate}. Para reprogramar
            una tarea pendiente, usá «Editar seguimiento».
          </div>
        </>
      )
      break
    case 'confirm':
      content = <p className="form-intro full">{modal.description}</p>
      break
  }
  return (
    <Dialog title={names[modal.type]} onClose={close} error={error}>
      <form onSubmit={save} className="dialog-form">
        <div className="form-grid">
          {content}
          {reassigning && (
            <label className="check-field notice full">
              <input
                type="checkbox"
                required
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />{' '}
              Confirmo la reasignación de responsable.
            </label>
          )}
        </div>
        <div className="dialog-footer">
          <button className="button secondary" type="button" onClick={close}>
            Cancelar
          </button>
          <button
            className={`button ${modal.type === 'discard' ? 'danger' : 'primary'}`}
            type="submit"
          >
            {modal.type === 'confirm'
              ? 'Confirmar'
              : modal.type === 'activity'
                ? 'Guardar actividad y seguimiento'
                : modal.type === 'qualify'
                  ? 'Calificar empresa'
                  : modal.type === 'discard'
                    ? 'Descartar empresa'
                    : 'Guardar'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
