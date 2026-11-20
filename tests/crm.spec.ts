import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

const dialog = (page: Page) => page.getByRole('dialog')
async function navigate(page: Page, path: string) {
  await page.evaluate((p) => {
    location.hash = p
  }, path)
  await expect(page.locator('main')).toHaveClass(new RegExp(`page-${path.split('/')[1]}`))
}
async function save(page: Page) {
  await dialog(page).getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(dialog(page)).toBeHidden()
}
async function createCompany(page: Page, name = 'Zeluntria QA Demo') {
  await navigate(page, '/empresas')
  await page.getByRole('button', { name: 'Nueva empresa', exact: true }).click()
  await dialog(page).getByLabel('Nombre de la empresa').fill(name)
  await dialog(page).getByLabel('Sitio web').fill('https://zeluntria.example')
  await save(page)
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}
async function addContact(page: Page) {
  await page.getByRole('tab', { name: /Contactos/ }).click()
  await page.getByRole('button', { name: 'Agregar contacto' }).click()
  await dialog(page).getByLabel('Nombre del contacto').fill('Elunira Tervasol')
  await dialog(page).getByLabel('Cargo').fill('Líder de ingeniería')
  await dialog(page).getByLabel('Correo').fill('elunira@zeluntria.example')
  await save(page)
}
async function qualify(page: Page) {
  await page.getByRole('button', { name: 'Calificar empresa', exact: true }).click()
  await dialog(page)
    .getByLabel('Necesidad identificada')
    .fill('Automatizar la regresión antes del lanzamiento de la plataforma.')
  await dialog(page).getByLabel('Servicio de interés').selectOption('automatizacion')
  await dialog(page).getByLabel('Decisor identificado').check()
  await dialog(page).getByRole('button', { name: 'Calificar empresa' }).click()
  await expect(dialog(page)).toBeHidden()
}
async function addOpportunity(page: Page, title: string) {
  await page.getByRole('tab', { name: /Oportunidades/ }).click()
  await page.getByRole('button', { name: 'Nueva oportunidad', exact: true }).click()
  await dialog(page).getByLabel('Título de la oportunidad').fill(title)
  await dialog(page).getByLabel('Fecha estimada de cierre').fill('2027-02-20')
  await save(page)
}
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00-03:00'))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Buen día, Analía.' })).toBeVisible()
})

