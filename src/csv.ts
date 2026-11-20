import { duplicates, SECTORS, SOURCES, USERS, validWeb } from './model'
import type { State, UserId } from './model'
import { validateContact } from './domain'
import type { ImportInput } from './domain'

export const CSV_HEADERS = [
  'empresa',
  'web',
  'sector',
  'origen',
  'responsable',
  'contacto_nombre',
  'contacto_cargo',
  'contacto_correo',
  'contacto_linkedin',
]
export const CSV_TEMPLATE =
  CSV_HEADERS.join(',') +
  '\r\nLumivara Demo,https://lumivara.example,Tecnología,Prospección,,Selunia Vartel,Líder de QA,selunia@lumivara.example,\r\n'
export type PreviewRow = {
  line: number
  data: ImportInput
  errors: string[]
  matches: string[]
  selected: boolean
}

/** Small RFC 4180 parser, including escaped quotes and multiline fields. */
function parse(text: string): string[][] {
  text = text.replace(/^\uFEFF/, '')
  const first = text.split(/\r?\n/)[0]
  const delimiter = first.includes(';') ? ';' : ','
  const rows: string[][] = []
  let row: string[] = [],
    field = '',
    quoted = false,
    closed = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (quoted) {
        quoted = false
        closed = true
      } else {
        if (field || closed) throw new Error('CSV inválido: comillas fuera de lugar.')
        quoted = true
      }
    } else if (quoted) field += c
    else if (c === delimiter) {
      row.push(field.trim())
      field = ''
      closed = false
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field.trim())
      if (row.some(Boolean)) rows.push(row)
      row = []
      field = ''
      closed = false
    } else {
      if (closed && c.trim()) throw new Error('CSV inválido: contenido después de cerrar comillas.')
      if (!closed) field += c
    }
  }
  if (quoted) throw new Error('CSV inválido: hay comillas sin cerrar.')
  row.push(field.trim())
  if (row.some(Boolean)) rows.push(row)
  return rows
}

export function previewCSV(text: string, s: State, actor: UserId): PreviewRow[] {
  const [headers, ...rows] = parse(text)
  if (!headers || headers.join('|') !== CSV_HEADERS.join('|'))
    throw new Error(
      'Las columnas no coinciden con la plantilla. Descargala y conservá los encabezados y su orden.',
    )
  if (!rows.length) throw new Error('El archivo no tiene filas para importar.')
  if (rows.length > 500) throw new Error('El máximo es 500 filas por archivo.')
  const candidates = s.companies
    .filter((c) => !c.archivedAt)
    .map((c) => ({ name: c.name, web: c.web }))
  return rows.map((cells, index) => {
    const [
      name = '',
      web = '',
      sector = '',
      source = '',
      ownerName = '',
      contactName = '',
      position = '',
      email = '',
      linkedin = '',
    ] = cells
    const owner = !ownerName
      ? actor
      : USERS.find(
          (u) =>
            u.name.toLocaleLowerCase() === ownerName.toLocaleLowerCase() ||
            u.id === ownerName.toLocaleLowerCase(),
        )?.id
    const errors: string[] = []
    if (cells.length !== CSV_HEADERS.length)
      errors.push(`Se esperan ${CSV_HEADERS.length} columnas.`)
    if (!name) errors.push('Falta empresa.')
    if (!validWeb(web)) errors.push('Web inválida.')
    if (!SECTORS.includes(sector)) errors.push('Sector inválido.')
    if (!SOURCES.includes(source)) errors.push('Origen inválido.')
    if (!owner) errors.push('Responsable desconocido.')
    if (actor !== 'analia' && owner && owner !== actor)
      errors.push('Solo Analía puede asignar otro responsable.')
    const contact = [contactName, position, email, linkedin].some(Boolean)
      ? { name: contactName, position, email, linkedin }
      : undefined
    if (contact) {
      try {
        validateContact(contact)
      } catch (e) {
        errors.push((e as Error).message)
      }
    }
    const matches = duplicates(name, web, candidates).map((c) => c.name)
    const data: ImportInput = { name, web, sector, source, owner: owner ?? actor, contact }
    if (!errors.length) candidates.push({ name, web })
    return { line: index + 2, data, errors, matches, selected: !errors.length && !matches.length }
  })
}
