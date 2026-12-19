package com.undec.acreditacion.infrastructure.estructura;

import com.undec.acreditacion.domain.exceptions.DomainValidationException;
import com.undec.acreditacion.infrastructure.persistence.postgres.CatalogoTituloTroncalJpaEntity;
import com.undec.acreditacion.infrastructure.persistence.postgres.SpringDataCatalogoTituloTroncalRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@RestController
@RequestMapping("/api/catalogos/titulos-troncales")
@Transactional
public class TituloTroncalController {

    private final SpringDataCatalogoTituloTroncalRepository repository;

    public TituloTroncalController(SpringDataCatalogoTituloTroncalRepository repository) {
        this.repository = repository;
    }

    public record TituloTroncalResponse(
            UUID id,
            String codigo,
            String denominacion,
            boolean activo
    ) {
        static TituloTroncalResponse fromEntity(CatalogoTituloTroncalJpaEntity entity) {
            return new TituloTroncalResponse(
                    entity.getId(),
                    entity.getCodigo(),
                    entity.getDenominacion(),
                    entity.isActivo()
            );
        }
    }

    public record CrearTituloTroncalRequest(
            String codigo,
            String denominacion
    ) {
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<TituloTroncalResponse>> listar(
            @RequestParam(defaultValue = "false") boolean incluirInactivos
    ) {
        List<CatalogoTituloTroncalJpaEntity> items = incluirInactivos
                ? repository.findAllByOrderByDenominacionAsc()
                : repository.findByActivoTrueOrderByDenominacionAsc();
        return ResponseEntity.ok(items.stream().map(TituloTroncalResponse::fromEntity).toList());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('AEA', 'ADMIN_SISTEMA')")
    public ResponseEntity<TituloTroncalResponse> crear(@RequestBody CrearTituloTroncalRequest request) {
        if (request == null || request.denominacion() == null || request.denominacion().trim().isEmpty()) {
            throw new DomainValidationException("La denominación del título troncal es obligatoria");
        }

        String denominacion = request.denominacion().trim();
        if (repository.existsByDenominacionIgnoreCase(denominacion)) {
            throw new DomainValidationException("Ya existe un título troncal con esa denominación");
        }

        String codigoBase = request.codigo() != null && !request.codigo().trim().isEmpty()
                ? normalizarCodigo(request.codigo())
                : normalizarCodigo(denominacion);

        if (codigoBase.isEmpty()) {
            throw new DomainValidationException("El código del título troncal es inválido");
        }
        if (repository.existsByCodigoIgnoreCase(codigoBase)) {
            throw new DomainValidationException("Ya existe un título troncal con el código '" + codigoBase + "'");
        }

        CatalogoTituloTroncalJpaEntity entity = new CatalogoTituloTroncalJpaEntity();
        entity.setId(UUID.randomUUID());
        entity.setCodigo(codigoBase);
        entity.setDenominacion(denominacion);
        entity.setActivo(true);

        CatalogoTituloTroncalJpaEntity saved = repository.save(entity);
        return ResponseEntity.status(HttpStatus.CREATED).body(TituloTroncalResponse.fromEntity(saved));
    }

    private String normalizarCodigo(String valor) {
        String sinAcentos = Normalizer.normalize(valor.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        String codigo = sinAcentos
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "_")
                .replaceAll("^_+|_+$", "");
        return codigo.length() > 60 ? codigo.substring(0, 60) : codigo;
    }
}
