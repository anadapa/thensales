# THEN SALES · Arquitectura propuesta para la siguiente etapa

Documento de propuesta, consultado el **20/11/2026**. No se crearon servicios, cuentas, credenciales ni despliegues. Las siguientes decisiones requieren validación antes de implementar datos reales.

## Separación actual

`model.ts` define tipos y consultas; `domain.ts` ejecuta comandos atómicos sobre una copia del estado; `seed.ts` genera demo; `csv.ts` valida archivos; React presenta formularios y vistas. El selector de usuario y los permisos de memoria son exclusivamente una simulación. No hay almacenamiento web ni SDK de backend.

## Destino propuesto

Mantener la SPA React/Vite. Incorporar Supabase Auth por invitación para las tres usuarias/personas autorizadas, PostgreSQL como fuente de verdad, y un adaptador de repositorio que reemplace las operaciones en memoria por consultas y funciones RPC. Conservar las validaciones UX para respuesta rápida, replicando las invariantes en base de datos. Sin ORM ni servidor propio inicialmente: reconsiderar si aparecen integraciones, secretos o procesos prolongados.

```mermaid
flowchart LR
    U[Equipo comercial] --> SPA[React + Vite / HTTPS]
    SPA --> AUTH[Supabase Auth / invitaciones]
    SPA --> API[Data API + RPC / JWT de usuario]
    AUTH --> API
    API --> DB[(PostgreSQL + RLS)]
    DB --> AUD[Historial de solo inserción]
    DB --> BK[Respaldos y restauración verificada]
    CI[Repositorio + build y pruebas] --> CDN[Cloudflare Pages o Workers Static Assets]
    CDN --> SPA
```

## Autorización y consistencia

Propuesta propia basada en la [documentación oficial de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security): habilitar RLS en toda tabla expuesta y configurar también privilegios SQL. Usar `auth.uid()` como identidad; el rol vive en una tabla de perfiles protegida y no en metadatos editables por el usuario. No exponer claves de servicio al navegador.

| Tabla / operación    | Política propuesta                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lectura              | Usuarios autenticados del equipo; vistas operativas excluyen archivos. Revisión de archivados solo para administradora en una futura papelera.                                 |
| Empresas             | Insertar a nombre propio o administradora; actualizar propia o administradora, sin posibilidad de reasignar mediante UPDATE ordinario.                                         |
| Contactos            | Propiedad derivada de empresa, validada por FK y RLS.                                                                                                                          |
| Actividades / tareas | Cualquier miembro crea sobre empresa activa. Autor autenticado obligatorio; edición propia. Completar tarea mediante función atómica que crea actividad y próximo seguimiento. |
| Oportunidades        | Propia o administradora. Función de transición valida importe, moneda, servicio, fechas, pérdida, reapertura y promoción a cliente.                                            |
| Administración       | Servicios y reasignaciones solo por administradora; impedir autoascenso de rol.                                                                                                |
| Archivo / historial  | DELETE revocado. Archivo por función autorizada; historial solo inserción del servidor, sin UPDATE/DELETE del cliente.                                                         |

Implementar comprobaciones de rol tanto en `USING` como en `WITH CHECK` cuando corresponda. RLS por fila no alcanza para evitar cambiar columnas sensibles como propietario: restringir privilegios por columna y usar funciones controladas. Funciones `SECURITY INVOKER` por defecto; si es indispensable `SECURITY DEFINER`, fijar `search_path`, validar identidad explícitamente y restringir ejecución. No confiar en el actor enviado por frontend.

Las operaciones actividad + tarea, cierre + cliente + auditoría e importación deben ser transacciones. Bloqueo o versión de fila para impedir completar una tarea dos veces. Clave de idempotencia por importación, validación de todos los registros en servidor y reporte por fila. El prototipo no implementa concurrencia ni esta infraestructura.

## Esquema y rendimiento

Usar UUID para claves; NUMERIC para importes (evitar flotantes), DATE para vencimientos y TIMESTAMPTZ para eventos; CHECK para enums y montos. FK compuestas para garantizar que contacto y oportunidad asociados pertenecen a la empresa indicada. Catálogo de servicios con baja lógica.

Índices iniciales: tareas `(responsable_id, estado, fecha)` y `(empresa_id, estado)`; oportunidades `(empresa_id, etapa)` y `(responsable_id, etapa)`; actividades e historial `(empresa_id, occurred_at DESC)`; dominio normalizado y búsqueda de nombre normalizado. Evaluar `pg_trgm` con muestras anonimizadas; similitud es una señal para revisión, no una identidad. Paginación de tablas/historial antes de escalar; no traer toda la base al navegador.

## Hosting y cupos a verificar

Para la SPA propongo evaluar Cloudflare Pages y Workers Static Assets antes de elegir; ambos separan hosting estático de Supabase. No se necesita SSR en este CRM. Un dominio propio y su registro se presupuestan aparte.

| Servicio              | Referencia gratuita publicada al consultar                                                                                                                                              | Qué verificar antes de contratar                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Supabase Free         | 500 MB de base, 50.000 usuarios activos mensuales, 5 GB de egreso, 1 GB de archivos, 2 proyectos activos. Pausa tras una semana de inactividad. No incluye backups automáticos ni PITR. | Aplicación de cupos por organización/proyecto, reactivación, región, política de respaldo y requisitos operativos. |
| Cloudflare Pages Free | 500 builds/mes, un build simultáneo, 20.000 archivos por sitio y 25 MiB por archivo. Funciones consumen cuota de Workers.                                                               | Límites vigentes, integración con repositorio, reglas SPA, cabeceras, costos si se agregan funciones.              |
| Workers Static Assets | Solicitudes que sirven assets estáticos gratuitas e ilimitadas; ejecución del Worker tiene facturación separada.                                                                        | Cantidad/tamaño de archivos, cuota de requests y CPU de funciones si se usan, builds y uso de `run_worker_first`.  |

Las cifras anteriores provienen de [precios de Supabase](https://supabase.com/pricing), [límites de Pages](https://developers.cloudflare.com/pages/platform/limits/) y [facturación de Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). Deben reconfirmarse al comenzar la siguiente etapa; no constituyen garantía de costo ni disponibilidad. Para continuidad comercial, presupuestar un plan sin pausa y respaldos comprobados en lugar de asumir operación indefinida gratuita.

Alternativa: frontend estático en infraestructura ya contratada por Then, manteniendo Supabase. Evitar autohospedar PostgreSQL inicialmente salvo que haya capacidad operativa para actualizaciones, monitoreo y restauración; evaluar esa alternativa con presupuesto y requisitos concretos.

## Secuencia de evolución

1. Validar supuestos del prototipo y matriz de permisos con las tres personas. Resolver pérdida sin importe y política de archivos.
2. Migraciones versionadas del esquema y datos ficticios; entornos separados. Tests de RLS y privilegios para cada rol, incluido usuario no autenticado.
3. Implementar Auth real por invitación y adaptador de persistencia. Retirar selector de sesión simulado y reset de producción.
4. Implementar transacciones, auditoría, control de concurrencia, deduplicación e importación idempotente; E2E con sesiones reales aisladas.
5. Configurar HTTPS, políticas de cabeceras, secretos de CI, backups y ensayo de restauración. Definir responsables y objetivos de recuperación, región y tratamiento de datos personales.
6. Piloto con muestra pequeña validada; luego importar el resto con reporte y plan de reversión. Publicación y conexión de servicios quedan fuera del alcance autorizado actual.
