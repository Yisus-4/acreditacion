import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Auth } from '../../../core/auth/auth';
import {
  EstructuraService,
  SedeLocalizacionResponse,
  TituloTroncalResponse,
  UnidadAcademicaConeauResponse,
  UnidadAcademicaResponse,
} from '../../../core/estructura/estructura.service';
import { CarrerasComponent } from './carreras.component';

describe('CarrerasComponent (CONEAU)', () => {
  const ua1: UnidadAcademicaConeauResponse = {
    id: 'ua-coneau-1',
    institucionId: 'inst-1',
    denominacion: 'Unidad Académica 1',
    activa: true,
    cantidadSedes: 1,
    creadoEn: '2026-01-01T00:00:00Z',
    actualizadoEn: '2026-01-01T00:00:00Z',
  };

  const ua2: UnidadAcademicaConeauResponse = {
    id: 'ua-coneau-2',
    institucionId: 'inst-1',
    denominacion: 'Unidad Académica 2',
    activa: true,
    cantidadSedes: 1,
    creadoEn: '2026-01-01T00:00:00Z',
    actualizadoEn: '2026-01-01T00:00:00Z',
  };

  const escuelas: UnidadAcademicaResponse[] = [
    {
      id: 'esc-1',
      institucionId: 'inst-1',
      nombre: 'Escuela de Ingeniería',
      sigla: 'EI',
      activo: true,
      creadoEn: '2026-01-01T00:00:00Z',
      actualizadoEn: '2026-01-01T00:00:00Z',
    },
  ];

  const sedes: SedeLocalizacionResponse[] = [
    {
      id: 'sede-1',
      institucionId: 'inst-1',
      unidadAcademicaId: 'ua-coneau-1',
      unidadAcademicaDenominacion: 'Unidad Académica 1',
      nombre: 'Campus Los Sarmientos',
      calle: 'Ruta Los Sarmientos',
      numero: 'Km 2',
      codigoPostal: '5360',
      provinciaId: 1,
      departamentoId: 1,
      localidadId: 1,
      esPropia: true,
      activo: true,
      direccionCompleta: 'Ruta Los Sarmientos Km 2',
      creadoEn: '2026-01-01T00:00:00Z',
      actualizadoEn: '2026-01-01T00:00:00Z',
    },
    {
      id: 'sede-2',
      institucionId: 'inst-1',
      unidadAcademicaId: 'ua-coneau-2',
      unidadAcademicaDenominacion: 'Unidad Académica 2',
      nombre: 'Sede Anexo Norte',
      calle: 'Av. San Martín',
      numero: '100',
      codigoPostal: '5360',
      provinciaId: 1,
      departamentoId: 1,
      localidadId: 1,
      esPropia: true,
      activo: true,
      direccionCompleta: 'Av. San Martín 100',
      creadoEn: '2026-01-01T00:00:00Z',
      actualizadoEn: '2026-01-01T00:00:00Z',
    },
  ];

  const titulosTroncales: TituloTroncalResponse[] = [
    {
      id: 'tt-1',
      codigo: 'ING_SISTEMAS',
      denominacion: 'Ingeniero en Sistemas',
      activo: true,
    },
  ];

  function crearFixture() {
    const estructuraServiceMock = {
      listarUnidadesAcademicasConeau: vi.fn().mockReturnValue(of([ua1, ua2])),
      listarUnidadesAcademicas: vi.fn().mockReturnValue(of(escuelas)),
      listarSedes: vi.fn().mockReturnValue(of(sedes)),
      listarTitulosTroncales: vi.fn().mockReturnValue(of(titulosTroncales)),
      listarCarreras: vi.fn().mockReturnValue(of([])),
      crearTituloTroncal: vi.fn().mockReturnValue(
        of({
          id: 'tt-2',
          codigo: 'LIC_BIOQUIMICA',
          denominacion: 'Licenciado en Bioquímica',
          activo: true,
        }),
      ),
      crearCarrera: vi.fn().mockReturnValue(of({})),
      actualizarCarrera: vi.fn().mockReturnValue(of({})),
      cambiarEstadoCarrera: vi.fn().mockReturnValue(of({})),
      eliminarCarrera: vi.fn().mockReturnValue(of(void 0)),
    };

    const authMock = {
      hasRole: vi.fn().mockReturnValue(true),
    };

    TestBed.configureTestingModule({
      imports: [CarrerasComponent],
      providers: [
        { provide: EstructuraService, useValue: estructuraServiceMock },
        { provide: Auth, useValue: authMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: { contexto: 'ESTRUCTURA' } },
            queryParamMap: of(convertToParamMap({})),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(CarrerasComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, estructuraServiceMock };
  }

  it('debeFiltrarSedesDisponiblesPorUnidadAcademicaConeauSeleccionada', () => {
    const { component } = crearFixture();

    component.onUnidadAcademicaConeauChange('ua-coneau-1');
    expect(component.sedesFiltradasPorUa().map((s) => s.id)).toEqual(['sede-1']);

    component.toggleSede('sede-1');
    expect(component.isSedeSelected('sede-1')).toBe(true);

    // Al cambiar a UA-2, la selección inválida (sede-1) debe limpiarse automáticamente
    component.onUnidadAcademicaConeauChange('ua-coneau-2');
    expect(component.sedesFiltradasPorUa().map((s) => s.id)).toEqual(['sede-2']);
    expect(component.isSedeSelected('sede-1')).toBe(false);
  });

  it('debeOfrecerLosSeisTiposDeCarreraYEstadosConeau', () => {
    const { component } = crearFixture();

    expect(component.tiposCarreraOpciones.map((o) => o.value)).toEqual([
      'PREGRADO',
      'TERCIARIO',
      'GRADO',
      'ESPECIALIZACION',
      'MAESTRIA',
      'DOCTORADO',
    ]);
    expect(component.tiposCarreraOpciones.map((o) => o.label)).toEqual([
      'Pregrado',
      'Terciario',
      'Grado',
      'Especialización',
      'Maestría',
      'Doctorado',
    ]);

    expect(component.estadosCarreraOpciones.map((o) => o.label)).toEqual([
      'Carrera en funcionamiento',
      'Carrera nueva (proyecto)',
    ]);

    expect(component.modalidadesCarreraOpciones.map((o) => o.value)).toEqual([
      'PRESENCIAL',
      'DISTANCIA',
    ]);
    expect(component.modalidadesCarreraOpciones.map((o) => o.label)).toEqual([
      'Presencial',
      'A distancia',
    ]);
  });
});
