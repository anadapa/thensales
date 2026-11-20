# THEN SALES · Verificación de la entrega

Fecha: 20/11/2026. Entorno: Windows, Node 26.13.0, Vite 7.3.8, Playwright 1.65.1 y Chromium 159.0.8154.6. Versiones resueltas en package-lock.json.

## Comprobaciones

| Comprobación            | Resultado                                                                                                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`         | TypeScript estricto y build estático completados.                                                                                                                                       |
| `npm run test:e2e`      | 27 pruebas pasadas: 6 de dominio, 11 de escritorio y 10 de móvil. Una omitida deliberadamente: arrastre físico en móvil, cubierto por el selector de etapas en el flujo completo.       |
| Flujo comercial         | Alta de empresa y contacto → actividad y próximo seguimiento → completar tarea → calificación → oportunidad → Propuesta → Negociación → Ganada → cliente.                               |
| Cierre perdido          | Motivo obligatorio; «otro» exige explicación. Reapertura con etapa anterior y conservación de cliente.                                                                                  |
| Autorización            | Tres roles simulados, colaboración en empresa ajena, edición propia, reasignación confirmada, archivo restringido y protección del dominio frente a comandos no autorizados.            |
| Consistencia            | Actividad/tarea atómicas, no completar dos veces, no asociaciones entre empresas distintas, importación inválida sin cambios parciales, archivo sin pérdida física.                     |
| CSV                     | Duplicados existentes y dentro del archivo, dominio normalizado, nombre similar, dominios genéricos, errores, responsable por rol, BOM, punto y coma, comillas escapadas y multilínea.  |
| Navegación y responsive | Menú móvil, filtros, pestañas por teclado, foco contenido y retorno de diálogo, ausencia de desborde de página en las siete vistas y ficha. Kanban/tablas tienen desplazamiento propio. |
| Red                     | Una prueba registra las peticiones de la demo tras recargar y navegar todas las vistas: sin peticiones externas. Fuentes locales; sin SDK de servicios.                                 |
| Presentación            | Capturas de inicio en escritorio y móvil y de pipeline. Revisión visual local.                                                                                                          |

Las pruebas de navegador fijan el reloj al 20/11/2026 para que la conversión y los vencimientos sean reproducibles. La demo normal usa el día actual de Argentina.

## Accesibilidad y alcance de la evidencia

Revisión de contraste de texto renderizado sobre fondos calculados en las siete vistas y ficha; corrección de colores de avatares, separador de cabecera y pasos de importación. Los campos tienen límites visibles con contraste y foco explícito. También se revisó el viewport móvil con formularios abiertos: las etiquetas ocultas están contenidas dentro de sus regiones desplazables.

Las pruebas automáticas y esta revisión no reemplazan una auditoría WCAG 2.1 AA. Queda evaluación con lector de pantalla, zoom de navegador y dispositivos reales antes de una versión productiva. La emulación móvil usa Chromium y no acredita compatibilidad de Safari/iOS.

## Revisión de supuestos

Los supuestos nuevos S01–S14 están en requisitos.md. En particular: pérdida temprana con importe, feriados excluidos del cálculo de días hábiles, cancelación de tareas al descartar, propiedad para generar oportunidades y permanencia de cliente tras reapertura. La propuesta de backend y los límites gratuitos están documentados; no se conectó ni desplegó ningún servicio.
