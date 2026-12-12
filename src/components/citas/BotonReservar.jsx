import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EnlaceBoton } from '../ui/Boton.jsx';
import DialogoAccesoReserva from '../ui/DialogoAccesoReserva.jsx';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';

export default function BotonReservar({ destino, etiqueta = 'Reservar', comoEnlace = false, className = '' }) {
  const { autenticado, usuario } = useAutenticacion();
  const [avisoAbierto, setAvisoAbierto] = useState(false);

  if (autenticado && usuario.rol !== 'PACIENTE') {
    return comoEnlace ? null : (
      <p className={`small text-secondary mb-0 ${className}`}>La reserva en línea es para cuentas de paciente.</p>
    );
  }

  const mostrarAviso = (evento) => {
    if (!autenticado) {
      evento.preventDefault();
      setAvisoAbierto(true);
    }
  };

  return (
    <>
      {comoEnlace
        ? <Link to={destino} className={className} onClick={mostrarAviso}>{etiqueta}</Link>
        : <EnlaceBoton variante="contorno" to={destino} className={className} onClick={mostrarAviso}>{etiqueta}</EnlaceBoton>}
      {avisoAbierto && !autenticado && (
        <DialogoAccesoReserva destino={destino} onCerrar={() => setAvisoAbierto(false)} />
      )}
    </>
  );
}
