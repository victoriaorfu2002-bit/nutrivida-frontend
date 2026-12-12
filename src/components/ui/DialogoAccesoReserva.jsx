import { Boton, EnlaceBoton } from './Boton.jsx';
import Dialogo from './Dialogo.jsx';

export default function DialogoAccesoReserva({ destino, onCerrar }) {
  return (
    <Dialogo titulo="Inicia sesión para reservar" onCerrar={onCerrar}>
      <p className="mb-4">
        Para reservar una hora necesitas una cuenta de paciente. Conservaremos tu selección para que continúes donde estabas.
      </p>
      <div className="dialogo-acciones">
        <EnlaceBoton to="/iniciar-sesion" state={{ desde: destino }}>Iniciar sesión</EnlaceBoton>
        <EnlaceBoton to="/registro" state={{ desde: destino }} variante="contorno">Registrarme</EnlaceBoton>
        <Boton variante="suave" onClick={onCerrar}>Volver</Boton>
      </div>
    </Dialogo>
  );
}
