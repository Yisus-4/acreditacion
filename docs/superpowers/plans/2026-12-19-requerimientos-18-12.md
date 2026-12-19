# Requerimientos 18/12 (Propuesta A + A3 PRG-002 + Circuito Gestión Académica CONEAU) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` + `superpowers:dispatching-parallel-agents` (for independent parallel waves) or `superpowers:executing-plans` to implement this plan task-by-task inside an isolated worktree created with `superpowers:using-git-worktrees`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar integralmente los **Requerimientos 18/12** del equipo evaluador UNdeC: nuevo título oficial, rediseño visual aprobado (**Propuesta A: A1–A4** con textos ajustados en Figma), subdivisión de **A3** con nuevos módulos **GT-009** y **GT-002** y vistas diferenciadas de **FT-008/FT-010/FT-011**, y la adecuación completa del circuito funcional de **Gestión Académica** a la tipificación **CONEAU Global** (Carreras, Estándares 4 Anexos, Planes de Estudio FT-001 y Actividades Curriculares multi-plan).

**Architecture:** Evolución aditiva y retrocompatible sobre el monolito hexagonal Spring Boot 3 / PostgreSQL (Flyway) y Angular 19 standalone (signals). En Estándares, las nuevas estructuras `2.1 CCB` y `2.4 Grupos de Práctica` se enlazan con las tablas existentes de carga horaria (`estandar_area_carga_horaria`) para preservar reportes y cumplimiento vigentes; en Actividades Curriculares, se introduce un catálogo maestro (`actividad_curricular_catalogo`) que agrupa las asignaturas multi-plan manteniendo `actividad_curricular_plan` como tabla de relación por plan para no romper Autoevaluación ni las 596 pruebas existentes.

**Tech Stack:** Java 21, Spring Boot 3, Spring Data JPA, Spring Security, PostgreSQL + Flyway (`V54`–`V58`), JUnit 5 + Mockito, Angular 19 (Signals, Standalone Components, CSS moderno con Container Queries y `<dialog>`), Figma (`RZKFxBkIOKJMHzeZcQIZxI`, Propuesta A).

**Spec:**
- PDF adjunto por el usuario: `Requerimientos 18/12` (`Obervaciones-Correciones.pdf`, 5 páginas)
- Diseño aprobado con ediciones textuales del equipo evaluador en Figma: archivo `RZKFxBkIOKJMHzeZcQIZxI`, página `Propuesta Dashboard — UNdeC`, frames `A1` (`26:58`), `A2` (`29:48`), `A3` (`29:175`) y `A4` (`29:302`).

---

## Global Constraints

- **Título oficial exacto del sistema:** `Sistema de Gestión para Evaluaciones de Grado` (reemplaza *"de"* por *"para"* en `index.html`, `app.html`, `app.routes.ts`, `login` y `dashboard`).
- **Propuesta visual Aprobada (Propuesta A — Figma):**
  - Paleta de dominios: Institucional Borgoña (`#4E3441` → `#745363`, acento oro `#E5B115`), Administración/Estructura Pizarra (`#1E293B` → `#334155`), Institución Ciruela (`#5C2D41` → `#7C3F58`), Académica Verde Esmeralda (`#144B3F` → `#1F6E5C`).
  - **Sin tags de submódulos dentro de las cards** de A1, A2 y A4 (eliminados explícitamente por evaluadores en Figma); botones sólidos en mayúsculas por dominio.
  - Textos editados en Figma en A1: sin línea `Res. CONEAU ...` en tarjetas de convocatorias activas; eyebrow `INSTITUCIÓN` (sin `· REF. CONEAU GLOBAL`); en tarjeta Académica decir `estándares` (sin `CONEAU`); subtítulo de Evaluación de Grado exacto: `Procesos de certificación/acreditación, convocatorias internas/CONEAU y autoevaluación de carreras`.
- **Referencias temporales del PRG-002 en A3:** Todos los códigos `(GT-002)`, `(GT-003)`, `(GT-008)`, `(GT-009)`, `(RG-005)`, `(RG-006 y FT-008)`, `(RG-010)`, `(FT-010)` y `(FT-011)` deben mostrarse mediante una única constante/helper frontend (`MOSTRAR_REFERENCIAS_PRG002 = true`) para poder ocultarlos en un solo punto cuando la universidad lo indique.
- **Compatibilidad y seguridad:** No romper ninguno de los 596 tests backend existentes ni los flujos de Autoevaluación/Convocatorias. Respetar jerarquía `ROLE_ADMIN_SISTEMA > ROLE_AEA` y permisos por rol existentes.
- **Alcance de formularios maestros vs. convocatoria:** En Gestión Académica solo se editan los datos maestros de **FT-001** (Planes) y **Ficha de Actividad Curricular** (Puntos 1–3); los puntos 2–3 de FT-001 (fundamentación de modificaciones y estructura) y puntos 4–11 de FT-004 permanecen en el ámbito de Convocatoria/Autoevaluación.
- **Control de versiones:** Commits locales por tarea; **NO ejecutar `git push`** sin confirmación explícita del usuario.

---

## Review Focus

1. **Sede ajena a la Unidad Académica en ABM Carreras:** si se intenta registrar/actualizar una carrera con una `sedeId` cuya `unidadAcademicaConeau` difiere de la `unidadAcademicaConeauId` seleccionada para la carrera, el backend debe rechazar con `DomainValidationException` (400/422), no guardar inconsistencias. *(Fijado en Task 5, Step 1).*
2. **Cambio de estándar a `VIGENTE` y desactivación de agrupamiento 2.1/2.4:** al marcar un nuevo estándar como `VIGENTE`, el anterior `VIGENTE` de esa misma carrera debe pasar automáticamente a `NO_VIGENTE`; y si `ccbOrganizadosPorGrupos = false` o `practicaDistribuidaEnGrupos = false`, el servicio debe persistir carga mínima total sin exigir grupos ni fallar por `NullPointerException`. *(Fijado en Task 7, Step 1).*
3. **Escala de evaluación por ítem en 2.2 al guardar Ficha de Actividad Curricular:** si un ítem de 2.2 tiene asignada la Forma A (*Ninguno/Bajo/Medio/Alto*) y un cliente intenta responderlo con una opción de la Forma B (*Observa/Aprende/Resuelve/Ejecuta*), el servicio debe rechazarlo con `DomainValidationException`. *(Fijado en Task 10, Step 1).*
4. **Edición de actividad curricular compartida entre N planes:** modificar código, denominación o programa analítico en el catálogo maestro debe reflejarse en todos los planes asociados, mientras que editar la carga horaria 2.3/2.4 o situación curricular de un plan NO debe sobrescribir la carga horaria de los demás planes donde participa la misma asignatura. *(Fijado en Task 10, Step 1).*
5. **Baja o desvinculación de un Ámbito de Práctica en uso:** al desvincular una asignatura desde la ficha del ámbito de práctica (o desactivar el ámbito), la lista derivada `"Laboratorios que usa"` en la Ficha de Actividad Curricular debe reflejarlo inmediatamente sin lanzar 500 ni dejar referencias huérfanas. *(Fijado en Task 3 y Task 10, Step 1).*

---

## Matriz de Brechas (Requerimientos 18/12 + Figma vs. Estado Actual)

| Área | Requerimiento 18/12 / Figma | Estado Actual en Código | Brecha a Resolver | Tarea |
| :--- | :--- | :--- | :--- | :--- |
| Identidad | Título `Sistema de Gestión para Evaluaciones de Grado` | Dice *"de Evaluaciones"* | Actualizar copy en 5 archivos | Task 1 |
| Visual A1–A4 | Propuesta A con ediciones de texto en Figma (sin tags en cards, sub-heroes por dominio) | Diseño sobrio actual | Aplicar tokens, sub-heroes y copy exacto de A1–A4 | Task 1 |
| A3 · Sec. 2 | Menú `Actualización y perfeccionamiento docente (GT-009)` + refs PRG-002 | No existe entidad ni UI GT-009 | Crear tabla `V54`, API CRUD `/api/institucion/actualizacion-docente` y vista embebida en A3 | Task 2 |
| A3 · Sec. 3 | Subdividir en `GT-002` (Equipamiento/Docs), `GT-003` (Higiene) y `RG-005` (Inmuebles) | `RG-005` y `GT-003` existen; `GT-002` es placeholder oculto en modo maestro | Crear tabla/API maestro `GT-002` + soporte `forcedActividad` en `InfraestructuraComponent` + 3 ítems en sidebar A3 | Task 3 |
| A3 · Sec. 4 | Subdividir en `RG-006/FT-008`, `FT-010` (Unidades Demostrativas) y `FT-011` (CAM) + vínculo con asignaturas | Entidad `AmbitoPracticaJpaEntity` ya tiene las 4 categorías y campos FT-010/FT-011, pero UI mezcla todo y no vincula asignaturas maestras | Tabla vínculo maestro `ambito_practica_actividad_maestra`, `forcedSeccion` y formularios específicos FT-008/FT-010/FT-011 en `AdminAmbitosPracticaComponent` | Task 4 |
| ABM Carreras | Tipificación CONEAU (UA + Escuela, sedes filtradas por UA, años+meses, 6 tipos carrera, título troncal tipificado, título intermedio, Res. Min., año creación/inicio, activa) | `Carrera` fuerza `nivel = GRADO`; solo tiene `unidadAcademicaId` (Escuela) y le faltan 7 campos | Migración `V55`, enum `TipoCarrera`, catálogo `catalogo_titulo_troncal`, actualización dominio/API y formulario `CarrerasComponent` | Tasks 5–6 |
| ABM Estándares | 1. Datos grales; 2.1 CCB (checkbox + grupos + ítems); 2.2 Competencias (checkbox + grupos/grupo único + formas de evaluación + selección por ítem); 2.3 Carga mínima (`duracionMinimaAnios`, total y por grupos de 2.1); 2.4 Práctica (checkbox + grupos + ítems + hs/ítem) | Tiene `2.2` con escala global única, `3.1.1` y `3.1.2` planos sin 2.1 CCB ni jerarquía 2.4 ni `duracionMinimaAnios` | Migración `V56`, entidades `2.1 CCB`, `forma_evaluacion_22` por ítem, `2.4 grupos`, enlace 2.1→2.3, servicio y UI 5 pasos en `AcademicaEstandaresComponent` | Tasks 7–8 |
| ABM Planes | Carrera, Estándar vigente (auto-preseleccionado), año aprob./inicio, años+meses, hs totales, tabla estructurada de Orientaciones FT-001 | Existe `PlanEstudioFt001JpaEntity` pero falta `duracionMeses`, preselección explícita de estándar vigente y editor tabular de orientaciones | Migración `V57` (`duracion_meses`), ajuste `DatosCentralesService` y editor FT-001 en `AcademicaPlanesComponent` | Task 9 |
| ABM Actividades | Catálogo multi-plan (Código, Denominación, N planes, Situación Curricular, Laboratorios heredados de Ámbitos); Prog. analítico + 2.2; Carga 2.3 y 2.4 por cada plan (presencial/distancia), ámbitos práctica, carga semanal total y práctica | `ActividadCurricularPlan` es 1:N a un solo plan; ya tiene ficha 2.2 y cargas pres./dist., pero no soporta multi-plan ni laboratorios derivados desde Ámbitos ni vista dedicada `/academica/actividades` | Migración `V58` (`actividad_curricular_catalogo` + `situacion_curricular`), API `/api/academica/actividades-curriculares`, actualización `ActividadEstandarFichaService` y nueva vista `/academica/actividades` | Tasks 10–11 |

