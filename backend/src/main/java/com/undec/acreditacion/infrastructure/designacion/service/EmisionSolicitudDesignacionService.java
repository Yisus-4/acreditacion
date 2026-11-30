package com.undec.acreditacion.infrastructure.designacion.service;

import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.undec.acreditacion.domain.entities.EstadoItemDesignacion;
import com.undec.acreditacion.domain.entities.ModalidadParticipacionDocente;
import com.undec.acreditacion.infrastructure.designacion.dto.AsignacionCurricularPeriodoDto;
import com.undec.acreditacion.infrastructure.designacion.dto.CambioSolicitudDesignacionDto;
import com.undec.acreditacion.infrastructure.designacion.dto.DesignacionDocenteItemDto;
import com.undec.acreditacion.infrastructure.designacion.dto.SolicitudDesignacionDetalleDto;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class EmisionSolicitudDesignacionService {

    private static final DateTimeFormatter FMT_FECHA =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(ZoneId.of("America/Argentina/Buenos_Aires"));
    private static final Color COLOR_UNDEC = new Color(107, 76, 91);
    private static final Color COLOR_FILA_ALT = new Color(248, 245, 247);

    private final SolicitudDesignacionService solicitudDesignacionService;

    public EmisionSolicitudDesignacionService(SolicitudDesignacionService solicitudDesignacionService) {
        this.solicitudDesignacionService = Objects.requireNonNull(solicitudDesignacionService);
    }

    @Transactional(readOnly = true)
    public byte[] generarPdfSolicitud(UUID solicitudId) {
        SolicitudDesignacionDetalleDto det = solicitudDesignacionService.obtenerDetalleSolicitud(solicitudId);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4.rotate(), 24, 24, 28, 28);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font fTitulo = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, COLOR_UNDEC);
            Font fSubtitulo = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.DARK_GRAY);
            Font fMeta = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.DARK_GRAY);
            Font fTh = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, Color.WHITE);
            Font fTd = FontFactory.getFont(FontFactory.HELVETICA, 7.5f, Color.BLACK);
            Font fTdMuted = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 7.5f, Color.GRAY);

            Paragraph titulo = new Paragraph(
                    "UNIVERSIDAD NACIONAL DE CHILECITO — SOLICITUD DE DESIGNACIÓN Y ASIGNACIÓN DOCENTE", fTitulo);
            titulo.setSpacingAfter(4);
            doc.add(titulo);

            Paragraph sub = new Paragraph(
                    det.departamentoDenominacion() + " (" + det.departamentoCodigo() + ")  |  "
                            + det.periodoDenominacion() + " (" + det.periodoAnio() + ")", fSubtitulo);
            sub.setSpacingAfter(4);
            doc.add(sub);

            String fechaEmisionStr = det.fechaEmision() != null ? FMT_FECHA.format(det.fechaEmision()) : "Sin emitir aún (Borrador)";
            Paragraph meta = new Paragraph(
                    "Tipo: " + det.tipoSolicitud()
                            + "   |   Estado: " + det.estado()
                            + "   |   Fecha de emisión: " + fechaEmisionStr
                            + "   |   Generado: " + FMT_FECHA.format(Instant.now()), fMeta);
            meta.setSpacingAfter(8);
            doc.add(meta);

            if (det.observacionesDepartamento() != null) {
                Paragraph obs = new Paragraph("Observaciones del Departamento: " + det.observacionesDepartamento(), fMeta);
                obs.setSpacingAfter(4);
                doc.add(obs);
            }
            if (det.observacionesSga() != null) {
                Paragraph obsSga = new Paragraph("Dictamen / Observaciones SGA: " + det.observacionesSga(), fMeta);
                obsSga.setSpacingAfter(8);
                doc.add(obsSga);
            }

            PdfPTable table = new PdfPTable(new float[]{2.2f, 1.5f, 1.0f, 1.1f, 0.7f, 0.6f, 0.55f, 0.55f, 0.55f, 0.55f, 0.55f, 0.85f, 3.0f});
            table.setWidthPercentage(100);
            table.setHeaderRows(1);

            String[] headers = {
                    "Docente (DNI / Legajo / Mapuche)", "Cargo / Tipo", "Dedicación", "Estado",
                    "Cla.", "Inv.", "Ext.", "Ges.", "Tes.", "Otr.", "Tot.", "Sin Dist.",
                    "Asignaturas (Clases vs. Solo Finales)"
            };
            for (String h : headers) {
                PdfPCell c = new PdfPCell(new Phrase(h, fTh));
                c.setBackgroundColor(COLOR_UNDEC);
                c.setPadding(4);
                c.setHorizontalAlignment(Element.ALIGN_CENTER);
                table.addCell(c);
            }

            int idx = 0;
            int totalActivas = 0;
            int totalHorasDedicacion = 0;
            int totalAlertas = 0;

            for (DesignacionDocenteItemDto item : det.designaciones()) {
                boolean excluido = item.estadoItem() == EstadoItemDesignacion.EXCLUIDO;
                if (!excluido) {
                    totalActivas++;
                    totalHorasDedicacion += safe(item.horasDedicacion());
                    if (item.tieneAlertaHorasSinDistribuir()) {
                        totalAlertas++;
                    }
                }
                Font fRow = excluido ? fTdMuted : fTd;
                Color bg = (idx++ % 2 == 1) ? COLOR_FILA_ALT : Color.WHITE;

                String docInfo = item.docenteApellido() + ", " + item.docenteNombre()
                        + "\nDNI " + item.docenteDni()
                        + (item.docenteLegajo() != null ? " · Leg. " + item.docenteLegajo() : "")
                        + (item.nroDesignacionMapuche() != null ? " · Mapuche: " + item.nroDesignacionMapuche() : "")
                        + "\n(Período: " + item.totalHorasDocentePeriodo() + "/50 hs)";

                String cargoInfo = item.cargoNombre() + "\n" + item.tipoDesignacionNombre();
                String dedInfo = item.dedicacionNombre() + "\n(" + safe(item.horasDedicacion()) + " hs/sem)";
                String asigsStr = formatearAsignaturas(item);

                addPdfCell(table, docInfo, fRow, bg, Element.ALIGN_LEFT);
                addPdfCell(table, cargoInfo, fRow, bg, Element.ALIGN_LEFT);
                addPdfCell(table, dedInfo, fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, item.estadoItem().name(), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, String.valueOf(safe(item.horasClases())), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, String.valueOf(safe(item.horasInvestigacion())), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, String.valueOf(safe(item.horasExtension())), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, String.valueOf(safe(item.horasGestion())), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, String.valueOf(safe(item.horasDireccionTesis())), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, String.valueOf(safe(item.horasOtras())), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, String.valueOf(item.totalHorasDistribuidas()), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, excluido ? "—" : String.valueOf(item.horasSinDistribuir()), fRow, bg, Element.ALIGN_CENTER);
                addPdfCell(table, asigsStr, fRow, bg, Element.ALIGN_LEFT);
            }

            doc.add(table);

            Paragraph resumen = new Paragraph(
                    "\nResumen: " + totalActivas + " designación(es) activa(s)  |  Carga horaria dedicada total: "
                            + totalHorasDedicacion + " hs/sem  |  Alertas de horas sin distribuir: " + totalAlertas,
                    fSubtitulo);
            doc.add(resumen);

            Paragraph firmas = new Paragraph(
                    "\n\n________________________________________                    ________________________________________\n"
                            + "      Firma Dirección de Departamento                                    Firma Secretaría de Gestión Académica (SGA)",
                    fMeta);
            firmas.setAlignment(Element.ALIGN_CENTER);
            doc.add(firmas);

            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Error al generar el PDF de la solicitud de designación: " + e.getMessage(), e);
        }
    }

    @Transactional(readOnly = true)
    public byte[] generarExcelSolicitud(UUID solicitudId) {
        SolicitudDesignacionDetalleDto det = solicitudDesignacionService.obtenerDetalleSolicitud(solicitudId);
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            CellStyle headerStyle = wb.createCellStyle();
            XSSFFont headerFont = wb.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.PLUM.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            // Hoja 1: Designaciones
            Sheet sDesig = wb.createSheet("Designaciones");
            String[] colsDesig = {
                    "Departamento", "Período", "Tipo Solicitud", "Estado Solicitud",
                    "Apellido y Nombre", "DNI", "Legajo", "Nro Mapuche",
                    "Cargo", "Dedicación", "Hs Dedicación", "Tipo Designación", "Estado Ítem",
                    "Hs Clases", "Hs Investigación", "Hs Extensión", "Hs Gestión",
                    "Hs Dirección Tesis/TF", "Hs Otras", "Total Distribuido", "Hs Sin Distribuir",
                    "Acumulado Docente Período (RN02)", "Asignaturas (Clases vs. Finales)"
            };
            Row h1 = sDesig.createRow(0);
            for (int i = 0; i < colsDesig.length; i++) {
                var cell = h1.createCell(i);
                cell.setCellValue(colsDesig[i]);
                cell.setCellStyle(headerStyle);
            }
            int r1 = 1;
            for (DesignacionDocenteItemDto item : det.designaciones()) {
                Row row = sDesig.createRow(r1++);
                int c = 0;
                row.createCell(c++).setCellValue(det.departamentoDenominacion());
                row.createCell(c++).setCellValue(det.periodoDenominacion() + " (" + det.periodoAnio() + ")");
                row.createCell(c++).setCellValue(det.tipoSolicitud().name());
                row.createCell(c++).setCellValue(det.estado().name());
                row.createCell(c++).setCellValue(item.docenteApellido() + ", " + item.docenteNombre());
                row.createCell(c++).setCellValue(item.docenteDni());
                row.createCell(c++).setCellValue(nvl(item.docenteLegajo()));
                row.createCell(c++).setCellValue(nvl(item.nroDesignacionMapuche()));
                row.createCell(c++).setCellValue(item.cargoNombre());
                row.createCell(c++).setCellValue(item.dedicacionNombre());
                row.createCell(c++).setCellValue(safe(item.horasDedicacion()));
                row.createCell(c++).setCellValue(item.tipoDesignacionNombre());
                row.createCell(c++).setCellValue(item.estadoItem().name());
                row.createCell(c++).setCellValue(safe(item.horasClases()));
                row.createCell(c++).setCellValue(safe(item.horasInvestigacion()));
                row.createCell(c++).setCellValue(safe(item.horasExtension()));
                row.createCell(c++).setCellValue(safe(item.horasGestion()));
                row.createCell(c++).setCellValue(safe(item.horasDireccionTesis()));
                row.createCell(c++).setCellValue(safe(item.horasOtras()));
                row.createCell(c++).setCellValue(item.totalHorasDistribuidas());
                row.createCell(c++).setCellValue(item.horasSinDistribuir());
                row.createCell(c++).setCellValue(item.totalHorasDocentePeriodo());
                row.createCell(c).setCellValue(formatearAsignaturas(item));
            }
            for (int i = 0; i < colsDesig.length; i++) {
                sDesig.autoSizeColumn(i);
            }

            // Hoja 2: Asignaciones_Curriculares
            Sheet sAsig = wb.createSheet("Asignaciones_Curriculares");
            String[] colsAsig = {
                    "Docente", "DNI", "Cargo", "Carrera", "Plan de Estudio", "Vigencia Plan",
                    "Modalidad Participación (RF06.4)", "Asignatura", "Estado Asignatura (RN09)", "Hs Asignadas"
            };
            Row h2 = sAsig.createRow(0);
            for (int i = 0; i < colsAsig.length; i++) {
                var cell = h2.createCell(i);
                cell.setCellValue(colsAsig[i]);
                cell.setCellStyle(headerStyle);
            }
            int r2 = 1;
            for (DesignacionDocenteItemDto item : det.designaciones()) {
                for (AsignacionCurricularPeriodoDto a : item.asignaciones()) {
                    Row row = sAsig.createRow(r2++);
                    int c = 0;
                    row.createCell(c++).setCellValue(item.docenteApellido() + ", " + item.docenteNombre());
                    row.createCell(c++).setCellValue(item.docenteDni());
                    row.createCell(c++).setCellValue(item.cargoNombre());
                    row.createCell(c++).setCellValue(a.carreraNombre());
                    row.createCell(c++).setCellValue(a.planEstudioNombre());
                    row.createCell(c++).setCellValue(a.planEstadoVigencia() != null ? a.planEstadoVigencia().name() : "");
                    row.createCell(c++).setCellValue(etiquetaModalidad(a.modalidadParticipacion()));
                    row.createCell(c++).setCellValue(a.actividadNombre());
                    row.createCell(c++).setCellValue(a.actividadEstadoDictado() != null ? a.actividadEstadoDictado().name() : "");
                    row.createCell(c).setCellValue(a.horasAsignadas() != null ? a.horasAsignadas() : 0);
                }
            }
            for (int i = 0; i < colsAsig.length; i++) {
                sAsig.autoSizeColumn(i);
            }

            // Hoja 3: Auditoria_Cambios
            Sheet sAud = wb.createSheet("Auditoria_Cambios");
            String[] colsAud = {"Fecha y Hora", "Usuario", "Evento", "Campo", "Valor Anterior", "Valor Nuevo", "Motivo"};
            Row h3 = sAud.createRow(0);
            for (int i = 0; i < colsAud.length; i++) {
                var cell = h3.createCell(i);
                cell.setCellValue(colsAud[i]);
                cell.setCellStyle(headerStyle);
            }
            int r3 = 1;
            for (CambioSolicitudDesignacionDto ch : det.historialCambios()) {
                Row row = sAud.createRow(r3++);
                int c = 0;
                row.createCell(c++).setCellValue(ch.fechaCambio() != null ? FMT_FECHA.format(ch.fechaCambio()) : "");
                row.createCell(c++).setCellValue(nvl(ch.usuarioNombre()));
                row.createCell(c++).setCellValue(ch.tipoEvento() != null ? ch.tipoEvento().name() : "");
                row.createCell(c++).setCellValue(nvl(ch.campoModificado()));
                row.createCell(c++).setCellValue(nvl(ch.valorAnterior()));
                row.createCell(c++).setCellValue(nvl(ch.valorNuevo()));
                row.createCell(c).setCellValue(nvl(ch.motivo()));
            }
            for (int i = 0; i < colsAud.length; i++) {
                sAud.autoSizeColumn(i);
            }

            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Error al generar el Excel de la solicitud de designación: " + e.getMessage(), e);
        }
    }

    private static void addPdfCell(PdfPTable table, String text, Font font, Color bg, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(text != null ? text : "", font));
        cell.setBackgroundColor(bg);
        cell.setPadding(3.5f);
        cell.setHorizontalAlignment(align);
        cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        table.addCell(cell);
    }

    private static String formatearAsignaturas(DesignacionDocenteItemDto item) {
        if (item.asignaciones() == null || item.asignaciones().isEmpty()) {
            return "Sin asignaturas";
        }
        return item.asignaciones().stream()
                .map(a -> "[" + (a.modalidadParticipacion() == ModalidadParticipacionDocente.DESARROLLO_CLASES ? "Clases" : "Solo Finales") + "] "
                        + a.actividadNombre() + " (" + (a.carreraSigla() != null ? a.carreraSigla() : a.carreraNombre())
                        + " · " + a.planEstudioNombre()
                        + (a.horasAsignadas() != null ? " · " + a.horasAsignadas() + "h" : "") + ")")
                .collect(Collectors.joining("; "));
    }

    private static String etiquetaModalidad(ModalidadParticipacionDocente mod) {
        if (mod == ModalidadParticipacionDocente.EVALUACION_FINALES) {
            return "Solo Exámenes Finales";
        }
        return "Desarrollo de Clases";
    }

    private static int safe(Integer v) {
        return v != null ? v : 0;
    }

    private static String nvl(String s) {
        return s != null ? s : "";
    }
}
