# THEN SALES · Riesgos y mitigaciones

Evaluación para el prototipo y su eventual evolución, 20/11/2026. No se habilita producción en esta etapa.

| Riesgo | Impacto | Mitigación implementada / propuesta |
| --- | --- | --- |
| Confundir la demo con un sistema persistente | Alto | Aviso visible, README, botón de reinicio confirmado; ningún almacenamiento local. No cargar datos reales. |
| Confundir permisos frontend con seguridad | Alto | Selector explícito de sesión; operaciones de dominio validan roles además de la interfaz. En producción, Auth + RLS + funciones transaccionales y pruebas con usuarios distintos. |
| Actividad sin continuidad | Alto | Actividad y nueva tarea en una operación atómica; completar exige resultado y siguiente paso. Alertas de empresas activas sin tarea. Descartar cancela pendientes y queda auditado. |
| Cambio de responsable ambiguo | Medio | Solo administradora; confirmación y evento. Contactos heredan empresa. Oportunidades y tareas mantienen responsable hasta reasignación explícita. |
| Duplicados falsos o no detectados | Medio | Dominio normalizado, exclusión de proveedores genéricos y nombre similar. Vista previa, exclusión inicial y selección individual. No fusionar ni imponer unicidad global sin revisión. En backend agregar índices y revisión con datos reales. |
| CSV malformado / consumo de recursos | Medio | Límite 1 MB y 500 filas, encabezados fijos, parser de comillas/multilínea, validación por fila, sin interpretación de fórmulas. Texto renderizado por React; no HTML inyectado. Revalidar en servidor en producción. |
| Mezclar monedas o presentar porcentajes engañosos | Alto | Totales ARS/USD separados. Conversión siempre junto a ganadas/cerradas; sin cierres se muestra «—». Período separado de foto actual. |
| Pérdida temprana sin presupuesto conocido | Medio | Supuesto S02 visible: se exige importe positivo también al perder. Revisar antes de etapa siguiente; podría bloquear un cierre legítimo. |
| Fechas desplazadas / feriados | Medio | Fechas puras para tareas; zona Argentina explícita en eventos. Tres días hábiles sin fines de semana; los feriados siguen fuera del alcance y se documentan. |
| Datos de demo incoherentes | Medio | 30 empresas con estados, contactos, cierres, historia y tareas relativos a hoy. Dominios `.example`, contactos inventados; los tres usuarios reales autorizados son la excepción. |
| Importe monetario con precisión binaria JS | Medio | UI con dos decimales; no usar el prototipo para contabilidad. Migrar a NUMERIC y transportar decimales como texto en producción. |
| Archivo rompe referencias | Alto | Baja lógica; registros e historial conservados. Empresa con oportunidades abiertas no se archiva. Hijos de archivadas quedan fuera de las consultas operativas. Falta papelera: prevista para evolución. |
| Arrastre inaccesible / difícil en celular | Alto | Selector por tarjeta con mismas validaciones, etiquetas, formularios nativos y foco visible. Kanban con desplazamiento horizontal contenido. Probar también con teclado y lector de pantalla. |
| Afirmar accesibilidad sin auditoría | Alto | Objetivo WCAG 2.1 AA, contraste de paleta, foco contenido/retornado en diálogo, etiquetas y errores anunciados. Playwright verifica comportamiento; queda revisión con lector de pantalla y auditoría completa para etapa siguiente. |
| Concurrencia y conflictos | Alto en producción | En memoria una sola sesión por pestaña, sin colaboración entre ventanas. Proponer transacciones, versionado optimista e idempotencia de importaciones; probar cierres y tareas concurrentes en PostgreSQL. |
| Proveedor gratuito cambia límites o pausa servicio | Alto en producción | Fuentes oficiales y fecha de consulta en arquitectura-propuesta.md. Revalidar al contratar; presupuesto y respaldo restaurable antes de operar con datos reales. |
| Dependencias / entorno local | Medio | Pocas dependencias, lockfile, TypeScript estricto, build y E2E. Fuentes locales. Navegador de Playwright instalado solo para desarrollo; no se distribuye como dependencia de runtime. |
| Historial incompleto ante edición directa de base | Alto en producción | En el prototipo todas las operaciones pasan por el dominio. En producción, negar escritura directa al historial y concentrar cambios relevantes en funciones y triggers auditados. |

## Validación de producto pendiente

Sesión guiada con los tres roles: completar una prospección entrante, perder una oportunidad temprana, colaborar sobre empresa ajena, importar una planilla real previamente anonimizada y usar el pipeline desde un celular. Revisar los supuestos S01–S14 de requisitos antes de construir la etapa persistente. Ninguna de estas tareas requiere una cuenta externa para usar la demo.
