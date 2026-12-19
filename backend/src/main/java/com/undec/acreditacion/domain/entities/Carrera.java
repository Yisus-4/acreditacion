package com.undec.acreditacion.domain.entities;

import com.undec.acreditacion.domain.exceptions.DomainValidationException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public final class Carrera {

    public static final String NIVEL_GRADO = "GRADO";
    public static final String AREA_DISCIPLINARIA_DEFAULT = "Sin especificar";

    private final UUID id;
    private UUID unidadAcademicaConeauId;
    private String unidadAcademicaConeauNombre;
    private final UUID unidadAcademicaId;
    private String nombre;
    private String sigla;
    private String nivel;
    private TipoCarrera tipoCarrera;
    private String areaDisciplinaria;
    private ModalidadCarrera modalidad;
    private EstadoCarrera estado;
    private String tituloOtorgado;
    private UUID tituloTroncalId;
    private String tituloTroncalNombre;
    private String tituloIntermedio;
    private String nroResolucionMinisterial;
    private Integer duracionAnios;
    private Integer duracionMeses;
    private Integer anioCreacion;
    private Integer anioInicio;
    private String descripcion;
    private boolean activo;
    private final Instant creadoEn;
    private Instant actualizadoEn;
    private final List<UUID> sedesIds = new ArrayList<>();

    public static Carrera registrar(UUID unidadAcademicaId,
                                    String nombre,
                                    String sigla,
                                    String areaDisciplinaria,
                                    ModalidadCarrera modalidad,
                                    EstadoCarrera estado,
                                    String tituloOtorgado,
                                    Integer duracionAnios,
                                    String descripcion,
                                    List<UUID> sedesIds) {
        Instant now = Instant.now();
        return new Carrera(
                UUID.randomUUID(),
                unidadAcademicaId,
                nombre,
                sigla,
                NIVEL_GRADO,
                areaDisciplinaria,
                modalidad,
                estado != null ? estado : EstadoCarrera.EN_FUNCIONAMIENTO,
                tituloOtorgado,
                duracionAnios,
                descripcion,
                true,
                now,
                now,
                sedesIds
        );
    }

    public static Carrera registrarConeau(UUID unidadAcademicaConeauId,
                                          UUID unidadAcademicaId,
                                          String nombre,
                                          String sigla,
                                          TipoCarrera tipoCarrera,
                                          String areaDisciplinaria,
                                          ModalidadCarrera modalidad,
                                          EstadoCarrera estado,
                                          String tituloOtorgado,
                                          UUID tituloTroncalId,
                                          String tituloIntermedio,
                                          String nroResolucionMinisterial,
                                          Integer duracionAnios,
                                          Integer duracionMeses,
                                          Integer anioCreacion,
                                          Integer anioInicio,
                                          String descripcion,
                                          List<UUID> sedesIds) {
        Instant now = Instant.now();
        return new Carrera(
                UUID.randomUUID(),
                unidadAcademicaConeauId,
                null,
                unidadAcademicaId,
                nombre,
                sigla,
                tipoCarrera != null ? tipoCarrera : TipoCarrera.GRADO,
                areaDisciplinaria,
                modalidad,
                estado != null ? estado : EstadoCarrera.EN_FUNCIONAMIENTO,
                tituloOtorgado,
                tituloTroncalId,
                null,
                tituloIntermedio,
                nroResolucionMinisterial,
                duracionAnios,
                duracionMeses,
                anioCreacion,
                anioInicio,
                descripcion,
                true,
                now,
                now,
                sedesIds
        );
    }

    public static Carrera rehydrate(UUID id,
                                    UUID unidadAcademicaId,
                                    String nombre,
                                    String sigla,
                                    String nivel,
                                    String areaDisciplinaria,
                                    ModalidadCarrera modalidad,
                                    EstadoCarrera estado,
                                    String tituloOtorgado,
                                    Integer duracionAnios,
                                    String descripcion,
                                    boolean activo,
                                    Instant creadoEn,
                                    Instant actualizadoEn,
                                    List<UUID> sedesIds) {
        return new Carrera(
                id,
                unidadAcademicaId,
                nombre,
                sigla,
                nivel,
                areaDisciplinaria,
                modalidad,
                estado,
                tituloOtorgado,
                duracionAnios,
                descripcion,
                activo,
                creadoEn,
                actualizadoEn,
                sedesIds
        );
    }

    public static Carrera rehydrateConeau(UUID id,
                                          UUID unidadAcademicaConeauId,
                                          String unidadAcademicaConeauNombre,
                                          UUID unidadAcademicaId,
                                          String nombre,
                                          String sigla,
                                          TipoCarrera tipoCarrera,
                                          String areaDisciplinaria,
                                          ModalidadCarrera modalidad,
                                          EstadoCarrera estado,
                                          String tituloOtorgado,
                                          UUID tituloTroncalId,
                                          String tituloTroncalNombre,
                                          String tituloIntermedio,
                                          String nroResolucionMinisterial,
                                          Integer duracionAnios,
                                          Integer duracionMeses,
                                          Integer anioCreacion,
                                          Integer anioInicio,
                                          String descripcion,
                                          boolean activo,
                                          Instant creadoEn,
                                          Instant actualizadoEn,
                                          List<UUID> sedesIds) {
        return new Carrera(
                id,
                unidadAcademicaConeauId,
                unidadAcademicaConeauNombre,
                unidadAcademicaId,
                nombre,
                sigla,
                tipoCarrera != null ? tipoCarrera : TipoCarrera.GRADO,
                areaDisciplinaria,
                modalidad,
                estado,
                tituloOtorgado,
                tituloTroncalId,
                tituloTroncalNombre,
                tituloIntermedio,
                nroResolucionMinisterial,
                duracionAnios,
                duracionMeses,
                anioCreacion,
                anioInicio,
                descripcion,
                activo,
                creadoEn,
                actualizadoEn,
                sedesIds
        );
    }

    public Carrera(UUID id,
                   UUID unidadAcademicaId,
                   String nombre,
                   String sigla,
                   String nivel,
                   String areaDisciplinaria,
                   ModalidadCarrera modalidad,
                   EstadoCarrera estado,
                   String tituloOtorgado,
                   Integer duracionAnios,
                   String descripcion,
                   boolean activo,
                   Instant creadoEn,
                   Instant actualizadoEn,
                   List<UUID> sedesIds) {
        this.id = Objects.requireNonNull(id, "El id de la carrera es obligatorio");
        this.unidadAcademicaId = Objects.requireNonNull(unidadAcademicaId, "La unidad académica es obligatoria");
        this.nombre = requireNonBlank(nombre, "El nombre de la carrera es obligatorio");
        this.sigla = trimToNull(sigla);

        String nivelLimpio = requireNonBlank(nivel, "El nivel de la carrera es obligatorio");
        if (!NIVEL_GRADO.equalsIgnoreCase(nivelLimpio)) {
            throw new DomainValidationException("El nivel de la carrera debe ser estrictamente 'GRADO'");
        }
        this.nivel = NIVEL_GRADO;
        this.tipoCarrera = TipoCarrera.GRADO;

        this.areaDisciplinaria = requireNonBlank(areaDisciplinaria, "El área disciplinaria es obligatoria");
        this.modalidad = Objects.requireNonNull(modalidad, "La modalidad de la carrera es obligatoria");
        this.estado = Objects.requireNonNull(estado, "El estado de la carrera es obligatorio");
        this.tituloOtorgado = trimToNull(tituloOtorgado);
        if (duracionAnios != null && duracionAnios <= 0) {
            throw new DomainValidationException("La duración en años debe ser un número positivo");
        }
        this.duracionAnios = duracionAnios;
        this.duracionMeses = 0;
        this.descripcion = trimToNull(descripcion);
        this.activo = activo;
        this.creadoEn = creadoEn != null ? creadoEn : Instant.now();
        this.actualizadoEn = actualizadoEn != null ? actualizadoEn : this.creadoEn;

        if (sedesIds != null) {
            this.sedesIds.addAll(sedesIds);
        }
    }

    public Carrera(UUID id,
                   UUID unidadAcademicaConeauId,
                   String unidadAcademicaConeauNombre,
                   UUID unidadAcademicaId,
                   String nombre,
                   String sigla,
                   TipoCarrera tipoCarrera,
                   String areaDisciplinaria,
                   ModalidadCarrera modalidad,
                   EstadoCarrera estado,
                   String tituloOtorgado,
                   UUID tituloTroncalId,
                   String tituloTroncalNombre,
                   String tituloIntermedio,
                   String nroResolucionMinisterial,
                   Integer duracionAnios,
                   Integer duracionMeses,
                   Integer anioCreacion,
                   Integer anioInicio,
                   String descripcion,
                   boolean activo,
                   Instant creadoEn,
                   Instant actualizadoEn,
                   List<UUID> sedesIds) {
        this.id = Objects.requireNonNull(id, "El id de la carrera es obligatorio");
        this.unidadAcademicaConeauId = unidadAcademicaConeauId;
        this.unidadAcademicaConeauNombre = trimToNull(unidadAcademicaConeauNombre);
        this.unidadAcademicaId = Objects.requireNonNull(unidadAcademicaId, "La unidad académica es obligatoria");
        this.nombre = requireNonBlank(nombre, "El nombre de la carrera es obligatorio");
        this.sigla = trimToNull(sigla);
        this.tipoCarrera = Objects.requireNonNull(tipoCarrera, "El tipo de carrera es obligatorio");
        this.nivel = this.tipoCarrera.name();
        this.areaDisciplinaria = areaDisciplinaria != null && !areaDisciplinaria.trim().isEmpty()
                ? areaDisciplinaria.trim()
                : AREA_DISCIPLINARIA_DEFAULT;
        this.modalidad = Objects.requireNonNull(modalidad, "La modalidad de la carrera es obligatoria");
        this.estado = Objects.requireNonNull(estado, "El estado de la carrera es obligatorio");
        this.tituloOtorgado = trimToNull(tituloOtorgado);
        this.tituloTroncalId = tituloTroncalId;
        this.tituloTroncalNombre = trimToNull(tituloTroncalNombre);
        this.tituloIntermedio = trimToNull(tituloIntermedio);
        this.nroResolucionMinisterial = trimToNull(nroResolucionMinisterial);

        int mesesNormalizados = validarDuracion(duracionAnios, duracionMeses);
        validarAnios(anioCreacion, anioInicio);

        this.duracionAnios = duracionAnios;
        this.duracionMeses = mesesNormalizados;
        this.anioCreacion = anioCreacion;
        this.anioInicio = anioInicio;
        this.descripcion = trimToNull(descripcion);
        this.activo = activo;
        this.creadoEn = creadoEn != null ? creadoEn : Instant.now();
        this.actualizadoEn = actualizadoEn != null ? actualizadoEn : this.creadoEn;

        if (sedesIds != null) {
            this.sedesIds.addAll(sedesIds);
        }
    }

    public void actualizar(String nuevoNombre,
                           String nuevaSigla,
                           String nuevaAreaDisciplinaria,
                           ModalidadCarrera nuevaModalidad,
                           EstadoCarrera nuevoEstado,
                           String nuevoTituloOtorgado,
                           Integer nuevaDuracionAnios,
                           String nuevaDescripcion,
                           List<UUID> nuevasSedesIds) {
        this.nombre = requireNonBlank(nuevoNombre, "El nombre de la carrera es obligatorio");
        this.sigla = trimToNull(nuevaSigla);
        this.areaDisciplinaria = requireNonBlank(nuevaAreaDisciplinaria, "El área disciplinaria es obligatoria");
        this.modalidad = Objects.requireNonNull(nuevaModalidad, "La modalidad de la carrera es obligatoria");
        this.estado = Objects.requireNonNull(nuevoEstado, "El estado de la carrera es obligatorio");
        this.tituloOtorgado = trimToNull(nuevoTituloOtorgado);
        if (nuevaDuracionAnios != null && nuevaDuracionAnios <= 0) {
            throw new DomainValidationException("La duración en años debe ser un número positivo");
        }
        this.duracionAnios = nuevaDuracionAnios;
        this.descripcion = trimToNull(nuevaDescripcion);

        this.sedesIds.clear();
        if (nuevasSedesIds != null) {
            this.sedesIds.addAll(nuevasSedesIds);
        }
        this.actualizadoEn = Instant.now();
    }

    public void actualizarConeau(UUID nuevaUnidadAcademicaConeauId,
                                 String nuevoNombre,
                                 String nuevaSigla,
                                 TipoCarrera nuevoTipoCarrera,
                                 String nuevaAreaDisciplinaria,
                                 ModalidadCarrera nuevaModalidad,
                                 EstadoCarrera nuevoEstado,
                                 String nuevoTituloOtorgado,
                                 UUID nuevoTituloTroncalId,
                                 String nuevoTituloIntermedio,
                                 String nuevoNroResolucionMinisterial,
                                 Integer nuevaDuracionAnios,
                                 Integer nuevaDuracionMeses,
                                 Integer nuevoAnioCreacion,
                                 Integer nuevoAnioInicio,
                                 String nuevaDescripcion,
                                 List<UUID> nuevasSedesIds) {
        this.nombre = requireNonBlank(nuevoNombre, "El nombre de la carrera es obligatorio");
        this.sigla = trimToNull(nuevaSigla);
        this.tipoCarrera = nuevoTipoCarrera != null ? nuevoTipoCarrera : TipoCarrera.GRADO;
        this.nivel = this.tipoCarrera.name();
        this.areaDisciplinaria = nuevaAreaDisciplinaria != null && !nuevaAreaDisciplinaria.trim().isEmpty()
                ? nuevaAreaDisciplinaria.trim()
                : AREA_DISCIPLINARIA_DEFAULT;
        this.modalidad = Objects.requireNonNull(nuevaModalidad, "La modalidad de la carrera es obligatoria");
        this.estado = Objects.requireNonNull(nuevoEstado, "El estado de la carrera es obligatorio");
        this.tituloOtorgado = trimToNull(nuevoTituloOtorgado);
        this.unidadAcademicaConeauId = nuevaUnidadAcademicaConeauId;
        this.tituloTroncalId = nuevoTituloTroncalId;
        this.tituloIntermedio = trimToNull(nuevoTituloIntermedio);
        this.nroResolucionMinisterial = trimToNull(nuevoNroResolucionMinisterial);

        int mesesNormalizados = validarDuracion(nuevaDuracionAnios, nuevaDuracionMeses);
        validarAnios(nuevoAnioCreacion, nuevoAnioInicio);

        this.duracionAnios = nuevaDuracionAnios;
        this.duracionMeses = mesesNormalizados;
        this.anioCreacion = nuevoAnioCreacion;
        this.anioInicio = nuevoAnioInicio;
        this.descripcion = trimToNull(nuevaDescripcion);

        this.sedesIds.clear();
        if (nuevasSedesIds != null) {
            this.sedesIds.addAll(nuevasSedesIds);
        }
        this.actualizadoEn = Instant.now();
    }

    public void activar() {
        this.activo = true;
        this.actualizadoEn = Instant.now();
    }

    public void desactivar() {
        this.activo = false;
        this.actualizadoEn = Instant.now();
    }

    public void cambiarEstado(boolean activo) {
        this.activo = activo;
        this.actualizadoEn = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getUnidadAcademicaConeauId() {
        return unidadAcademicaConeauId;
    }

    public String getUnidadAcademicaConeauNombre() {
        return unidadAcademicaConeauNombre;
    }

    public UUID getUnidadAcademicaId() {
        return unidadAcademicaId;
    }

    public String getNombre() {
        return nombre;
    }

    public String getSigla() {
        return sigla;
    }

    public String getNivel() {
        return nivel;
    }

    public TipoCarrera getTipoCarrera() {
        return tipoCarrera;
    }

    public String getAreaDisciplinaria() {
        return areaDisciplinaria;
    }

    public ModalidadCarrera getModalidad() {
        return modalidad;
    }

    public EstadoCarrera getEstado() {
        return estado;
    }

    public String getTituloOtorgado() {
        return tituloOtorgado;
    }

    public UUID getTituloTroncalId() {
        return tituloTroncalId;
    }

    public String getTituloTroncalNombre() {
        return tituloTroncalNombre;
    }

    public String getTituloIntermedio() {
        return tituloIntermedio;
    }

    public String getNroResolucionMinisterial() {
        return nroResolucionMinisterial;
    }

    public Integer getDuracionAnios() {
        return duracionAnios;
    }

    public Integer getDuracionMeses() {
        return duracionMeses;
    }

    public Integer getAnioCreacion() {
        return anioCreacion;
    }

    public Integer getAnioInicio() {
        return anioInicio;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public boolean isActivo() {
        return activo;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public List<UUID> getSedesIds() {
        return Collections.unmodifiableList(sedesIds);
    }

    private static int validarDuracion(Integer anios, Integer meses) {
        int mesesNormalizados = meses != null ? meses : 0;
        if (mesesNormalizados < 0 || mesesNormalizados > 11) {
            throw new DomainValidationException("La duración en meses debe estar entre 0 y 11");
        }
        if (anios != null && anios < 0) {
            throw new DomainValidationException("La duración en años no puede ser negativa");
        }
        if (anios != null && anios == 0 && mesesNormalizados == 0) {
            throw new DomainValidationException("La duración en años debe ser un número positivo");
        }
        return mesesNormalizados;
    }

    private static void validarAnios(Integer anioCreacion, Integer anioInicio) {
        if (anioCreacion != null && anioInicio != null && anioInicio < anioCreacion) {
            throw new DomainValidationException("El año de inicio no puede ser anterior al año de creación");
        }
    }

    private static String trimToNull(String value) {
        return value != null && !value.isBlank() ? value.trim() : null;
    }

    private static String requireNonBlank(String value, String message) {
        if (value == null || value.trim().isEmpty()) {
            throw new DomainValidationException(message);
        }
        return value.trim();
    }
}
