/**
 * Flag global para mostrar u ocultar los códigos de referencia PRG-002
 * (ej. GT-008, GT-009, RG-010, GT-002, GT-003, RG-005, RG-006, FT-008, FT-010, FT-011)
 * en etiquetas de navegación institucional.
 */
export const MOSTRAR_REFERENCIAS_PRG002 = true;

export function etiquetaConRefPrg002(
  etiqueta: string,
  codigoRef: string,
  mostrar = MOSTRAR_REFERENCIAS_PRG002,
): string {
  return mostrar ? `${etiqueta} (${codigoRef})` : etiqueta;
}
