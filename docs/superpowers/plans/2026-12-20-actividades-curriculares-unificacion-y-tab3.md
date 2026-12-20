# Unificación ABM Actividades Curriculares, Ámbitos y Rediseño Pestaña 3 (CONEAU FT-004) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminar el modal legacy de "Nueva Actividad Curricular" en `/academica/planes` unificándolo con la ficha CONEAU de 3 pestañas de `/academica/actividades`, aclarar y enlazar directamente la gestión de Ámbitos de Práctica/Laboratorios, y rediseñar la Pestaña 3 ("Clasificación y carga horaria") en las 5 secciones exactas del documento CONEAU FT-004.

**Architecture:** Una única fuente de verdad para crear/editar Actividades Curriculares (`/academica/actividades`) a la que `/academica/planes` redirige pasando `planId` (alta pre-vinculada) o `actividadPlanId` (edición directa de la ficha de 3 pestañas). En `/academica/actividades`, la Pestaña 1 enlaza directo a `/admin/ambitos-practica` y la Pestaña 3 se reorganiza en 5 bloques numerados (3.1 a 3.5) que replican la estructura del documento sin códigos técnicos crudos ni columnas vacías.

**Tech Stack:** Angular 21 (standalone components, signals, `ActivatedRoute`, `Router`, native `<dialog>`), TypeScript strict (`ngc --noEmit`), Spring Boot 3 / Java 21 (sin cambios de esquema BD requeridos).

**Spec:** Diagnóstico verificado en vivo en las 3 pestañas abiertas del navegador (`/academica/planes` y `/academica/actividades`) y base de datos PostgreSQL (`ambito_practica`: 99 registros, `ambito_practica_actividad_maestra`: 0 vínculos, `espacio_fisico_actividad_curricular`: 0 vínculos) + estructura FT-004 solicitada por el usuario.

## Global Constraints

- Una sola ficha de alta/edición de Actividad Curricular en todo Gestión Académica: el diálogo CONEAU de 3 pestañas en `/academica/actividades`.
- No romper la visualización del listado de actividades curriculares ni el panel de cumplimiento del estándar dentro de `/academica/planes`.
- En la Pestaña 3 de `/academica/actividades`, estructurar las secciones exactamente como figuran en el documento:
  1. **Carga horaria de la actividad curricular — Clasificación (Anexo II)**
  2. **Carga horaria total**
  3. **Carga horaria destinada a las actividades de formación práctica (Anexo III)**
  4. **Ámbitos donde se desarrollan las actividades de formación práctica**
  5. **Carga horaria semanal** (total de la actividad curricular y, en particular, dedicada a formación práctica)
- Conservar la nota informativa de que los puntos 4 al 11 de la FT-004 se cargan en Convocatoria / Autoevaluación.
- La barra de 3 pestañas del diálogo modal debe ser completamente visible y clickeable sin cortarse horizontalmente en viewports de escritorio y medianos.

## Review Focus

1. **Query params en `/academica/actividades` al volver desde `/academica/planes`**: si llega `?planId=<uuid>&accion=nueva` antes de que `planesMaestros()` termine de cargar, el modal debe esperar a que estén cargados (o pre-vincular al resolver la suscripción) sin perder el vínculo inicial ni re-abrirse al cerrar el modal (limpiar query params con `replaceUrl: true`).
2. **Edición por `actividadPlanId` desde `/academica/planes`**: una asignatura creada anteriormente puede estar asociada a un `actividadCatalogoId`; al navegar con `?actividadPlanId=<uuid>` (o `?catalogoId=<uuid>`), debe abrir directamente esa ficha en la pestaña solicitada (`datos` o `cargaHoraria`) y preseleccionar el plan de origen.
3. **Columna `Ref. mín. carrera` en Pestaña 3**: ocultar la columna cuando ninguna fila de la tabla tenga `horasMinimasCarrera != null`, y mostrarla automáticamente cuando al menos una fila sí la tenga.
4. **Ámbitos en Pestaña 3 (Sección 3.4)**: cuando la actividad tenga ámbitos/laboratorios vinculados desde Institución (`laboratoriosQueUsa().length > 0`), mostrarlos como chips informativos con botón "Copiar al detalle" para no obligar a re-tipearlos; cuando esté vacío, mostrar aviso claro y enlace directo a `/admin/ambitos-practica`.
5. **Responsive de `.act-tablist`**: las 3 pestañas deben verse completas sin scroll horizontal oculto y seguir soportando navegación por teclado (`ArrowLeft`/`ArrowRight`/`Home`/`End`).

