import { test, expect } from '@playwright/test'
import { execute } from '../src/domain'
import { seed } from '../src/seed'
import { liveCompanies, liveOpportunities, pendingTasks, today } from '../src/model'
import { CSV_HEADERS, previewCSV } from '../src/csv'

test('el dominio impide editar ajenos, reasignar o archivar sin ser administradora', () => {
  const s = seed(),
    original = structuredClone(s),
    company = s.companies[2]
  expect(() => execute(s, 'amelia', { type: 'company', id: company.id, data: company })).toThrow(
    'propios',
  )
  expect(() =>
    execute(s, 'ramiro', {
      type: 'company',
      id: company.id,
      data: { ...company, owner: 'amelia' },
    }),
  ).toThrow('Solo Analía')
  expect(() =>
    execute(s, 'ramiro', { type: 'archive', entity: 'companies', id: company.id }),
  ).toThrow('Solo Analía')
  expect(() => execute(s, 'ramiro', { type: 'service', name: 'Intento', active: true })).toThrow(
    'Solo Analía',
  )
  expect(s).toEqual(original)
  const updated = execute(s, 'ramiro', {
    type: 'activity',
    companyId: 'company-0',
    kind: 'Reunión',
    result: 'Colaboración técnica',
    next: 'Enviar alcance',
    due: today(),
    owner: 'ramiro',
  })
  expect(updated.activities.at(-1)?.owner).toBe('ramiro')
  expect(updated.tasks.at(-1)?.companyId).toBe('company-0')
})

test('actividad y tarea son atómicas; referencias cruzadas y fechas imposibles se rechazan', () => {
  const s = seed(),
    original = structuredClone(s)
  const command = {
    type: 'activity' as const,
    companyId: 'company-2',
    taskId: 'task-2',
    kind: 'Llamada',
    result: 'Revisión completada',
    next: 'Enviar propuesta',
    due: today(),
    owner: 'ramiro' as const,
  }
  expect(() => execute(s, 'ramiro', { ...command, next: '' })).toThrow('próxima acción')
  expect(() => execute(s, 'ramiro', { ...command, due: '2027-02-31' })).toThrow('fecha válida')
  expect(() => execute(s, 'ramiro', { ...command, contactId: 'contact-1' })).toThrow(
    'contacto no pertenece',
  )
  expect(() => execute(s, 'ramiro', { ...command, opportunityId: 'opp-3' })).toThrow(
    'oportunidad no pertenece',
  )
  expect(s).toEqual(original)
  const updated = execute(s, 'ramiro', command)
  expect(updated.tasks.find((t) => t.id === 'task-2')?.status).toBe('completada')
  expect(updated.tasks.at(-1)?.activityId).toBe(updated.activities.at(-1)?.id)
  expect(updated.activities.at(-1)?.nextAction).toBe('Enviar propuesta')
  expect(() => execute(updated, 'ramiro', command)).toThrow('ya no está pendiente')
  expect(() => execute(s, 'analia', { type: 'archive', entity: 'tasks', id: 'task-2' })).toThrow(
    'conservar una tarea pendiente',
  )
})

test('cierres validan importe, motivo y fecha; reabrir conserva cliente y audita etapa anterior', () => {
  const s = seed(),
    o = s.opportunities.find((o) => o.id === 'opp-2')!
  const command = {
    type: 'opportunity' as const,
    companyId: o.companyId,
    id: o.id,
    data: { ...o, stage: 'Propuesta' as const },
  }
  expect(() => execute(s, 'ramiro', command)).toThrow('importe')
  expect(() =>
    execute(s, 'ramiro', {
      ...command,
      data: { ...o, stage: 'Perdida', amount: 100, closed: today(), loss: 'otro', lossNote: '' },
    }),
  ).toThrow('Explicá')
  expect(() =>
    execute(s, 'ramiro', {
      ...command,
      data: { ...o, stage: 'Ganada', amount: 100, closed: undefined },
    }),
  ).toThrow('fecha de cierre')
  const won = execute(s, 'ramiro', {
    ...command,
    data: { ...o, stage: 'Ganada', amount: 100, closed: today() },
  })
  expect(won.companies[2].status).toBe('cliente')
  const reopened = execute(won, 'ramiro', {
    ...command,
    data: { ...won.opportunities.find((x) => x.id === o.id)!, stage: 'Diagnóstico' },
  })
  expect(reopened.opportunities.find((x) => x.id === o.id)?.closed).toBeUndefined()
  expect(reopened.companies[2].status).toBe('cliente')
  expect(reopened.history.at(-1)).toMatchObject({ actor: 'ramiro', kind: 'Oportunidad reabierta' })
  expect(reopened.history.at(-1)?.detail).toContain('Ganada → Diagnóstico')
})