---

## Estrategia de Desarrollo Multi-Agente (Catálogo Superpowers)

Este requerimiento abarca **4 subsistemas con fronteras claras** (Visual Propuesta A, Institución A3 PRG-002, Carreras CONEAU y Núcleo Curricular Estándares → Planes → Actividades). La estrategia combina **5 skills oficiales de Superpowers** más **`modern-web-guidance`** para maximizar velocidad sin conflictos de código ni deuda de calidad:

| Herramienta / Skill | Cuándo se invoca | Rol exacto en esta ejecución |
| :--- | :--- | :--- |
| **`superpowers:using-git-worktrees`** | Antes de Ola 1 | Crea un worktree aislado (`feature/requerimientos-18-12`) dejando `main` limpio y compilando en todo momento. |
| **`superpowers:subagent-driven-development`** | En cada tarea (Tasks 1–12) | Despacha un subagente implementador fresco por tarea + un subagente revisor independiente (cumplimiento de spec + calidad) y mantiene un ledger en `docs/superpowers/plans/2026-12-19-requerimientos-18-12-progress.md` para tolerar compactaciones. |
| **`superpowers:dispatching-parallel-agents`** | En Olas 1 y 2 | Ejecuta en paralelo subagentes cuyos archivos destino son **estrictamente disjuntos** (ver mapa abajo), reduciendo ~45% el tiempo total. |
| **`superpowers:test-driven-development`** | Dentro de Tasks 2–11 | Garantiza ciclo Red → Green → Refactor en cada servicio/entidad nueva antes de marcar la tarea terminada. |
| **`modern-web-guidance`** | Dentro de Tasks 1, 4, 6, 8, 9, 11 | Guía los componentes Angular nuevos/rediseñados (Container Queries, `<dialog>` nativo en modales nuevos, `:user-invalid`, accesibilidad WCAG AA). |
| **`superpowers:verification-before-completion`** + **`superpowers:finishing-a-development-branch`** | Ola 5 (cierre) | Ejecuta verificación real (`mvn test`, `npm run build`, checklist contra PDF/Figma) antes de declarar cierre y prepara integración local. |

### Mapa de Olas y Regla Anti-Colisión

```text
Preparación (Secuencial):
  └─ Worktree aislado `feature/requerimientos-18-12` (superpowers:using-git-worktrees)

Ola 1 (Paralelo — 3 agentes en dominios 100% disjuntos, Flyway pre-asignado):
  ├─ Agente A → Task 1: Título oficial + Rediseño Visual Propuesta A (A1, A2, A3 shell, A4) + helper PRG-002
  ├─ Agente B → Task 2 (V54: GT-009) + Task 3 (V55: GT-002 + Infraestructura 3 subsecciones) + Task 4 (Ámbitos FT-008/FT-010/FT-011 + vínculo asignaturas)
  └─ Agente C → Task 5 (V56: Backend Carreras CONEAU + catálogo Títulos Troncales) + Task 6 (Frontend CarrerasComponent)
  [Gate de integración Ola 1: conectar slots GT-009 / GT-002..RG-005 / FT-008..FT-011 en `PanelInstitucionComponent` + revisión + `mvn test` + `ng build`]

Ola 2 (Secuencial — Núcleo de Estándares CONEAU, prerequisito de Planes y Actividades):
  └─ Task 7 (V57: Backend Estándares 2.1 CCB + 2.2 Formas/Ítem + 2.3 ligado a 2.1 + 2.4 jerárquico)
  └─ Task 8 (Frontend AcademicaEstandaresComponent en 5 secciones)
  [Gate de integración Ola 2: revisión + `mvn test` + `ng build`]

Ola 3 (Paralelo — 2 agentes tras Ola 2):
  ├─ Agente D → Task 9 (V58: Backend + Frontend ABM Planes de Estudio FT-001 + Orientaciones + Estándar vigente auto-seleccionado)
  └─ Agente E → Task 10 (V59: Backend Catálogo Actividades Curriculares Multi-Plan + Ficha 2.2/2.3/2.4 + Laboratorios desde Ámbitos)
  [Gate de integración Ola 3: revisión + `mvn test`]

Ola 4 (Secuencial — Frontend Actividades Curriculares que consume Task 9 y Task 10):
  └─ Task 11 (Frontend nueva pantalla `/academica/actividades` en 3 pestañas CONEAU)

Ola 5 (Secuencial — Verificación integral y cierre):
  └─ Task 12 (`mvn test` completo, `npm run build`, verificación visual/funcional contra PDF 18/12 y Figma A1–A4, revisión whole-branch)
```

> **Regla anti-colisión de archivos en Ola 1:**
> - **Agente A** toca SOLO: `index.html`, `app.html`, `app.scss`, `app.routes.ts` (título), `login.*`, `dashboard.*`, `panel-administracion.*`, `panel-academica.*`, `panel-institucion.component.ts` (shell visual y slots), y el nuevo `prg002-referencias.ts`.
> - **Agente B** crea módulos nuevos autocontenidos (`gt009`, `gt002`) y agrega `@Input() forcedActividad` / `@Input() forcedSeccion` a `InfraestructuraComponent` y `AdminAmbitosPracticaComponent`; la conexión final del sidebar de `PanelInstitucionComponent` hacia esas subsecciones se hace en un paso limpio tras integrar Agente A y Agente B.
> - **Agente C** toca SOLO `Carrera*`, `CatalogoTituloTroncal*`, migración `V56` y `CarrerasComponent`.
> - **Numeración Flyway pre-asignada (sin colisiones):** `V54` (GT-009), `V55` (GT-002 + vínculo maestro Ámbito↔Actividad), `V56` (Carreras CONEAU + Títulos Troncales), `V57` (Estándares 4 Anexos), `V58` (Planes `duracion_meses`), `V59` (Actividades Curriculares multi-plan). *(Nota: si el usuario decide ejecutar antes el plan `2026-12-10-permisos-dinamicos-actividades.md` que usa `V54`, toda esta serie se desplaza +1 a `V55`–`V60` antes de empezar Ola 1).*

---

## File Structure

### Backend (`backend/src/main/java/com/undec/acreditacion/` + `resources/db/migration/`)
- **Migraciones Flyway:**
  - Create: `V54__actualizacion_perfeccionamiento_docente_gt009.sql`
  - Create: `V55__equipamiento_biblioteca_gt002_y_ambito_actividad_maestra.sql`
  - Create: `V56__carreras_tipificacion_coneau_y_titulos_troncales.sql`
  - Create: `V57__estandares_anexos_ccb_formas_evaluacion_y_grupos_practica.sql`
  - Create: `V58__planes_estudio_duracion_meses.sql`
  - Create: `V59__actividades_curriculares_catalogo_multiplan.sql`
- **Institución A3 (GT-009, GT-002, Ámbitos↔Actividades):**
  - Create: `infrastructure/institucion/persistence/ActualizacionDocenteGt009JpaEntity.java` + Repository + Controller (`/api/institucion/actualizacion-docente`) + DTOs
  - Create: `infrastructure/autoevaluacion/persistence/EquipamientoBibliotecaGt002JpaEntity.java` + Repository + Controller (`/api/autoevaluacion/equipamiento-biblioteca`) + DTOs
  - Create: `infrastructure/autoevaluacion/persistence/AmbitoPracticaActividadMaestraJpaEntity.java` + Repository + endpoints en `AmbitoPracticaController.java`
- **ABM Carreras CONEAU:**
  - Create: `domain/entities/TipoCarrera.java`
  - Create: `infrastructure/persistence/postgres/CatalogoTituloTroncalJpaEntity.java` + Repository + Controller (`/api/catalogos/titulos-troncales`)
  - Modify: `domain/entities/Carrera.java`, `application/input/RegistrarCarreraCommand.java`, `application/input/ActualizarCarreraCommand.java`, `application/usecase/RegistrarCarreraService.java`, `application/usecase/ActualizarCarreraService.java`, `infrastructure/persistence/postgres/CarreraJpaEntity.java`, `infrastructure/persistence/postgres/JpaCarreraRepositoryAdapter.java`, `infrastructure/estructura/CarreraController.java` y DTOs
- **ABM Estándares 4 Anexos:**
  - Create: `infrastructure/estandares/persistence/EstandarCcbGrupoJpaEntity.java` + `EstandarCcbItemJpaEntity.java` + `EstandarFormaEvaluacion22JpaEntity.java` + `EstandarPracticaGrupo24JpaEntity.java` + Repositories
  - Modify: `EstandarJpaEntity.java`, `EstandarEscalaEvaluacionJpaEntity.java`, `EstandarItem22JpaEntity.java`, `EstandarAreaCargaHorariaJpaEntity.java`, `GuardarEstandarRequest.java`, `EstandarDetalleDto.java`, `EstandarService.java`
- **ABM Planes FT-001 y Actividades Curriculares Multi-Plan:**
  - Modify: `PlanEstudioFt001JpaEntity.java`, `PlanEstudioMaestroDto.java`, `CrearPlanEstudioMaestroRequest.java`, `DatosCentralesService.java`, `PlanEstudioController.java`
  - Create: `infrastructure/autoevaluacion/persistence/ActividadCurricularCatalogoJpaEntity.java` + Repository
  - Create: `infrastructure/academica/ActividadCurricularCatalogoController.java` (`/api/academica/actividades-curriculares`) + `ActividadCurricularCatalogoService.java` + DTOs
  - Modify: `ActividadCurricularPlanJpaEntity.java`, `ActividadEstandarFichaService.java`, `FichaEstandarActividadDto.java`

