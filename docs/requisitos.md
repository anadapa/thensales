# THEN SALES · Requisitos del prototipo

Versión: 20/11/2026. Fuente: alcance original y respuestas de Analía en esta conversación. Este documento se redactó antes del código del prototipo.

## Alcance confirmado

CRM interno navegable en React, TypeScript, Vite y Tailwind. Exclusivamente datos ficticios en memoria, sin backend, credenciales, login, integraciones, persistencia ni despliegue. Recargar reinicia la demo. Selector visible «Sesión simulada: …» para Analía (administradora), María Amelia (consultora) y Ramiro (prospección). Los tres son usuarios del sistema; los demás nombres son inventados.

## Flujo y reglas

1. Registrar empresa con nombre, responsable, sector, origen y web opcional. Estados: nuevo, en contacto, calificado, cliente (activos) y descartado (inactivo).
2. Registrar contactos asociados a la empresa; heredan su responsable.
3. Registrar actividad y seguimiento en un único formulario: empresa obligatoria, contacto y oportunidad opcionales de esa misma empresa, resultado, próxima acción y fecha. La actividad pertenece a quien la registra. Cualquier usuario puede hacerlo en cualquier empresa.
4. Completar una tarea registra una actividad con resultado y crea el siguiente seguimiento. No se permite terminar sin próximo paso en una empresa activa. Inicio identifica empresas activas sin tarea pendiente.
5. Calificar desde nuevo o en contacto exige contacto vigente, necesidad y servicio de interés. Decisor identificado es opcional.
6. Solo calificadas y clientes pueden generar oportunidades, sin límite simultáneo. Servicio, moneda ARS/USD, fecha estimada y responsable obligatorios. Importe opcional en Diagnóstico, obligatorio y positivo desde Propuesta, incluidas las etapas de cierre.
7. Pipeline: Diagnóstico → Propuesta → Negociación → Ganada / Perdida. Permitir saltos y retrocesos con las mismas validaciones. Ganar exige importe final y fecha real; primera ganada convierte automáticamente la empresa en cliente. Perder exige motivo de catálogo (presupuesto, prioridad, competencia, falta de encaje, sin respuesta, otro); «otro» exige explicación. Reabrir corresponde al responsable o Analía y registra quién, cuándo y etapa anterior.
8. Descartar exige motivo y ausencia de oportunidades abiertas. Reactivar vuelve a nuevo y deja rastro. Eliminar es archivar, nunca borrado físico.

## Matriz de permisos

| Acción                                       | Analía                                         | María Amelia / Ramiro                 |
| -------------------------------------------- | ---------------------------------------------- | ------------------------------------- |
| Ver datos e indicadores                      | Todo                                           | Todo                                  |
| Crear empresa                                | Sí, asigna responsable                         | Sí, a sí mismo                        |
| Editar empresa y contactos                   | Todo                                           | Empresa propia                        |
| Registrar actividad / tarea                  | Cualquier empresa                              | Cualquier empresa; responsable propio |
| Editar / completar actividad o tarea         | Todo                                           | Propia                                |
| Crear / editar / mover / reabrir oportunidad | Todo                                           | Propia; creación en empresa propia    |
| Reasignar, archivar y administrar servicios  | Sí, con confirmación para reasignar y archivar | No                                    |

Los permisos se validan también en las operaciones del modelo, no solo ocultando botones. No son una barrera de seguridad real en frontend.

## Vistas

- **Inicio:** tareas propias vencidas, de hoy y próximas; oportunidades propias activas; empresas activas sin tarea (incluye alertas de otros responsables claramente identificadas).
- **Empresas:** búsqueda por nombre, web y contacto; filtros por estado, responsable, origen y sector. Ficha con datos, contactos, oportunidades, tareas e historial unificado, descendente.
- **Pipeline:** Kanban con arrastrar y soltar; alternativa de menú usable con teclado y en móvil. Edición y cierre en un único diálogo.
- **Actividades:** agenda por responsable, tareas pendientes/completadas y registro de actividades realizadas.
- **Indicadores:** período seleccionable, actividades por usuario, oportunidades por etapa, conversión con numerador y denominador, vencidas por usuario, empresas sin próximo paso y valor por etapa separado en ARS/USD.
- **Importación:** CSV local con plantilla fija descargable, sin mapeo; vista previa, validación por fila, selección, duplicados y resumen. Contacto opcional (nombre, cargo, correo, LinkedIn). Responsable vacío = usuario importador. Empresas nuevas, tarea «Primer contacto» asignada al responsable; fecha común configurable, por defecto tres días hábiles.
- **Administración:** catálogo de servicios editable solo por Analía. Mantener referencias históricas al desactivar servicios.

## UX y accesibilidad

Español argentino con voseo. Navy #0F2A3F, burgundy #831843, naranja #FF5A36 y beige #F5F0E8. Nunito local. Naranja como acento o botón con texto navy; no texto naranja sobre beige. Objetivo WCAG 2.1 AA: contraste, foco visible, etiquetas, errores asociados, diálogo con foco contenido y retorno, navegación por teclado, alternativa a drag & drop, estados expresados en texto, responsive y respeto de movimiento reducido. Verificar con pruebas automáticas funcionales y revisión manual; no declarar certificación.

