import {
  canEdit,
  isActive,
  isOpen,
  LOSSES,
  SECTORS,
  SOURCES,
  STAGES,
  uid,
  USERS,
  userName,
  validWeb,
} from './model'
import type { Company, Contact, Opportunity, Stage, State, UserId } from './model'

export type CompanyInput = Pick<Company, 'name' | 'web' | 'sector' | 'source' | 'owner'>
export type ContactInput = Pick<Contact, 'name' | 'position' | 'email' | 'linkedin'>
export type OpportunityInput = Omit<Opportunity, 'id' | 'companyId' | 'createdAt' | 'archivedAt'>
export type ImportInput = CompanyInput & { contact?: ContactInput }
export type Command =
  | { type: 'company'; id?: string; data: CompanyInput }
  | { type: 'contact'; companyId: string; id?: string; data: ContactInput }
  | { type: 'qualify'; companyId: string; need: string; interest: string; decisionMaker: boolean }
  | { type: 'discard'; companyId: string; reason: string }
  | { type: 'reactivate'; companyId: string }
  | {
      type: 'activity'
      companyId: string
      taskId?: string
      contactId?: string
      opportunityId?: string
      kind: string
      result: string
      next: string
      due: string
      owner: UserId
    }
  | { type: 'opportunity'; companyId: string; id?: string; data: OpportunityInput }
  | {
      type: 'archive'
      entity: 'companies' | 'contacts' | 'opportunities' | 'tasks' | 'activities'
      id: string
    }
  | { type: 'task-owner'; id: string; owner: UserId }
  | { type: 'task'; id: string; action: string; due: string }
  | { type: 'activity-edit'; id: string; kind: string; result: string }
  | { type: 'service'; id?: string; name: string; active: boolean }
  | { type: 'import'; rows: ImportInput[]; due: string }

function demand(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
const validDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  !Number.isNaN(Date.parse(date)) &&
  new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) === date
