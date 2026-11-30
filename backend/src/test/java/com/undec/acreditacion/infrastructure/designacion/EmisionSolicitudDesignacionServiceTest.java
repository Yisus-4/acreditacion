package com.undec.acreditacion.infrastructure.designacion;

import com.undec.acreditacion.domain.entities.*;
import com.undec.acreditacion.infrastructure.designacion.dto.*;
import com.undec.acreditacion.infrastructure.designacion.service.EmisionSolicitudDesignacionService;
import com.undec.acreditacion.infrastructure.designacion.service.SolicitudDesignacionService;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmisionSolicitudDesignacionServiceTest {

    @Mock
    private SolicitudDesignacionService solicitudDesignacionService;

    private EmisionSolicitudDesignacionService emisionService;
    private UUID solicitudId;
    private SolicitudDesignacionDetalleDto detalle;

    @BeforeEach
    void setUp() {
        emisionService = new EmisionSolicitudDesignacionService(solicitudDesignacionService);
        solicitudId = UUID.randomUUID();
        UUID deptoId = UUID.randomUUID();
        UUID periodoId = UUID.randomUUID();
        UUID desigId = UUID.randomUUID();

        AsignacionCurricularPeriodoDto asigClases = new AsignacionCurricularPeriodoDto(
                UUID.randomUUID(), UUID.randomUUID(), "Ingeniería en Agrimensura", "AGRI",
                UUID.randomUUID(), "Plan 2020", EstadoVigenciaPlan.VIGENTE,
                UUID.randomUUID(), "MAT-1", "Álgebra I", EstadoDictadoActividad.ACTIVA,
                4, ModalidadParticipacionDocente.DESARROLLO_CLASES, 4, null
        );
        AsignacionCurricularPeriodoDto asigFinales = new AsignacionCurricularPeriodoDto(
                UUID.randomUUID(), UUID.randomUUID(), "Ingeniería en Agrimensura", "AGRI",
                UUID.randomUUID(), "Plan 2012", EstadoVigenciaPlan.NO_VIGENTE,
                UUID.randomUUID(), "FIS-1", "Física I", EstadoDictadoActividad.SOLO_EXAMENES_FINALES,
                4, ModalidadParticipacionDocente.EVALUACION_FINALES, 2, "Mesa de examen"
        );

        DesignacionDocenteItemDto item = new DesignacionDocenteItemDto(
                desigId, solicitudId, null, UUID.randomUUID(), "30111222", "LEG-100",
                "Claramonte", "Amadeo", UUID.randomUUID(), "ADJUNTO", "Profesor Adjunto",
                UUID.randomUUID(), "EXCLUSIVA", "Exclusiva", 40,
                UUID.randomUUID(), "REGULAR_RENTADO", "Regular Rentado", "MAP-77",
                EstadoItemDesignacion.NUEVO, 16, 12, 4, 4, 2, 2, 40, 0, false, 40,
                null, List.of(asigClases, asigFinales)
        );

        CambioSolicitudDesignacionDto cambio = new CambioSolicitudDesignacionDto(
                UUID.randomUUID(), solicitudId, desigId, TipoEventoSolicitudDesignacion.CREACION,
                "estado", null, "BORRADOR (ANUAL)", "Inicio de ciclo", UUID.randomUUID(), "dir.cyt", Instant.now()
        );

        detalle = new SolicitudDesignacionDetalleDto(
                solicitudId, null, deptoId, "CBASICAS", "Departamento de Ciencias Básicas y Tecnológicas",
                periodoId, "2026", "Ciclo Lectivo 2026", 2026,
                TipoSolicitudDesignacion.ANUAL, EstadoSolicitudDesignacion.APROBADA, false,
                "Propuesta anual 2026", "Aprobada por SGA", Instant.now(), Instant.now(), Instant.now(),
                List.of(item), List.of(cambio)
        );
    }

    @Test
    void generarPdfSolicitud_produceDocumentoPdfValidoConContenido() {
        when(solicitudDesignacionService.obtenerDetalleSolicitud(solicitudId)).thenReturn(detalle);

        byte[] pdf = emisionService.generarPdfSolicitud(solicitudId);

        assertNotNull(pdf);
        assertTrue(pdf.length > 1000, "El PDF generado debe tener contenido sustancial");
        String header = new String(pdf, 0, 5, StandardCharsets.US_ASCII);
        assertEquals("%PDF-", header, "Debe comenzar con la cabecera estándar PDF");
    }

    @Test
    void generarExcelSolicitud_produceLibroConTresHojasYDatosRF10() throws Exception {
        when(solicitudDesignacionService.obtenerDetalleSolicitud(solicitudId)).thenReturn(detalle);

        byte[] xlsx = emisionService.generarExcelSolicitud(solicitudId);

        assertNotNull(xlsx);
        try (XSSFWorkbook wb = new XSSFWorkbook(new ByteArrayInputStream(xlsx))) {
            assertEquals(3, wb.getNumberOfSheets());
            assertEquals("Designaciones", wb.getSheetAt(0).getSheetName());
            assertEquals("Asignaciones_Curriculares", wb.getSheetAt(1).getSheetName());
            assertEquals("Auditoria_Cambios", wb.getSheetAt(2).getSheetName());

            // Verificar que la hoja Asignaciones tiene encabezado + 2 filas (Clases y Solo Finales)
            assertEquals(2, wb.getSheet("Asignaciones_Curriculares").getLastRowNum());
            String modalidadFila1 = wb.getSheet("Asignaciones_Curriculares").getRow(1).getCell(6).getStringCellValue();
            String modalidadFila2 = wb.getSheet("Asignaciones_Curriculares").getRow(2).getCell(6).getStringCellValue();
            assertTrue(modalidadFila1.contains("Clases"));
            assertTrue(modalidadFila2.contains("Finales"));
        }
    }
}
