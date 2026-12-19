import { Boton } from '../ui/Boton.jsx';
import Dialogo from '../ui/Dialogo.jsx';
import BotonReservar from '../citas/BotonReservar.jsx';
import FotografiaProfesional from './FotografiaProfesional.jsx';
import { useConsulta } from '../../hooks/useConsulta.js';
import { clinicoApi } from '../../servicios/clinicoApi.js';
import { formatearPrecio } from '../../utils/formatos.js';

export function ContenidoPerfil({ profesional, catalogo, Encabezado = 'h3' }) {
  const prestaciones = (catalogo.datos?.contenido ?? [])
    .filter((servicio) => profesional.serviciosIds?.includes(servicio.id));

  return (
    <>
      <div>
        <Encabezado className="h6 fw-bold">Experiencia</Encabezado>
        <p>{profesional.experiencia || 'Sin información registrada.'}</p>
      </div>
      <div>
        <Encabezado className="h6 fw-bold">Sobre este profesional</Encabezado>
        <p>{profesional.biografia || 'Sin información registrada.'}</p>
      </div>
      <div>
        <Encabezado className="h6 fw-bold">Prestaciones disponibles</Encabezado>
        {catalogo.cargando && <p role="status" className="text-secondary">Cargando prestaciones…</p>}
        {catalogo.error && <p role="alert" className="text-danger">{catalogo.error.mensaje}</p>}
        {!catalogo.cargando && !catalogo.error && (
          prestaciones.length === 0
            ? <p>Sin prestaciones disponibles.</p>
            : (
              <ul className="ps-3">
                {prestaciones.map((servicio) => (
                  <li key={servicio.id}>
                    {servicio.nombre} · {servicio.duracionMinutos} min · {formatearPrecio(servicio.precioReferencial)}
                  </li>
                ))}
              </ul>
            )
        )}
      </div>
    </>
  );
}

export default function PerfilProfesional({ profesional, onCerrar, mostrarReserva = true }) {
  const catalogo = useConsulta(() => clinicoApi.listarServicios({ tamano: 50 }));

  return (
    <Dialogo titulo={profesional.nombreCompleto} onCerrar={onCerrar} amplio>
      <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
        <FotografiaProfesional profesional={profesional} tamano={104} />
        <div>
          {profesional.titulo && <p className="fw-semibold mb-1">{profesional.titulo}</p>}
          <p className="text-success mb-0">{profesional.especialidades?.join(', ')}</p>
        </div>
      </div>

      <ContenidoPerfil profesional={profesional} catalogo={catalogo} />

      <div className="dialogo-acciones mt-3">
        {mostrarReserva && (
          <BotonReservar destino={`/mis-citas/nueva?nutricionistaId=${profesional.id}`} etiqueta="Reservar con este profesional" />
        )}
        <Boton variante="suave" onClick={onCerrar}>Cerrar</Boton>
      </div>
    </Dialogo>
  );
}