export const validEmail = (email: string) => !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
export function validateContact(data: ContactInput) {
  demand(data.name.trim(), 'Ingresá el nombre del contacto.')
  demand(validEmail(data.email), 'Revisá el correo del contacto.')
  demand(
    !data.linkedin ||
      (/^https:\/\/(www\.)?linkedin\.com\//i.test(data.linkedin) && validWeb(data.linkedin)),
    'Usá una URL de LinkedIn válida (https://linkedin.com/…).',
  )
}

/** Atomic command boundary. No mutation is applied if any validation fails. */
export function execute(state: State, actor: UserId, command: Command): State {
  const s = structuredClone(state),
    now = new Date().toISOString()
  demand(
    USERS.some((u) => u.id === actor),
    'La sesión no es válida.',
  )
  const admin = actor === 'analia'
  const ownerValid = (owner: UserId) =>
    demand(
      USERS.some((u) => u.id === owner),
      'Elegí un responsable válido.',
    )
  const own = (owner: UserId) =>
    demand(canEdit(actor, owner), 'Solo podés editar registros propios.')
  const company = (id: string) => {
    const c = s.companies.find((c) => c.id === id && !c.archivedAt)
    demand(c, 'La empresa no está disponible.')
    return c
  }
  const audit = (companyId: string, kind: string, detail: string, opportunityId?: string) =>
    s.history.push({ id: uid(), companyId, actor, at: now, kind, detail, opportunityId })
  const companyData = (data: CompanyInput) => {
    demand(data.name.trim(), 'Ingresá el nombre de la empresa.')
    demand(validWeb(data.web), 'Revisá el sitio web.')
    demand(SECTORS.includes(data.sector), 'Elegí un sector válido.')
    demand(SOURCES.includes(data.source), 'Elegí un origen válido.')
    ownerValid(data.owner)
  }
  const addCompany = (data: CompanyInput) => {
    companyData(data)
    demand(admin || data.owner === actor, 'Solo Analía puede asignar otro responsable.')
    const c: Company = {
      name: data.name.trim(),
      web: data.web,
      sector: data.sector,
      source: data.source,
      owner: data.owner,
      id: uid(),
      status: 'nuevo',
      need: '',
      interest: '',
      decisionMaker: false,
      createdAt: now,
    }
    s.companies.push(c)
    audit(c.id, 'Empresa registrada', `${c.name} · Responsable: ${userName(c.owner)}`)
    return c
  }
  switch (command.type) {
    case 'company': {
      companyData(command.data)
      if (!command.id) {
        addCompany(command.data)
        break
      }
      const c = company(command.id)
      own(c.owner)
      demand(admin || c.owner === command.data.owner, 'Solo Analía puede reasignar responsables.')
      if (c.owner !== command.data.owner)
        audit(
          c.id,
          'Responsable reasignado',
          `${userName(c.owner)} → ${userName(command.data.owner)}. Contactos incluidos; tareas y oportunidades conservan responsable.`,
        )
      Object.assign(c, {
        name: command.data.name.trim(),
        web: command.data.web,
        sector: command.data.sector,
        source: command.data.source,
        owner: command.data.owner,
      })
      audit(c.id, 'Empresa actualizada', 'Se actualizaron los datos de la empresa.')
      break
    }
    case 'contact': {
      const c = company(command.companyId)
      own(c.owner)
      validateContact(command.data)
      const data = {
        name: command.data.name.trim(),
        position: command.data.position,
        email: command.data.email,
        linkedin: command.data.linkedin,
      }
      if (command.id) {
        const contact = s.contacts.find(
          (x) => x.id === command.id && x.companyId === c.id && !x.archivedAt,
        )
        demand(contact, 'El contacto no está disponible.')
        Object.assign(contact, data)
      } else
        s.contacts.push({
          ...data,
          id: uid(),
          companyId: c.id,
        })
      audit(
        c.id,
        command.id ? 'Contacto actualizado' : 'Contacto registrado',
        `${command.data.name} · ${command.data.position || 'Sin cargo informado'}`,
      )
      break
    }
    case 'qualify': {
      const c = company(command.companyId)
      own(c.owner)
      demand(
        isActive(c) && c.status !== 'cliente',
        'Solo se puede calificar una empresa activa que no sea cliente.',
      )
      demand(
        s.contacts.some((x) => x.companyId === c.id && !x.archivedAt),
        'Agregá un contacto antes de calificar.',
      )
      demand(command.need.trim(), 'Identificá la necesidad de la empresa.')
      demand(
        s.services.some((x) => x.id === command.interest && x.active),
        'Elegí un servicio activo.',
      )
      Object.assign(c, {
        status: 'calificado',
        need: command.need.trim(),
        interest: command.interest,
        decisionMaker: command.decisionMaker,
      })
      audit(
        c.id,
        'Empresa calificada',
        `${command.need} · Decisor ${command.decisionMaker ? 'identificado' : 'pendiente de identificar'}`,
      )
      break
    }
    case 'discard': {
      const c = company(command.companyId)
      own(c.owner)
      demand(isActive(c), 'La empresa ya está descartada.')
      demand(command.reason.trim(), 'Ingresá un motivo de descarte.')
      demand(
        !s.opportunities.some((o) => o.companyId === c.id && !o.archivedAt && isOpen(o)),
        'Cerrá las oportunidades abiertas antes de descartar la empresa.',
      )
      c.status = 'descartado'
      c.discardReason = command.reason.trim()
      s.tasks
        .filter((t) => t.companyId === c.id && t.status === 'pendiente' && !t.archivedAt)
        .forEach((t) => {
          t.status = 'cancelada'
        })
      audit(
        c.id,
        'Empresa descartada',
        `${c.discardReason}. Se cancelaron los seguimientos pendientes.`,
      )
      break
    }
    case 'reactivate': {
      const c = company(command.companyId)
      own(c.owner)
      demand(c.status === 'descartado', 'La empresa ya está activa.')
      c.status = 'nuevo'
      audit(
        c.id,
        'Empresa reactivada',
        `Descartado → nuevo. Motivo previo: ${c.discardReason || '—'}`,
      )
      c.discardReason = ''
      break
    }
    case 'activity': {
      const c = company(command.companyId)
      demand(isActive(c), 'Reactivá la empresa para registrar una actividad.')
      demand(command.result.trim(), 'Contanos el resultado de la actividad.')
      demand(command.kind.trim(), 'Elegí el tipo de actividad.')
      demand(
        command.next.trim() && validDate(command.due),
        'Ingresá la próxima acción y una fecha válida.',
      )
      ownerValid(command.owner)
      demand(admin || command.owner === actor, 'Solo Analía puede asignar tareas a otra persona.')
      if (command.contactId)
        demand(
          s.contacts.some(
            (x) => x.id === command.contactId && x.companyId === c.id && !x.archivedAt,
          ),
          'El contacto no pertenece a la empresa.',
        )
      if (command.opportunityId)
        demand(
          s.opportunities.some(
            (x) => x.id === command.opportunityId && x.companyId === c.id && !x.archivedAt,
          ),
          'La oportunidad no pertenece a la empresa.',
        )
      if (command.taskId) {
        const t = s.tasks.find(
          (t) =>
            t.id === command.taskId &&
            t.companyId === c.id &&
            !t.archivedAt &&
            t.status === 'pendiente',
        )
        demand(t, 'La tarea ya no está pendiente.')
        own(t.owner)
        t.status = 'completada'
        t.completedAt = now
      }
      if (c.status === 'nuevo') {
        c.status = 'en contacto'
        audit(c.id, 'Estado actualizado', 'Nuevo → en contacto por primera actividad.')
      }
      const activityId = uid()
      s.activities.push({
        id: activityId,
        companyId: c.id,
        contactId: command.contactId,
        opportunityId: command.opportunityId,
        owner: actor,
        kind: command.kind,
        result: command.result.trim(),
        nextAction: command.next.trim(),
        nextDate: command.due,
        at: now,
      })
      s.tasks.push({
        id: uid(),
        companyId: c.id,
        contactId: command.contactId,
        opportunityId: command.opportunityId,
        owner: command.owner,
        action: command.next.trim(),
        due: command.due,
        status: 'pendiente',
        activityId,
      })
      if (command.taskId)
        audit(c.id, 'Tarea completada', 'Resultado registrado y próximo seguimiento agendado.')
      break
    }
    case 'opportunity': {
      const c = company(command.companyId),
        data = command.data
      const existing = command.id
        ? s.opportunities.find((o) => o.id === command.id && o.companyId === c.id && !o.archivedAt)
        : undefined
      if (command.id) demand(existing, 'La oportunidad no está disponible.')
      if (existing) own(existing.owner)
      else {
        own(c.owner)
        demand(
          ['calificado', 'cliente'].includes(c.status),
          'Calificá la empresa antes de generar una oportunidad.',
        )
      }
      demand(isActive(c), 'Reactivá la empresa para operar oportunidades.')
      ownerValid(data.owner)
      demand(
        admin || data.owner === (existing?.owner ?? actor),
        'Solo Analía puede reasignar responsables.',
      )
      demand(data.title.trim(), 'Ingresá un título para la oportunidad.')
      demand(
        s.services.some((x) => x.id === data.service && (x.active || existing?.service === x.id)),
        'Elegí un servicio activo.',
      )
      demand(['ARS', 'USD'].includes(data.currency), 'Elegí ARS o USD.')
      demand(validDate(data.estimated), 'Ingresá una fecha estimada válida.')
      demand(STAGES.includes(data.stage), 'Elegí una etapa válida.')
      demand(
        data.amount === null
          ? data.stage === 'Diagnóstico'
          : Number.isFinite(data.amount) && data.amount > 0,
        'El importe debe ser positivo; es obligatorio desde Propuesta, incluyendo Ganada y Perdida.',
      )
      if (data.stage === 'Ganada')
        demand(data.closed && validDate(data.closed), 'Indicá la fecha de cierre real.')
      if (data.stage === 'Perdida') {
        demand(
          LOSSES.some((x) => x === data.loss),
          'Elegí el motivo de pérdida.',
        )
        demand(data.loss !== 'otro' || data.lossNote?.trim(), 'Explicá el motivo «otro».')
        demand(data.closed && validDate(data.closed), 'Indicá la fecha de cierre real.')
      }
      const previous: Stage | undefined = existing?.stage
      const clean = {
        title: data.title.trim(),
        service: data.service,
        amount: data.amount,
        currency: data.currency,
        estimated: data.estimated,
        stage: data.stage,
        owner: data.owner,
        closed: isOpen(data as Opportunity) ? undefined : data.closed,
        loss: data.stage === 'Perdida' ? data.loss : undefined,
        lossNote: data.stage === 'Perdida' ? data.lossNote : undefined,
      }
      if (existing) {
        if (existing.owner !== data.owner)
          audit(
            c.id,
            'Oportunidad reasignada',
            `${userName(existing.owner)} → ${userName(data.owner)}`,
            existing.id,
          )
        Object.assign(existing, clean)
      } else s.opportunities.push({ ...clean, id: uid(), companyId: c.id, createdAt: now })
      const reopening =
        previous &&
        ['Ganada', 'Perdida'].includes(previous) &&
        !['Ganada', 'Perdida'].includes(data.stage)
      audit(
        c.id,
        reopening
          ? 'Oportunidad reabierta'
          : previous
            ? 'Oportunidad actualizada'
            : 'Oportunidad creada',
        `${data.title} · ${previous ? previous + ' → ' : ''}${data.stage}${data.stage === 'Perdida' ? ` · ${data.loss}${data.lossNote ? ': ' + data.lossNote : ''}` : ''}`,
        existing?.id ?? s.opportunities.at(-1)!.id,
      )
      if (data.stage === 'Ganada' && c.status !== 'cliente') {
        c.status = 'cliente'
        audit(
          c.id,
          'Nuevo cliente',
          'La primera oportunidad ganada convirtió la empresa en cliente.',
        )
      }
      break
    }
    case 'archive': {
      demand(admin, 'Solo Analía puede archivar registros.')
      const entity = s[command.entity].find((e) => e.id === command.id && !e.archivedAt)
      demand(entity, 'El registro no está disponible.')
      const companyId = 'companyId' in entity ? entity.companyId : entity.id
      const c = company(companyId)
      if (command.entity === 'tasks' && isActive(c)) {
        const task = s.tasks.find((t) => t.id === command.id)!
        if (task.status === 'pendiente')
          demand(
            s.tasks.some(
              (t) =>
                t.companyId === c.id &&
                t.id !== task.id &&
                !t.archivedAt &&
                t.status === 'pendiente',
            ),
            'La empresa debe conservar una tarea pendiente. Agendá otra acción o descartala antes de archivar la última tarea.',
          )
      }
      if (command.entity === 'companies')
        demand(
          !s.opportunities.some((o) => o.companyId === c.id && !o.archivedAt && isOpen(o)),
          'Cerrá las oportunidades abiertas antes de archivar la empresa.',
        )
      entity.archivedAt = now
      audit(
        c.id,
        'Registro archivado',
        `Baja lógica: ${command.entity} · ${command.id}. Los datos se conservan en memoria.`,
      )
      break
    }
    case 'task-owner': {
      demand(admin, 'Solo Analía puede reasignar responsables.')
      ownerValid(command.owner)
      const t = s.tasks.find(
        (t) => t.id === command.id && !t.archivedAt && t.status === 'pendiente',
      )
      demand(t, 'La tarea no está disponible.')
      company(t.companyId)
      audit(
        t.companyId,
        'Tarea reasignada',
        `${t.action}: ${userName(t.owner)} → ${userName(command.owner)}`,
      )
      t.owner = command.owner
      break
    }
    case 'task': {
      const t = s.tasks.find(
        (t) => t.id === command.id && !t.archivedAt && t.status === 'pendiente',
      )
      demand(t, 'La tarea ya no está pendiente.')
      own(t.owner)
      demand(isActive(company(t.companyId)), 'Reactivá la empresa para editar el seguimiento.')
      demand(
        command.action.trim() && validDate(command.due),
        'Ingresá la próxima acción y una fecha válida.',
      )
      audit(
        t.companyId,
        'Seguimiento actualizado',
        `${t.action} (${t.due}) → ${command.action.trim()} (${command.due}).`,
      )
      t.action = command.action.trim()
      t.due = command.due
      break
    }
    case 'activity-edit': {
      const a = s.activities.find((a) => a.id === command.id && !a.archivedAt)
      demand(a, 'La actividad no está disponible.')
      own(a.owner)
      const c = company(a.companyId)
      demand(
        command.result.trim() && command.kind.trim(),
        'Completá el tipo y el resultado de la actividad.',
      )
      if (isActive(c))
        demand(
          a.nextAction && validDate(a.nextDate),
          'La actividad debe conservar la próxima acción y fecha originales.',
        )
      audit(
        a.companyId,
        'Actividad corregida',
        `${a.kind}: ${a.result} → ${command.kind}: ${command.result.trim()}. Se conserva el seguimiento original.`,
      )
      a.kind = command.kind
      a.result = command.result.trim()
      break
    }
    case 'service': {
      demand(admin, 'Solo Analía puede administrar servicios.')
      demand(command.name.trim(), 'Ingresá el nombre del servicio.')
      demand(
        !s.services.some(
          (x) =>
            x.id !== command.id &&
            x.name.toLocaleLowerCase() === command.name.trim().toLocaleLowerCase(),
        ),
        'Ya existe un servicio con ese nombre.',
      )
      if (command.id) {
        const service = s.services.find((x) => x.id === command.id)
        demand(service, 'El servicio no existe.')
        Object.assign(service, { name: command.name.trim(), active: command.active })
      } else s.services.push({ id: uid(), name: command.name.trim(), active: command.active })
      break
    }
    case 'import': {
      demand(
        command.rows.length > 0 && command.rows.length <= 500,
        'Seleccioná entre 1 y 500 filas válidas.',
      )
      demand(validDate(command.due), 'Elegí una fecha válida para Primer contacto.')
      for (const row of command.rows) {
        if (row.contact) validateContact(row.contact)
        const c = addCompany(row)
        if (row.contact) s.contacts.push({ ...row.contact, id: uid(), companyId: c.id })
        s.tasks.push({
          id: uid(),
          companyId: c.id,
          owner: c.owner,
          action: 'Primer contacto',
          due: command.due,
          status: 'pendiente',
        })
        audit(c.id, 'Importación CSV', `Empresa y seguimiento importados por ${userName(actor)}.`)
      }
      break
    }
  }
  return s
}