### Frontend (`frontend/src/`)
- **Identidad y Propuesta Visual A (A1–A4):**
  - Create: `app/core/config/prg002-referencias.ts`
  - Modify: `index.html`, `app/app.html`, `app/app.scss`, `app/app.routes.ts`, `app/features/auth/login/login.html`, `app/features/dashboard/dashboard.{ts,html,scss}`, `app/features/estructura/panel-administracion/panel-administracion.component.{html,scss}`, `app/features/academica/panel-academica/panel-academica.component.{ts,html}`, `app/features/institucion/panel-institucion/panel-institucion.component.ts`
- **Institución A3 Subdividida:**
  - Create: `app/core/institucion/actualizacion-docente.service.ts` + `app/features/institucion/actualizacion-docente/actualizacion-docente.component.ts`
  - Create: `app/core/autoevaluacion/equipamiento-biblioteca.service.ts`
  - Modify: `app/features/autoevaluacion/infraestructura/infraestructura.component.{ts,html}` (habilitar GT-002 maestro + `forcedActividad`), `app/features/estructura/admin-ambitos-practica/admin-ambitos-practica.component.ts` (`forcedSeccion`, campos FT-008/FT-010/FT-011 y selector de asignaturas que usan el ámbito)
- **Gestión Académica (4 ABMs):**
  - Modify: `app/core/estructura/estructura.types.ts`, `app/core/estructura/estructura.service.ts`, `app/features/estructura/carreras/carreras.component.{ts,html,scss}`
  - Modify: `app/core/estandares/estandar.models.ts`, `app/features/academica/academica-estandares/academica-estandares.component.ts`
  - Modify: `app/core/services/datos-centrales.service.ts`, `app/features/academica/academica-planes/academica-planes.component.ts`
  - Create: `app/core/academica/actividad-curricular-catalogo.models.ts`, `app/core/academica/actividad-curricular-catalogo.service.ts`, `app/features/academica/academica-actividades/academica-actividades.component.{ts,html,scss}`

---

## Tasks

### Task 1: Título oficial, helper PRG-002 y Rediseño Visual Propuesta A (A1, A2, A3 shell, A4)

