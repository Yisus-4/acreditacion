package com.undec.acreditacion.infrastructure.web;

import com.undec.acreditacion.application.input.CompletarActividadCommand;
import com.undec.acreditacion.application.input.CompletarActividadInformarProcesoUseCase;
import com.undec.acreditacion.application.output.UserRepository;
import com.undec.acreditacion.domain.entities.ActividadPlanTrabajo;
import com.undec.acreditacion.domain.entities.AreaInformadaProceso;
import com.undec.acreditacion.domain.entities.DocumentacionRemitidaProceso;
import com.undec.acreditacion.domain.entities.DocumentoAcreditacion;
import com.undec.acreditacion.domain.entities.PlanTrabajo;
import com.undec.acreditacion.domain.entities.SolicitudNormativaCarrera;
import com.undec.acreditacion.domain.entities.TipoDocumentoAcreditacion;
import com.undec.acreditacion.domain.entities.User;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.exceptions.ResourceNotFoundException;
import com.undec.acreditacion.domain.ports.DocumentoAcreditacionRepositoryPort;
import com.undec.acreditacion.domain.ports.PlanTrabajoRepositoryPort;
import com.undec.acreditacion.domain.ports.RegistroConformacionCaRepositoryPort;
import com.undec.acreditacion.domain.ports.RegistroUsuariosAteneaRepositoryPort;
import com.undec.acreditacion.domain.ports.SolicitudNormativaRepositoryPort;
import com.undec.acreditacion.infrastructure.web.dto.ActividadDetalleResponse;
import com.undec.acreditacion.infrastructure.web.dto.DocumentoAcreditacionResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/actividades")
public class ActividadController {

    private static final ZoneId ZONA_ARGENTINA = ZoneId.of("America/Argentina/Buenos_Aires");