---

### Task 1: Unificar alta y edición de Actividades Curriculares desde `/academica/planes` hacia `/academica/actividades`

**Files:**
- Modify: `frontend/src/app/features/academica/academica-planes/academica-planes.component.ts`
- Modify: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.ts`
- Modify: `frontend/src/app/core/planes-estudio/plan-estudio.models.ts` (verificar si `ActividadCurricularPlan` ya expone `actividadCatalogoId?: string`)

**Interfaces:**
- Produces (query params consumidos por `AcademicaActividadesComponent`):
  - `/academica/actividades?accion=nueva&planId=<planId>` → abre modal de nueva actividad con ese plan pre-marcado en `draftVinculos()`.
  - `/academica/actividades?catalogoId=<catalogoId>&planId=<planId>&tab=<datos|programa22|cargaHoraria>` → abre la ficha existente en esa pestaña y con ese plan activo.
  - Fallback si una fila vieja no trae `actividadCatalogoId`: `/academica/actividades?planId=<planId>&q=<codigo_o_nombre>` para filtrar automáticamente la lista.

- [ ] **Step 1: Verificar/agregar `actividadCatalogoId?: string | null` en `ActividadCurricularPlan` y en `ActividadCurricularPlanDto` (si faltara)**

Revisar `frontend/src/app/core/planes-estudio/plan-estudio.models.ts` y `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/dto/ActividadCurricularPlanDto.java` para confirmar si ya se expone `actividadCatalogoId`. Si no, exponerlo como campo opcional (sin romper constructores existentes).

- [ ] **Step 2: Eliminar modal legacy `modalAsignatura` de `academica-planes.component.ts` y redirigir botones a `/academica/actividades`**

En `academica-planes.component.ts`:
- Reemplazar el clic de `+ Nueva Actividad Curricular` (`abrirModalAsignatura()`) por `irANuevaActividad(plan)` que navega con `Router.navigate(['/academica/actividades'], { queryParams: { accion: 'nueva', planId: plan.id } })`.
- Reemplazar el clic de `Editar` en cada fila por `irAEditarActividad(a, plan)` que navega a `/academica/actividades` con `catalogoId` (si existe) + `planId` + `tab: 'datos'`, o fallback `{ planId: plan.id, q: a.codigo || a.nombre }`.
- Reemplazar el clic de `Ficha Estándar` para abrir directamente `/academica/actividades` con `tab: 'cargaHoraria'` (o mantener coherencia con la ficha unificada).
- Eliminar `modalAsignatura`, `asigEditando`, `asigForm`, `abrirModalAsignatura`, `guardarAsignatura` y el bloque HTML del modal legacy de asignatura.

- [ ] **Step 3: Soportar apertura automática por query params en `academica-actividades.component.ts`**

En `AcademicaActividadesComponent`:
- Inyectar `ActivatedRoute` y `Router`.
- Al inicializar (y una vez cargados `planesMaestros()`), leer `accion`, `planId`, `catalogoId`, `tab`, `q`:
  - Si `accion === 'nueva'`: llamar a `abrirNueva()`, y si `planId` coincide con un plan maestro en `planesMaestros()`, invocar `togglePlanVinculo(plan, true)`.
  - Si `catalogoId`: llamar a `abrirDetalle(catalogoId, tabValido)` y seleccionar `planId` como plan activo.
  - Si solo viene `planId` / `q`: precargar `filtroPlanId` / `filtroBusqueda` y ejecutar `cargarActividades()`.
- Al cerrar el modal (`cerrarModal()`), limpiar query params transitorios (`accion`, `catalogoId`, `tab`) con `router.navigate([], { relativeTo: route, queryParams: { accion: null, catalogoId: null, tab: null }, queryParamsHandling: 'merge', replaceUrl: true })`.

- [ ] **Step 4: Verificar compilación Angular y comportamiento**

Run: `cd frontend && npx ngc -p tsconfig.app.json --noEmit`
Expected: EXIT 0, sin errores de tipos ni referencias huérfanas al modal legacy.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/features/academica/academica-planes/academica-planes.component.ts \
        frontend/src/app/features/academica/academica-actividades/academica-actividades.component.ts \
        frontend/src/app/core/planes-estudio/plan-estudio.models.ts
git commit -m "refactor(academica): unificar alta y edicion de actividades curriculares en ficha CONEAU de 3 pestanas"
```

