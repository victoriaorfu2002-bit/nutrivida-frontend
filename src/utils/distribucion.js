const SEPARACION = 24;
const ANCHO_FICHA_UNICA = 640;
const ANCHO_FICHA_AMPLIA = 440;

export function calcularDistribucion(cantidad, ancho) {
  if (cantidad <= 1) {
    return { columnas: 1, amplia: ancho >= ANCHO_FICHA_UNICA };
  }
  let columnas = 1;
  if (ancho >= 1400 && cantidad >= 3 && cantidad !== 4) {
    columnas = 3;
  } else if (ancho >= 960 || (ancho >= 640 && cantidad > 2)) {
    columnas = 2;
  }
  const anchoFicha = (ancho - SEPARACION * (columnas - 1)) / columnas;
  return { columnas, amplia: anchoFicha >= ANCHO_FICHA_AMPLIA };
}
