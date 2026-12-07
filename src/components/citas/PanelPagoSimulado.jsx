import { useState } from 'react';
import { Boton } from '../ui/Boton.jsx';
import { CampoSeleccion } from '../ui/Campo.jsx';
import { Mensaje } from '../ui/EstadoConsulta.jsx';
import { agendaApi } from '../../servicios/agendaApi.js';
import { describirError } from '../../servicios/clienteApi.js';
import { formatearFechaHora, formatearPrecio } from '../../utils/formatos.js';

const METODOS_PAGO = [
  { valor: 'TARJETA_SIMULADA', etiqueta: 'Tarjeta simulada' },
  { valor: 'TRANSFERENCIA_SIMULADA', etiqueta: 'Transferencia simulada' },
  { valor: 'EFECTIVO_SIMULADO', etiqueta: 'Efectivo simulado' },
];

function Comprobante({ pago }) {
  if (pago.estado !== 'APROBADO_SIMULADO' || !pago.comprobante) {
    return null;
  }

  return (
    <section className="mt-3 rounded-lg border border-green-300 bg-green-50 p-4" aria-labelledby={`comprobante-${pago.id}`}>
      <h3 id={`comprobante-${pago.id}`} className="font-bold">Comprobante de Pago Simulado</h3>
      <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Número</dt><dd>{pago.comprobante.numero}</dd></div>
        <div><dt className="font-semibold">Emitido</dt><dd>{formatearFechaHora(pago.comprobante.emitidoEn)}</dd></div>
        <div><dt className="font-semibold">Monto</dt><dd>{formatearPrecio(pago.monto)}</dd></div>
        <div><dt className="font-semibold">Estado</dt><dd>{pago.estado}</dd></div>
      </dl>
      <p className="mt-2 mb-0 text-xs">{pago.comprobante.glosa}</p>
    </section>
  );
}

export default function PanelPagoSimulado({ cita, puedePagar }) {
  const [abierto, setAbierto] = useState(false);
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const [metodo, setMetodo] = useState('TARJETA_SIMULADA');
  const [pago, setPago] = useState(null);
  const [pagos, setPagos] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [errorHistorial, setErrorHistorial] = useState('');
  const pagoAprobado = cita.pagada || pago?.estado === 'APROBADO_SIMULADO';

  const cargarPagos = async () => {
    setErrorHistorial('');
    try {
      setPagos(await agendaApi.listarPagosDeCita(cita.id));
    } catch (falla) {
      setErrorHistorial(describirError(falla));
    }
  };

  const alternarHistorial = () => {
    const mostrar = !historialAbierto;
    setHistorialAbierto(mostrar);
    if (mostrar) {
      cargarPagos();
    }
  };

  const pagar = async (simularRechazo) => {
    setCargando(true);
    setError('');
    try {
      const resultado = await agendaApi.pagarCita(cita.id, metodo, simularRechazo);
      setPago(resultado);
      await cargarPagos();
    } catch (falla) {
      setError(describirError(falla));
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="mt-3">
      {!pagoAprobado && puedePagar && (
        <Boton variante="contorno" onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
          {abierto ? 'Cerrar pago simulado' : 'Pagar (simulado)'}
        </Boton>
      )}
      {pagoAprobado && <p className="mb-2"><strong>Pago registrado.</strong></p>}
      <div className="mt-2">
        <Boton variante="suave" aria-expanded={historialAbierto}
          onClick={alternarHistorial}>
          {historialAbierto ? 'Ocultar pagos y comprobantes' : 'Ver pagos y comprobantes'}
        </Boton>
      </div>
      {(abierto || historialAbierto || pagoAprobado) && (
        <div className="mt-3 rounded-lg bg-gray-50 p-3">
          {abierto && puedePagar && !pagoAprobado && (
            <>
              <CampoSeleccion etiqueta="Medio de pago simulado" id={`metodo-pago-${cita.id}`}
                opciones={METODOS_PAGO} value={metodo} onChange={(evento) => setMetodo(evento.target.value)} />
              <div className="flex flex-wrap gap-2">
                <Boton disabled={cargando} onClick={() => pagar(false)}>
                  {cargando ? 'Procesando…' : 'Pago exitoso'}
                </Boton>
                <Boton variante="peligro" disabled={cargando} onClick={() => pagar(true)}>
                  Simular pago rechazado
                </Boton>
              </div>
            </>
          )}
          <Mensaje>{error}</Mensaje>
          <Mensaje>{errorHistorial}</Mensaje>
          {pago?.estado === 'RECHAZADO_SIMULADO' && (
            <div className="mt-3">
              <Mensaje>El pago simulado fue rechazado. La cita se mantiene y puedes intentar nuevamente.</Mensaje>
              <Boton disabled={cargando} onClick={() => pagar(false)}>Reintentar pago</Boton>
            </div>
          )}
          {pago && <Comprobante pago={pago} />}
          {historialAbierto && (
            <div className="mt-3">
              <Boton variante="suave" onClick={cargarPagos}>Actualizar historial</Boton>
              {pagos && (
                pagos.length
                  ? <ul className="mt-2 space-y-2">{pagos.map((registro) => (
                    <li key={registro.id} className="border-t border-gray-200 pt-2">
                      <p className="mb-1 text-sm">{registro.estado} · {formatearPrecio(registro.monto)}</p>
                      <Comprobante pago={registro} />
                    </li>
                  ))}</ul>
                  : <p className="mt-2 text-sm text-gray-600">No hay pagos registrados para esta cita.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