Acciones frecuentes: abrir formulario y guardar; ingresar campos no cuenta como clic. Mover a una etapa con drag & drop es un gesto; desde menú, elegir etapa y confirmar cuando se necesitan datos.

## Supuestos nuevos (decisiones explícitas del prototipo)

- **S01 · Fechas:** calendario de Argentina; tareas con fecha sin hora, vencidas si fecha < hoy. Tres días hábiles excluye sábado y domingo, sin feriados. Actividades e historial guardan instante ISO. Datos de demo relativos al día actual.
- **S02 · Pérdidas:** se interpreta literalmente «importe positivo desde Propuesta en adelante», por lo tanto también se exige al perder desde Diagnóstico. Se identifica como decisión a revisar en la siguiente etapa.
- **S03 · Alcance de propiedad:** usuarios no administradores crean oportunidades solo en empresas propias. Pueden colaborar en cualquier empresa mediante actividades y tareas propias. Solo Analía elige otro responsable.
- **S04 · Descartar:** cancela las tareas pendientes de la empresa con evento de auditoría; reactivar no las restablece, y la empresa aparece sin próximo paso. No se registran actividades nuevas en descartadas hasta reactivar.
- **S05 · Cliente:** conservar cliente al reabrir o perder otra oportunidad; no se deshace la relación comercial por un cambio del pipeline. No se puede degradar cliente mediante el formulario de calificación.
- **S06 · Archivo:** no archivar empresas con oportunidades abiertas; archivar empresa oculta sus contactos, actividades, tareas y oportunidades de las vistas operativas e indicadores, conservando registros en memoria. No se implementa papelera ni restauración en esta etapa. Archivar un contacto u oportunidad conserva sus referencias en el historial. Archivar una tarea la excluye de pendientes sin borrar su actividad previa; no se puede archivar la última tarea pendiente de una empresa activa: se debe agendar otra o descartar la empresa.
- **S07 · Duplicados:** normalizar protocolo, www, mayúsculas, puerto y ruta. Los dominios genéricos no disparan coincidencia. Comparación de nombre sin acentos, puntuación y sufijos societarios, con similitud de edición ≥ 0,85. Revisar contra registros existentes no archivados y filas previas válidas del mismo archivo. Advertencias en alta manual; exclusión inicial en importación, con inclusión explícita permitida. No fusionar automáticamente.
- **S08 · CSV:** UTF-8, coma o punto y coma, encabezados exactos, comillas escapadas, saltos de línea y BOM admitidos. Columnas: empresa, web, sector, origen, responsable, contacto_nombre, contacto_cargo, contacto_correo, contacto_linkedin. Máximo 1 MB / 500 filas. Un contacto parcial exige nombre. Correo y URL se validan. No se interpretan fórmulas ni se ejecuta contenido.
- **S09 · Indicadores:** período afecta actividades y cierres reales; distribución y valor del pipeline y tareas son una foto actual. Monedas no se suman entre sí. Importe sin estimar cuenta como oportunidad pero aporta cero al valor y se muestra como «Sin estimar».
- **S10 · Servicios:** desactivar, sin borrar referencias; no usar un servicio desactivado en nuevas calificaciones u oportunidades. Editar su nombre conserva el identificador.
- **S11 · Responsables y correcciones:** reasignar empresa transfiere propiedad de contactos, no de tareas u oportunidades existentes; estas se reasignan por separado con confirmación y auditoría. El autor o Analía puede corregir tipo y resultado de una actividad, dejando el texto anterior en el historial. Conserva autor, instante y próxima acción/fecha originales. Las tareas pendientes se pueden reprogramar por su responsable o Analía, con auditoría.
- **S12 · Demo:** sin almacenamiento local ni sesión persistida. Restablecer demo pide confirmación y vuelve a Analía. Catálogos de sectores y orígenes fijos; solo servicios administrables.
- **S13 · Primer contacto:** registrar la primera actividad en una empresa nueva cambia su estado a en contacto automáticamente y lo registra en el historial. La calificación directa sigue permitida sin registrar una actividad previa.
- **S14 · Importes:** edición con hasta dos decimales y representación numérica JavaScript en memoria; no es un sistema contable. La etapa siguiente usa NUMERIC en PostgreSQL.

## Entregables y aceptación

Documentos de requisitos, modelo, riesgos y arquitectura futura; README de ejecución y dependencias justificadas; 30 empresas de demo con contactos e historial variado; pruebas Playwright del flujo completo, ambos cierres, validaciones, permisos, importación y navegación móvil. Build TypeScript sin errores. Sin despliegue.

## Preguntas abiertas para la siguiente etapa

- ¿Pérdida temprana sin importe? Revisar S02 antes de migrar datos reales.
- Calendario de feriados, objetivos comerciales, duplicados con subdominios y dominios compartidos, retención/recuperación de archivos.
- Catálogo publicado de servicios, privacidad, autenticación, autorización de colaboradores y edición retrospectiva de actividades.
- Cupos y términos vigentes de proveedores, presupuesto, región de datos y política de respaldo.