---

### Task 2: Corregir enlaces y UX de Ámbitos de Práctica / Laboratorios (Pestaña 1 y conexión con `/admin/ambitos-practica`)

**Files:**
- Modify: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.html`
- Modify: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.ts`

**Interfaces:**
- Consumes: `laboratoriosQueUsa()` del detalle de `ActividadCurricularCatalogoDto` y la ruta existente `/admin/ambitos-practica`.

- [ ] **Step 1: Actualizar enlaces y copy en Pestaña 1 (`Laboratorios y ámbitos que usa`)**

En `academica-actividades.component.html` (sección `Laboratorios y ámbitos que usa`):
- Cambiar los `routerLink="/institucion"` a `routerLink="/admin/ambitos-practica"` con texto claro: `"Ir a Ámbitos de Práctica →"` / `"Vincular en Ámbitos de Práctica →"`.
- Mejorar el mensaje de estado vacío para explicar con precisión por qué aparece vacío: `"Ningún Ámbito de Práctica ni Laboratorio declaró todavía utilizar esta actividad curricular. Para que aparezcan aquí automáticamente, edite la ficha del Ámbito de Práctica o Espacio Físico y marque esta asignatura."`

- [ ] **Step 2: Verificar compilación**

Run: `cd frontend && npx ngc -p tsconfig.app.json --noEmit`
Expected: EXIT 0.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/features/academica/academica-actividades/academica-actividades.component.html
git commit -m "fix(academica): enlazar seccion de laboratorios directo a Ambitos de Practica y aclarar estado vacio"
```

---

### Task 3: Rediseñar la Pestaña 3 por secciones exactas del documento CONEAU FT-004 y corregir barra de pestañas

**Files:**
- Modify: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.html`
- Modify: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.ts`
- Modify: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.scss`

**Interfaces:**
- Consumes: `resumenCargaActivo()`, `draftFichaActivo()`, `laboratoriosQueUsa()`, `getGruposPractica24Activos(est)`.
- Produces: helpers en `AcademicaActividadesComponent`:
  - `tieneMinimos311(areas: AreaCargaHorariaEstandar[]): boolean`
  - `tieneMinimos312(areas: AreaCargaHorariaEstandar[]): boolean`
  - `insertarAmbitosVinculadosEnDescripcion(): void` (agrega las denominaciones de `laboratoriosQueUsa()` al textarea `ambitosFormacionPractica` sin duplicar).

- [ ] **Step 1: Reestructurar Pestaña 3 en las 5 secciones exactas del documento en `academica-actividades.component.html`**

Reemplazar el contenido interno del panel `#act-panel-cargaHoraria` (para el plan activo) en 5 bloques claramente diferenciados con encabezado numerado y subtítulo explicativo:
1. **3.1. Carga horaria de la actividad curricular — Clasificación (Anexo II)**
   - Mostrar el nombre legible del bloque/área (`area.nombre`), ocultando los chips de código interno técnico (`FORMACION_BASICA`, etc.) para mayor claridad visual.
   - Mostrar la columna `Ref. mín. carrera` solo si `tieneMinimos311(areas311)` es `true`.
   - Columnas: `Bloque / Área` · `Presencial (hs)` · `A distancia (hs)` · `Subtotal (hs)`.
