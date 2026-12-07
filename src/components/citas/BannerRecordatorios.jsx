import { useConsulta } from '../../hooks/useConsulta.js';
import { agendaApi } from '../../servicios/agendaApi.js';
import { formatearFechaHora } from '../../utils/formatos.js';

export default function BannerRecordatorios({ rol }) {
  const { datos, cargando, error, recargar } = useConsulta(() => agendaApi.obtenerRecordatorios(), []);

  if (cargando) {
    return <p role="status" className="mb-4 text-sm text-gray-500">Consultando próximos recordatorios…</p>;
  }
  if (error) {
    return (
      <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">
        <p>{error.mensaje}</p>
        <button type="button" className="btn btn-outline-danger btn-sm" onClick={recargar}>Reintentar</button>
      </div>
    );
  }
  if (!datos?.length) {
    return null;
  }

  return (
    <section className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950"
      aria-labelledby="titulo-recordatorios" role="status">
      <h2 id="titulo-recordatorios" className="mb-2 text-base font-bold">Recordatorio: tienes próximas atenciones</h2>
      <ul className="mb-0 space-y-1">
        {datos.map((cita) => (
          <li key={cita.id}>
            {formatearFechaHora(cita.inicio)} · {cita.nombreServicio} ·{' '}
            {rol === 'NUTRICIONISTA' ? cita.nombrePaciente : cita.nombreNutricionista}
          </li>
        ))}
      </ul>
    </section>
  );
}
