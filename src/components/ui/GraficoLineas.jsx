import { useState } from 'react';
import { useAncho } from '../../hooks/useAncho.js';
import { formatearFechaLarga, obtenerMesYAnio } from '../../utils/formatos.js';

const ANCHO_INICIAL = 600;
const ALTO = 240;
const MARGEN = { superior: 28, derecho: 22, inferior: 42, izquierdo: 44 };
const SEPARACION_ETIQUETAS = 62;
const SEPARACION_VALORES = 46;

const TENDENCIAS = {
  aumento: { texto: 'Aumento', color: '#b45309', figura: 'M0,-6 L6,5 L-6,5 Z', trazo: undefined },
  disminucion: { texto: 'Disminución', color: '#146c43', figura: 'M0,6 L6,-5 L-6,-5 Z', trazo: undefined },
  estable: { texto: 'Estable', color: '#64748b', figura: 'M-5,-5 L5,-5 L5,5 L-5,5 Z', trazo: '5 4' },
  inicial: { texto: 'Primer registro', color: '#146c43', figura: 'M-5,0 a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0', trazo: undefined },
};

const formatearNumero = (valor) => String(Math.round(valor * 10) / 10);

function clasificar(puntos, indice, umbral) {
  if (indice === 0) {
    return 'inicial';
  }
  const diferencia = puntos[indice].valor - puntos[indice - 1].valor;
  if (Math.abs(diferencia) < umbral) {
    return 'estable';
  }
  return diferencia > 0 ? 'aumento' : 'disminucion';
}

function calcularMarcas(puntos, coordenadaX) {
  const candidatas = [];
  puntos.forEach((punto, indice) => {
    if (!punto.fecha) {
      candidatas.push({ indice, mes: punto.etiqueta, anio: null });
      return;
    }
    const { mes, anio } = obtenerMesYAnio(punto.fecha);
    const anterior = candidatas.at(-1);
    if (!anterior || anterior.mes !== mes || anterior.anio !== anio) {
      candidatas.push({ indice, mes, anio });
    }
  });
  const visibles = [];
  candidatas.forEach((marca) => {
    const previa = visibles.at(-1);
    if (!previa || coordenadaX(marca.indice) - coordenadaX(previa.indice) >= SEPARACION_ETIQUETAS) {
      visibles.push({ ...marca, mostrarAnio: marca.anio !== null && marca.anio !== previa?.anio });
    }
  });
  return visibles;
}