2. **3.2. Carga horaria total**
   - Tarjeta resumen de 3 métricas: **Presencial** (`resumen.total311Pres hs`), **A distancia** (`resumen.total311Dist hs`), **Carga horaria total** (`resumen.total311 hs`), más badge de coincidencia/diferencia contra las `Hs. reloj del plan` (cuando estén declaradas).
3. **3.3. Carga horaria destinada a las actividades de formación práctica (Anexo III)**
   - Soporta tanto grupos (`practicaDistribuidaEnGrupos`) como lista plana (`areas312`), ocultando chips técnicos crudos y ocultando `Ref. mín. carrera` cuando no haya mínimos configurados.
   - Fila/barra de **Total formación práctica** (`resumen.total312Pres hs` presencial · `resumen.total312Dist hs` a distancia · `resumen.total312 hs` total) con aviso inline si excede el total de 3.1.
4. **3.4. Ámbitos donde se desarrollan las actividades de formación práctica**
   - Si `laboratoriosQueUsa().length > 0`, mostrar chips con los ámbitos/laboratorios vinculados desde Institución + botón discreto `"Usar en descripción"` que llama a `insertarAmbitosVinculadosEnDescripcion()`.
   - Si está vacío, mostrar nota breve con enlace a `/admin/ambitos-practica`.
   - Campo textarea `Especifique los ámbitos donde se desarrollan las actividades de formación práctica` (ej.: laboratorio-taller, aula informática, campo, etc.), marcado como obligatorio cuando `resumen.total312 > 0`.
5. **3.5. Carga horaria semanal**
   - Dos tarjetas claras lado a lado:
     - **Dedicada a la actividad curricular** (`Presencial`, `A distancia`, `Total semanal`).
     - **En particular, dedicada a las actividades de formación práctica** (`Presencial`, `A distancia`, `Total práctica semanal`).
- Mantener al pie la nota informativa de los puntos 4 a 11 de la FT-004 (Convocatoria / Autoevaluación).

- [ ] **Step 2: Agregar helpers en `academica-actividades.component.ts` y pulir estilos de `.act-tablist` y secciones 3.1–3.5 en `academica-actividades.component.scss`**

- Agregar `tieneMinimos311`, `tieneMinimos312` e `insertarAmbitosVinculadosEnDescripcion()` en `academica-actividades.component.ts`.
- En `academica-actividades.component.scss`:
  - Hacer que `.act-tablist` distribuya las 3 pestañas en grid de 3 columnas iguales (`grid-template-columns: repeat(3, minmax(0, 1fr))`) con etiquetas limpias para que las 3 pestañas se vean completas sin cortarse ni requerir scroll horizontal.
  - Estilizar las tarjetas de sección 3.1–3.5 y el bloque de KPIs de **3.2. Carga horaria total** con la paleta institucional sobria (burdeos `#6b4c5b`, dorado `#e5b115`, fondos neutros `#f8f7f8`, bordes `#e5e7eb`).

- [ ] **Step 3: Verificar compilación completa y build de producción Angular**

Run: `cd frontend && npx ngc -p tsconfig.app.json --noEmit && npm run build`
Expected: EXIT 0, sin errores ni warnings de template.

- [ ] **Step 4: Verificación en vivo en el navegador**

Comprobar en `http://localhost:4200`:
- En `/academica/planes`, `+ Nueva Actividad Curricular` y `Editar` abren `/academica/actividades` con la ficha CONEAU de 3 pestañas y el plan pre-vinculado.
- En `/academica/actividades`, las 3 pestañas son completamente visibles, Pestaña 1 enlaza a `/admin/ambitos-practica`, y Pestaña 3 muestra las 5 secciones (3.1 a 3.5) claras y legibles.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/features/academica/academica-actividades/
git commit -m "feat(academica): redisenar pestana 3 de actividades curriculares en secciones FT-004 y mejorar tablist"
```