test('flujo completo: empresa, contacto, actividad, tarea, calificación, pipeline, ganada y cliente', async ({
  page,
}) => {
  await createCompany(page)
  await addContact(page)
  await page.getByRole('button', { name: 'Registrar actividad', exact: true }).click()
  await dialog(page).getByLabel('Contacto (opcional)').selectOption({ label: 'Elunira Tervasol' })
  await dialog(page)
    .getByLabel('Resultado de la actividad')
    .fill('Conversamos con la líder técnica. Necesitan cobertura de regresión.')
  await dialog(page).getByLabel('Próxima acción').fill('Preparar el diagnóstico técnico')
  await dialog(page).getByLabel('Fecha del seguimiento').fill('2027-01-20')
  await dialog(page).getByRole('button', { name: 'Guardar actividad y seguimiento' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(page.getByText('Preparar el diagnóstico técnico', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Completar Preparar el diagnóstico técnico/ }).click()
  await dialog(page)
    .getByLabel('Resultado de la actividad')
    .fill('Revisamos alcance, prioridades y equipo.')
  await dialog(page).getByLabel('Próxima acción').fill('Enviar propuesta de automatización')
  await dialog(page).getByLabel('Fecha del seguimiento').fill('2027-01-25')
  await dialog(page).getByRole('button', { name: 'Guardar actividad y seguimiento' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(page.getByText('Enviar propuesta de automatización', { exact: true })).toBeVisible()
  await qualify(page)
  await addOpportunity(page, 'Regresión Zeluntria')
  await navigate(page, '/pipeline')
  let move = page.getByLabel('Mover Regresión Zeluntria a', { exact: true })
  await move.selectOption('Propuesta')
  await expect(dialog(page)).toBeVisible()
  await dialog(page).getByLabel('Importe *', { exact: true }).fill('8500')
  await save(page)
  await expect(
    page.getByTestId('column-Propuesta').getByRole('heading', { name: 'Regresión Zeluntria' }),
  ).toBeVisible()
  move = page.getByLabel('Mover Regresión Zeluntria a', { exact: true })
  await move.selectOption('Negociación')
  await expect(
    page.getByTestId('column-Negociación').getByRole('heading', { name: 'Regresión Zeluntria' }),
  ).toBeVisible()
  await move.selectOption('Ganada')
  await dialog(page).getByLabel('Importe final').fill('9000')
  await dialog(page).getByLabel('Fecha de cierre real').fill('2026-11-20')
  await save(page)
  await expect(
    page.getByTestId('column-Ganada').getByRole('heading', { name: 'Regresión Zeluntria' }),
  ).toBeVisible()
  await page.getByTestId('column-Ganada').getByRole('link', { name: 'Zeluntria QA Demo' }).click()
  await expect(page.locator('.heading-actions').getByText('cliente', { exact: true })).toBeVisible()
  await expect(
    page.getByText('La primera oportunidad ganada convirtió la empresa en cliente.'),
  ).toBeVisible()
  await page.getByRole('tab', { name: /Oportunidades/ }).click()
  await expect(page.getByRole('button', { name: 'Nueva oportunidad' })).toBeVisible()
  await navigate(page, '/indicadores')
  await expect(page.getByText(/7 ganadas \/ 13 cerradas/)).toBeVisible()
})

test('pérdida exige motivo y explicación de otro; reapertura conserva cliente y audita etapa anterior', async ({
  page,
}) => {
  await navigate(page, '/pipeline')
  const title = 'Orbelia · Pruebas de performance'
  const move = page.getByLabel(`Mover ${title} a`, { exact: true })
  await move.selectOption('Perdida')
  await dialog(page).getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(dialog(page)).toBeVisible()
  expect(
    await dialog(page)
      .getByLabel('Motivo de pérdida')
      .evaluate((el) => (el as HTMLSelectElement).validity.valueMissing),
  ).toBeTruthy()
  await dialog(page).getByLabel('Motivo de pérdida').selectOption('otro')
  await expect(dialog(page).getByLabel('Explicación del motivo')).toHaveAttribute('required', '')
  await dialog(page)
    .getByLabel('Explicación del motivo')
    .fill('El proyecto se fusionó con otra iniciativa interna.')
  await save(page)
  await expect(
    page.getByTestId('column-Perdida').getByRole('heading', { name: title }),
  ).toBeVisible()
  await move.selectOption('Diagnóstico')
  await expect(
    page.getByTestId('column-Diagnóstico').getByRole('heading', { name: title }),
  ).toBeVisible()
  await page.getByTestId('column-Diagnóstico').getByRole('link', { name: 'Orbelia Market' }).click()
  await expect(page.getByText('Oportunidad reabierta', { exact: true })).toBeVisible()
  await expect(page.getByText(/Perdida → Diagnóstico/)).toBeVisible()
  await expect(page.locator('.heading-actions').getByText('cliente', { exact: true })).toBeVisible()
})

test('no permite calificar sin contacto ni completar actividad sin seguimiento; descarte y reactivación dejan trazabilidad', async ({
  page,
}) => {
  await createCompany(page, 'Neruvex Demo')
  await page.getByRole('button', { name: 'Calificar empresa' }).click()
  await dialog(page).getByLabel('Necesidad identificada').fill('Evaluar cobertura de pruebas')
  await dialog(page).getByLabel('Servicio de interés').selectOption('diagnostico')
  await dialog(page).getByRole('button', { name: 'Calificar empresa' }).click()
  await expect(dialog(page).getByRole('alert')).toContainText('Agregá un contacto')
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('button', { name: 'Registrar actividad', exact: true }).click()
  await dialog(page).getByLabel('Resultado de la actividad').fill('Primera llamada.')
  await dialog(page).getByLabel('Fecha del seguimiento').fill('')
  await dialog(page).getByRole('button', { name: 'Guardar actividad y seguimiento' }).click()
  await expect(dialog(page)).toBeVisible()
  await expect(dialog(page).getByLabel('Próxima acción')).toHaveAttribute('required', '')
  await expect(dialog(page).getByLabel('Fecha del seguimiento')).toHaveAttribute('required', '')
  await dialog(page).getByLabel('Próxima acción').fill('Retomar conversación')
  await dialog(page).getByLabel('Fecha del seguimiento').fill('2027-01-21')
  await dialog(page).getByRole('button', { name: 'Guardar actividad y seguimiento' }).click()
  await expect(dialog(page)).toBeHidden()
  await page.getByRole('button', { name: 'Descartar empresa' }).click()
  await dialog(page).getByLabel('Motivo de descarte').fill('No hay un proyecto previsto.')
  await dialog(page).getByRole('button', { name: 'Descartar empresa' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(page.getByText('Empresa descartada; seguimientos cancelados.')).toBeVisible()
  await page.getByRole('button', { name: 'Reactivar empresa' }).click()
  await expect(page.locator('.heading-actions').getByText('nuevo', { exact: true })).toBeVisible()
  await expect(page.getByText('Empresa reactivada', { exact: true })).toBeVisible()
  await navigate(page, '/inicio')
  await expect(
    page.locator('.unattended-panel').getByRole('link', { name: 'Neruvex Demo' }),
  ).toBeVisible()
})

test('roles: colaboración sobre empresa ajena, edición propia y administración restringida', async ({
  page,
}) => {
  await page.getByLabel('Sesión simulada:').selectOption('ramiro')
  await expect(page.getByText('Sesión simulada: Ramiro', { exact: true })).toBeVisible()
  await navigate(page, '/empresas/company-0')
  await expect(page.getByRole('button', { name: 'Editar empresa', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Archivar empresa' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Registrar actividad', exact: true }).click()
  await expect(dialog(page).getByLabel('Responsable del seguimiento')).toBeDisabled()
  await dialog(page)
    .getByLabel('Resultado de la actividad')
    .fill('Ramiro colaboró con la prospección de Analía.')
  await dialog(page).getByLabel('Próxima acción').fill('Compartir material con ingeniería')
  await dialog(page).getByRole('button', { name: 'Guardar actividad y seguimiento' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(page.getByText('Ramiro colaboró con la prospección de Analía.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Completar Compartir material/ })).toBeVisible()
  await navigate(page, '/administracion')
  await expect(page.getByRole('heading', { name: 'Acceso de administradora' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nuevo servicio' })).toHaveCount(0)
  await navigate(page, '/empresas/company-2')
  await expect(page.getByRole('button', { name: 'Editar empresa', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Editar empresa', exact: true }).click()
  await expect(dialog(page).getByLabel('Responsable')).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.getByLabel('Sesión simulada:').selectOption('amelia')
  await expect(page.getByRole('button', { name: 'Editar empresa', exact: true })).toHaveCount(0)
})

test('CSV: previsualización, dominio normalizado, nombre similar, genéricos y duplicado dentro del archivo', async ({
  page,
}) => {
  await navigate(page, '/importacion')
  const csv = [
    'empresa,web,sector,origen,responsable,contacto_nombre,contacto_cargo,contacto_correo,contacto_linkedin',
    'Ruvixel Demo,https://ruvixel.example,Salud,Referido,,Eluvira Dorven,Líder de QA,eluvira@ruvixel.example,',
    'Duplicada dominio,HTTP://WWW.NUVORIA.EXAMPLE/ruta,Tecnología,Prospección,,,,,',
    'Nuvoria Labz,,Tecnología,Prospección,,,,,',
    'Otra Ruvixel,https://ruvixel.example/ventas,Salud,Referido,,,,,',
    'Error sin sector,https://error.example,,Referido,,,,,',
    'Genérica Tervaxa,https://gmail.com,Comercio,Evento,,,,,',
    'Genérica Murnix,https://gmail.com,Comercio,Evento,,,,,',
  ].join('\r\n')
  await page.getByLabel('Elegir archivo CSV').setInputFiles({
    name: 'prueba.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('\uFEFF' + csv),
  })
  await expect(page.getByRole('heading', { name: 'Vista previa' })).toBeVisible()
  await expect(page.getByLabel('Incluir fila 2')).toBeChecked()
  for (const line of [3, 4, 5])
    await expect(page.getByLabel(`Incluir fila ${line}`)).not.toBeChecked()
  await expect(page.getByLabel('Incluir fila 6')).toBeDisabled()
  for (const line of [7, 8]) await expect(page.getByLabel(`Incluir fila ${line}`)).toBeChecked()
  await page.getByLabel('Fecha de Primer contacto').fill('2027-01-22')
  await page.getByRole('button', { name: 'Importar 3 empresas' }).click()
  await expect(
    page.getByText(/3 filas importadas.*3 excluidas por duplicado.*1 con errores/),
  ).toBeVisible()
  await navigate(page, '/empresas')
  await page.getByLabel('Buscar empresas').fill('Ruvixel Demo')
  await page.getByRole('link', { name: /Ruvixel Demo/ }).click()
  await expect(page.getByText('Primer contacto', { exact: true })).toBeVisible()
  await page.getByRole('tab', { name: /Contactos/ }).click()
  await expect(page.getByRole('heading', { name: 'Eluvira Dorven' })).toBeVisible()
})

test('CSV respeta asignación por rol y rechaza encabezados, contactos incompletos y comillas abiertas', async ({
  page,
}) => {
  await page.getByLabel('Sesión simulada:').selectOption('ramiro')
  await navigate(page, '/importacion')
  const input = page.getByLabel('Elegir archivo CSV')
  await input.setInputFiles({
    name: 'mal.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('empresa,web\nPrueba,https://a.example'),
  })
  await expect(page.getByRole('alert')).toContainText('columnas no coinciden')
  await input.setInputFiles({
    name: 'comillas.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('empresa,web\n"Sin cerrar'),
  })
  await expect(page.getByRole('alert')).toContainText('comillas sin cerrar')
  await input.setInputFiles({
    name: 'roles.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'empresa,web,sector,origen,responsable,contacto_nombre,contacto_cargo,contacto_correo,contacto_linkedin\nLurvex,https://lurvex.example,Salud,Evento,Analía,,,,\nTervex,https://tervex.example,Salud,Evento,,,,mail@tervex.example,',
    ),
  })
  await expect(page.getByLabel('Incluir fila 2')).toBeDisabled()
  await expect(page.getByLabel('Incluir fila 3')).toBeDisabled()
  await expect(page.getByText('Solo Analía puede asignar otro responsable.')).toBeVisible()
  await expect(page.getByText('Ingresá el nombre del contacto.')).toBeVisible()
})

test('no descarta empresas con oportunidades abiertas; archivar es confirmado y recargar reinicia', async ({
  page,
}) => {
  await navigate(page, '/empresas/company-2')
  await page.getByRole('button', { name: 'Descartar empresa' }).click()
  await dialog(page).getByLabel('Motivo de descarte').fill('Evaluar otro semestre')
  await dialog(page).getByRole('button', { name: 'Descartar empresa' }).click()
  await expect(dialog(page).getByRole('alert')).toContainText('oportunidades abiertas')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Archivar empresa' }).click()
  await dialog(page).getByRole('button', { name: 'Confirmar' }).click()
  await expect(dialog(page).getByRole('alert')).toContainText('oportunidades abiertas')
  await page.keyboard.press('Escape')
  await navigate(page, '/empresas/company-0')
  await page.getByRole('button', { name: 'Archivar empresa' }).click()
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('heading', { name: 'Nuvoria Labs' })).toBeVisible()
  await page.getByRole('button', { name: 'Archivar empresa' }).click()
  await dialog(page).getByRole('button', { name: 'Confirmar' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Empresas', exact: true })).toBeVisible()
  await page.getByLabel('Buscar empresas').fill('Nuvoria Labs')
  await expect(page.getByText('No encontramos empresas')).toBeVisible()
  await page.reload()
  await page.getByLabel('Buscar empresas').fill('Nuvoria Labs')
  await expect(page.getByRole('link', { name: /Nuvoria Labs/ })).toBeVisible()
})

test('administración edita servicios y reasigna solo con confirmación', async ({ page }) => {
  await navigate(page, '/administracion')
  await page.getByRole('button', { name: 'Nuevo servicio' }).click()
  await dialog(page).getByLabel('Nombre del servicio').fill('QA de plataformas conversacionales')
  await save(page)
  await page
    .getByRole('button', { name: 'Editar servicio QA de plataformas conversacionales' })
    .click()
  await dialog(page).getByLabel('Disponible para nuevas oportunidades').uncheck()
  await save(page)
  await expect(page.getByText('Inactivo · conserva referencias históricas')).toBeVisible()
  await navigate(page, '/empresas/company-0')
  await page.getByRole('button', { name: 'Editar empresa', exact: true }).click()
  await dialog(page).getByLabel('Responsable').selectOption('ramiro')
  await expect(dialog(page).getByLabel('Confirmo la reasignación de responsable.')).toHaveAttribute(
    'required',
    '',
  )
  await dialog(page).getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(dialog(page)).toBeVisible()
  await dialog(page).getByLabel('Confirmo la reasignación de responsable.').check()
  await save(page)
  await expect(page.getByText('Responsable reasignado', { exact: true })).toBeVisible()
})

test('cada responsable puede corregir su actividad y reprogramar su seguimiento con trazabilidad', async ({
  page,
}) => {
  await page.getByLabel('Sesión simulada:').selectOption('ramiro')
  await navigate(page, '/empresas/company-2')
  await page.getByRole('button', { name: 'Editar actividad', exact: true }).click()
  await dialog(page)
    .getByLabel('Resultado de la actividad')
    .fill('Necesitan ampliar la regresión de la plataforma de salud.')
  await save(page)
  await expect(page.getByText('Actividad corregida', { exact: true })).toBeVisible()
  await expect(
    page
      .locator('.timeline-event.activity')
      .getByText('Necesitan ampliar la regresión de la plataforma de salud.', { exact: true }),
  ).toBeVisible()
  await page.getByLabel('Opciones de tarea Coordinar diagnóstico').click()
  await page.getByRole('button', { name: 'Editar seguimiento' }).click()
  await dialog(page).getByLabel('Próxima acción').fill('Revisar el plan de regresión')
  await dialog(page).getByLabel('Fecha del seguimiento').fill('2027-01-23')
  await save(page)
  await expect(page.getByText('Revisar el plan de regresión', { exact: true })).toBeVisible()
  await expect(page.getByText('Seguimiento actualizado', { exact: true })).toBeVisible()
  await page.getByLabel('Sesión simulada:').selectOption('amelia')
  await expect(page.getByRole('button', { name: 'Editar actividad', exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Opciones de tarea Revisar el plan de regresión')).toHaveCount(0)
})

test('navegación, filtros, foco del diálogo y ausencia de peticiones externas', async ({
  page,
  isMobile,
}) => {
  const external: string[] = [],
    errors: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4173') && !request.url().startsWith('data:'))
      external.push(request.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.reload()
  await page.getByRole('tab', { name: /^Hoy/ }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: /^Vencidas/ })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await page.keyboard.press('End')
  await expect(page.getByRole('tab', { name: /^Próximas/ })).toBeFocused()
  if (isMobile) await page.getByRole('button', { name: 'Abrir navegación' }).click()
  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Empresas', exact: true })
    .click()
  await page.getByLabel('Estado', { exact: true }).selectOption('cliente')
  await expect(page.locator('tbody tr')).toHaveCount(6)
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(30)
  const trigger = page.getByRole('button', { name: 'Nueva empresa', exact: true })
  await trigger.click()
  await expect(dialog(page).getByLabel('Nombre de la empresa')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(dialog(page).getByRole('button', { name: 'Cerrar diálogo' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(dialog(page).getByRole('button', { name: 'Guardar', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  for (const path of [
    '/pipeline',
    '/actividades',
    '/indicadores',
    '/importacion',
    '/administracion',
    '/inicio',
  ]) {
    await navigate(page, path)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
    ).toBeTruthy()
  }
  expect(external).toEqual([])
  expect(errors).toEqual([])
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
  ).toBeTruthy()
})

test('drag & drop mueve una oportunidad con importe sin perder su responsable', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'En móvil se prueba el selector accesible en el flujo completo.')
  await navigate(page, '/pipeline')
  const card = page.getByTestId('opportunity-opp-7')
  await expect(card).toBeVisible()
  const target = page.getByTestId('column-Negociación')
  await card.dragTo(target, {
    sourcePosition: { x: 100, y: 70 },
    targetPosition: { x: 100, y: 130 },
  })
  await expect(target.getByTestId('opportunity-opp-7')).toBeVisible()
  await expect(target.getByTestId('opportunity-opp-7').getByLabel('María Amelia')).toBeVisible()
})
