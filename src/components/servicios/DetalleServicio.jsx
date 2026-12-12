import { Boton } from '../ui/Boton.jsx';
import Dialogo from '../ui/Dialogo.jsx';
import BotonReservar from '../citas/BotonReservar.jsx';
import { formatearPrecio } from '../../utils/formatos.js';

function Lista({ titulo, elementos, Encabezado }) {
  if (!elementos?.length) {
    return null;
  }
  return (
    <div>
      <Encabezado className="h6 fw-bold">{titulo}</Encabezado>
      <ul className="ps-3">
        {elementos.map((elemento) => <li key={elemento}>{elemento}</li>)}
      </ul>
    </div>
  );
}

function Parrafo({ titulo, texto, Encabezado = 'h3' }) {
  if (!texto) {
    return null;
  }
  return (
    <div>
      <Encabezado className="h6 fw-bold">{titulo}</Encabezado>
      <p>{texto}</p>
    </div>
  );
}

export function ContenidoServicio({ servicio, Encabezado = 'h3' }) {
  return (
    <>
      <Parrafo titulo="Objetivos" texto={servicio.objetivos} Encabezado={Encabezado} />
      <Lista titulo="Beneficios" elementos={servicio.beneficios} Encabezado={Encabezado} />
      <Parrafo titulo="A quién está dirigida" texto={servicio.publicoObjetivo} Encabezado={Encabezado} />
      <Lista titulo="Qué incluye la atención" elementos={servicio.incluye} Encabezado={Encabezado} />
    </>
  );
}

export default function DetalleServicio({ servicio, onCerrar }) {
  return (
    <Dialogo titulo={servicio.nombre} onCerrar={onCerrar} amplio>
      <dl className="cifras-servicio">
        <div>
          <dt>Duración</dt>
          <dd>{servicio.duracionMinutos} minutos</dd>
        </div>
        <div>
          <dt>Precio referencial</dt>
          <dd>{formatearPrecio(servicio.precioReferencial)}</dd>
        </div>
      </dl>
      <Parrafo titulo="Descripción" texto={servicio.descripcion} />
      <ContenidoServicio servicio={servicio} />
      <div className="dialogo-acciones mt-3">
        <BotonReservar destino={`/mis-citas/nueva?servicioId=${servicio.id}`} etiqueta="Reservar este servicio" />
        <Boton variante="suave" onClick={onCerrar}>Cerrar</Boton>
      </div>
    </Dialogo>
  );
}
