export const LIMITES_DETALLE = {
  objetivos: 500,
  publicoObjetivo: 300,
  beneficios: 6,
  incluye: 8,
  elemento: 120,
};

export function separarLineas(texto) {
  return texto.split('\n').map((linea) => linea.trim()).filter(Boolean);
}

export function validarLista(elementos, maximo) {
  if (elementos.length > maximo) {
    return `Ingresa como máximo ${maximo} líneas`;
  }
  if (elementos.some((elemento) => elemento.length > LIMITES_DETALLE.elemento)) {
    return `Cada línea admite hasta ${LIMITES_DETALLE.elemento} caracteres`;
  }
  return null;
}
