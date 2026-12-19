import { Routes } from '@angular/router';

import { authGuard } from './core/auth/guards/auth.guard';
import { roleGuard } from './core/auth/guards/role.guard';

const APP_TITLE = 'Sistema de Gestión para Evaluaciones de Grado — UNdeC';

const ROLES_ADMIN = ['AEA'];
const ROLES_INSTITUCION = [
  'AEA',
  'SECRETARIA_ACADEMICA',
  'DIRECTOR_DEPARTAMENTO',
  'CONSULTA_INSTITUCIONAL',
  'DIRECTOR_ESCUELA',
  'DIRECTOR_CARRERA',
  'INFRAESTRUCTURA',
  'BEDELIA',
  'HIGIENE_SEGURIDAD',
  'BIBLIOTECA',
];
const ROLES_ACADEMICA = [
  'AEA',
  'SECRETARIA_ACADEMICA',
  'DIRECTOR_DEPARTAMENTO',
  'CONSULTA_INSTITUCIONAL',
  'DIRECTOR_ESCUELA',
  'DIRECTOR_CARRERA',
  'INFRAESTRUCTURA',
  'BEDELIA',
];
const ROLES_DESIGNACIONES = [
  'AEA',
  'SECRETARIA_ACADEMICA',
  'DIRECTOR_DEPARTAMENTO',
  'CONSULTA_INSTITUCIONAL',
  'DIRECTOR_ESCUELA',
  'DIRECTOR_CARRERA',
];
const ROLES_ACREDITACION = [
  'AEA',
  'SECRETARIA_ACADEMICA',
  'DIRECTOR_ESCUELA',
  'DIRECTOR_CARRERA',
  'COMISION_AUTOEVALUACION',
  'DOCENTE',
  'INFRAESTRUCTURA',
  'BEDELIA',
  'HIGIENE_SEGURIDAD',
  'BIBLIOTECA',
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'login',
    title: `Acceso — ${APP_TITLE}`,
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'dashboard',
    title: `Inicio — ${APP_TITLE}`,
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'admin/users',
    title: `Usuarios, Roles y Permisos — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import('./features/admin/users/users').then((m) => m.UserManagement),
  },
  {
    path: 'admin/instituciones',
    title: `Estructura de la Institución — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/instituciones/institucion-list/institucion-list.component'
      ).then((m) => m.InstitucionListComponent),
  },
  {
    path: 'admin/instituciones/:id/editar',
    title: `Editar Institución — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/instituciones/institucion-register/institucion-register.component'
      ).then((m) => m.InstitucionRegisterComponent),
  },
  {
    path: 'admin/instituciones/nueva',
    title: `Registrar Institución — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/instituciones/institucion-register/institucion-register.component'
      ).then((m) => m.InstitucionRegisterComponent),
  },
  {
    path: 'admin/estructura',
    title: `Estructura de la Institución — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/estructura/panel-administracion/panel-administracion.component'
      ).then((m) => m.PanelAdministracionComponent),
  },
  {
    path: 'admin/unidades-academicas-coneau',
    title: `Unidades Académicas — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/estructura/unidades-academicas-coneau/unidades-academicas-coneau.component'
      ).then((m) => m.UnidadesAcademicasConeauComponent),
  },
  {
    path: 'admin/unidades-academicas',
    title: `Escuelas — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/estructura/unidades-academicas/unidades-academicas.component'
      ).then((m) => m.UnidadesAcademicasComponent),
  },
  {
    path: 'admin/sedes',
    title: `Sedes y Localizaciones — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/estructura/sedes/sedes.component'
      ).then((m) => m.SedesComponent),
  },
  {
    path: 'admin/carreras',
    title: `Carreras (Estructura) — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    data: { contexto: 'ESTRUCTURA' },
    loadComponent: () =>
      import(
        './features/estructura/carreras/carreras.component'
      ).then((m) => m.CarrerasComponent),
  },
  {
    path: 'admin/departamentos',
    title: `Departamentos Académicos — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard('AEA', 'SECRETARIA_ACADEMICA')],
    data: { contexto: 'ESTRUCTURA' },
    loadComponent: () =>
      import(
        './features/academica/academica-departamentos-parametros/academica-departamentos-parametros.component'
      ).then((m) => m.AcademicaDepartamentosParametrosComponent),
  },
  {
    path: 'institucion',
    title: `Gestión de la Institución — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_INSTITUCION)],
    loadComponent: () =>
      import(
        './features/institucion/panel-institucion/panel-institucion.component'
      ).then((m) => m.PanelInstitucionComponent),
  },
  {
    path: 'institucion/parametros-docentes',
    title: `Parámetros Cuerpo Académico — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_DESIGNACIONES)],
    data: { contexto: 'INSTITUCION' },
    loadComponent: () =>
      import(
        './features/academica/academica-departamentos-parametros/academica-departamentos-parametros.component'
      ).then((m) => m.AcademicaDepartamentosParametrosComponent),
  },
  {
    path: 'institucion/cuerpo-academico',
    title: `Cuerpo Académico Troncal — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_DESIGNACIONES)],
    loadComponent: () =>
      import(
        './features/academica/academica-cuerpo-academico/academica-cuerpo-academico.component'
      ).then((m) => m.AcademicaCuerpoAcademicoComponent),
  },
  {
    path: 'admin/infraestructura',
    title: `Infraestructura — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard('AEA', 'INFRAESTRUCTURA', 'BEDELIA', 'HIGIENE_SEGURIDAD')],
    data: { modoMaestro: true },
    loadComponent: () =>
      import(
        './features/autoevaluacion/infraestructura/infraestructura.component'
      ).then((m) => m.InfraestructuraComponent),
  },
  {
    path: 'admin/ambitos-practica',
    title: `Ámbitos de Práctica y Convenios — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/estructura/admin-ambitos-practica/admin-ambitos-practica.component'
      ).then((m) => m.AdminAmbitosPracticaComponent),
  },
  {
    path: 'academica',
    title: `Gestión Académica — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACADEMICA)],
    loadComponent: () =>
      import(
        './features/academica/panel-academica/panel-academica.component'
      ).then((m) => m.PanelAcademicaComponent),
  },
  {
    path: 'academica/carreras',
    title: `Carreras de Grado — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACADEMICA)],
    loadComponent: () =>
      import(
        './features/estructura/carreras/carreras.component'
      ).then((m) => m.CarrerasComponent),
  },
  {
    path: 'academica/estandares',
    title: `Estándares CONEAU — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACADEMICA)],
    loadComponent: () =>
      import(
        './features/academica/academica-estandares/academica-estandares.component'
      ).then((m) => m.AcademicaEstandaresComponent),
  },
  {
    path: 'academica/planes',
    title: `Planes de Estudio y Actividades Curriculares — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACADEMICA)],
    loadComponent: () =>
      import(
        './features/academica/academica-planes/academica-planes.component'
      ).then((m) => m.AcademicaPlanesComponent),
  },
  {
    path: 'academica/actividades',
    title: `Actividades Curriculares — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACADEMICA)],
    data: { vista: 'actividades' },
    loadComponent: () =>
      import(
        './features/academica/academica-planes/academica-planes.component'
      ).then((m) => m.AcademicaPlanesComponent),
  },
  {
    path: 'academica/departamentos-parametros',
    redirectTo: 'institucion/parametros-docentes',
    pathMatch: 'full',
  },
  {
    path: 'academica/cuerpo-academico',
    redirectTo: 'institucion/cuerpo-academico',
    pathMatch: 'full',
  },
  {
    path: 'designaciones',
    title: `Solicitudes de Designación Docente — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_DESIGNACIONES)],
    loadComponent: () =>
      import(
        './features/academica/academica-solicitudes-designacion/academica-solicitudes-designacion.component'
      ).then((m) => m.AcademicaSolicitudesDesignacionComponent),
  },
  {
    path: 'academica/solicitudes-designacion',
    redirectTo: 'designaciones',
    pathMatch: 'full',
  },
  {
    path: 'academica/reportes-designacion',
    title: `Reportes y Comparador de Designaciones — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_DESIGNACIONES)],
    data: { initialTab: 'REPORTES' },
    loadComponent: () =>
      import(
        './features/academica/academica-solicitudes-designacion/academica-solicitudes-designacion.component'
      ).then((m) => m.AcademicaSolicitudesDesignacionComponent),
  },
  {
    path: 'admin/convenios',
    title: `Convenios Institucionales (RG-007) — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/estructura/convenios/convenios.component'
      ).then((m) => m.ConveniosComponent),
  },
  {
    path: 'acreditacion/convocatorias',
    title: `Gestión de Convocatorias — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/convocatorias/convocatoria-list/convocatoria-list.component'
      ).then((m) => m.ConvocatoriaListComponent),
  },
  {
    path: 'acreditacion/convocatorias/nueva',
    title: `Iniciar Convocatoria — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ADMIN)],
    loadComponent: () =>
      import(
        './features/convocatorias/convocatoria-form/convocatoria-form.component'
      ).then((m) => m.ConvocatoriaFormComponent),
  },
  {
    path: 'acreditacion/convocatorias/:id',
    title: `Detalle de Convocatoria y Plan de Trabajo — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/convocatorias/convocatoria-detalle/convocatoria-detalle.component'
      ).then((m) => m.ConvocatoriaDetalleComponent),
  },
  {
    path: 'acreditacion/convocatorias/:id/normativa',
    title: `Gestión de Normativa de Carrera — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/normativa/normativa-detalle/normativa-detalle.component'
      ).then((m) => m.NormativaDetalleComponent),
  },
  {
    path: 'autoevaluacion',
    pathMatch: 'full',
    title: `Autoevaluación de la Carrera — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/autoevaluacion/convocatorias-hub/autoevaluacion-convocatorias-hub.component'
      ).then((m) => m.AutoevaluacionConvocatoriasHubComponent),
  },
  {
    path: 'autoevaluacion/infraestructura',
    title: `Infraestructura, Equipamiento y Biblioteca — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/autoevaluacion/infraestructura/infraestructura.component'
      ).then((m) => m.InfraestructuraComponent),
  },
  {
    path: 'autoevaluacion/ambitos-formacion',
    title: `Ámbitos de Formación Práctica (RG-006) — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/autoevaluacion/ambitos-practica/ambitos-practica.component'
      ).then((m) => m.AmbitosPracticaComponent),
  },
  {
    path: 'autoevaluacion/estructura-curricular',
    title: `Estructura Curricular y Programas Analíticos (FT-001) — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/autoevaluacion/estructura-curricular/estructura-curricular.component'
      ).then((m) => m.EstructuraCurricularComponent),
  },
  {
    path: 'autoevaluacion/cuerpo-academico',
    title: `Cuerpo Académico (RG-010) — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/autoevaluacion/cuerpo-academico/autoevaluacion-cuerpo-academico.component'
      ).then((m) => m.AutoevaluacionCuerpoAcademicoComponent),
  },
  {
    path: 'autoevaluacion/historial',
    title: `Historial de Movimientos — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/autoevaluacion/historial/autoevaluacion-historial.component'
      ).then((m) => m.AutoevaluacionHistorialComponent),
  },
  {
    path: 'autoevaluacion/:dimension',
    title: `Autoevaluación de la Carrera — ${APP_TITLE}`,
    canActivate: [authGuard, roleGuard(...ROLES_ACREDITACION)],
    loadComponent: () =>
      import(
        './features/autoevaluacion/dimension-detalle/dimension-detalle.component'
      ).then((m) => m.DimensionDetalleComponent),
  },
  {
    path: 'datos-centrales',
    redirectTo: 'academica/planes',
    pathMatch: 'full',
  },
  { path: '**', redirectTo: 'dashboard' },
];
