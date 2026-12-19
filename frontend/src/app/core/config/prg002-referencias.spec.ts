import { MOSTRAR_REFERENCIAS_PRG002, etiquetaConRefPrg002 } from './prg002-referencias';

describe('etiquetaConRefPrg002', () => {
  it('mantiene MOSTRAR_REFERENCIAS_PRG002 habilitado por defecto', () => {
    expect(MOSTRAR_REFERENCIAS_PRG002).toBe(true);
  });

  it('adjunta el código PRG-002 cuando mostrar = true', () => {
    expect(etiquetaConRefPrg002('Cargos', 'GT-008', true)).toBe('Cargos (GT-008)');
  });

  it('omite el código PRG-002 cuando mostrar = false', () => {
    expect(etiquetaConRefPrg002('Cargos', 'GT-008', false)).toBe('Cargos');
  });
});
