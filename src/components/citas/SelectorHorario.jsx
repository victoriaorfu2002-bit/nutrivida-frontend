import { useEffect, useId, useMemo, useState } from 'react';
import { Boton } from '../ui/Boton.jsx';
import { CampoTexto } from '../ui/Campo.jsx';
import { EstadoConsulta } from '../ui/EstadoConsulta.jsx';
import { useConsulta } from '../../hooks/useConsulta.js';
import { agendaApi } from '../../servicios/agendaApi.js';
import { fechaEnZonaHoraria, fechaLocalISO, formatearFechaLarga, formatearHora } from '../../utils/formatos.js';

const LIMITE_POR_COLUMNA = 6;
const HORA_INICIO_TARDE = 13;

function ordenarSinDuplicados(horarios) {
  const porInicio = new Map();
  horarios.forEach((horario) => {
    if (!porInicio.has(horario.inicio)) {
      porInicio.set(horario.inicio, horario);
    }
  });
  return [...porInicio.values()].sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
}

function esHorarioDeManana(horario) {
  return Number(formatearHora(horario.inicio).slice(0, 2)) < HORA_INICIO_TARDE;
}

export default function SelectorHorario({ nutricionistaId, servicioId, seleccionado, onSeleccionar }) {
  const hoy = fechaLocalISO(new Date());
  const idGrilla = useId();
  const [fecha, setFecha] = useState(() => (seleccionado ? fechaEnZonaHoraria(seleccionado) : hoy));
  const [expandido, setExpandido] = useState(false);
  const { datos, cargando, error, recargar } = useConsulta(
    () => agendaApi.consultarDisponibilidad(nutricionistaId, { servicioId, fecha }),
    { nutricionistaId, servicioId, fecha },
  );

  const horarios = useMemo(() => ordenarSinDuplicados(datos?.[0]?.horarios ?? []), [datos]);
  const consultaFinalizada = !cargando && !error && datos !== null;
  const seleccionDisponible = !seleccionado || horarios.some((horario) => horario.inicio === seleccionado);
  const hayHorarios = horarios.length > 0;

  useEffect(() => {
    if (consultaFinalizada && seleccionado && !seleccionDisponible) {
      onSeleccionar('');
    }
  }, [consultaFinalizada, seleccionado, seleccionDisponible, onSeleccionar]);

  const cambiarFecha = (evento) => {
    const nuevaFecha = evento.target.value;
    if (!nuevaFecha || nuevaFecha === fecha) {
      return;
    }
    setFecha(nuevaFecha);
    setExpandido(false);
    if (seleccionado) {
      onSeleccionar('');
    }
  };

  const horariosManana = horarios.filter(esHorarioDeManana);
  const horariosTarde = horarios.filter((horario) => !esHorarioDeManana(horario));
  const grupos = [
    horariosManana.length > 0 && { clave: 'am', titulo: 'Mañana (AM)', horarios: horariosManana },
    horariosTarde.length > 0 && { clave: 'pm', titulo: 'Tarde (PM)', horarios: horariosTarde },
  ].filter(Boolean).map((grupo) => ({
    ...grupo,
    visibles: expandido ? grupo.horarios : grupo.horarios.slice(0, LIMITE_POR_COLUMNA),
  }));

  const totalVisibles = grupos.reduce((suma, grupo) => suma + grupo.visibles.length, 0);
  const ocultos = horarios.length - totalVisibles;
  const hayMas = expandido ? grupos.some((grupo) => grupo.horarios.length > LIMITE_POR_COLUMNA) : ocultos > 0;
  const seleccionOculta = Boolean(seleccionado) && seleccionDisponible
    && !grupos.some((grupo) => grupo.visibles.some((horario) => horario.inicio === seleccionado));

  return (
    <div className="selector-horario">
      <div className="selector-horario-fecha">
        <CampoTexto etiqueta="Fecha" id="fecha-cita" type="date" min={hoy} value={fecha} onChange={cambiarFecha} />
      </div>
      <div className="selector-horario-bloques">
        <p className="selector-horario-titulo">Horarios disponibles para el {formatearFechaLarga(fecha)}</p>
        <EstadoConsulta cargando={cargando} error={error} onReintentar={recargar} vacio={!hayHorarios}
          mensajeVacio="No hay horarios disponibles para esta fecha.">
          {seleccionOculta && (
            <p className="horario-seleccionado-aviso" role="status">
              Horario seleccionado: {formatearHora(seleccionado)}
            </p>
          )}
          <div id={idGrilla} className="columnas-horarios" role="list" aria-label="Horarios disponibles">
            {grupos.map((grupo) => (
              <div key={grupo.clave} className="columna-horarios" role="group" aria-label={grupo.titulo}>
                <p className="columna-horarios-titulo">{grupo.titulo}</p>
                <div className="lista-horarios">
                  {grupo.visibles.map((horario) => (
                    <div key={horario.inicio} role="listitem">
                      <Boton variante={seleccionado === horario.inicio ? 'primario' : 'contorno'}
                        aria-pressed={seleccionado === horario.inicio} onClick={() => onSeleccionar(horario.inicio)}>
                        {formatearHora(horario.inicio)}
                      </Boton>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {hayMas && (
            <Boton variante="contorno" aria-expanded={expandido} aria-controls={idGrilla}
              onClick={() => setExpandido(!expandido)}>
              {expandido ? 'Ver menos' : `Ver más horarios (${ocultos})`}
            </Boton>
          )}
        </EstadoConsulta>
      </div>
    </div>
  );
}