test('importación inválida no aplica cambios; archivo conserva datos y excluye hijos de las vistas', () => {
  const s = seed(),
    original = structuredClone(s)
  const row = {
    name: 'Rulvexa',
    web: '',
    sector: 'Salud',
    source: 'Evento',
    owner: 'analia' as const,
  }
  expect(() =>
    execute(s, 'analia', {
      type: 'import',
      due: today(),
      rows: [row, { ...row, contact: { name: '', position: 'QA', email: '', linkedin: '' } }],
    }),
  ).toThrow('nombre del contacto')
  expect(s).toEqual(original)
  const archived = execute(s, 'analia', { type: 'archive', entity: 'companies', id: 'company-3' })
  expect(archived.companies).toHaveLength(30)
  expect(archived.companies[3].archivedAt).toBeTruthy()
  expect(archived.contacts.some((c) => c.companyId === 'company-3')).toBeTruthy()
  expect(liveCompanies(archived)).toHaveLength(29)
  expect(liveOpportunities(archived).some((o) => o.companyId === 'company-3')).toBeFalsy()
  expect(pendingTasks(archived).some((t) => t.companyId === 'company-3')).toBeFalsy()
})

test('corregir una actividad conserva autor y seguimiento y registra el texto anterior', () => {
  const s = seed(),
    a = s.activities.find((a) => a.id === 'activity-2')!
  expect(() =>
    execute(s, 'amelia', {
      type: 'activity-edit',
      id: a.id,
      kind: 'Nota',
      result: 'Edición ajena',
    }),
  ).toThrow('propios')
  const updated = execute(s, 'ramiro', {
    type: 'activity-edit',
    id: a.id,
    kind: 'Nota',
    result: 'Se corrigió la necesidad.',
  })
  expect(updated.activities.find((x) => x.id === a.id)).toMatchObject({
    owner: 'ramiro',
    at: a.at,
    nextAction: a.nextAction,
    nextDate: a.nextDate,
  })
  expect(updated.history.at(-1)?.detail).toContain(a.result)
  const scheduled = execute(updated, 'ramiro', {
    type: 'task',
    id: 'task-2',
    action: 'Retomar diagnóstico',
    due: today(),
  })
  expect(scheduled.tasks.find((t) => t.id === 'task-2')?.action).toBe('Retomar diagnóstico')
  expect(scheduled.history.at(-1)?.kind).toBe('Seguimiento actualizado')
})

test('CSV admite punto y coma, comillas escapadas y multilínea', () => {
  const text =
    '\uFEFF' +
    CSV_HEADERS.join(';') +
    '\r\n"Lunvexa; Demo";https://lunvexa.example;Tecnología;Referido;;"Elunia ""Sol""\nVensal";Líder de QA;elunia@lunvexa.example;\r\n'
  const rows = previewCSV(text, seed(), 'ramiro')
  expect(rows).toHaveLength(1)
  expect(rows[0].errors).toEqual([])
  expect(rows[0].data.name).toBe('Lunvexa; Demo')
  expect(rows[0].data.contact?.name).toBe('Elunia "Sol"\nVensal')
  expect(rows[0].data.owner).toBe('ramiro')
})
