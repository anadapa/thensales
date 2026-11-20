# THEN SALES

Prototipo frontend de CRM interno para Then Consulting: prospección, seguimiento y oportunidades de servicios de QA. React + TypeScript + Vite + Tailwind. Interfaz en español argentino, Nunito local y paleta de Then.

**Todos los datos de empresas y contactos son ficticios y viven en memoria. Recargar reinicia la demo.** No hay backend, credenciales, pantalla de login, integraciones ni despliegue. El selector de sesión permite probar permisos; no representa autenticación real.

## Ejecutar localmente

Requisitos: Node.js 22.12 o superior compatible con Vite 7, npm y un navegador moderno. Verificado con Node 26.13.0 en Windows. La primera instalación necesita internet para descargar paquetes; el frontend en ejecución no realiza peticiones a servicios externos.

```sh
npm ci
npm run dev
```

Abrí la dirección local que imprime Vite, normalmente **http://127.0.0.1:5173/**. Si PowerShell bloquea `npm.ps1`, usá `npm.cmd ci` y `npm.cmd run dev` (lo mismo para los demás comandos).

```sh
npm run build
npm run preview
```

El build comprueba TypeScript estricto y genera `dist/`; preview sirve esa salida localmente. No hace falta configurar variables de entorno ni cuentas.

## Probar el flujo comercial

1. En **Empresas**, creá una empresa. Responsable obligatorio; los usuarios no administradores se asignan a sí mismos.
2. En su ficha → **Contactos**, agregá un contacto.
3. Usá **Registrar actividad**. Completá resultado, próxima acción y fecha en el mismo formulario. Podés asociar contacto y oportunidad; la actividad queda a nombre de la sesión actual.
4. Completá un seguimiento con el botón de tilde: registra el resultado y pide el siguiente paso. El menú de tarea permite editar fecha/acción; las correcciones quedan auditadas.
5. **Calificar empresa** exige contacto, necesidad y servicio. Decisor identificado es opcional. Podés calificar desde nuevo.
6. En **Oportunidades**, creá una oportunidad en Diagnóstico, con importe opcional.
7. En **Pipeline**, arrastrá la tarjeta o elegí etapa en su selector. Desde Propuesta se exige importe positivo. Ganada exige importe final y fecha real; Perdida exige motivo y, si es «otro», explicación.
8. Al ganar, la empresa pasa a cliente. Reabrir una oportunidad conserva ese estado y registra la etapa anterior, usuario e instante.

**Nota de negocio:** por interpretación literal del alcance, perder desde Diagnóstico también exige importe positivo. El supuesto S02 queda identificado para revisión.

Las acciones frecuentes se resuelven abriendo el formulario y guardando; la escritura de datos no cuenta como clic. Mover entre etapas abiertas con importe ya definido requiere una selección o un gesto de arrastre.

## Recorrer la demo

- **Inicio:** tareas propias de hoy, vencidas y próximas; oportunidades propias; alertas de empresas activas sin tarea para todo el equipo.
- **Empresas:** 30 empresas iniciales; búsqueda por nombre, web y contacto; cuatro filtros; contactos, oportunidades e historial unificado.
- **Pipeline:** cinco etapas, monedas separadas y permisos por responsable. El selector de etapa ofrece la misma funcionalidad que el arrastre y se usa en celular/teclado.
- **Actividades:** agenda filtrable por responsable, estado y vencimiento; actividades realizadas y edición de las propias.
- **Indicadores:** actividades y cierres en el período elegido; conversión con cantidades absolutas; foto actual del pipeline, vencidas y empresas sin próximo paso. ARS y USD no se suman.
- **Importación:** archivo CSV local, vista previa, selección y errores por fila, duplicados y seguimiento automático.
- **Administración:** servicios editables por Analía. Desactivar conserva referencias históricas.

La sesión activa siempre se identifica como «Sesión simulada: …». Cambiala en la cabecera para probar Analía, María Amelia y Ramiro. Ver todo está permitido. Empresas y contactos se editan por propiedad de empresa; tareas, actividades y oportunidades por su propio responsable. Cualquier usuario puede registrar una actividad y crear su tarea sobre una empresa ajena. Solo Analía reasigna y archiva, con confirmación. Archivar es baja lógica, sin borrado físico ni papelera en esta etapa.

Descartar requiere motivo y ninguna oportunidad abierta; cancela tareas pendientes. Reactivar vuelve a nuevo y deja la empresa sin seguimiento si no se agrega uno. **Restablecer demo** recupera los datos iniciales y la sesión de Analía con confirmación.

## CSV

Descargá la plantilla desde Importación o probá el ejemplo incluido. UTF-8, hasta 1 MB / 500 filas. Admite coma o punto y coma, BOM, comillas escapadas y campos multilínea. Encabezados fijos, en este orden:

```csv
empresa,web,sector,origen,responsable,contacto_nombre,contacto_cargo,contacto_correo,contacto_linkedin
```

Empresa, sector y origen obligatorios. Sectores: Tecnología, Finanzas, Salud, Comercio, Logística, Educación. Orígenes: Prospección, Referido, Sitio web, Evento, LinkedIn. Responsable por nombre o identificador (`analia`, `amelia`, `ramiro`); vacío asigna al importador. Solo Analía puede asignar filas a otro usuario.

Contacto opcional, pero si completás algún dato de contacto también necesitás su nombre. Correo y URL de LinkedIn se validan. Las filas erróneas no se pueden seleccionar. Las empresas entran como nuevo con tarea Primer contacto para su responsable. Fecha común elegible; por defecto tres días hábiles, sin fines de semana ni calendario de feriados.

