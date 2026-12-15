import { useState } from 'react';
import { Boton } from '../ui/Boton.jsx';
import { CampoTexto } from '../ui/Campo.jsx';
import Dialogo from '../ui/Dialogo.jsx';
import { formatearFechaHora } from '../../utils/formatos.js';

export default function DialogoCancelarCita({ cita, rol = 'PACIENTE', onConfirmar, onCerrar }) {
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (!cita) {
    return null;
  }

  const motivoPredeterminado = rol === 'NUTRICIONISTA' ? 'Cancelada por el profesional' : 'Cancelada por el paciente';
  const contraparte = rol === 'NUTRICIONISTA' ? cita.nombrePaciente : cita.nombreNutricionista;

  const confirmar = async () => {
    setEnviando(true);
    try {
      await onConfirmar(motivo.trim() || motivoPredeterminado);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialogo titulo="Confirmar cancelación de cita" onCerrar={() => { if (!enviando) { onCerrar(); } }}>
      <p className="mb-3 text-sm text-gray-600">
        ¿Estás seguro de que deseas cancelar esta cita? Esta acción liberará el horario reservado y no se puede deshacer.
      </p>
      <dl className="resumen-confirmacion mb-4">
        <div>
          <dt>Servicio</dt>
          <dd>{cita.nombreServicio}</dd>
        </div>
        {contraparte && (
          <div>
            <dt>{rol === 'NUTRICIONISTA' ? 'Paciente' : 'Nutricionista'}</dt>
            <dd>{contraparte}</dd>
          </div>
        )}
        <div>
          <dt>Fecha y hora</dt>
          <dd>{formatearFechaHora(cita.inicio)}</dd>
        </div>
      </dl>
      <CampoTexto etiqueta="Motivo de la cancelación (opcional)" id="motivo-cancelacion-modal"
        maxLength="300" placeholder={motivoPredeterminado} value={motivo}
        onChange={(evento) => setMotivo(evento.target.value)} />
      <div className="dialogo-acciones">
        <Boton variante="contorno" disabled={enviando} onClick={onCerrar}>Mantener cita</Boton>
        <Boton variante="peligro" disabled={enviando} onClick={confirmar}>
          {enviando ? 'Cancelando…' : 'Sí, cancelar cita'}
        </Boton>
      </div>
    </Dialogo>
  );
}
