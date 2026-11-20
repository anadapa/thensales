# THEN SALES · Modelo de datos

Modelo previo a la implementación; versión 20/11/2026. Los objetos viven en memoria en una única fuente de estado React. Identificadores estables, fechas de calendario YYYY-MM-DD y timestamps ISO UTC. No hay llamadas de red ni base de datos en el prototipo.

## Entidades

| Entidad         | Campos principales y restricciones                                                                                                                                                                                                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Usuario         | id, nombre, rol: administradora / consultora / prospección. Tres usuarios fijos.                                                                                                                                                                                                                   |
| Servicio        | id, nombre único, activo. Desactivar preserva referencias.                                                                                                                                                                                                                                         |
| Empresa         | id, nombre, web, sector, origen, responsableId obligatorio, estado, necesidad, servicioInteresId opcional, decisorIdentificado, motivoDescarte, createdAt, archivedAt opcional. Prospecto es estado, no otra entidad.                                                                              |
| Contacto        | id, empresaId, nombre, cargo, correo, linkedin, archivedAt. Responsable derivado de empresa.                                                                                                                                                                                                       |
| Actividad       | id, empresaId, contactoId y oportunidadId opcionales, responsableId (autor), tipo, resultado, próximaAcciónOriginal, fechaOriginal, occurredAt, archivedAt. Se crea atómicamente junto con el seguimiento cuando la empresa está activa. Correcciones auditadas conservan el seguimiento original. |
| Tarea           | id, empresaId, contactoId y oportunidadId opcionales, responsableId, acción, fecha, estado pendiente / completada / cancelada, actividadOrigenId opcional, completedAt y archivedAt opcionales.                                                                                                    |
| Oportunidad     | id, empresaId, título, servicioId, importe nullable, moneda ARS / USD, fechaEstimada, etapa Diagnóstico / Propuesta / Negociación / Ganada / Perdida, responsableId, fechaCierre, motivoPerdida, notaPerdida, createdAt, archivedAt.                                                               |
| EventoHistorial | id, empresaId, actorId, timestamp, tipo, detalle, oportunidadId opcional. Inmutable; auditoría de altas, cambios, reasignación, archivo, estados y cierres.                                                                                                                                        |
| FilaImportación | Temporal: número, valores CSV, errores, posiblesDuplicados, seleccionada. No se conserva tras recargar.                                                                                                                                                                                            |

Actividades y eventos se combinan en una cronología por empresa, descendente. Registrar una actividad genera un solo elemento cronológico; sus metadatos y la tarea asociada se conservan por separado.

```mermaid
erDiagram
    USUARIO ||--o{ EMPRESA : responsable
    EMPRESA ||--o{ CONTACTO : tiene
    EMPRESA ||--o{ ACTIVIDAD : registra
    EMPRESA ||--o{ TAREA : agenda
    EMPRESA ||--o{ OPORTUNIDAD : genera
    EMPRESA ||--o{ EVENTO_HISTORIAL : audita
    USUARIO ||--o{ ACTIVIDAD : registra
    USUARIO ||--o{ TAREA : responsable
    USUARIO ||--o{ OPORTUNIDAD : responsable
    USUARIO ||--o{ EVENTO_HISTORIAL : actor
    SERVICIO ||--o{ EMPRESA : interes
    SERVICIO ||--o{ OPORTUNIDAD : ofrece
    CONTACTO o|--o{ ACTIVIDAD : participa
    CONTACTO o|--o{ TAREA : participa
    OPORTUNIDAD o|--o{ ACTIVIDAD : relacionada
    OPORTUNIDAD o|--o{ TAREA : relacionada
    ACTIVIDAD o|--o{ TAREA : origina
```

## Invariantes y transacciones de dominio

- Siempre comprobar permisos, existencia y baja lógica antes de modificar. Los hijos pertenecen a la empresa indicada, no se aceptan referencias cruzadas.
- Alta empresa: responsable existente; duplicados advertidos. Alta contacto: empresa editable, nombre y formatos válidos.
- Registro actividad: autor = sesión actual; empresa activa; resultado + próxima acción + fecha obligatorios. Insertar actividad y tarea en la misma operación.
- Completar tarea: responsable o administradora; tarea pendiente; registrar actividad y nueva tarea y completar anterior atómicamente. Descartar es una operación aparte que cancela seguimientos y exige ausencia de oportunidades abiertas.
- Calificación: contacto no archivado + necesidad + servicio activo; desde nuevo o en contacto sin paso intermedio obligatorio.
- Alta oportunidad: empresa calificada o cliente y editable; responsable actual salvo administradora; moneda válida, servicio activo y fecha estimada. Importe opcional solo en Diagnóstico.
- Movimiento: responsable o administradora; importe positivo fuera de Diagnóstico. Ganada: fecha real obligatoria y empresa pasa a cliente. Perdida: motivo válido, explicación si otro. Reabrir limpia cierre y motivo, registra etapa anterior y permite elegir una etapa abierta. Empresa cliente sigue cliente.
- Reasignación: solo administradora, confirmación UI y evento. Contactos heredan responsable; no cambiar automáticamente tareas ni oportunidades.
- Archivar: solo administradora y con confirmación. No eliminar físicamente. Empresa con oportunidades abiertas no se archiva. Las consultas excluyen datos archivados y datos de empresas archivadas.
- Importar: validar todas las filas seleccionadas antes de ejecutar; respetar asignación por rol y crear empresa + contacto opcional + tarea con fecha común + evento por empresa, sin importación parcial de una fila inválida.

## Decisiones para PostgreSQL posterior

Tablas normalizadas y claves foráneas; importes NUMERIC, fechas DATE, instantes TIMESTAMPTZ. Campos de baja lógica en tablas operativas. Índices por empresa, responsable, fecha de tarea y etapa; dominio normalizado indexado pero sin UNIQUE global hasta resolver excepciones de duplicados. Validaciones relacionales y transacciones en funciones SQL; RLS por usuario/rol. Historial de solo inserción por funciones autorizadas. El frontend no será la autoridad de permisos. Ver arquitectura-propuesta.md cuando se complete la propuesta.

Los supuestos S01–S14 de requisitos.md forman parte del modelo; no representan decisiones de infraestructura ya aprobadas.