Duplicados: dominio sin protocolo, www, puerto, ruta ni mayúsculas; se excluyen proveedores genéricos. Nombres normalizados sin acentos, puntuación o sufijos societarios y similitud de edición ≥ 0,85. Se compara con empresas existentes y filas anteriores válidas del archivo. Se excluyen inicialmente; podés incluir cada fila explícitamente, sin fusión automática. Resumen: importadas, excluidas por duplicado, con errores y omitidas manualmente.

## Pruebas

Instalá el navegador de prueba una vez:

```sh
npm run test:e2e:install
npm run test:e2e
```

El wrapper guarda Chromium en `.local/playwright/`, inicia Vite en `127.0.0.1:4173` y lo cierra al terminar; dejá ese puerto libre. No instala extensiones ni modifica tu navegador habitual. En Linux pueden hacer falta las bibliotecas del sistema que indica Playwright; `node scripts/playwright.mjs install --with-deps chromium` las instala en un entorno con permisos adecuados.

```sh
npm run test:e2e -- --project=chromium
npm run test:e2e -- --project=mobile
npm run test:e2e:ui
```

Los escenarios E2E verifican el flujo completo, ambos cierres, motivo obligatorio, reapertura, calificación, seguimiento, colaboración, restricciones por rol, reasignación confirmada, archivo, importación y teclado. Se ejecutan en Chromium de escritorio y emulación móvil; arrastre físico se verifica en escritorio y el selector equivalente en móvil. Los casos del dominio comprueban atomicidad, permisos y referencias independientemente de los botones visibles.

Resultados HTML en `playwright-report/index.html`; capturas y trazas de fallos en `test-results/`. Abrir el informe: `node scripts/playwright.mjs show-report`. Las capturas de referencia visual están en [docs/previews](docs/previews); no son capturas de producción ni pruebas de regresión con tolerancia de píxeles.

Accesibilidad: foco visible, navegación por teclado, pestañas con flechas/Home/End, diálogos con foco contenido y retorno al disparador, etiquetas explícitas y errores anunciados. Objetivo WCAG 2.1 AA; queda una auditoría completa con lector de pantalla. Nunito se sirve localmente. Naranja con texto navy; nunca texto naranja sobre beige.

## Estructura

```text
src/
  model.ts       Tipos, fechas, consultas y normalización de duplicados
  domain.ts      Comandos atómicos, validaciones y permisos
  seed.ts        30 empresas y datos ficticios relativos a hoy
  csv.ts         Parser y validación de importación
  context.tsx    Contrato de estado y acciones para la UI
  App.tsx        Shell, navegación hash, sesión y notificaciones
  Pages.tsx      Vistas comerciales
  Forms.tsx      Formularios y confirmaciones
  ui.tsx         Componentes, iconos SVG propios y accesibilidad
  styles.css     Tailwind, tokens visuales y responsive
scripts/         Ciclo de vida de Playwright y su servidor local
tests/           E2E y reglas de dominio
docs/            Requisitos, modelo, riesgos, arquitectura y capturas
```

La navegación hash conserva enlaces a fichas y funciona con atrás/adelante sin un router adicional. `execute` valida sobre una copia del estado; si falla una regla, nada se aplica. El historial es inmutable: corregir una actividad agrega un evento con el valor anterior y conserva autor, instante y seguimiento originales.

## Dependencias y justificación

Las versiones exactas resueltas quedan en `package-lock.json`. `npm ci` las reproduce.

| Dependencia directa                         | Uso y motivo                                                        |
| ------------------------------------------- | ------------------------------------------------------------------- |
| react, react-dom                            | UI y renderizado; stack solicitado.                                 |
| @fontsource/nunito                          | Fuente instalada y servida localmente, sin Google Fonts ni CDN.     |
| typescript                                  | Tipado estricto y verificación del modelo y formularios.            |
| vite                                        | Servidor local y build estático; stack solicitado.                  |
| @vitejs/plugin-react                        | Transformación de React y actualización durante desarrollo.         |
| tailwindcss, @tailwindcss/vite              | Utilidades, tokens y compilación de Tailwind mediante Vite.         |
| @types/react, @types/react-dom, @types/node | Tipos del renderizado, configuración y pruebas.                     |
| @playwright/test                            | Runner, navegador, aserciones y trazas para las pruebas pedidas.    |
| prettier                                    | Solo desarrollo: formato consistente para revisión y mantenimiento. |

Sin dependencias de routing, estado global, formularios, gráficos, iconos ni drag & drop. Componentes nativos y módulos acotados cubren el alcance. El parser CSV está limitado a la plantilla documentada y se comprueba con archivos válidos y malformados. `npm run format` da formato al código y documentos.

## Documentación y decisiones

- [Requisitos y supuestos nuevos S01–S14](docs/requisitos.md)
- [Modelo de entidades y Mermaid](docs/modelo-datos.md)
- [Riesgos y mitigaciones](docs/riesgos.md)
- [Arquitectura propuesta para la siguiente etapa](docs/arquitectura-propuesta.md)
- [Verificación y límites de las pruebas](docs/validacion.md)

Los dos primeros documentos se crearon antes del código. La arquitectura futura propone Supabase/PostgreSQL + RLS y evalúa hosting en Cloudflare; incluye fuentes oficiales y cupos a reconfirmar. No habilita ninguna conexión en este prototipo.