    private static final List<DateTimeFormatter> FORMATOS_FECHA_HORA = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE_TIME,
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss"),
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"),
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss"),
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"),
            DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss"),
            DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm"),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("dd/MM/yyyy h:mm a").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("dd/MM/yyyy hh:mm a").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("MM/dd/yyyy h:mm a").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("MM/dd/yyyy hh:mm a").toFormatter(Locale.ENGLISH)
    );

    private static final List<DateTimeFormatter> FORMATOS_SOLO_FECHA = List.of(
            DateTimeFormatter.ofPattern("dd/MM/yyyy"),
            DateTimeFormatter.ofPattern("dd-MM-yyyy"),
            DateTimeFormatter.ISO_LOCAL_DATE
    );

    private final CompletarActividadInformarProcesoUseCase completarActividadUseCase;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private SincronizarFinalizacionConvocatoriaService sincronizarFinalizacionService;
    private final DocumentoAcreditacionRepositoryPort documentoRepository;
    private final UserRepository userRepository;
    private PlanTrabajoRepositoryPort planTrabajoRepository;
    private SolicitudNormativaRepositoryPort solicitudNormativaRepository;
    private RegistroConformacionCaRepositoryPort registroCaRepository;
    private RegistroUsuariosAteneaRepositoryPort registroUsuariosAteneaRepository;

    @Autowired(required = false)
    private com.undec.acreditacion.infrastructure.security.AuthenticatedUserProvider authenticatedUserProvider;

    public ActividadController(
            CompletarActividadInformarProcesoUseCase completarActividadUseCase,
            DocumentoAcreditacionRepositoryPort documentoRepository,
            UserRepository userRepository) {
        this.completarActividadUseCase = completarActividadUseCase;
        this.documentoRepository = documentoRepository;
        this.userRepository = userRepository;
    }

    @Autowired
    public ActividadController(
            CompletarActividadInformarProcesoUseCase completarActividadUseCase,
            DocumentoAcreditacionRepositoryPort documentoRepository,
            UserRepository userRepository,
            PlanTrabajoRepositoryPort planTrabajoRepository,
            SolicitudNormativaRepositoryPort solicitudNormativaRepository,
            RegistroConformacionCaRepositoryPort registroCaRepository,
            RegistroUsuariosAteneaRepositoryPort registroUsuariosAteneaRepository) {
        this.completarActividadUseCase = completarActividadUseCase;
        this.documentoRepository = documentoRepository;
        this.userRepository = userRepository;
        this.planTrabajoRepository = planTrabajoRepository;
        this.solicitudNormativaRepository = solicitudNormativaRepository;
        this.registroCaRepository = registroCaRepository;
        this.registroUsuariosAteneaRepository = registroUsuariosAteneaRepository;
    }

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.undec.acreditacion.infrastructure.auditoria.service.ConvocatoriaMovimientoService movimientoService;

    private void registrarMovimientoActividad(ActividadPlanTrabajo actividad, String tipoEvento, String resumen,
                                              String estadoAnt, String estadoNuevo, String motivo, String detalle) {
        if (movimientoService == null || actividad == null) return;
        UUID procesoId = null;
        if (planTrabajoRepository != null && actividad.getPlanTrabajoId() != null) {
            procesoId = planTrabajoRepository.findById(actividad.getPlanTrabajoId())
                    .map(PlanTrabajo::getProcesoId)
                    .orElse(null);
        }
        movimientoService.registrar(null, procesoId, actividad.getId(), "SEGUIMIENTO", "ACTIVIDAD_PLAN_TRABAJO",
                actividad.getId(), tipoEvento, resumen, estadoAnt, estadoNuevo, motivo, detalle);
    }

    @PostMapping(value = "/{id}/completar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('AEA') or hasAuthority('ACTIVIDAD_MANAGE')")
    public ResponseEntity<ActividadDetalleResponse> completarActividad(
            @PathVariable UUID id,
            @RequestParam(value = "areasInformadas", required = false) List<String> areasInformadasStr,
            @RequestParam(value = "documentacionRemitida", required = false) List<String> documentacionRemitidaStr,
            @RequestParam(value = "fechaReunion", required = false) String fechaReunionStr,
            @RequestParam(value = "observaciones", required = false) String observaciones,
            @RequestParam(value = "sintesisAcuerdos", required = false) String sintesisAcuerdos,
            @RequestParam(value = "tipoDocumento", required = false) String tipoDocumentoStr,
            @RequestParam(value = "archivo", required = false) MultipartFile archivo
    ) throws IOException {
        if (planTrabajoRepository != null) {
            planTrabajoRepository.findActividadById(id)
                    .ifPresent(act -> {
                        if (act.getPlanTrabajoId() != null) {
                            planTrabajoRepository.findById(act.getPlanTrabajoId())
                                    .ifPresent(p -> p.validarPredecesorasCompletadas(act));
                        }
                    });
        }

        List<AreaInformadaProceso> areasInformadas = parsearCodigos(areasInformadasStr, AreaInformadaProceso.class, "área informada");
        List<DocumentacionRemitidaProceso> documentacionRemitida =
                parsearCodigos(documentacionRemitidaStr, DocumentacionRemitidaProceso.class, "documentación remitida");
        if (areasInformadas.isEmpty()) {
            throw new DomainValidationException("Debe indicar al menos un área informada");
        }
        if (documentacionRemitida.isEmpty()) {
            throw new DomainValidationException("Debe indicar al menos un documento remitido");
        }

        Instant fechaReunion = parsearFechaReunion(fechaReunionStr);
        String observacionesFinales = (observaciones != null && !observaciones.isBlank()) ? observaciones : sintesisAcuerdos;

        byte[] archivoBytes = null;
        String nombreArchivo = null;
        String mimeType = null;
        TipoDocumentoAcreditacion tipoDocumento = null;
        if (archivo != null && !archivo.isEmpty()) {
            mimeType = archivo.getContentType();
            if (mimeType == null || !DocumentoAcreditacion.MIME_PDF.equalsIgnoreCase(mimeType.trim())) {
                // También validar por extensión si el navegador no setea el mime exacto
                if (archivo.getOriginalFilename() == null || !archivo.getOriginalFilename().toLowerCase().endsWith(".pdf")) {
                    throw new DomainValidationException("Solo se admiten documentos en formato PDF");
                }
            }
            if (archivo.getSize() > DocumentoAcreditacion.MAX_TAMANIO_BYTES) {
                throw new DomainValidationException("El archivo debe pesar entre 1 byte y 20 MB");
            }
            mimeType = DocumentoAcreditacion.MIME_PDF;
            archivoBytes = archivo.getBytes();
            nombreArchivo = archivo.getOriginalFilename() != null ? archivo.getOriginalFilename() : "documento.pdf";
            tipoDocumento = TipoDocumentoAcreditacion.ACTA_REUNION_COORDINACION;
            if (tipoDocumentoStr != null && !tipoDocumentoStr.isBlank()) {
                try {
                    tipoDocumento = TipoDocumentoAcreditacion.valueOf(tipoDocumentoStr.trim().toUpperCase());
                } catch (Exception ex) {
                    throw new DomainValidationException("Tipo de documento inválido: " + tipoDocumentoStr);
                }
            }
        }

        UUID usuarioId = resolverUsuarioAutenticadoId();

        CompletarActividadCommand command = new CompletarActividadCommand(
                id,
                areasInformadas,
                documentacionRemitida,
                fechaReunion,
                observacionesFinales,
                tipoDocumento,
                archivoBytes,
                nombreArchivo,
                mimeType,
                usuarioId
        );

        ActividadPlanTrabajo actividad = completarActividadUseCase.completar(command);
        registrarMovimientoActividad(actividad, "ACTIVIDAD_COMPLETADA",
                "Actividad " + actividad.getCodigoActividad() + " — " + actividad.getNombre() + " completada",
                "EN_PROGRESO", "COMPLETADA", observacionesFinales, nombreArchivo);
        if (sincronizarFinalizacionService != null) {
            sincronizarFinalizacionService.verificarYFinalizarPorPlan(actividad.getPlanTrabajoId());
        }

        List<DocumentoAcreditacion> docs = documentoRepository.findByActividadId(actividad.getId());
        List<DocumentoAcreditacionResponse> docsDto = docs.stream().map(d ->
                new DocumentoAcreditacionResponse(
                        d.getId(),
                        d.getNombreOriginal(),
                        d.getTipoDocumento().name(),
                        d.getClasificacionOrigen(),
                        d.getDescripcion(),
                        d.getMimeType(),
                        d.getTamanioBytes(),
                        "/api/documentos/" + d.getId() + "/descargar",
                        d.getCreadoEn()
                )
        ).collect(Collectors.toList());

        String nombreUsuario = userRepository.findById(usuarioId)
                .map(User::getUsername)
                .orElse("Usuario AEA");

        ActividadDetalleResponse response = construirResponse(actividad, docsDto, nombreUsuario);

        return ResponseEntity.ok(response);
    }

    @PostMapping(value = {"/{id}/plazo", "/{id}/extender-plazo"})
    @PreAuthorize("hasRole('AEA') or hasAuthority('ACTIVIDAD_MANAGE')")
    public ResponseEntity<ActividadDetalleResponse> extenderPlazo(
            @PathVariable UUID id,
            @RequestParam(value = "fecha", required = false) String fechaStr,
            @RequestParam(value = "nuevaFechaLimite", required = false) String nuevaFechaLimiteStr,
            @RequestParam(value = "motivo", required = false) String motivo
    ) {
        if (planTrabajoRepository == null) {
            throw new IllegalStateException("planTrabajoRepository no está inicializado");
        }
        ActividadPlanTrabajo actividad = planTrabajoRepository.findActividadById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró la actividad: " + id));

        String inputStr = (fechaStr != null && !fechaStr.isBlank()) ? fechaStr : nuevaFechaLimiteStr;
        if (inputStr == null || inputStr.isBlank()) {
            throw new DomainValidationException("Debe especificar la nueva fecha para el plazo");
        }

        LocalDate nuevaFechaLimite;
        try {
            nuevaFechaLimite = LocalDate.parse(inputStr.trim());
        } catch (DateTimeParseException ex) {
            throw new DomainValidationException("Formato inválido de fecha para extender plazo (use YYYY-MM-DD): " + inputStr);
        }

        LocalDate plazoAnterior = actividad.getFechaFinEstimada();
        actividad.agregarPlazoExtendido(nuevaFechaLimite);
        ActividadPlanTrabajo guardada = planTrabajoRepository.saveActividad(actividad);
        if (guardada != null) {
            actividad = guardada;
        }
        registrarMovimientoActividad(actividad, "ACTIVIDAD_PLAZO_EXTENDIDO",
                "Plazo extendido para actividad " + actividad.getCodigoActividad() + " (" + actividad.getNombre() + ") al " + nuevaFechaLimite,
                plazoAnterior != null ? plazoAnterior.toString() : null, nuevaFechaLimite.toString(), motivo, null);

        UUID usuarioId = resolverUsuarioAutenticadoId();
        final ActividadPlanTrabajo actRef = actividad;
        planTrabajoRepository.findById(actividad.getPlanTrabajoId()).ifPresent(plan -> {
            UUID procesoId = plan.getProcesoId();
            String cod = actRef.getCodigoActividad() != null ? actRef.getCodigoActividad().trim() : "";
            String nom = actRef.getNombre() != null ? actRef.getNombre().toLowerCase() : "";

            if (PlanTrabajo.esActividadNormativa(actRef) && solicitudNormativaRepository != null) {
                SolicitudNormativaCarrera sol = solicitudNormativaRepository.findByActividadId(actRef.getId())
                        .orElseGet(() -> SolicitudNormativaCarrera.iniciar(procesoId, actRef.getId()));
                if (sol.getFechaLimiteEntrega() == null || nuevaFechaLimite.isAfter(sol.getFechaLimiteEntrega())) {
                    sol.extenderPlazoFecha(usuarioId, nuevaFechaLimite);
                    solicitudNormativaRepository.save(sol);
                }
            } else if (("3.1".equals(cod) || "3.2".equals(cod) || nom.contains("comisión de autoevaluación") || nom.contains("conformación de la ca")) && registroCaRepository != null) {
                registroCaRepository.findByProcesoId(procesoId).ifPresent(ca -> {
                    if (ca.getFechaLimiteDc() == null || nuevaFechaLimite.isAfter(ca.getFechaLimiteDc())) {
                        ca.extenderPlazoFecha(usuarioId, nuevaFechaLimite);
                        registroCaRepository.save(ca);
                    }
                });
            } else if (("3.3".equals(cod) || nom.contains("atenea") || nom.contains("definir usuarios")) && registroUsuariosAteneaRepository != null) {
                registroUsuariosAteneaRepository.findByProcesoId(procesoId).ifPresent(reg -> {
                    if (reg.getFechaLimite() == null || nuevaFechaLimite.isAfter(reg.getFechaLimite())) {
                        reg.extenderPlazoFecha(nuevaFechaLimite);
                        registroUsuariosAteneaRepository.save(reg);
                    }
                });
            }
        });

        List<DocumentoAcreditacion> docs = documentoRepository.findByActividadId(actividad.getId());
        List<DocumentoAcreditacionResponse> docsDto = docs.stream().map(d ->
                new DocumentoAcreditacionResponse(
                        d.getId(),
                        d.getNombreOriginal(),
                        d.getTipoDocumento().name(),
                        d.getClasificacionOrigen(),
                        d.getDescripcion(),
                        d.getMimeType(),
                        d.getTamanioBytes(),
                        "/api/documentos/" + d.getId() + "/descargar",
                        d.getCreadoEn()
                )
        ).collect(Collectors.toList());

        String nombreUsuario = actividad.getCompletadaPor() != null
                ? userRepository.findById(actividad.getCompletadaPor()).map(User::getUsername).orElse("Usuario AEA")
                : null;

        ActividadDetalleResponse response = construirResponse(actividad, docsDto, nombreUsuario);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/completar-simple")
    @PreAuthorize("hasRole('AEA') or hasAuthority('ACTIVIDAD_MANAGE')")
    public ResponseEntity<ActividadDetalleResponse> completarSimple(@PathVariable UUID id) {
        if (planTrabajoRepository == null) {
            throw new IllegalStateException("planTrabajoRepository no está inicializado");
        }
        ActividadPlanTrabajo actividad = planTrabajoRepository.findActividadById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró la actividad: " + id));

        final ActividadPlanTrabajo actACompletar = actividad;
        if (actACompletar.getPlanTrabajoId() != null) {
            planTrabajoRepository.findById(actACompletar.getPlanTrabajoId())
                    .ifPresent(p -> p.validarPredecesorasCompletadas(actACompletar));
        }

        UUID usuarioId = resolverUsuarioAutenticadoId();
        String estadoAnterior = actividad.getEstado() != null ? actividad.getEstado().name() : null;
        actividad.completar(usuarioId, "Participación registrada y completada por AEA");
        ActividadPlanTrabajo guardada = planTrabajoRepository.saveActividad(actividad);
        final ActividadPlanTrabajo actResultado = guardada != null ? guardada : actividad;
        registrarMovimientoActividad(actResultado, "ACTIVIDAD_COMPLETADA",
                "Actividad " + actResultado.getCodigoActividad() + " — " + actResultado.getNombre() + " marcada como completada",
                estadoAnterior, "COMPLETADA", null, null);

        List<DocumentoAcreditacion> docs = documentoRepository.findByActividadId(actResultado.getId());
        List<DocumentoAcreditacionResponse> docsDto = docs.stream().map(d ->
                new DocumentoAcreditacionResponse(
                        d.getId(),
                        d.getNombreOriginal(),
                        d.getTipoDocumento().name(),
                        d.getClasificacionOrigen(),
                        d.getDescripcion(),
                        d.getMimeType(),
                        d.getTamanioBytes(),
                        "/api/documentos/" + d.getId() + "/descargar",
                        d.getCreadoEn()
                )
        ).collect(Collectors.toList());

        String nombreUsuario = actResultado.getCompletadaPor() != null
                ? userRepository.findById(actResultado.getCompletadaPor()).map(User::getUsername).orElse("Usuario AEA")
                : null;

        ActividadDetalleResponse response = construirResponse(actResultado, docsDto, nombreUsuario);

        return ResponseEntity.ok(response);
    }

    private ActividadDetalleResponse construirResponse(ActividadPlanTrabajo actividad,
                                                       List<DocumentoAcreditacionResponse> docsDto,
                                                       String nombreUsuario) {
        List<String> pendientes = List.of();
        boolean bloqueada = false;
        if (planTrabajoRepository != null && actividad.getPlanTrabajoId() != null) {
            Optional<PlanTrabajo> planOpt = planTrabajoRepository.findById(actividad.getPlanTrabajoId());
            if (planOpt.isPresent()) {
                pendientes = planOpt.get().getPredecesorasPendientes(actividad);
                bloqueada = !pendientes.isEmpty();
            }
        }
        return new ActividadDetalleResponse(
                actividad.getId(),
                actividad.getPlanTrabajoId(),
                actividad.getNumeroOrden(),
                actividad.getCodigoActividad(),
                actividad.getNombre(),
                actividad.getEstado().name(),
                actividad.getFechaReunionCoordinacion(),
                actividad.getSintesisAcuerdos(),
                actividad.getCompletadaEn(),
                actividad.getCompletadaPor(),
                nombreUsuario,
                actividad.getHoja() != null ? actividad.getHoja().name() : "INFO",
                actividad.getFechaInicioEstimada(),
                actividad.getFechaFinEstimada(),
                actividad.getResponsable(),
                actividad.getPrioridad() != null ? actividad.getPrioridad().name() : "MEDIA",
                actividad.getCreadoEn(),
                actividad.getActualizadoEn(),
                docsDto,
                actividad.getAreasInformadas().stream().map(Enum::name).toList(),
                actividad.getDocumentacionRemitida().stream().map(Enum::name).toList(),
                actividad.getObservaciones(),
                actividad.getPlazosExtendidos(),
                actividad.getPredecesoras(),
                bloqueada,
                pendientes
        );
    }

    private static <E extends Enum<E>> List<E> parsearCodigos(List<String> valores, Class<E> tipo, String descripcion) {
        if (valores == null) {
            return List.of();
        }
        List<E> resultado = new ArrayList<>();
        for (String valor : valores) {
            if (valor == null || valor.isBlank()) {
                continue;
            }
            // Se admite tanto parámetros repetidos como una lista separada por comas
            for (String parte : valor.split(",")) {
                String codigo = normalizarCodigo(parte.trim().toUpperCase(), tipo);
                if (codigo.isEmpty()) {
                    continue;
                }
                try {
                    resultado.add(Enum.valueOf(tipo, codigo));
                } catch (IllegalArgumentException ex) {
                    throw new DomainValidationException("Valor inválido de " + descripcion + ": " + codigo);
                }
            }
        }
        return resultado;
    }

    private static <E extends Enum<E>> String normalizarCodigo(String codigo, Class<E> tipo) {
        if (tipo == DocumentacionRemitidaProceso.class) {
            return switch (codigo) {
                case "RM_ESTANDARES_CARRERA" -> "RM_ESTANDARES";
                case "ORDENANZAS_Y_NOTAS_TECNICAS" -> "ORDENANZAS_NOTAS_TECNICAS";
                case "RESOLUCIONES_INFORMES_SEGUIMIENTO" -> "RESOLUCIONES_INFORME_SEGUIMIENTO";
                case "PLANES_MEJORA_CONEAU" -> "PLANES_MEJORA_PRESENTADOS";
                default -> codigo;
            };
        }
        return codigo;
    }

    private Instant parsearFechaReunion(String fechaStr) {
        if (fechaStr == null || fechaStr.trim().isEmpty()) {
            throw new DomainValidationException("La fecha de reunión es obligatoria");
        }
        String valor = fechaStr.trim();

        // a) Formatos ISO completos con offset o UTC
        try {
            return Instant.parse(valor);
        } catch (DateTimeParseException ignored) {
        }

        try {
            return OffsetDateTime.parse(valor).toInstant();
        } catch (DateTimeParseException ignored) {
        }

        // b), c) y d) Formatos con fecha y hora (HTML5 datetime-local, habituales argentinos y 12h)
        for (DateTimeFormatter formatter : FORMATOS_FECHA_HORA) {
            try {
                LocalDateTime ldt = LocalDateTime.parse(valor, formatter);
                return ldt.atZone(ZONA_ARGENTINA).toInstant();
            } catch (DateTimeParseException ignored) {
            }
        }

        // c) y e) Formatos de solo fecha (dd/MM/yyyy, dd-MM-yyyy, yyyy-MM-dd)
        for (DateTimeFormatter formatter : FORMATOS_SOLO_FECHA) {
            try {
                LocalDate ld = LocalDate.parse(valor, formatter);
                return ld.atStartOfDay(ZONA_ARGENTINA).toInstant();
            } catch (DateTimeParseException ignored) {
            }
        }

        throw new DomainValidationException(
                "Formato inválido de fecha de reunión: '" + valor + "'. " +
                "Formatos aceptados: ISO-8601 UTC u Offset (ej. 2026-03-10T10:00:00Z), " +
                "HTML5 datetime-local (yyyy-MM-ddTHH:mm), DD/MM/AAAA HH:mm, DD-MM-AAAA HH:mm, " +
                "DD/MM/AAAA, DD-MM-AAAA, MM/DD/AAAA h:mm a, o YYYY-MM-DD."
        );
    }

    private UUID resolverUsuarioAutenticadoId() {
        if (authenticatedUserProvider != null) {
            return authenticatedUserProvider.getAuthenticatedUserIdOrFallback();
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() != null) {
            String principal = auth.getPrincipal().toString();
            Optional<User> userOpt = userRepository.findByEmail(principal);
            if (userOpt.isPresent()) {
                return userOpt.get().getId();
            }
        }
        return userRepository.findByEmail("admin@undec.edu.ar")
                .map(User::getId)
                .orElseGet(() -> userRepository.findAll().stream().findFirst().map(User::getId)
                        .orElse(UUID.fromString("00000000-0000-0000-0000-000000000001")));
    }
}