**Files:**
- Create: `frontend/src/app/core/config/prg002-referencias.ts`
- Modify: `frontend/src/index.html`
- Modify: `frontend/src/app/app.html`
- Modify: `frontend/src/app/app.scss`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/src/app/features/auth/login/login.html`
- Modify: `frontend/src/app/features/dashboard/dashboard.ts`
- Modify: `frontend/src/app/features/dashboard/dashboard.html`
- Modify: `frontend/src/app/features/dashboard/dashboard.scss`
- Modify: `frontend/src/app/features/estructura/panel-administracion/panel-administracion.component.html`
- Modify: `frontend/src/app/features/estructura/panel-administracion/panel-administracion.component.scss`
- Modify: `frontend/src/app/features/academica/panel-academica/panel-academica.component.ts`
- Modify: `frontend/src/app/features/academica/panel-academica/panel-academica.component.html`
- Modify: `frontend/src/app/features/institucion/panel-institucion/panel-institucion.component.ts`
- Test: `frontend/src/app/core/config/prg002-referencias.spec.ts`

**Interfaces:**
- Produces:
  - `export const MOSTRAR_REFERENCIAS_PRG002 = true;`
  - `export function etiquetaConRefPrg002(etiqueta: string, codigoRef: string): string` (en `prg002-referencias.ts`)
  - Ruta `/academica/actividades` declarada en `app.routes.ts` (apuntando inicialmente al placeholder/componente de Task 11).

- [ ] **Step 1: Crear test unitario para `etiquetaConRefPrg002`**

```typescript
describe('etiquetaConRefPrg002', () => {
  it('adjunta el código PRG-002 cuando mostrar = true', () => {
    expect(etiquetaConRefPrg002('Cargos', 'GT-008', true)).toBe('Cargos (GT-008)');
  });
  it('omite el código PRG-002 cuando mostrar = false', () => {
    expect(etiquetaConRefPrg002('Cargos', 'GT-008', false)).toBe('Cargos');
  });
});
```

- [ ] **Step 2: Implementar `prg002-referencias.ts` y actualizar el título oficial del sistema**

Crear `prg002-referencias.ts` exportando `MOSTRAR_REFERENCIAS_PRG002 = true` y `etiquetaConRefPrg002(etiqueta: string, codigoRef: string, mostrar = MOSTRAR_REFERENCIAS_PRG002): string`.
Reemplazar todas las apariciones de `Sistema de Gestión de Evaluaciones de Grado` por `Sistema de Gestión para Evaluaciones de Grado` en `index.html`, `app.html`, `app.routes.ts` (`APP_TITLE`), `login.html` y `dashboard.html`.

- [ ] **Step 3: Aplicar rediseño visual Propuesta A en Header global + Dashboard (`A1`)**

Seguir exactamente los frames de Figma (`26:58`):
- Header global: isologo UNdeC + `Sistema de Gestión para Evaluaciones de Grado` + subtítulo `Universidad Nacional de Chilecito · Área de Evaluación y Acreditación` + pill de Notificaciones + pill de Usuario.
- Hero borgoña (`linear-gradient(135deg, #4E3441, #745363)`) con `border-bottom: 4px solid #E5B115` y 3 KPIs reales cargados desde servicios existentes (`Convocatorias activas`, `Carreras en evaluación`, `Departamentos`).
- Sección `Convocatorias activas`: quitar `Res. CONEAU ...` de la línea meta; mantener código, escuela, carreras, plazo, barra de progreso y enlace `Ver convocatoria →`.
- Grilla de 3 tarjetas de dominio (**sin tags de submódulos dentro de las cards**, botones sólidos mayúsculas):
  - `ADMINISTRACIÓN` (`#334155`) → `Estructura de la Institución` → `ESTRUCTURA DE LA INSTITUCIÓN`
  - `INSTITUCIÓN` (`#7C3F58`, sin `· REF. CONEAU GLOBAL`) → `Gestión de la Institución` → `GESTIÓN DE LA INSTITUCIÓN`
  - `ACADÉMICA` (`#1F6E5C`) → `Gestión Académica` (copy: *"Administración de carreras, estándares, planes de estudio y actividades curriculares."*) → `GESTIÓN ACADÉMICA`
- Sección `Evaluación de Grado`: subtítulo exacto `Procesos de certificación/acreditación, convocatorias internas/CONEAU y autoevaluación de carreras` y 2 tarjetas (`Gestión de Convocatorias` y `Autoevaluación de la Carrera`, sin tags).

- [ ] **Step 4: Aplicar Propuesta A en `A2` (`PanelAdministracionComponent`), `A3` shell (`PanelInstitucionComponent`) y `A4` (`PanelAcademicaComponent`)**

- `A2` (`/admin/estructura`, frame `29:48`): sub-hero Pizarra (`#1E293B` → `#334155`) con borde inferior dorado (`4px solid #E5B115`) y breadcrumb `Inicio / Administración / Estructura de la Institución` + grilla de 7 tarjetas con borde superior Pizarra en disposición `2 + 3 + 2` (Fila 1: Estructura de la Institución, Usuarios/Roles/Permisos; Fila 2: Unidades Académicas, Sedes y Localizaciones, Escuelas; Fila 3: Departamentos (Dptos.), Carreras de Grado), sin tags y con botón oscuro ancho completo con `→`.
- `A3` (`/institucion`, frame `29:175`): sub-hero Ciruela (`#5C2D41` → `#7C3F58`) con borde inferior dorado (`4px solid #E5B115`) y breadcrumb `Inicio / Institución / Gestión de la Institución`; eliminar pills dorados redundantes del sidebar y tarjetas; aplicar `etiquetaConRefPrg002(...)` en todos los ítems de las secciones 2, 3 y 4; en el panel derecho respetar la grilla `3×2` de 6 tiles en `2. Cuerpo Académico` (incluyendo `Actualización y perfeccionamiento`), la leyenda *"Gestión de solicitudes de designación docente y cuerpo académico troncal"* + 2 botones lado a lado (`SOLICITUDES DE DESIGNACIÓN →` y `CUERPO ACADÉMICO TRONCAL →`), y las tarjetas inferiores `3. Infraestructura` (*"Equipamiento didáctico, centros de documentación (biblioteca), higiene y seguridad e inmuebles."*) y `4. Ámbitos de práctica` (*"Ámbitos de formación teórico-práctica (Laboratorios, unidades de enseñanza, salas, gabinetes, otros)"*).
- `A4` (`/academica`, frame `29:302`): sub-hero Verde Esmeralda (`#144B3F` → `#1F6E5C`) con borde inferior dorado (`4px solid #E5B115`) y breadcrumb `Inicio / Académica / Gestión Académica` + grilla `2×2` de 4 tarjetas con borde superior verde, sin tags y botones sólidos con `→`: Carreras de Grado (`/academica/carreras`), Estándares CONEAU (`/academica/estandares`), Planes de Estudio (`/academica/planes`) y Actividades Curriculares (`/academica/actividades`).

- [ ] **Step 5: Verificar build y tests frontend**

Run: `cd frontend && npm run build`
Expected: `Application bundle generation complete` sin errores TypeScript ni SCSS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/
git commit -m "feat(ui): aplicar titulo oficial y rediseño visual Propuesta A (A1-A4)"
```

---

### Task 2: A3 Sección 2 — Módulo GT-009 Actualización y Perfeccionamiento Docente (Backend + Frontend)

**Files:**
- Create: `backend/src/main/resources/db/migration/V54__actualizacion_perfeccionamiento_docente_gt009.sql`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/institucion/persistence/ActualizacionDocenteGt009JpaEntity.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/institucion/persistence/SpringDataActualizacionDocenteGt009Repository.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/institucion/dto/ActualizacionDocenteGt009Dto.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/institucion/dto/GuardarActualizacionDocenteGt009Request.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/institucion/ActualizacionDocenteGt009Controller.java`
- Test: `backend/src/test/java/com/undec/acreditacion/infrastructure/institucion/ActualizacionDocenteGt009ControllerTest.java`
- Create: `frontend/src/app/core/institucion/actualizacion-docente.service.ts`
- Create: `frontend/src/app/features/institucion/actualizacion-docente/actualizacion-docente.component.ts`
- Wire (Gate Ola 1): `frontend/src/app/features/institucion/panel-institucion/panel-institucion.component.ts`

**Interfaces:**
- Consumes: `etiquetaConRefPrg002` (Task 1).
- Produces:
  - REST API `/api/institucion/actualizacion-docente`:
    - `GET ?anio=&tipo=&q=` → `List<ActualizacionDocenteGt009Dto>`
    - `POST` (`AEA`, `SECRETARIA_ACADEMICA`, `DIRECTOR_DEPARTAMENTO`) → `201 ActualizacionDocenteGt009Dto`
    - `PUT /{id}` → `200 ActualizacionDocenteGt009Dto`
    - `PATCH /{id}/estado` → `200 ActualizacionDocenteGt009Dto`
  - Componente Angular `app-actualizacion-docente` con `[embedded]="true"`.

- [ ] **Step 1: Escribir tests fallidos del controlador GT-009**

En `ActualizacionDocenteGt009ControllerTest.java`:
- `debeCrearRegistroActualizacionDocenteConCamposObligatorios()` → crea actividad (`denominacion`, `tipoActividad` [`POSGRADO`, `CURSO`, `TALLER`, `CONGRESO`, `ESTANCIA`, `OTRO`], `anio`, `cargaHoraria`, `institucionOrganizadora`, `departamentoAcademicoId` opcional, `resolucionAprobacion`, `cantidadDocentesParticipantes`, `destinatarios`, `observaciones`) y valida respuesta `201`.
- `debeRechazarRegistroSinDenominacionOAnioInvalido()` → espera `DomainValidationException`.
- `debeListarFiltradoPorAnioYTipo()` → verifica filtro combinado.

- [ ] **Step 2: Ejecutar test para confirmar fallo**

Run: `cd backend && ./mvnw test -Dtest=ActualizacionDocenteGt009ControllerTest`
Expected: FAIL (clases no existen).

- [ ] **Step 3: Crear migración `V54` y capa backend de GT-009**

Crear tabla `actualizacion_perfeccionamiento_docente` en `V54__actualizacion_perfeccionamiento_docente_gt009.sql` (`id UUID PK`, `denominacion VARCHAR(255) NOT NULL`, `tipo_actividad VARCHAR(60) NOT NULL`, `anio INTEGER NOT NULL`, `fecha_inicio DATE`, `fecha_fin DATE`, `carga_horaria INTEGER`, `institucion_organizadora VARCHAR(255)`, `departamento_academico_id UUID REFERENCES departamento_academico(id)`, `resolucion_aprobacion VARCHAR(150)`, `cantidad_docentes_participantes INTEGER`, `destinatarios TEXT`, `objetivos TEXT`, `observaciones TEXT`, `activo BOOLEAN NOT NULL DEFAULT TRUE`, `creado_en TIMESTAMPTZ NOT NULL`, `actualizado_en TIMESTAMPTZ NOT NULL`).
Implementar entidad JPA, repositorio, DTOs y `ActualizacionDocenteGt009Controller`.

- [ ] **Step 4: Verificar tests backend**

Run: `cd backend && ./mvnw test -Dtest=ActualizacionDocenteGt009ControllerTest`
Expected: PASS (3/3).

- [ ] **Step 5: Implementar servicio y componente embebido Angular GT-009 e integrarlo en A3**

Crear `ActualizacionDocenteService` y `ActualizacionDocenteComponent` (con modal `<dialog>` nativo, filtros por año/tipo/texto y badge de estado). Conectar el ítem del sidebar `Actualización y perfeccionamiento docente (GT-009)` y su tile en la sección `2. Cuerpo Académico` de `PanelInstitucionComponent` (mostrando el contador real).

- [ ] **Step 6: Verificar compilación frontend y commit**

Run: `cd frontend && npm run build`
```bash
git add backend/src/main/resources/db/migration/V54__* backend/src/main/java/com/undec/acreditacion/infrastructure/institucion/ backend/src/test/java/com/undec/acreditacion/infrastructure/institucion/ frontend/src/app/core/institucion/ frontend/src/app/features/institucion/
git commit -m "feat(institucion): incorporar modulo GT-009 Actualizacion y Perfeccionamiento Docente en A3"
```

---

### Task 3: A3 Sección 3 — Subdivisión de Infraestructura (GT-002 Equipamiento/Documentación, GT-003 Higiene y RG-005 Inmuebles)

**Files:**
- Create: `backend/src/main/resources/db/migration/V55__equipamiento_biblioteca_gt002_y_ambito_actividad_maestra.sql`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/persistence/EquipamientoBibliotecaGt002JpaEntity.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/persistence/SpringDataEquipamientoBibliotecaGt002Repository.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/dto/EquipamientoBibliotecaGt002Dto.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/AutoevaluacionEquipamientoBibliotecaController.java`
- Test: `backend/src/test/java/com/undec/acreditacion/infrastructure/autoevaluacion/AutoevaluacionEquipamientoBibliotecaControllerTest.java`
- Create: `frontend/src/app/core/autoevaluacion/equipamiento-biblioteca.service.ts`
- Modify: `frontend/src/app/features/autoevaluacion/infraestructura/infraestructura.component.ts`
- Modify: `frontend/src/app/features/autoevaluacion/infraestructura/infraestructura.component.html`
- Wire (Gate Ola 1): `frontend/src/app/features/institucion/panel-institucion/panel-institucion.component.ts`

**Interfaces:**
- Consumes: `etiquetaConRefPrg002` (Task 1), `InfraestructuraComponent` existente.
- Produces:
  - REST API `/api/autoevaluacion/equipamiento-biblioteca`:
    - `GET ?tipo=&procesoId=&q=` → `List<EquipamientoBibliotecaGt002Dto>` (`tipo`: `EQUIPAMIENTO_DIDACTICO`, `CENTRO_DOCUMENTACION`, `RECURSO_INFORMATICO`, `BASE_DATOS_BIBLIOGRAFICA`)
    - `POST` / `PUT /{id}` / `DELETE /{id}` (`AEA`, `INFRAESTRUCTURA`, `BIBLIOTECA`, `BEDELIA`)
  - Tabla `ambito_practica_actividad_maestra` creada en la misma migración `V55` para ser consumida por Task 4 y Task 10.
  - Input `forcedActividad = input<'INFRAESTRUCTURA' | 'HIGIENE_SEGURIDAD' | 'EQUIPAMIENTO_BIBLIOTECA' | null>(null)` en `InfraestructuraComponent`.

- [ ] **Step 1: Escribir tests fallidos del controlador GT-002**

En `AutoevaluacionEquipamientoBibliotecaControllerTest.java`:
- `debeCrearYListarEquipamientoDidacticoMaestro()` → crea ítem maestro (`esMaestro = true`, `tipoRecurso = EQUIPAMIENTO_DIDACTICO`, `denominacion`, `sedeId`, `espacioFisicoId`, `cantidad`, `descripcion`, `responsableArea`, `estadoOperativo`) y verifica listado.
- `debeValidarDenominacionYTipoObligatorios()` → rechaza vacíos con `DomainValidationException`.
- `debePermitirActualizarYDarDeBajaLogica()` → actualiza y desactiva (`activo = false`).

- [ ] **Step 2: Ejecutar test para confirmar fallo**

Run: `cd backend && ./mvnw test -Dtest=AutoevaluacionEquipamientoBibliotecaControllerTest`
Expected: FAIL.

- [ ] **Step 3: Crear migración `V55` e implementar backend GT-002**

`V55__equipamiento_biblioteca_gt002_y_ambito_actividad_maestra.sql` crea:
1. `equipamiento_biblioteca_gt002` (`id UUID PK`, `denominacion VARCHAR(255) NOT NULL`, `tipo_recurso VARCHAR(60) NOT NULL`, `sede_id UUID REFERENCES sede_localizacion(id)`, `espacio_fisico_id UUID REFERENCES espacio_fisico(id)`, `cantidad INTEGER`, `volumenes_titulos INTEGER`, `descripcion TEXT`, `disponibilidad_horaria VARCHAR(150)`, `estado_operativo VARCHAR(60) DEFAULT 'OPERATIVO'`, `responsable_area VARCHAR(150)`, `observaciones TEXT`, `es_maestro BOOLEAN NOT NULL DEFAULT TRUE`, `proceso_id UUID`, `activo BOOLEAN NOT NULL DEFAULT TRUE`, `creado_en TIMESTAMPTZ NOT NULL`, `actualizado_en TIMESTAMPTZ NOT NULL`).
2. `ambito_practica_actividad_maestra` (`id UUID PK`, `ambito_practica_id UUID NOT NULL REFERENCES ambito_practica(id) ON DELETE CASCADE`, `actividad_curricular_id UUID NOT NULL REFERENCES actividad_curricular_plan(id) ON DELETE CASCADE`, `observaciones TEXT`, `creado_en TIMESTAMPTZ NOT NULL`, `UNIQUE (ambito_practica_id, actividad_curricular_id)`).
Implementar JPA entity, repository, DTO y `AutoevaluacionEquipamientoBibliotecaController`.

- [ ] **Step 4: Verificar tests backend**

Run: `cd backend && ./mvnw test -Dtest=AutoevaluacionEquipamientoBibliotecaControllerTest`
Expected: PASS (3/3).

- [ ] **Step 5: Exponer GT-002, GT-003 y RG-005 como 3 subsecciones independientes en A3**

- En `InfraestructuraComponent`: agregar `readonly forcedActividad = input<'INFRAESTRUCTURA' | 'HIGIENE_SEGURIDAD' | 'EQUIPAMIENTO_BIBLIOTECA' | null>(null);`, habilitar `EQUIPAMIENTO_BIBLIOTECA` también en modo maestro conectándolo a `EquipamientoBibliotecaService` (CRUD completo), y cuando `forcedActividad()` tenga valor, abrir directamente esa subsección sin pantalla intermedia.
- En `PanelInstitucionComponent`: subdividir el grupo `3. Infraestructura` del sidebar y la tarjeta resumen en los 3 sub-ítems exactos del PDF:
  1. `Equipamiento didáctico y centros de documentación` `(GT-002)` → `INFRA_GT002`
  2. `Higiene y seguridad` `(GT-003)` → `INFRA_GT003`
  3. `Inmuebles y espacios` `(RG-005)` → `INFRA_RG005`

- [ ] **Step 6: Verificar build frontend y commit**

Run: `cd frontend && npm run build`
```bash
git add backend/src/main/resources/db/migration/V55__* backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/ backend/src/test/java/com/undec/acreditacion/infrastructure/autoevaluacion/ frontend/src/app/core/autoevaluacion/ frontend/src/app/features/autoevaluacion/infraestructura/ frontend/src/app/features/institucion/
git commit -m "feat(infraestructura): subdividir A3 en GT-002, GT-003 y RG-005 con backend maestro GT-002"
```

---

### Task 4: A3 Sección 4 — Subdivisión de Ámbitos de Práctica (FT-008, FT-010, FT-011) y vínculo maestro Ámbito ↔ Asignaturas

**Files:**
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/persistence/AmbitoPracticaActividadMaestraJpaEntity.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/persistence/SpringDataAmbitoPracticaActividadMaestraRepository.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/dto/AmbitoPracticaActividadDto.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/AmbitoPracticaController.java`
- Test: `backend/src/test/java/com/undec/acreditacion/infrastructure/autoevaluacion/AmbitoPracticaActividadesMaestrasTest.java`
- Modify: `frontend/src/app/core/ambitos-practica/ambito-practica.service.ts`
- Modify: `frontend/src/app/features/estructura/admin-ambitos-practica/admin-ambitos-practica.component.ts`
- Wire (Gate Ola 1): `frontend/src/app/features/institucion/panel-institucion/panel-institucion.component.ts`

**Interfaces:**
- Consumes: tabla `ambito_practica_actividad_maestra` (Task 3 / `V55`), `etiquetaConRefPrg002` (Task 1).
- Produces:
  - `GET /api/ambitos-practica/{ambitoId}/actividades-maestras` → `List<AmbitoPracticaActividadDto>`
  - `PUT /api/ambitos-practica/{ambitoId}/actividades-maestras` (body `{ actividadCurricularIds: UUID[] }`) → `List<AmbitoPracticaActividadDto>`
  - `GET /api/ambitos-practica/por-actividad/{actividadCurricularId}` → `List<AmbitoPracticaDto>` (consumido por ABM Actividades Curriculares para **"Laboratorios que usa"**!)
  - Input `forcedSeccion = input<'TEORICO_PRACTICA' | 'UNIDADES_DEMOSTRATIVAS' | 'CAM' | null>(null)` en `AdminAmbitosPracticaComponent`.

- [ ] **Step 1: Escribir tests fallidos de vinculación maestro Ámbito ↔ Actividad Curricular (incluyendo Review Focus #5)**

En `AmbitoPracticaActividadesMaestrasTest.java`:
- `debeVincularYConsultarAmbitosPorActividadCurricular()` → vincula 2 asignaturas a un ámbito `INTERNO` (laboratorio) y verifica que `GET /api/ambitos-practica/por-actividad/{actividadId}` devuelva ese ámbito.
- `debeOmitirAmbitosDesvinculadosOInactivosAlConsultarPorActividad()` *(Review Focus #5)* → desvincula la asignatura o desactiva el ámbito (`activo = false`) y verifica que `por-actividad` devuelve lista vacía sin errores.

- [ ] **Step 2: Ejecutar test para confirmar fallo**

Run: `cd backend && ./mvnw test -Dtest=AmbitoPracticaActividadesMaestrasTest`
Expected: FAIL.

- [ ] **Step 3: Implementar entidad JPA, repositorio y endpoints en `AmbitoPracticaController`**

Implementar `AmbitoPracticaActividadMaestraJpaEntity`, `SpringDataAmbitoPracticaActividadMaestraRepository` (con query `findAmbitosActivosByActividadCurricularId`) y los 3 endpoints en `AmbitoPracticaController`.

- [ ] **Step 4: Verificar tests backend**

Run: `cd backend && ./mvnw test -Dtest=AmbitoPracticaActividadesMaestrasTest`
Expected: PASS (2/2).

- [ ] **Step 5: Subdividir `AdminAmbitosPracticaComponent` y sidebar A3 en FT-008, FT-010 y FT-011**

- En `AdminAmbitosPracticaComponent`:
  - Agregar `forcedSeccion = input<'TEORICO_PRACTICA' | 'UNIDADES_DEMOSTRATIVAS' | 'CAM' | null>(null)`.
  - **`TEORICO_PRACTICA` (RG-006 y FT-008)**: filtra categorías `INTERNO` y `EXTERNO`, muestra sub-tab de Convenios (`RG-007`), campos FT-008 (`tipoAmbito`, `inmuebleId`, `convenioId`, `superficieM2`, `capacidadAlumnos`, `disponibilidadHoraria`, `descripcion`) y multi-selector de **Asignaturas / Actividades Curriculares que usan este ámbito**.
  - **`UNIDADES_DEMOSTRATIVAS` (FT-010)**: filtra `UNIDAD_DEMOSTRATIVA` y muestra campos FT-010 (`especiesAnimalesCultivos`, `numeroAnimales`, `actividadesDemostrativas`, `superficieM2`, `carrerasQueLoUsan` + asignaturas).
  - **`CAM` (FT-011)**: filtra `CAM` y muestra campos FT-011 (`tipoEstablecimiento`, `direccion`, `localidad`, `provincia`, `departamento`, `codigoPostal`, `tipoDependencia`, `sector`, `actividadAlumnoCam` + asignaturas).
- En `PanelInstitucionComponent`: subdividir el grupo `4. Ámbitos de práctica` en los 3 sub-ítems exactos del PDF:
  1. `Ámbitos de formación teórico-práctica` `(RG-006 y FT-008)`
  2. `Unidades demostrativas` `(FT-010)`
  3. `Centros de atención médica` `(FT-011)`

- [ ] **Step 6: Verificar build frontend y commit**

Run: `cd frontend && npm run build`
```bash
git add backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/ backend/src/test/java/com/undec/acreditacion/infrastructure/autoevaluacion/ frontend/src/app/core/ambitos-practica/ frontend/src/app/features/estructura/admin-ambitos-practica/ frontend/src/app/features/institucion/
git commit -m "feat(ambitos): subdividir A3 en FT-008, FT-010 y FT-011 con vinculo maestro de asignaturas"
```

---

### Task 5: ABM de Carreras — Migración, Dominio CONEAU y Catálogo de Títulos Troncales (Backend)

**Files:**
- Create: `backend/src/main/resources/db/migration/V56__carreras_tipificacion_coneau_y_titulos_troncales.sql`
- Create: `backend/src/main/java/com/undec/acreditacion/domain/entities/TipoCarrera.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/persistence/postgres/CatalogoTituloTroncalJpaEntity.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/persistence/postgres/SpringDataCatalogoTituloTroncalRepository.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/estructura/TituloTroncalController.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/domain/entities/Carrera.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/application/input/RegistrarCarreraCommand.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/application/input/ActualizarCarreraCommand.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/application/usecase/RegistrarCarreraService.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/application/usecase/ActualizarCarreraService.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/persistence/postgres/CarreraJpaEntity.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/persistence/postgres/JpaCarreraRepositoryAdapter.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estructura/CarreraController.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estructura/dto/RegistrarCarreraRequest.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estructura/dto/ActualizarCarreraRequest.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estructura/dto/CarreraResponse.java`
- Test: `backend/src/test/java/com/undec/acreditacion/domain/entities/CarreraConeauTest.java`
- Test: `backend/src/test/java/com/undec/acreditacion/application/usecase/RegistrarCarreraConeauServiceTest.java`

**Interfaces:**
- Consumes: `UnidadAcademicaConeauJpaEntity`, `UnidadAcademicaJpaEntity` (Escuela), `SedeLocalizacionJpaEntity` (con `unidadAcademica`).
- Produces:
  - `enum TipoCarrera { PREGRADO, TERCIARIO, GRADO, ESPECIALIZACION, MAESTRIA, DOCTORADO }`
  - `GET /api/catalogos/titulos-troncales` y `POST /api/catalogos/titulos-troncales` (`AEA`, `ADMIN_SISTEMA`)
  - `CarreraResponse` ampliado con: `unidadAcademicaConeauId`, `unidadAcademicaConeauNombre`, `escuelaId` (alias/valor de `unidadAcademicaId`), `duracionMeses`, `tipoCarrera`, `tituloTroncalId`, `tituloTroncalNombre`, `tituloIntermedio`, `nroResolucionMinisterial`, `anioCreacion`, `anioInicio` (manteniendo todos los campos previos para retrocompatibilidad).

- [ ] **Step 1: Escribir tests fallidos de dominio y caso de uso (incluyendo Review Focus #1)**

En `CarreraConeauTest.java` y `RegistrarCarreraConeauServiceTest.java`:
- `debeAceptarLosSeisTiposDeCarreraConeau()` → verifica `PREGRADO`, `TERCIARIO`, `GRADO`, `ESPECIALIZACION`, `MAESTRIA`, `DOCTORADO` (sin lanzar excepción de nivel fijo `GRADO`).
- `debeValidarDuracionMesesEntreCeroYOnceYAnioInicioMayorOIgualACreacion()` → rechaza `duracionMeses = 12` o `anioInicio < anioCreacion` con `DomainValidationException`.
- `debeRechazarSedeDeOtraUnidadAcademica()` *(Review Focus #1)* → intenta registrar carrera en `UA-1` seleccionando una sede que pertenece a `UA-2` y espera `DomainValidationException`.
- `debePersistirTituloTroncalIntermedioYResolucionMinisterial()` → valida ida y vuelta completa de todos los campos CONEAU.

- [ ] **Step 2: Ejecutar tests para confirmar fallo**

Run: `cd backend && ./mvnw test -Dtest=CarreraConeauTest,RegistrarCarreraConeauServiceTest`
Expected: FAIL.

- [ ] **Step 3: Crear migración `V56` e implementar dominio, catálogo y API de Carreras CONEAU**

En `V56__carreras_tipificacion_coneau_y_titulos_troncales.sql`:
- Crear tabla `catalogo_titulo_troncal` (`id UUID PK`, `codigo VARCHAR(60) UNIQUE NOT NULL`, `denominacion VARCHAR(255) NOT NULL`, `activo BOOLEAN NOT NULL DEFAULT TRUE`) y sembrar títulos troncales base CONEAU (Ingeniero en Sistemas, Ingeniero Agrónomo, Abogado, Contador Público, Licenciado en Economía, Licenciado en Enfermería, Licenciado en Enología, Licenciado en Comunicación Social, Profesorado Universitario, Técnico Universitario, Otros).
- Alterar tabla `carrera` agregando: `unidad_academica_coneau_id UUID REFERENCES unidad_academica_coneau(id)`, `duracion_meses INTEGER DEFAULT 0`, `tipo_carrera VARCHAR(40) NOT NULL DEFAULT 'GRADO'`, `titulo_troncal_id UUID REFERENCES catalogo_titulo_troncal(id)`, `titulo_intermedio VARCHAR(255)`, `nro_resolucion_ministerial VARCHAR(120)`, `anio_creacion INTEGER`, `anio_inicio INTEGER`.
- Backfill: poblar `tipo_carrera = COALESCE(NULLIF(UPPER(nivel), ''), 'GRADO')` y sincronizar `nivel` con `tipo_carrera.name()`.
- En `RegistrarCarreraService` y `ActualizarCarreraService`: validar que si `unidadAcademicaConeauId != null`, todas las `sedesIds` seleccionadas pertenezcan a esa `unidadAcademicaConeauId` (o no tengan UA restrictiva distinta). Mantener constructores sobrecargados retrocompatibles para no romper tests antiguos.

- [ ] **Step 4: Verificar tests nuevos y suite existente de Carreras**

Run: `cd backend && ./mvnw test -Dtest=*Carrera*`
Expected: PASS (todos los tests nuevos y existentes en verde).

- [ ] **Step 5: Commit**

```bash
git add backend/src/main/resources/db/migration/V56__* backend/src/main/java/com/undec/acreditacion/ backend/src/test/java/com/undec/acreditacion/
git commit -m "feat(carreras): incorporar tipificacion CONEAU, catalogo titulos troncales y validacion sedes por UA"
```

---

### Task 6: ABM de Carreras — Frontend CONEAU con cascada Unidad Académica → Sedes

**Files:**
- Modify: `frontend/src/app/core/estructura/estructura.types.ts`
- Modify: `frontend/src/app/core/estructura/estructura.service.ts`
- Modify: `frontend/src/app/features/estructura/carreras/carreras.component.ts`
- Modify: `frontend/src/app/features/estructura/carreras/carreras.component.html`
- Modify: `frontend/src/app/features/estructura/carreras/carreras.component.scss`
- Test: `frontend/src/app/features/estructura/carreras/carreras.component.spec.ts`

**Interfaces:**
- Consumes: `/api/carreras` (Task 5), `/api/catalogos/titulos-troncales` (Task 5), `/api/unidades-academicas-coneau`, `/api/unidades-academicas` (Escuelas), `/api/sedes`.
- Produces: Formulario y tabla de `CarrerasComponent` completos con todos los campos CONEAU del PDF 18/12.

- [ ] **Step 1: Escribir test unitario de filtrado cascada Unidad Académica → Sedes en `CarrerasComponent`**

En `carreras.component.spec.ts`:
- `debeFiltrarSedesDisponiblesPorUnidadAcademicaConeauSeleccionada()` → al cambiar `unidadAcademicaConeauId`, `sedesFiltradasPorUa()` solo devuelve las sedes de esa UA y limpia selecciones inválidas.
- `debeOfrecerLosSeisTiposDeCarreraYEstadosConeau()` → verifica opciones `Carrera en funcionamiento` / `Carrera nueva (proyecto)`, 6 tipos (`Pregrado`..`Doctorado`) y modalidades (`Presencial`, `A distancia`).

- [ ] **Step 2: Actualizar tipos, servicio y formulario de `CarrerasComponent`**

Incluir los 15 campos solicitados en página 2 del PDF:
1. Unidad Académica (`unidadAcademicaConeauId` — selector de Estructura)
2. Escuela (`unidadAcademicaId` — selector de Estructura)
3. Denominación de la carrera (`nombre`)
4. Siglas (`sigla`)
5. Duración (`duracionAnios` años + `duracionMeses` meses)
6. Estado (`Carrera en funcionamiento` / `Carrera nueva (proyecto)`)
7. Tipo de carrera (`Pregrado`, `Terciario`, `Grado`, `Especialización`, `Maestría`, `Doctorado`)
8. Modalidad (`Presencial`, `A distancia`)
9. Título troncal (selector tipificado desde `/api/catalogos/titulos-troncales` + botón rápido `+ Agregar al catálogo` para AEA)
10. Título intermedio (`tituloIntermedio`)
11. Nro. de Resolución Ministerial (`nroResolucionMinisterial`)
12. Año de creación (`anioCreacion`)
13. Año de inicio (`anioInicio`)
14. Carrera activa (`activo` — casilla de verificación)
15. Localización/sede (`sedesSeleccionadas` — filtrada dinámicamente por la Unidad Académica seleccionada)

- [ ] **Step 3: Verificar build y tests frontend + Commit**

Run: `cd frontend && npm run build`
```bash
git add frontend/src/app/core/estructura/ frontend/src/app/features/estructura/carreras/
git commit -m "feat(carreras-ui): adecuar ABM de Carreras a tipificacion CONEAU y cascada UA-Sedes"
```

---

### Task 7: ABM de Estándares de Carrera — 4 Anexos CONEAU (Backend)

**Files:**
- Create: `backend/src/main/resources/db/migration/V57__estandares_anexos_ccb_formas_evaluacion_y_grupos_practica.sql`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/persistence/EstandarCcbGrupoJpaEntity.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/persistence/EstandarCcbItemJpaEntity.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/persistence/EstandarFormaEvaluacion22JpaEntity.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/persistence/EstandarPracticaGrupo24JpaEntity.java`
- Create: Repositories `SpringDataEstandarCcbGrupoRepository.java`, `SpringDataEstandarCcbItemRepository.java`, `SpringDataEstandarFormaEvaluacion22Repository.java`, `SpringDataEstandarPracticaGrupo24Repository.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/persistence/EstandarJpaEntity.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/persistence/EstandarEscalaEvaluacionJpaEntity.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/persistence/EstandarItem22JpaEntity.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/persistence/EstandarAreaCargaHorariaJpaEntity.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/dto/GuardarEstandarRequest.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/dto/EstandarDetalleDto.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/service/EstandarService.java`
- Test: `backend/src/test/java/com/undec/acreditacion/infrastructure/estandares/service/EstandarCuatroAnexosServiceTest.java`

**Interfaces:**
- Consumes: `CarreraJpaEntity`, `EstandarService` existente.
- Produces:
  - `EstandarDetalleDto` y `GuardarEstandarRequest` extendidos (conservando constructores legacy) con:
    - Cabecera: `descripcion`, `duracionMinimaAnios`, `ccbOrganizadosPorGrupos`, `desarrollaCompetencias22`, `agrupaCompetencias22`, `practicaDistribuidaEnGrupos`.
    - `gruposCcb21: List<GrupoCcb21Dto>` (cada uno con `id`, `orden`, `codigo`, `titulo`, `descripcion`, `horasMinimasCarrera`, `items: List<ItemCcb21Dto>`).
    - `formasEvaluacion22: List<FormaEvaluacion22Dto>` (cada forma con `id`, `codigo`, `nombre`, `escalas: List<EscalaDto>`).
    - `Item22Dto` extendido con `formaEvaluacionId` / `formaEvaluacionCodigo`.
    - `gruposPractica24: List<GrupoPractica24Dto>` (cada grupo con `id`, `orden`, `codigo`, `titulo`, `descripcion`, `items: List<AreaCargaHorariaDto>` con `horasMinimasCarrera`).
  - Sincronización automática: cada `EstandarCcbGrupo` genera/actualiza su fila espejo en `estandar_area_carga_horaria` (`tipo_seccion = CARGA_TOTAL_311`, `ccb_grupo_id = grupo.id`) y cada ítem de `2.4` se persiste como fila en `estandar_area_carga_horaria` (`tipo_seccion = FORMACION_PRACTICA_312`, `practica_grupo_24_id = grupo24.id`).

- [ ] **Step 1: Escribir tests fallidos de Estándar 4 Anexos (incluyendo Review Focus #2)**

En `EstandarCuatroAnexosServiceTest.java`:
- `debeCrearEstandarCompletoConCcb21FormasPorItem22Minimos23YGruposPractica24()` → crea estándar tipo Ing. en Sistemas (grupos CCB 2.1 con ítems + 2 formas de evaluación distintas en 2.2 asignadas a ítems diferentes + `duracionMinimaAnios = 5` + horas mínimas por grupo de 2.1 + grupos 2.4 con ítems y horas por ítem) y verifica el detalle completo y los registros espejo en `estandar_area_carga_horaria`.
- `debeDegradarVigenteAnteriorYSoportarCheckboxesDesactivados()` *(Review Focus #2)* → crea estándar 1 `VIGENTE`, luego crea estándar 2 `VIGENTE` con `ccbOrganizadosPorGrupos = false`, `desarrollaCompetencias22 = false` y `practicaDistribuidaEnGrupos = false` (solo horas totales mínimas); verifica que estándar 1 pasó a `NO_VIGENTE` y estándar 2 guarda sin NPE ni errores de grupos vacíos.
- `debeCrearGrupoUnicoPorDefectoCuandoDesarrollaCompetenciasSinAgrupar()` → con `desarrollaCompetencias22 = true` y `agrupaCompetencias22 = false`, persiste un único grupo por defecto y devuelve sus ítems con su forma de evaluación.
- `debeClonarEstructuraCompletaEnCrearNuevaVersion()` → valida que `POST /{id}/nueva-version` copie 2.1, 2.2 (formas + ítems), 2.3 y 2.4 íntegramente.

- [ ] **Step 2: Ejecutar tests para confirmar fallo**

Run: `cd backend && ./mvnw test -Dtest=EstandarCuatroAnexosServiceTest`
Expected: FAIL.

- [ ] **Step 3: Crear migración `V57` y ampliar entidades/servicio de Estándares**

En `V57__estandares_anexos_ccb_formas_evaluacion_y_grupos_practica.sql`:
- Alterar `estandar`: `descripcion TEXT`, `duracion_minima_anios INTEGER`, `ccb_organizados_por_grupos BOOLEAN NOT NULL DEFAULT FALSE`, `desarrolla_competencias_22 BOOLEAN NOT NULL DEFAULT TRUE`, `agrupa_competencias_22 BOOLEAN NOT NULL DEFAULT TRUE`, `practica_distribuida_en_grupos BOOLEAN NOT NULL DEFAULT FALSE`.
- Crear `estandar_ccb_grupo`, `estandar_ccb_item`, `estandar_forma_evaluacion_22`, `estandar_practica_grupo_24`.
- Alterar `estandar_escala_evaluacion` (+ `forma_evaluacion_id UUID`), `estandar_item_22` (+ `forma_evaluacion_id UUID`), `estandar_area_carga_horaria` (+ `ccb_grupo_id UUID`, + `practica_grupo_24_id UUID`).
Implementar entidades, repositorios, DTOs y lógica en `EstandarService` preservando 100% compatibilidad con el payload anterior.

- [ ] **Step 4: Ejecutar tests de Estándares completos**

Run: `cd backend && ./mvnw test -Dtest=*Estandar*`
Expected: PASS (tests nuevos y existentes en verde).

- [ ] **Step 5: Commit**

```bash
git add backend/src/main/resources/db/migration/V57__* backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/ backend/src/test/java/com/undec/acreditacion/infrastructure/estandares/
git commit -m "feat(estandares): implementar 4 anexos CONEAU (2.1 CCB, 2.2 formas por item, 2.3 y 2.4 jerarquico)"
```

---

### Task 8: ABM de Estándares de Carrera — Interfaz 5 Secciones CONEAU (Frontend)

**Files:**
- Modify: `frontend/src/app/core/estandares/estandar.models.ts`
- Modify: `frontend/src/app/features/academica/academica-estandares/academica-estandares.component.ts`

**Interfaces:**
- Consumes: `EstandarDetalleDto` / `GuardarEstandarRequest` actualizados (Task 7).
- Produces: Editor guiado en 5 secciones dentro de `AcademicaEstandaresComponent`:
  1. `1. Datos generales` (Carrera, Res. Ministerial, Descripción, Año vigencia, Estado Vigente/No vigente con aviso de reemplazo, Observaciones)
  2. `2.1 CCB (Anexo I)` (Checkbox organizado por áreas/bloques + grupos con descripción opcional + ítems CCB)
  3. `2.2 Competencias y Escalas (Anexo I)` (Checkbox desarrolla competencias + modo Agrupado vs. Grupo único + gestor de Formas de Evaluación reutilizables + selección de Forma de Evaluación por cada ítem)
  4. `2.3 Carga Horaria Mínima (Anexo II)` (Duración mínima en años, Carga horaria mínima total y tabla sincronizada automáticamente desde los grupos de 2.1 con input `Hs mínimas` por bloque y suma de control)
  5. `2.4 Intensidad de Formación Práctica (Anexo III)` (Carga horaria mínima práctica + checkbox distribuida en grupos + grupos con descripción opcional + ítems con `Hs mínimas` por ítem)

- [ ] **Step 1: Actualizar modelos TypeScript en `estandar.models.ts`**

Añadir interfaces `GrupoCcb21`, `ItemCcb21`, `FormaEvaluacion22`, `GrupoPractica24` y campos nuevos en `EstandarDetalle` y `GuardarEstandarRequest`.

- [ ] **Step 2: Rediseñar formulario de `AcademicaEstandaresComponent` en 5 pestañas/pasos CONEAU**

- Sincronizar reactivamente los grupos definidos en `2.1` hacia la tabla de `2.3` (al agregar/renombrar/eliminar un bloque en 2.1, se refleja en vivo en 2.3 preservando las horas ya ingresadas por clave temporal).
- En `2.2`, incluir plantillas rápidas de formas de evaluación del PDF (*Ninguno / Bajo / Medio / Alto* y *Observa / Aprende / Resuelve / Ejecuta*) más creación libre de formas personalizadas, y selector de forma en cada fila de ítem.
- Mantener la protección de solo lectura para estándares `NO_VIGENTE` o con planes asociados (con botón `Crear nueva versión`).

- [ ] **Step 3: Verificar build frontend y Commit**

Run: `cd frontend && npm run build`
```bash
git add frontend/src/app/core/estandares/ frontend/src/app/features/academica/academica-estandares/
git commit -m "feat(estandares-ui): rediseñar ABM Estándares en 5 secciones CONEAU (2.1 a 2.4)"
```

---

### Task 9: ABM de Planes de Estudios (CONEAU FT-001) — Backend + Frontend

**Files:**
- Create: `backend/src/main/resources/db/migration/V58__planes_estudio_duracion_meses.sql`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/persistence/PlanEstudioFt001JpaEntity.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/datoscentrales/dto/CrearPlanEstudioMaestroRequest.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/datoscentrales/dto/PlanEstudioMaestroDto.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/datoscentrales/service/DatosCentralesService.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/dto/PlanEstudioFt001Dto.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/PlanEstudioController.java`
- Test: `backend/src/test/java/com/undec/acreditacion/infrastructure/datoscentrales/DatosCentralesPlanFt001Test.java`
- Modify: `frontend/src/app/core/services/datos-centrales.service.ts`
- Modify: `frontend/src/app/features/academica/academica-planes/academica-planes.component.ts`

**Interfaces:**
- Consumes: `GET /api/academica/estandares?carreraId=...&estadoVigencia=VIGENTE` (Task 7).
- Produces:
  - `PlanEstudioMaestroDto` y `PlanEstudioFt001Dto` con `duracionMeses` (0..11) y `orientacionesJson` (array JSON estructurado `[{ denominacion, resolucionAprobacion, observaciones }]`).
  - Auto-selección del estándar vigente en `DatosCentralesService.crearPlanEstudioMaestro` (si `estandarId` viene nulo, resuelve el `VIGENTE` de la carrera) y en UI al elegir carrera.

- [ ] **Step 1: Escribir test fallido para `duracionMeses`, estándar vigente y orientaciones FT-001**

En `DatosCentralesPlanFt001Test.java`:
- `debePersistirDuracionAniosMesesYOrientacionesYPreseleccionarEstandarVigente()` → crea plan sin `estandarId`, con `duracionAnios = 5`, `duracionMeses = 6`, `horasTotales = 3800` y 2 orientaciones JSON; verifica que se vincule al estándar `VIGENTE` de la carrera y retorne `duracionMeses = 6`.
- `debeRechazarDuracionMesesFueraDeRango()` → `duracionMeses = 15` lanza `DomainValidationException`.

- [ ] **Step 2: Ejecutar test para confirmar fallo**

Run: `cd backend && ./mvnw test -Dtest=DatosCentralesPlanFt001Test`
Expected: FAIL.

- [ ] **Step 3: Crear migración `V58` y actualizar backend de Planes de Estudio**

`V58__planes_estudio_duracion_meses.sql`: `ALTER TABLE plan_estudio_ft001 ADD COLUMN IF NOT EXISTS duracion_meses INTEGER DEFAULT 0;`.
Actualizar entidad, DTOs, `DatosCentralesService` y `PlanEstudioController` (validando `0 <= duracionMeses <= 11` y resolviendo estándar vigente por defecto).

- [ ] **Step 4: Verificar tests backend**

Run: `cd backend && ./mvnw test -Dtest=DatosCentralesPlanFt001Test,*PlanEstudio*,*DatosCentrales*`
Expected: PASS.

- [ ] **Step 5: Actualizar UI `AcademicaPlanesComponent` (modal FT-001)**

En el formulario de Plan de Estudio (Gestión Académica):
- Selector de Carrera → al cambiar, consulta estándares vigentes de esa carrera y **preselecciona automáticamente** el vigente (mostrando aviso si la carrera aún no tiene estándar vigente).
- Campos exactos del PDF: Carrera, Estándar vigente, Resolución / Nombre del plan, Año de aprobación, Año de inicio, Duración (`Años` + `Meses`), Horas totales.
- **Tabla dinámica de Orientaciones (CONEAU FT-001)**: agregar/editar/eliminar filas (`Denominación de la orientación`, `Resolución`, `Observaciones`) con serialización a `orientacionesJson`.
- Nota informativa discreta indicando que los puntos 2 y 3 de FT-001 (modificaciones y estructura narrativa) se completan en el contexto de cada Convocatoria / Autoevaluación.
- Enlace directo `"Gestionar en Actividades Curriculares →"` hacia `/academica/actividades`.

- [ ] **Step 6: Verificar build frontend y Commit**

Run: `cd frontend && npm run build`
```bash
git add backend/src/main/resources/db/migration/V58__* backend/src/main/java/com/undec/acreditacion/ backend/src/test/java/com/undec/acreditacion/ frontend/src/app/core/services/datos-centrales.service.ts frontend/src/app/features/academica/academica-planes/
git commit -m "feat(planes): completar ABM Planes de Estudio FT-001 con duracion en meses, orientaciones y estandar vigente"
```

---

### Task 10: ABM de Actividades Curriculares Multi-Plan + Ficha CONEAU (Backend)

**Files:**
- Create: `backend/src/main/resources/db/migration/V59__actividades_curriculares_catalogo_multiplan.sql`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/persistence/ActividadCurricularCatalogoJpaEntity.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/persistence/SpringDataActividadCurricularCatalogoRepository.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/academica/dto/ActividadCurricularCatalogoDto.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/academica/dto/GuardarActividadCatalogoRequest.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/academica/service/ActividadCurricularCatalogoService.java`
- Create: `backend/src/main/java/com/undec/acreditacion/infrastructure/academica/ActividadCurricularCatalogoController.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/autoevaluacion/persistence/ActividadCurricularPlanJpaEntity.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/service/ActividadEstandarFichaService.java`
- Modify: `backend/src/main/java/com/undec/acreditacion/infrastructure/estandares/dto/FichaEstandarActividadDto.java`
- Test: `backend/src/test/java/com/undec/acreditacion/infrastructure/academica/ActividadCurricularCatalogoServiceTest.java`

**Interfaces:**
- Consumes: `SpringDataAmbitoPracticaActividadMaestraRepository` (Task 4), `EstandarService` + formas por ítem 2.2 + grupos 2.3/2.4 (Task 7), `PlanEstudioFt001JpaEntity` (Task 9).
- Produces:
  - REST API `/api/academica/actividades-curriculares`:
    - `GET ?carreraId=&planEstudioId=&q=` → `List<ActividadCurricularCatalogoDto>` (incluye planes asociados, `situacionCurricular` por plan, y lista derivada de `laboratoriosQueUsa` traída desde Ámbitos de Práctica!)
    - `GET /{catalogoId}` → `ActividadCurricularCatalogoDto` (detalle completo con 3 secciones: 1. Datos generales + planes + laboratorios; 2. Programa analítico + respuestas 2.2 por plan/estándar; 3. Clasificación y carga horaria 2.3/2.4 por cada plan asociado).
    - `POST` / `PUT /{catalogoId}` (`AEA`, `SECRETARIA_ACADEMICA`, `DIRECTOR_ESCUELA`, `DIRECTOR_CARRERA`) → crea/actualiza catálogo maestro, sincroniza sus vínculos `actividad_curricular_plan` (multi-plan) y propaga `codigo`/`nombre` a todos los planes vinculados sin pisar cargas horarias individuales.
    - `PUT /{catalogoId}/planes/{planEstudioId}/ficha` → guarda Sección 2 (2.2) y Sección 3 (cargas 2.3 presencial/a distancia, cargas 2.4 presencial/a distancia, ámbitos de formación práctica, carga semanal total y práctica) para ese plan específico.
  - Validación de escala por ítem en `ActividadEstandarFichaService`: si el ítem 2.2 tiene `formaEvaluacionId`, la `escalaEvaluacionId` enviada DEBE pertenecer a esa forma.

- [ ] **Step 1: Escribir tests fallidos (incluyendo Review Focus #3, #4 y #5)**

En `ActividadCurricularCatalogoServiceTest.java`:
- `debeCrearActividadCompartidaEnDosPlanesConCargasHorariasIndependientes()` *(Review Focus #4)* → crea `"Álgebra I"` asociada a `Plan A` y `Plan B`, guarda carga 2.3/2.4 distinta en `Plan A` (presencial 90 / distancia 10) y `Plan B` (presencial 60 / distancia 30), luego actualiza la denominación del catálogo a `"Álgebra y Geometría Analítica"` y verifica que ambos planes reflejen el nuevo nombre manteniendo intactas sus cargas individuales.
- `debeTraerLaboratoriosQueUsaDesdeFichasDeAmbitosDePractica()` *(Review Focus #5)* → vincula la asignatura en un ámbito de práctica activo y en uno inactivo; verifica que `GET /{catalogoId}` incluya solo el ámbito activo en `laboratoriosQueUsa`.
- `debeRechazarRespuesta22ConEscalaDeOtraFormaDeEvaluacion()` *(Review Focus #3)* → ítem 2.2 tiene Forma A (*Ninguno..Alto*), intenta guardar escala de Forma B (*Observa..Ejecuta*) y espera `DomainValidationException`.

- [ ] **Step 2: Ejecutar tests para confirmar fallo**

Run: `cd backend && ./mvnw test -Dtest=ActividadCurricularCatalogoServiceTest`
Expected: FAIL.

- [ ] **Step 3: Crear migración `V59` e implementar catálogo multi-plan y validación de ficha**

En `V59__actividades_curriculares_catalogo_multiplan.sql`:
- Crear tabla `actividad_curricular_catalogo` (`id UUID PK`, `codigo VARCHAR(50)`, `denominacion VARCHAR(255) NOT NULL`, `programa_analitico_texto TEXT`, `activo BOOLEAN NOT NULL DEFAULT TRUE`, `creado_en TIMESTAMPTZ NOT NULL`, `actualizado_en TIMESTAMPTZ NOT NULL`).
- Alterar `actividad_curricular_plan`: agregar `actividad_catalogo_id UUID REFERENCES actividad_curricular_catalogo(id)` y `situacion_curricular VARCHAR(60) DEFAULT 'OBLIGATORIA'`.
- Backfill SQL seguro: para cada `actividad_curricular_plan` maestra sin `actividad_catalogo_id`, crear su registro en `actividad_curricular_catalogo` y enlazarlo (así toda asignatura existente aparece de inmediato en el nuevo ABM!).
Implementar `ActividadCurricularCatalogoService`, `ActividadCurricularCatalogoController` y la validación por `formaEvaluacionId` en `ActividadEstandarFichaService`. Para `laboratoriosQueUsa`, consultar `ambito_practica_actividad_maestra` (y `espacio_fisico_actividad_curricular`) usando todos los `actividad_curricular_plan.id` asociados al `actividad_catalogo_id`, filtrando `ambito.activo = true` y deduplicando por `ambitoId`.

- [ ] **Step 4: Ejecutar tests nuevos y suite de Estándares/Planes**

Run: `cd backend && ./mvnw test -Dtest=ActividadCurricularCatalogoServiceTest,*Estandar*,*PlanEstudio*`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/main/resources/db/migration/V59__* backend/src/main/java/com/undec/acreditacion/ backend/src/test/java/com/undec/acreditacion/
git commit -m "feat(actividades): implementar catalogo multi-plan CONEAU, ficha 2.2/2.3/2.4 y laboratorios derivados"
```

---

### Task 11: ABM de Actividades Curriculares — Interfaz 3 Pestañas CONEAU (`/academica/actividades`)

**Files:**
- Create: `frontend/src/app/core/academica/actividad-curricular-catalogo.models.ts`
- Create: `frontend/src/app/core/academica/actividad-curricular-catalogo.service.ts`
- Create: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.ts`
- Create: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.html`
- Create: `frontend/src/app/features/academica/academica-actividades/academica-actividades.component.scss`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/src/app/features/academica/subnav-academica/subnav-academica.component.ts`

**Interfaces:**
- Consumes: `/api/academica/actividades-curriculares` (Task 10), `/api/academica/planes-estudio` (Task 9), `/api/academica/estandares` (Task 7).
- Produces: Pantalla `/academica/actividades` con listado filtrable por carrera/plan/búsqueda y editor de Ficha de Actividad Curricular en 3 pestañas exactas del PDF (pág. 5):
  - **Pestaña 1 — Datos generales:** Código, Denominación, Multi-selector de Planes de Estudios que la incluyen, Situación Curricular en cada plan (`Obligatoria`, `Optativa`, `Electiva`, `PPS`, `Proyecto Integrador`, `Extracurricular`), y sección de solo lectura **"Laboratorios y ámbitos que usa"** alimentada automáticamente desde las fichas de Ámbitos de Práctica (con enlace directo a A3 para gestionarlos).
  - **Pestaña 2 — Programa analítico, contenidos y competencias:** Editor de Programa analítico de la asignatura + matriz de aporte a **2.2 del Estándar** (mostrando para cada ítem exactamente las opciones de su Forma de Evaluación asignada).
  - **Pestaña 3 — Clasificación y carga horaria (por cada plan asociado):** Selector de pestañas internas por cada plan vinculado a la actividad:
    - Tabla 2.3 (bloques/áreas del Anexo II) con columnas **Presencial** y **A distancia** + **Carga horaria total** calculada.
    - Tabla 2.4 (grupos → ítems de Intensidad de Formación Práctica del Anexo III) con columnas **Presencial** y **A distancia**.
    - Campo de ámbitos donde se desarrollan las actividades de formación práctica (ej. laboratorio-taller).
    - Carga horaria semanal total y carga horaria semanal dedicada a formación práctica (presencial / a distancia).
    - Nota informativa sobre puntos 4–11 de FT-004 en Convocatoria/Autoevaluación.

- [ ] **Step 1: Crear modelos y servicio `ActividadCurricularCatalogoService`**

Implementar tipado completo y métodos `listar`, `obtenerDetalle`, `crear`, `actualizar`, `guardarFichaPorPlan`.

- [ ] **Step 2: Implementar `AcademicaActividadesComponent` y registrar ruta `/academica/actividades`**

Construir las 3 pestañas aplicando tokens visuales de Propuesta A (dominio Académica `#1F6E5C`), Container Queries y validación de sumas horarias en tiempo real. Agregar pestaña `Actividades Curriculares` en `SubnavAcademicaComponent` y registrar el `loadComponent` definitivo en `app.routes.ts`.

- [ ] **Step 3: Verificar build frontend y Commit**

Run: `cd frontend && npm run build`
```bash
git add frontend/src/app/core/academica/ frontend/src/app/features/academica/academica-actividades/ frontend/src/app/features/academica/subnav-academica/ frontend/src/app/app.routes.ts
git commit -m "feat(actividades-ui): crear ABM Actividades Curriculares multi-plan CONEAU en 3 pestañas"
```

---

### Task 12: Verificación Integral, Pruebas de Regresión y Cierre de Rama

**Files:**
- Verify: todo el repositorio backend y frontend (sin dejar código huérfano ni warnings bloqueantes).

**Interfaces:**
- Consumes: Tasks 1–11 completos.
- Produces: Reporte de verificación real (`mvn test`, `npm run build`, tests frontend y checklist punto por punto contra PDF 18/12 y Figma A1–A4).

- [ ] **Step 1: Ejecutar suite completa de backend (regresión + nuevos tests)**

Run: `cd backend && ./mvnw test`
Expected: `BUILD SUCCESS`, 0 failures, 0 errors (596+ tests existentes + todos los nuevos de Tasks 2, 3, 4, 5, 7, 9, 10 en verde).

- [ ] **Step 2: Ejecutar build de producción y tests de frontend**

Run: `cd frontend && npm run build && npx ng test --watch=false --browsers=ChromeHeadless` (o `npm test -- --watch=false` según configuración local)
Expected: Build limpio sin errores; tests de `prg002-referencias` y `carreras` en verde.

- [ ] **Step 3: Verificar cobertura 100% contra `Requerimientos 18/12` y Figma A1–A4**

Recorrer explícitamente cada punto del PDF:
- [ ] Título `Sistema de Gestión para Evaluaciones de Grado` en toda la app
- [ ] Propuesta A (A1, A2, A3, A4) sin tags en cards y con textos exactos editados en Figma
- [ ] A3 Sec. 2: GT-009 incorporado + refs PRG-002 toggleables
- [ ] A3 Sec. 3: subdividido en GT-002, GT-003 y RG-005
- [ ] A3 Sec. 4: subdividido en RG-006/FT-008, FT-010 y FT-011
- [ ] ABM Carreras: 15 campos CONEAU + cascada UA → Sedes
- [ ] ABM Estándares: Datos generales + 2.1 CCB + 2.2 Competencias/Formas por ítem + 2.3 ligado a 2.1 + 2.4 jerárquico
- [ ] ABM Planes: Estándar vigente preseleccionado + años/meses + tabla Orientaciones FT-001
- [ ] ABM Actividades Curriculares: Multi-plan + Laboratorios desde Ámbitos + 2.2 + 2.3/2.4 por plan (presencial/a distancia) + carga semanal total/práctica

- [ ] **Step 4: Revisión final whole-branch (`superpowers:requesting-code-review`) y cierre (`superpowers:finishing-a-development-branch`)**

Presentar resumen de commits locales y preguntar al usuario si desea fusionar a `main` (sin hacer `git push`).

---

## Decisiones Abiertas a Confirmar Antes de Ejecutar

1. **Orden respecto al plan previo de Permisos Dinámicos (`2026-12-10-permisos-dinamicos-actividades.md`):**
   - Ambos planes parten hoy de `V53`. Si ejecutamos primero **Requerimientos 18/12**, usamos `V54`–`V59` (y luego permisos dinámicos pasaría a `V60`). Si ejecutamos primero **Permisos Dinámicos** (`V54`), este plan arranca en `V55`–`V60`. ¿Cuál prefieres ejecutar primero?
2. **Puntos restantes de FT-001 (puntos 2 y 3) y FT-004 (puntos 4 al 11):**
   - El PDF sugiere cargarlos dentro de **Convocatoria / Solicitud de Acreditación (Autoevaluación)** y dejar solo los datos maestros/curriculares en Gestión Académica. El plan ya implementa esa separación limpia: ¿confirmas que avanzamos así?
3. **Catálogo de "Título troncal" en ABM Carreras:**
   - El plan propone una tabla catálogo `catalogo_titulo_troncal` precargada con las titulaciones troncales CONEAU de UNdeC y extensible desde la UI por `AEA`/`ADMIN_SISTEMA` (sin necesidad de tocar código). ¿Te parece adecuado o cuentas con un listado oficial cerrado en planilla para precargarlo exactamente en `V56`?
