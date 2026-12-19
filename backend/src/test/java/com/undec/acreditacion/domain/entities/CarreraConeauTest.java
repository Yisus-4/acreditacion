package com.undec.acreditacion.domain.entities;

import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.estructura.dto.CarreraResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CarreraConeauTest {

    @Test
    @DisplayName("Debe aceptar los seis tipos de carrera CONEAU sin restringir a GRADO")
    void debeAceptarLosSeisTiposDeCarreraConeau() {
        UUID escuelaId = UUID.randomUUID();
        UUID uaConeauId = UUID.randomUUID();
        UUID tituloTroncalId = UUID.randomUUID();

        for (TipoCarrera tipo : TipoCarrera.values()) {
            Carrera carrera = Carrera.registrarConeau(
                    uaConeauId,
                    escuelaId,
                    "Carrera " + tipo.name(),
                    tipo.name().substring(0, 3),
                    tipo,
                    null,
                    ModalidadCarrera.PRESENCIAL,
                    EstadoCarrera.EN_FUNCIONAMIENTO,
                    "Título " + tipo.name(),
                    tituloTroncalId,
                    "Título intermedio",
                    "RM 123/2025",
                    4,
                    6,
                    2018,
                    2020,
                    "Descripción CONEAU",
                    List.of()
            );

            assertNotNull(carrera.getId());
            assertEquals(tipo, carrera.getTipoCarrera());
            assertEquals(tipo.name(), carrera.getNivel());
            assertEquals("Sin especificar", carrera.getAreaDisciplinaria());
        }
        assertEquals(6, TipoCarrera.values().length);
    }

    @Test
    @DisplayName("Debe validar duracionMeses entre 0 y 11 y anioInicio mayor o igual a anioCreacion")
    void debeValidarDuracionMesesEntreCeroYOnceYAnioInicioMayorOIgualACreacion() {
        UUID escuelaId = UUID.randomUUID();

        assertThrows(DomainValidationException.class, () ->
                Carrera.registrarConeau(
                        null,
                        escuelaId,
                        "Ingeniería en Sistemas",
                        "ISI",
                        TipoCarrera.GRADO,
                        "Ingeniería",
                        ModalidadCarrera.PRESENCIAL,
                        EstadoCarrera.EN_FUNCIONAMIENTO,
                        "Ingeniero en Sistemas",
                        null,
                        null,
                        null,
                        5,
                        12,
                        2010,
                        2012,
                        null,
                        List.of()
                )
        );

        assertThrows(DomainValidationException.class, () ->
                Carrera.registrarConeau(
                        null,
                        escuelaId,
                        "Ingeniería en Sistemas",
                        "ISI",
                        TipoCarrera.GRADO,
                        "Ingeniería",
                        ModalidadCarrera.PRESENCIAL,
                        EstadoCarrera.EN_FUNCIONAMIENTO,
                        "Ingeniero en Sistemas",
                        null,
                        null,
                        null,
                        5,
                        -1,
                        2010,
                        2012,
                        null,
                        List.of()
                )
        );

        assertThrows(DomainValidationException.class, () ->
                Carrera.registrarConeau(
                        null,
                        escuelaId,
                        "Ingeniería en Sistemas",
                        "ISI",
                        TipoCarrera.GRADO,
                        "Ingeniería",
                        ModalidadCarrera.PRESENCIAL,
                        EstadoCarrera.EN_FUNCIONAMIENTO,
                        "Ingeniero en Sistemas",
                        null,
                        null,
                        null,
                        5,
                        6,
                        2024,
                        2023,
                        null,
                        List.of()
                )
        );
    }

    @Test
    @DisplayName("Debe persistir ida y vuelta de título troncal, intermedio y resolución ministerial")
    void debePersistirTituloTroncalIntermedioYResolucionMinisterial() {
        UUID id = UUID.randomUUID();
        UUID uaConeauId = UUID.randomUUID();
        UUID escuelaId = UUID.randomUUID();
        UUID tituloTroncalId = UUID.randomUUID();
        UUID sedeId = UUID.randomUUID();
        Instant now = Instant.now();

        Carrera carrera = Carrera.rehydrateConeau(
                id,
                uaConeauId,
                "Universidad Nacional de Chilecito",
                escuelaId,
                "Licenciatura en Sistemas",
                "LSI",
                TipoCarrera.MAESTRIA,
                "Ciencias Aplicadas",
                ModalidadCarrera.DISTANCIA,
                EstadoCarrera.NUEVA,
                "Magíster en Sistemas",
                tituloTroncalId,
                "Ingeniero en Sistemas",
                "Analista Programador",
                "RM 987/2026",
                2,
                6,
                2025,
                2026,
                "Proyecto de maestría",
                true,
                now,
                now,
                List.of(sedeId)
        );

        assertEquals(uaConeauId, carrera.getUnidadAcademicaConeauId());
        assertEquals("Universidad Nacional de Chilecito", carrera.getUnidadAcademicaConeauNombre());
        assertEquals(escuelaId, carrera.getUnidadAcademicaId());
        assertEquals(TipoCarrera.MAESTRIA, carrera.getTipoCarrera());
        assertEquals("MAESTRIA", carrera.getNivel());
        assertEquals(tituloTroncalId, carrera.getTituloTroncalId());
        assertEquals("Ingeniero en Sistemas", carrera.getTituloTroncalNombre());
        assertEquals("Analista Programador", carrera.getTituloIntermedio());
        assertEquals("RM 987/2026", carrera.getNroResolucionMinisterial());
        assertEquals(2, carrera.getDuracionAnios());
        assertEquals(6, carrera.getDuracionMeses());
        assertEquals(2025, carrera.getAnioCreacion());
        assertEquals(2026, carrera.getAnioInicio());

        CarreraResponse response = CarreraResponse.fromDomain(carrera);
        assertEquals(uaConeauId, response.unidadAcademicaConeauId());
        assertEquals("Universidad Nacional de Chilecito", response.unidadAcademicaConeauNombre());
        assertEquals(escuelaId, response.escuelaId());
        assertEquals("MAESTRIA", response.tipoCarrera());
        assertEquals(tituloTroncalId, response.tituloTroncalId());
        assertEquals("Ingeniero en Sistemas", response.tituloTroncalNombre());
        assertEquals("Analista Programador", response.tituloIntermedio());
        assertEquals("RM 987/2026", response.nroResolucionMinisterial());
        assertEquals(6, response.duracionMeses());
        assertEquals(2025, response.anioCreacion());
        assertEquals(2026, response.anioInicio());
    }
}
