export const USERS = [
  { id: 'analia', name: 'Analía', role: 'administradora' },
  { id: 'amelia', name: 'María Amelia', role: 'consultora' },
  { id: 'ramiro', name: 'Ramiro', role: 'prospección' },
] as const
export type UserId = (typeof USERS)[number]['id']
export const STATUSES = ['nuevo', 'en contacto', 'calificado', 'cliente', 'descartado'] as const
export type CompanyStatus = (typeof STATUSES)[number]
export const STAGES = ['Diagnóstico', 'Propuesta', 'Negociación', 'Ganada', 'Perdida'] as const
export type Stage = (typeof STAGES)[number]
export const LOSSES = [
  'presupuesto',
  'prioridad',
  'competencia',
  'falta de encaje',
  'sin respuesta',
  'otro',
] as const
export const SECTORS = ['Tecnología', 'Finanzas', 'Salud', 'Comercio', 'Logística', 'Educación']
export const SOURCES = ['Prospección', 'Referido', 'Sitio web', 'Evento', 'LinkedIn']
export type Archived = { archivedAt?: string }
export type Company = Archived & {
  id: string
  name: string
  web: string
  sector: string
  source: string
  owner: UserId
  status: CompanyStatus
  need: string
  interest: string
  decisionMaker: boolean
  discardReason?: string
  createdAt: string
}
export type Contact = Archived & {
  id: string
  companyId: string
  name: string
  position: string
  email: string
  linkedin: string
}
export type Opportunity = Archived & {
  id: string
  companyId: string
  title: string
  service: string
  amount: number | null
  currency: 'ARS' | 'USD'
  estimated: string
  stage: Stage
  owner: UserId
  closed?: string
  loss?: string
  lossNote?: string
  createdAt: string
}
export type Activity = Archived & {
  id: string
  companyId: string
  contactId?: string
  opportunityId?: string
  owner: UserId
  kind: string
  result: string
  nextAction: string
  nextDate: string
  at: string
}
export type Task = Archived & {
  id: string
  companyId: string
  contactId?: string
  opportunityId?: string
  owner: UserId
  action: string
  due: string
  status: 'pendiente' | 'completada' | 'cancelada'
  activityId?: string
  completedAt?: string
}
export type HistoryEvent = {
  id: string
  companyId: string
  actor: UserId
  at: string
  kind: string
  detail: string
  opportunityId?: string
}
export type Service = { id: string; name: string; active: boolean }
export type State = {
  companies: Company[]
  contacts: Contact[]
  opportunities: Opportunity[]
  activities: Activity[]
  tasks: Task[]
  history: HistoryEvent[]
  services: Service[]
}
export const userName = (id: UserId) => USERS.find((u) => u.id === id)!.name
export const isOpen = (o: Opportunity) => o.stage !== 'Ganada' && o.stage !== 'Perdida'
export const isActive = (c: Company) => !c.archivedAt && c.status !== 'descartado'
export const canEdit = (user: UserId, owner: UserId) => user === 'analia' || user === owner
export const today = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(
    new Date(),
  )
export function shiftDay(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
export function businessDate() {
  let date = today(),
    days = 0
  while (days < 3) {
    date = shiftDay(date, 1)
    if (![0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay())) days++
  }
  return date
}
export const dateLabel = (date: string) =>
  date
    ? new Intl.DateTimeFormat('es-AR', {
        day: 'numeric',
        month: 'short',
        timeZone: 'America/Argentina/Buenos_Aires',
      }).format(new Date(date.length === 10 ? `${date}T12:00:00Z` : date))
    : '—'
export const money = (amount: number | null, currency: string) =>
  amount === null
    ? 'Sin estimar'
    : `${currency} ${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(amount)}`
export const uid = () => crypto.randomUUID()
export const liveCompanies = (s: State) => s.companies.filter((c) => !c.archivedAt)
export const belongsToLive = (s: State, companyId: string) =>
  s.companies.some((c) => c.id === companyId && !c.archivedAt)
export const pendingTasks = (s: State) =>
  s.tasks.filter((t) => !t.archivedAt && t.status === 'pendiente' && belongsToLive(s, t.companyId))
export const liveOpportunities = (s: State) =>
  s.opportunities.filter((o) => !o.archivedAt && belongsToLive(s, o.companyId))
export const unattended = (s: State) =>
  liveCompanies(s).filter((c) => isActive(c) && !pendingTasks(s).some((t) => t.companyId === c.id))

const GENERIC = [
  'gmail.com',
  'hotmail.com',
  'hotmail.com.ar',
  'outlook.com',
  'outlook.com.ar',
  'yahoo.com',
  'yahoo.com.ar',
  'live.com',
  'live.com.ar',
]
export function domain(web: string) {
  if (!web.trim()) return ''
  try {
    const host = new URL(
      /^https?:\/\//i.test(web.trim()) ? web.trim() : `https://${web.trim()}`,
    ).hostname
      .toLowerCase()
      .replace(/^www\./, '')
      .replace(/\.$/, '')
    return GENERIC.includes(host) ? '' : host
  } catch {
    return ''
  }
}
export const validWeb = (web: string) => {
  if (!web) return true
  try {
    const u = new URL(/^https?:\/\//i.test(web) ? web : `https://${web}`)
    return (
      ['https:', 'http:'].includes(u.protocol) &&
      u.hostname.includes('.') &&
      !u.username &&
      !u.password
    )
  } catch {
    return false
  }
}
const nameKey = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b(s\.?\s*a\.?|s\.?\s*r\.?\s*l\.?|sas)\b/g, '')
    .replace(/[^a-z0-9]/g, '')
export function similar(a: string, b: string) {
  a = nameKey(a)
  b = nameKey(b)
  if (!a || !b) return false
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const old = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1))
      diagonal = old
    }
  }
  return 1 - row[b.length] / Math.max(a.length, b.length) >= 0.85
}
export function duplicates(name: string, web: string, companies: Pick<Company, 'name' | 'web'>[]) {
  const d = domain(web)
  return companies.filter((c) => (d && d === domain(c.web)) || similar(name, c.name))
}