export function GraficoLineas({ titulo, puntos, unidad = '', umbral = 0.3, mostrarTendencia = true }) {
  const [contenedor, ancho] = useAncho(ANCHO_INICIAL);
  const [seleccionado, setSeleccionado] = useState(null);

  const valores = puntos.map((punto) => punto.valor);
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const holgura = (maximo - minimo || 1) * 0.12;
  const piso = minimo - holgura;
  const techo = maximo + holgura;
  const anchoUtil = ancho - MARGEN.izquierdo - MARGEN.derecho;
  const separacion = puntos.length > 1 ? anchoUtil / (puntos.length - 1) : anchoUtil;
  const coordenadaX = (indice) => MARGEN.izquierdo + (puntos.length === 1 ? anchoUtil / 2 : indice * separacion);
  const coordenadaY = (valor) => ALTO - MARGEN.inferior - ((valor - piso) / (techo - piso)) * (ALTO - MARGEN.superior - MARGEN.inferior);
  const nombreFecha = (punto) => (punto.fecha ? formatearFechaLarga(punto.fecha) : punto.etiqueta);
  const texto = (punto) => `${formatearNumero(punto.valor)}${unidad}`;
  const activo = seleccionado !== null && seleccionado < puntos.length ? seleccionado : puntos.length - 1;

  const descripcionCambio = (indice) => {
    const tipo = clasificar(puntos, indice, umbral);
    if (tipo === 'inicial') {
      return TENDENCIAS.inicial.texto;
    }
    const diferencia = puntos[indice].valor - puntos[indice - 1].valor;
    return tipo === 'estable' ? 'Estable' : `${TENDENCIAS[tipo].texto} de ${formatearNumero(Math.abs(diferencia))}${unidad}`;
  };

  const elegirCercano = (evento) => {
    const caja = evento.currentTarget.getBoundingClientRect();
    const posicion = evento.clientX - caja.left - MARGEN.izquierdo;
    setSeleccionado(Math.max(0, Math.min(puntos.length - 1, Math.round(posicion / separacion))));
  };

  const recorrer = (evento) => {
    const destinos = { ArrowLeft: activo - 1, ArrowRight: activo + 1, Home: 0, End: puntos.length - 1 };
    if (evento.key in destinos) {
      evento.preventDefault();
      setSeleccionado(Math.max(0, Math.min(puntos.length - 1, destinos[evento.key])));
    }
  };

  const mostrarValor = (indice) => separacion >= SEPARACION_VALORES || indice === 0 || indice === puntos.length - 1;
  const lineas = puntos.length ? [minimo, (minimo + maximo) / 2, maximo] : [];

  return (
    <figure ref={contenedor} className="grafico-lineas">
      {puntos.length === 0 ? (
        <p className="py-6 text-center text-gray-500">Aún no hay mediciones registradas.</p>
      ) : (
        <>
          <div className="grafico-lienzo" role="group" tabIndex={0} onKeyDown={recorrer}
            aria-label={`${titulo}. Usa las flechas izquierda y derecha para revisar cada registro`}>
            <svg width={ancho} height={ALTO} viewBox={`0 0 ${ancho} ${ALTO}`} role="img" aria-label={titulo}
              onPointerMove={elegirCercano} onPointerDown={elegirCercano}>
              {lineas.map((valor, indice) => (
                <g key={indice}>
                  <line x1={MARGEN.izquierdo - 8} x2={ancho - MARGEN.derecho} y1={coordenadaY(valor)} y2={coordenadaY(valor)} stroke="#e2e8e5" />
                  {minimo !== maximo && (
                    <text x={MARGEN.izquierdo - 12} y={coordenadaY(valor) + 4} textAnchor="end" fontSize="11" fill="#64748b" aria-hidden="true">
                      {formatearNumero(valor)}
                    </text>
                  )}
                </g>
              ))}
              <line x1={coordenadaX(activo)} x2={coordenadaX(activo)} y1={MARGEN.superior - 8} y2={ALTO - MARGEN.inferior} stroke="#9fc5b4" strokeDasharray="3 3" />
              {puntos.slice(1).map((punto, posicion) => {
                const tendencia = TENDENCIAS[mostrarTendencia ? clasificar(puntos, posicion + 1, umbral) : 'inicial'];
                return (
                  <line key={punto.fecha ?? punto.etiqueta} x1={coordenadaX(posicion)} y1={coordenadaY(puntos[posicion].valor)}
                    x2={coordenadaX(posicion + 1)} y2={coordenadaY(punto.valor)} stroke={tendencia.color} strokeWidth="2.5"
                    strokeDasharray={tendencia.trazo} />
                );
              })}
              {puntos.map((punto, indice) => {
                const tendencia = TENDENCIAS[mostrarTendencia ? clasificar(puntos, indice, umbral) : 'inicial'];
                const escala = indice === activo ? 1.3 : separacion < 12 ? 0.5 : 0.85;
                return (
                  <path key={punto.fecha ?? punto.etiqueta} className="grafico-punto" d={tendencia.figura} fill={tendencia.color}
                    transform={`translate(${coordenadaX(indice)} ${coordenadaY(punto.valor)}) scale(${escala})`}>
                    <title>{`${nombreFecha(punto)}: ${texto(punto)}`}</title>
                  </path>
                );
              })}
              {puntos.map((punto, indice) => mostrarValor(indice) && (
                <text key={punto.fecha ?? punto.etiqueta} x={coordenadaX(indice)} y={coordenadaY(punto.valor) - 12}
                  textAnchor={indice === 0 ? 'start' : indice === puntos.length - 1 ? 'end' : 'middle'} fontSize="12" fill="#1f2d28">
                  {texto(punto)}
                </text>
              ))}
              {calcularMarcas(puntos, coordenadaX).map((marca) => (
                <text key={marca.indice} className="grafico-mes" x={coordenadaX(marca.indice)} y={ALTO - 22} textAnchor="middle"
                  fontSize="12" fill="#4b5d57">
                  {marca.mes}
                  {marca.mostrarAnio && <tspan x={coordenadaX(marca.indice)} dy="14" fontSize="11">{marca.anio}</tspan>}
                </text>
              ))}
            </svg>
          </div>
          <p className="grafico-detalle" aria-live="polite">
            <strong>{nombreFecha(puntos[activo])}</strong>
            {` · ${texto(puntos[activo])}`}
            {mostrarTendencia && ` · ${descripcionCambio(activo)}`}
          </p>
          {mostrarTendencia && (
            <ul className="grafico-leyenda" aria-label="Significado de los colores y figuras">
              {['aumento', 'disminucion', 'estable'].map((tipo) => (
                <li key={tipo}>
                  <svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true">
                    <path d={TENDENCIAS[tipo].figura} fill={TENDENCIAS[tipo].color} />
                  </svg>
                  {TENDENCIAS[tipo].texto}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </figure>
  );
}
