import { SECTORS, SOURCES, shiftDay, today, USERS } from './model'
import type { CompanyStatus, Stage, State } from './model'

export function seed(): State {
  const s: State = {
    companies: [],
    contacts: [],
    opportunities: [],
    activities: [],
    tasks: [],
    history: [],
    services: [
      { id: 'diagnostico', name: 'Diagnóstico de QA', active: true },
      { id: 'manual', name: 'Testing manual', active: true },
      { id: 'automatizacion', name: 'Automatización de pruebas', active: true },
      { id: 'performance', name: 'Pruebas de performance', active: true },
      { id: 'ia', name: 'IA aplicada a QA', active: true },
    ],
  }
  const names = [
    'Nuvoria Labs',
    'Brumalia Pay',
    'Veltrixa Salud',
    'Orbelia Market',
    'Tramovia Cargo',
    'Aluvia Campus',
    'Cendalux Tech',
    'Finorvia Capital',
    'Medulora Digital',
    'Tiendoria Cloud',
    'Rutalune Logística',
    'Aulivex Formación',
    'Quorvia Sistemas',
    'Valtoria Fintech',
    'Cliniyra Red',
    'Mercalume Shop',
    'Portavex Envíos',
    'Edunara Learning',
    'Sintoria Software',
    'Cobralia Pagos',
    'Saluvex Plataforma',
    'Vendunara Retail',
    'Noduvia Transporte',
    'Lectuvia Edu',
    'Nebulora Data',
    'Ahorvex Finanzas',
    'Vitalune Care',
    'Compruvia Commerce',
    'Cargolira Operaciones',
    'Sabervia Digital',
  ]
  const firstNames = ['Liria', 'Tavor', 'Elunia', 'Neriel', 'Sairén', 'Orelio']
  const surnames = ['Vensal', 'Dorvín', 'Lunerval', 'Tarsel', 'Nuvarel']
  const stages: Stage[] = ['Diagnóstico', 'Propuesta', 'Negociación', 'Ganada', 'Perdida']
  const statuses: CompanyStatus[] = ['nuevo', 'en contacto', 'calificado', 'cliente', 'descartado']
  const day = today()
  for (let i = 0; i < 30; i++) {
    const id = `company-${i}`,
      owner = USERS[i % 3].id,
      status = statuses[i % 5]
    const at = `${shiftDay(day, -15 - i)}T14:30:00Z`
    s.companies.push({
      id,
      name: names[i],
      web: `https://${names[i].split(' ')[0].toLowerCase()}.example`,
      sector: SECTORS[i % 6],
      source: SOURCES[i % 5],
      owner,
      status,
      need: ['calificado', 'cliente'].includes(status)
        ? 'Reducir regresiones y acompañar la evolución de su plataforma digital.'
        : '',
      interest: ['calificado', 'cliente'].includes(status)
        ? s.services[(i + Math.floor(i / 5)) % 5].id
        : '',
      decisionMaker: i % 3 === 0,
      discardReason: status === 'descartado' ? 'Sin proyecto de QA previsto este semestre.' : '',
      createdAt: at,
    })
    s.history.push({
      id: `event-${i}`,
      companyId: id,
      actor: owner,
      kind: 'Empresa registrada',
      detail: `Origen: ${SOURCES[i % 5]}. Responsable: ${USERS[i % 3].name}.`,
      at,
    })
    if (status !== 'nuevo') {
      s.contacts.push({
        id: `contact-${i}`,
        companyId: id,
        name: `${firstNames[i % 6]} ${surnames[i % 5]}`,
        position: ['Líder de ingeniería', 'Responsable de producto', 'Gerencia de tecnología'][
          i % 3
        ],
        email: `contacto@${names[i].split(' ')[0].toLowerCase()}.example`,
        linkedin: '',
      })
      s.activities.push({
        id: `activity-${i}`,
        companyId: id,
        owner,
        contactId: `contact-${i}`,
        kind: ['Llamada', 'Reunión', 'Correo'][i % 3],
        result: [
          'Conversamos sobre los desafíos del equipo y coordinamos una revisión técnica.',
          'Compartimos información de servicios. Hay interés en automatizar la regresión.',
          'Revisamos el alcance inicial y los tiempos del proyecto.',
        ][i % 3],
        nextAction: [
          'Primer contacto',
          'Enviar propuesta técnica',
          'Coordinar diagnóstico',
          'Retomar conversación',
        ][i % 4],
        nextDate: [3, 6].includes(i) ? day : shiftDay(day, (i % 7) - 2),
        at: `${shiftDay(day, -(i % 12))}T15:00:00Z`,
      })
    }
    if (status !== 'descartado' && i % 7 !== 0)
      s.tasks.push({
        id: `task-${i}`,
        companyId: id,
        owner,
        action: [
          'Primer contacto',
          'Enviar propuesta técnica',
          'Coordinar diagnóstico',
          'Retomar conversación',
        ][i % 4],
        due: [3, 6].includes(i) ? day : shiftDay(day, (i % 7) - 2),
        status: 'pendiente',
        activityId: status !== 'nuevo' ? `activity-${i}` : undefined,
      })
    if (status === 'calificado' || status === 'cliente') {
      const stage = status === 'cliente' ? 'Ganada' : stages[Math.floor(i / 5) % 3]
      s.opportunities.push({
        id: `opp-${i}`,
        companyId: id,
        title: `${names[i].split(' ')[0]} · ${s.services[(i + Math.floor(i / 5)) % 5].name}`,
        service: s.services[(i + Math.floor(i / 5)) % 5].id,
        amount: stage === 'Diagnóstico' ? null : (i + 3) * 750 * (i % 2 ? 1 : 1000),
        currency: i % 2 ? 'USD' : 'ARS',
        estimated: shiftDay(day, 10 + i),
        owner,
        stage,
        createdAt: at,
        closed: stage === 'Ganada' ? shiftDay(day, -i % 20) : undefined,
      })
      s.history.push({
        id: `qualified-${i}`,
        companyId: id,
        actor: owner,
        kind: 'Empresa calificada',
        detail: 'Necesidad identificada y contacto registrado.',
        at: `${shiftDay(day, -10)}T17:00:00Z`,
      })
      if (stage === 'Ganada')
        s.history.push({
          id: `won-${i}`,
          companyId: id,
          actor: owner,
          kind: 'Nuevo cliente',
          detail: 'Se ganó la primera oportunidad.',
          at: `${shiftDay(day, -i % 20)}T18:00:00Z`,
        })
    }
    if (status === 'descartado') {
      s.opportunities.push({
        id: `opp-${i}`,
        companyId: id,
        title: `${names[i].split(' ')[0]} · Evaluación inicial`,
        service: 'diagnostico',
        amount: 2000,
        currency: 'USD',
        estimated: shiftDay(day, -7),
        owner,
        stage: 'Perdida',
        closed: shiftDay(day, -i % 15),
        loss: 'prioridad',
        lossNote: 'Proyecto postergado.',
        createdAt: at,
      })
      s.history.push({
        id: `discard-${i}`,
        companyId: id,
        actor: owner,
        kind: 'Empresa descartada',
        detail: 'Sin proyecto de QA previsto este semestre. Oportunidad perdida por prioridad.',
        at: `${shiftDay(day, -i % 15)}T18:00:00Z`,
      })
    }
  }
  return s
}
