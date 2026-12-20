package com.undec.acreditacion.application.usecase;

import com.undec.acreditacion.application.input.ActualizarCarreraCommand;
import com.undec.acreditacion.application.input.ActualizarCarreraUseCase;
import com.undec.acreditacion.domain.entities.Carrera;
import com.undec.acreditacion.domain.entities.SedeLocalizacion;
import com.undec.acreditacion.domain.entities.TipoCarrera;
import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.domain.ports.CarreraRepositoryPort;
import com.undec.acreditacion.domain.ports.SedeLocalizacionRepositoryPort;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

public final class ActualizarCarreraService implements ActualizarCarreraUseCase {

    private final CarreraRepositoryPort carreraRepository;
    private final SedeLocalizacionRepositoryPort sedeLocalizacionRepository;

    public ActualizarCarreraService(CarreraRepositoryPort carreraRepository,
                                   SedeLocalizacionRepositoryPort sedeLocalizacionRepository) {
        this.carreraRepository = Objects.requireNonNull(carreraRepository, "El repositorio de carreras es obligatorio");
        this.sedeLocalizacionRepository = Objects.requireNonNull(sedeLocalizacionRepository, "El repositorio de sedes es obligatorio");
    }

    @Override
    public Carrera actualizar(ActualizarCarreraCommand command) {
        Objects.requireNonNull(command, "El comando de actualización es obligatorio");
        Objects.requireNonNull(command.id(), "El ID de la carrera es obligatorio");

        Carrera carrera = carreraRepository.findById(command.id())
                .orElseThrow(() -> new DomainValidationException("No se encontró la carrera con ID: " + command.id()));

        if (command.nombre() != null && !carrera.getNombre().equalsIgnoreCase(command.nombre().trim())) {
            if (carreraRepository.existsByUnidadAcademicaIdAndNombre(carrera.getUnidadAcademicaId(), command.nombre().trim())) {
                throw new DomainValidationException("Ya existe una carrera con el nombre '" + command.nombre() + "' en la misma unidad académica");
            }
        }

        boolean actualizarConeau = command.actualizarCamposConeau();

        UUID uaConeauEfectiva = actualizarConeau
                ? command.unidadAcademicaConeauId()
                : carrera.getUnidadAcademicaConeauId();

        if (command.sedesIds() != null && !command.sedesIds().isEmpty()) {
            List<SedeLocalizacion> sedes = sedeLocalizacionRepository.findByIds(command.sedesIds());
            if (sedes.size() != command.sedesIds().size()) {
                throw new DomainValidationException("Una o más sedes especificadas no existen en el sistema");
            }
            validarSedesPorUnidadAcademicaConeau(sedes, uaConeauEfectiva);
        } else if (command.sedesIds() == null && uaConeauEfectiva != null
                && carrera.getSedesIds() != null && !carrera.getSedesIds().isEmpty()) {
            List<SedeLocalizacion> sedesExistentes = sedeLocalizacionRepository.findByIds(carrera.getSedesIds());
            validarSedesPorUnidadAcademicaConeau(sedesExistentes, uaConeauEfectiva);
        }

        TipoCarrera tipoEfectivo = (actualizarConeau && command.tipoCarrera() != null)
                ? command.tipoCarrera()
                : carrera.getTipoCarrera();
        Integer duracionMesesEfectiva = actualizarConeau
                ? (command.duracionMeses() != null ? command.duracionMeses() : 0)
                : carrera.getDuracionMeses();
        UUID tituloTroncalEfectivo = actualizarConeau
                ? command.tituloTroncalId()
                : carrera.getTituloTroncalId();
        String tituloIntermedioEfectivo = actualizarConeau
                ? command.tituloIntermedio()
                : carrera.getTituloIntermedio();
        String nroResolucionEfectivo = actualizarConeau
                ? command.nroResolucionMinisterial()
                : carrera.getNroResolucionMinisterial();
        Integer anioCreacionEfectivo = actualizarConeau
                ? command.anioCreacion()
                : carrera.getAnioCreacion();
        Integer anioInicioEfectivo = actualizarConeau
                ? command.anioInicio()
                : carrera.getAnioInicio();

        carrera.actualizarConeau(
                uaConeauEfectiva,
                command.nombre(),
                command.sigla(),
                tipoEfectivo,
                command.areaDisciplinaria(),
                command.modalidad(),
                command.estado(),
                command.tituloOtorgado(),
                tituloTroncalEfectivo,
                tituloIntermedioEfectivo,
                nroResolucionEfectivo,
                command.duracionAnios(),
                duracionMesesEfectiva,
                anioCreacionEfectivo,
                anioInicioEfectivo,
                command.descripcion(),
                command.sedesIds()
        );

        if (command.activo() != null) {
            carrera.cambiarEstado(command.activo());
        }

        return carreraRepository.save(carrera);
    }

    private void validarSedesPorUnidadAcademicaConeau(List<SedeLocalizacion> sedes, UUID unidadAcademicaConeauId) {
        if (unidadAcademicaConeauId == null) {
            return;
        }
        for (SedeLocalizacion sede : sedes) {
            if (sede != null && sede.getUnidadAcademicaId() != null
                    && !sede.getUnidadAcademicaId().equals(unidadAcademicaConeauId)) {
                throw new DomainValidationException(
                        "La sede '" + sede.getNombre() + "' pertenece a otra Unidad Académica y no puede asociarse a esta carrera"
                );
            }
        }
    }
}
